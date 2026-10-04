import { WebSocketServer, WebSocket } from "ws";
import {
  QUESTION_BANK,
  SEED_EXPERIENCES,
  SEED_QUESTIONS,
  SEED_REFLECTIONS,
  SEED_SESSIONS,
  SEED_TASKS,
  SOURCES,
  type Confidence,
  type Experience,
  type PastSession,
  type Question,
} from "../src/lib/tandem/data";

type ObsStatus = "inactive" | "observing" | "paused" | "stopped";

interface Moment {
  id: string;
  observed: string;
  prompt: string;
  answer: string;
  confidence: Confidence;
}

interface Session {
  status: ObsStatus;
  sourceId: string | null;
  mic: boolean;
  elapsed: number;
  revealed: number;
  moments: Moment[];
}

interface State {
  role: string;
  experiences: Experience[];
  tasks: any[];
  reflections: any[];
  questions: Question[];
  sessions: PastSession[];
  session: Session;
}

const uid = () => Math.random().toString(36).slice(2, 9);
const today = () => new Date().toISOString().slice(0, 10);

const freshSession = (): Session => ({
  status: "inactive",
  sourceId: null,
  mic: false,
  elapsed: 0,
  revealed: 0,
  moments: [],
});

let state: State = {
  role: "expert",
  experiences: SEED_EXPERIENCES,
  tasks: SEED_TASKS,
  reflections: SEED_REFLECTIONS,
  questions: SEED_QUESTIONS,
  sessions: SEED_SESSIONS,
  session: freshSession(),
};

const wss = new WebSocketServer({ port: 8787 });
const clients = new Set<WebSocket>();

function broadcast() {
  const msg = JSON.stringify({ type: "state", state });
  for (const c of clients) {
    if (c.readyState === c.OPEN) c.send(msg);
  }
}

wss.on("connection", (ws) => {
  clients.add(ws);
  ws.send(JSON.stringify({ type: "state", state }));

  ws.on("message", (raw) => {
    let msg: any;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (msg.type === "action") {
      applyAction(msg.name, msg.args ?? []);
      broadcast();
    } else if (msg.type === "frame") {
      console.log(`[tandem] received frame (${msg.image?.length ?? 0} base64 chars)`);
      // Next step: send this frame to Claude's vision API and turn
      // what changed into an event / contextual question.
    }
  });

  ws.on("close", () => clients.delete(ws));
});

function applyAction(name: string, args: any[]) {
  switch (name) {
    case "setRole":
      state = { ...state, role: args[0] };
      break;
    case "reset":
      state = {
        role: "expert",
        experiences: SEED_EXPERIENCES,
        tasks: SEED_TASKS,
        reflections: SEED_REFLECTIONS,
        questions: SEED_QUESTIONS,
        sessions: SEED_SESSIONS,
        session: freshSession(),
      };
      break;
    case "selectSource":
      state = { ...state, session: { ...state.session, sourceId: args[0] } };
      break;
    case "start":
      state = {
        ...state,
        session: {
          ...freshSession(),
          sourceId: state.session.sourceId,
          mic: state.session.mic,
          status: "observing",
        },
      };
      break;
    case "pause":
      state = { ...state, session: { ...state.session, status: "paused" } };
      break;
    case "resume":
      state = { ...state, session: { ...state.session, status: "observing" } };
      break;
    case "stop":
      state = { ...state, session: { ...state.session, status: "stopped", mic: false } };
      break;
    case "toggleMic":
      state = { ...state, session: { ...state.session, mic: !state.session.mic } };
      break;
    case "discardSession":
      state = { ...state, session: freshSession() };
      break;
    case "removeMoment":
      state = {
        ...state,
        session: { ...state.session, moments: state.session.moments.filter((m) => m.id !== args[0]) },
      };
      break;
    case "setQuestion":
      state = {
        ...state,
        questions: state.questions.map((q) => (q.id === args[0] ? { ...q, status: args[1] } : q)),
      };
      break;
    case "answerQuestion": {
      const [id, answer, confidence] = args;
      const q = state.questions.find((x) => x.id === id);
      if (!q) break;
      const inSession = state.session.status !== "inactive";
      state = {
        ...state,
        questions: state.questions.map((x) =>
          x.id === id ? { ...x, status: "answered", answer, confidence } : x
        ),
        session: inSession
          ? {
              ...state.session,
              moments: [
                ...state.session.moments,
                { id: uid(), observed: q.observed, prompt: q.prompt, answer, confidence },
              ],
            }
          : state.session,
      };
      break;
    }
    case "saveSessionAsExperience": {
      const [title] = args;
      const id = "e" + uid();
      const src = SOURCES.find((x) => x.id === state.session.sourceId);
      const m = state.session.moments;
      const exp: Experience = {
        id,
        title,
        domain: "Retention",
        author: "Maya Chen",
        createdAt: today(),
        situation: `Captured while working in "${src?.label ?? "selected content"}".`,
        context: "Simulated observation session. Review and add context before sharing.",
        decision:
          m.find((x) => /option|hold/i.test(x.prompt + x.observed))?.observed ??
          m[m.length - 1]?.observed ??
          "",
        observed: m.map((x) => x.observed),
        reasoning: m.map((x) => x.answer),
        inferences: [
          "Pre-authored example inference: the channel shift may matter more than price for newer cohorts. Not yet confirmed.",
        ],
        evidence: [src?.label ?? "Selected content"],
        alternatives: [],
        constraints: [],
        uncertainty: "Not yet specified.",
        confidence: m.find((x) => x.confidence)?.confidence ?? null,
        outcome: "Not yet known.",
        status: "Pending",
        concepts: ["Cohort analysis"],
        related: ["e1"],
        followUp: { expected: "To be defined", conditions: "To be defined", checkIn: "In 6 weeks" },
      } as Experience;
      const sess: PastSession = {
        id: uid(),
        title,
        app: src?.app ?? "",
        date: "Today",
        duration: `${Math.max(1, Math.round(state.session.elapsed / 60))} min`,
        moments: m.length,
      } as PastSession;
      state = {
        ...state,
        experiences: [exp, ...state.experiences],
        sessions: [sess, ...state.sessions],
        session: freshSession(),
      };
      break;
    }
    case "updateExperience":
      state = {
        ...state,
        experiences: state.experiences.map((e) => (e.id === args[0] ? { ...e, ...args[1] } : e)),
      };
      break;
    case "deleteExperience":
      state = { ...state, experiences: state.experiences.filter((e) => e.id !== args[0]) };
      break;
    case "saveAnalysis":
      state = {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === args[0] ? { ...t, analysis: args[1], savedAt: today() } : t
        ),
      };
      break;
    case "addReflection": {
      const r = args[0];
      state = {
        ...state,
        reflections: [{ ...r, id: uid(), createdAt: today() }, ...state.reflections],
        tasks: state.tasks.map((t) => (t.id === r.taskId ? { ...t, completed: true } : t)),
      };
      break;
    }
  }
}

setInterval(() => {
  if (state.session.status !== "observing") return;
  const elapsed = state.session.elapsed + 1;
  let { revealed } = state.session;
  let questions = state.questions;
  if (elapsed % 8 === 4 && revealed < QUESTION_BANK.length) {
    const src = SOURCES.find((x) => x.id === state.session.sourceId);
    questions = [
      { ...QUESTION_BANK[revealed]!, id: uid(), status: "active", source: src?.label ?? "Session" },
      ...questions,
    ];
    revealed += 1;
  }
  state = { ...state, questions, session: { ...state.session, elapsed, revealed } };
  broadcast();
}, 1000);

console.log("Tandem state server running on ws://localhost:8787");
