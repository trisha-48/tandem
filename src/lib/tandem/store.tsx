import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  QUESTION_BANK,
  SEED_EXPERIENCES,
  SEED_QUESTIONS,
  SEED_REFLECTIONS,
  SEED_SESSIONS,
  SEED_TASKS,
  SOURCES,
  type Analysis,
  type Confidence,
  type Experience,
  type PastSession,
  type Question,
  type Reflection,
  type Role,
  type Task,
} from "./data";

export type ObsStatus = "inactive" | "observing" | "paused" | "stopped";

export interface Moment {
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
  role: Role;
  experiences: Experience[];
  tasks: Task[];
  reflections: Reflection[];
  questions: Question[];
  sessions: PastSession[];
  session: Session;
}

const freshSession = (): Session => ({
  status: "inactive",
  sourceId: null,
  mic: false,
  elapsed: 0,
  revealed: 0,
  moments: [],
});

const initial = (): State => ({
  role: "expert",
  experiences: SEED_EXPERIENCES,
  tasks: SEED_TASKS,
  reflections: SEED_REFLECTIONS,
  questions: SEED_QUESTIONS,
  sessions: SEED_SESSIONS,
  session: freshSession(),
});

const KEY = "tandem-prototype-v1";
const uid = () => Math.random().toString(36).slice(2, 9);
const today = () => new Date().toISOString().slice(0, 10);

function useTandemState() {
  const [state, setState] = useState<State>(initial);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState({ ...initial(), ...JSON.parse(raw) });
    } catch {}
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (loaded.current) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  // simulated observation clock + pre-authored question reveal
  useEffect(() => {
    if (state.session.status !== "observing") return;
    const t = setInterval(() => {
      setState((s) => {
        const elapsed = s.session.elapsed + 1;
        let { revealed } = s.session;
        let questions = s.questions;
        if (elapsed % 8 === 4 && revealed < QUESTION_BANK.length) {
          const src = SOURCES.find((x) => x.id === s.session.sourceId);
          questions = [
            { ...QUESTION_BANK[revealed]!, id: uid(), status: "active", source: src?.label ?? "Session" },
            ...questions,
          ];
          revealed += 1;
        }
        return { ...s, questions, session: { ...s.session, elapsed, revealed } };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [state.session.status]);

  const actions = useMemo(() => {
    const set = setState;
    return {
      setRole: (role: Role) => set((s) => ({ ...s, role })),
      reset: () => set(initial()),
      // observation
      selectSource: (sourceId: string) => set((s) => ({ ...s, session: { ...s.session, sourceId } })),
      start: () => set((s) => ({ ...s, session: { ...freshSession(), sourceId: s.session.sourceId, mic: s.session.mic, status: "observing" } })),
      pause: () => set((s) => ({ ...s, session: { ...s.session, status: "paused" } })),
      resume: () => set((s) => ({ ...s, session: { ...s.session, status: "observing" } })),
      stop: () => set((s) => ({ ...s, session: { ...s.session, status: "stopped", mic: false } })),
      toggleMic: () => set((s) => ({ ...s, session: { ...s.session, mic: !s.session.mic } })),
      discardSession: () => set((s) => ({ ...s, session: freshSession() })),
      removeMoment: (id: string) =>
        set((s) => ({ ...s, session: { ...s.session, moments: s.session.moments.filter((m) => m.id !== id) } })),
      setQuestion: (id: string, status: Question["status"]) =>
        set((s) => ({ ...s, questions: s.questions.map((q) => (q.id === id ? { ...q, status } : q)) })),
      answerQuestion: (id: string, answer: string, confidence: Confidence) =>
        set((s) => {
          const q = s.questions.find((x) => x.id === id);
          if (!q) return s;
          const inSession = s.session.status !== "inactive";
          return {
            ...s,
            questions: s.questions.map((x) => (x.id === id ? { ...x, status: "answered", answer, confidence } : x)),
            session: inSession
              ? { ...s.session, moments: [...s.session.moments, { id: uid(), observed: q.observed, prompt: q.prompt, answer, confidence }] }
              : s.session,
          };
        }),
      saveSessionAsExperience: (title: string): string => {
        const id = "e" + uid();
        set((s) => {
          const src = SOURCES.find((x) => x.id === s.session.sourceId);
          const m = s.session.moments;
          const exp: Experience = {
            id,
            title,
            domain: "Retention",
            author: "Maya Chen",
            createdAt: today(),
            situation: `Captured while working in “${src?.label ?? "selected content"}”.`,
            context: "Simulated observation session. Review and add context before sharing.",
            decision: m.find((x) => /option|hold/i.test(x.prompt + x.observed))?.observed ?? m[m.length - 1]?.observed ?? "",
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
          };
          const sess: PastSession = {
            id: uid(),
            title,
            app: src?.app ?? "",
            date: "Today",
            duration: `${Math.max(1, Math.round(s.session.elapsed / 60))} min`,
            moments: m.length,
          };
          return { ...s, experiences: [exp, ...s.experiences], sessions: [sess, ...s.sessions], session: freshSession() };
        });
        return id;
      },
      // experiences
      updateExperience: (id: string, patch: Partial<Experience>) =>
        set((s) => ({ ...s, experiences: s.experiences.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
      deleteExperience: (id: string) => set((s) => ({ ...s, experiences: s.experiences.filter((e) => e.id !== id) })),
      // tasks
      saveAnalysis: (id: string, analysis: Analysis) =>
        set((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, analysis, savedAt: today() } : t)) })),
      addReflection: (r: Omit<Reflection, "id" | "createdAt">) =>
        set((s) => ({
          ...s,
          reflections: [{ ...r, id: uid(), createdAt: today() }, ...s.reflections],
          tasks: s.tasks.map((t) => (t.id === r.taskId ? { ...t, completed: true } : t)),
        })),
    };
  }, []);

  return { state, actions };
}

type Ctx = ReturnType<typeof useTandemState>;
const TandemCtx = createContext<Ctx | null>(null);

export function TandemProvider({ children }: { children: ReactNode }) {
  const value = useTandemState();
  return <TandemCtx.Provider value={value}>{children}</TandemCtx.Provider>;
}

export function useTandem() {
  const c = useContext(TandemCtx);
  if (!c) throw new Error("useTandem outside provider");
  return c;
}

export const fmtTime = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
