import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Confidence, Experience, PastSession, Question, Reflection, Role, Task, Analysis } from "./data";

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
  transcript: { role: "user" | "agent"; text: string }[];
  pendingPrompt: string | null;
  taskContext: string | null;
  awaitingTaskContext: boolean;
  followupPending: boolean;
  currentExperienceId: string | null;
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
  transcript: [],
  pendingPrompt: null,
  taskContext: null,
  awaitingTaskContext: false,
  followupPending: false,
  currentExperienceId: null,
});

const EMPTY_STATE: State = {
  role: "expert",
  experiences: [],
  tasks: [],
  reflections: [],
  questions: [],
  sessions: [],
  session: freshSession(),
};

const WS_URL = "ws://localhost:8787";

function useTandemState() {
  const [state, setState] = useState<State>(EMPTY_STATE);
  const [say, setSay] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === "state") setState(msg.state);
        else if (msg.type === "say") setSay(msg.text);
      } catch {}
    };
    ws.onerror = (err) => console.error("Tandem WS error", err);
    return () => ws.close();
  }, []);

  const send = (name: string, args: any[] = []) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "action", name, args }));
    } else {
      console.warn("Tandem: socket not ready, dropped action", name);
    }
  };

  const sendFrame = (dataUrl: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "frame", image: dataUrl }));
    }
  };

  const sendTranscriptLine = (role: "user" | "agent", text: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "transcript_line", role, text }));
    }
  };

  const actions = useMemo(
    () => ({
      setRole: (role: Role) => send("setRole", [role]),
      reset: () => send("reset"),
      selectSource: (sourceId: string) => send("selectSource", [sourceId]),
      start: () => send("start"),
      pause: () => send("pause"),
      resume: () => send("resume"),
      stop: () => send("stop"),
      toggleMic: () => send("toggleMic"),
      clearPendingPrompt: () => send("clearPendingPrompt"),
      buildWorkMap: () => send("buildWorkMap"),
      discardSession: () => send("discardSession"),
      removeMoment: (id: string) => send("removeMoment", [id]),
      setQuestion: (id: string, status: Question["status"]) => send("setQuestion", [id, status]),
      answerQuestion: (id: string, answer: string, confidence: Confidence) =>
        send("answerQuestion", [id, answer, confidence]),
      saveSessionAsExperience: (title: string) => {
        send("saveSessionAsExperience", [title]);
        return "";
      },
      updateExperience: (id: string, patch: Partial<Experience>) => send("updateExperience", [id, patch]),
      deleteExperience: (id: string) => send("deleteExperience", [id]),
      saveAnalysis: (id: string, analysis: Analysis) => send("saveAnalysis", [id, analysis]),
      addReflection: (r: Omit<Reflection, "id" | "createdAt">) => send("addReflection", [r]),
      pushFrame: (dataUrl: string) => sendFrame(dataUrl),
      pushTranscript: (role: "user" | "agent", text: string) => sendTranscriptLine(role, text),
    }),
    []
  );

  const clearSay = () => setSay(null);

  return { state, actions, say, clearSay };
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
