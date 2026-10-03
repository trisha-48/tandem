import { Link } from "@tanstack/react-router";
import { GripHorizontal, Maximize2, Mic, MicOff, Minimize2, Pause, Play, Square } from "lucide-react";
import { useRef, useState } from "react";
import { SOURCES } from "@/lib/tandem/data";
import { fmtTime, useTandem } from "@/lib/tandem/store";
import { QuestionCard } from "./QuestionCard";

export function Companion() {
  const { state, actions } = useTandem();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ x: 24, y: 24 }); // offset from bottom-right
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);
  const s = state.session;

  const onDown = (e: React.PointerEvent) => {
    drag.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const d = drag.current;
    setPos({ x: Math.max(8, d.ox - (e.clientX - d.sx)), y: Math.max(8, d.oy - (e.clientY - d.sy)) });
  };

  const src = SOURCES.find((x) => x.id === s.sourceId);
  const active = state.questions.filter((q) => q.status === "active");
  const task = state.tasks.find((t) => !t.completed);
  const live = s.status === "observing";

  return (
    <div style={{ right: pos.x, bottom: pos.y }} className="fixed z-50 w-[320px] overflow-hidden rounded-xl border border-border bg-card shadow-xl">
      <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} className="flex cursor-grab items-center gap-2 border-b border-border bg-muted/60 px-3 py-2 active:cursor-grabbing">
        <GripHorizontal className="h-4 w-4 text-muted-foreground" />
        <span className="font-display text-sm italic">Tandem</span>
        <span className="text-[11px] text-muted-foreground">companion preview</span>
        {state.role === "expert" && (
          <span className="ml-auto flex items-center gap-1.5 text-[11px]">
            <span className={live ? "live-dot h-2 w-2 rounded-full bg-live" : "h-2 w-2 rounded-full bg-muted-foreground/40"} />
            {live ? fmtTime(s.elapsed) : s.status === "paused" ? "Paused" : "Idle"}
          </span>
        )}
        <button onPointerDown={(e) => e.stopPropagation()} onClick={() => setOpen(!open)} className={state.role === "expert" ? "" : "ml-auto"} aria-label={open ? "Collapse" : "Expand"}>
          {open ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>

      {open && state.role === "expert" && (
        <div className="space-y-3 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="truncate text-muted-foreground">
              {src ? <>Selected: <span className="text-foreground">{src.label}</span></> : "No content selected"}
            </span>
            <button onClick={actions.toggleMic} disabled={s.status === "inactive" || s.status === "stopped"} className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-muted disabled:opacity-40">
              {s.mic ? <Mic className="h-3.5 w-3.5 text-live" /> : <MicOff className="h-3.5 w-3.5" />} {s.mic ? "Mic on" : "Mic off"}
            </button>
          </div>
          {active[0] ? <QuestionCard q={active[0]} compact /> : <p className="rounded-md bg-muted/60 p-3 text-xs text-muted-foreground">No questions right now. Tandem stays quiet until a moment seems worth asking about.</p>}
          <div className="flex gap-1.5">
            {s.status === "observing" && <CBtn onClick={actions.pause}><Pause className="h-3.5 w-3.5" />Pause</CBtn>}
            {s.status === "paused" && <CBtn onClick={actions.resume}><Play className="h-3.5 w-3.5" />Resume</CBtn>}
            {(s.status === "observing" || s.status === "paused") && <CBtn onClick={actions.stop}><Square className="h-3.5 w-3.5" />Stop</CBtn>}
            <Link to="/observe" className="ml-auto self-center text-xs text-primary underline-offset-2 hover:underline">Open workspace</Link>
          </div>
        </div>
      )}

      {open && state.role === "junior" && (
        <div className="space-y-3 p-3 text-sm">
          {task ? (
            <>
              <div className="eyebrow">Working on</div>
              <p className="font-display leading-snug">{task.title}</p>
              {task.savedAt ? (
                <p className="rounded-md bg-secondary/60 p-3 text-xs leading-relaxed">
                  {task.precedents.length} expert precedent{task.precedents.length > 1 ? "s" : ""} may be relevant. Before opening: what would have to be true for a past decision to apply here?
                </p>
              ) : (
                <p className="rounded-md bg-accent/60 p-3 text-xs leading-relaxed">
                  Reflection prompt: what's the first thing you'd want to rule out? Precedents unlock once you've recorded your own analysis.
                </p>
              )}
              <Link to="/tasks/$taskId" params={{ taskId: task.id }} className="text-xs text-primary hover:underline">Open task in Tandem →</Link>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">No active tasks.</p>
          )}
        </div>
      )}
    </div>
  );
}

function CBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-muted">
      {children}
    </button>
  );
}
