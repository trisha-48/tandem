import { Link } from "@tanstack/react-router";
import { AppWindow, ChevronDown, ChevronUp, GripHorizontal, Maximize2, Mic, MicOff, Minimize2, Pause, Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SOURCES } from "@/lib/tandem/data";
import { fmtTime, useTandem } from "@/lib/tandem/store";
import { cn } from "@/lib/utils";
import { QuestionCard } from "./QuestionCard";
import { Button } from "./ui";

const SHARE_APP: Record<string, string> = {
  sheet: "Excel",
  deck: "PowerPoint",
  tab: "Browser",
};

function MockScreenPreview({ sourceId, paused, stopped }: { sourceId: string; paused: boolean; stopped: boolean }) {
  return (
    <div className={cn("relative aspect-[16/9] overflow-hidden bg-paper text-[7px]", (paused || stopped) && "opacity-55")} aria-label="Simulated shared-screen preview">
      <div className="flex h-4 items-center gap-1 border-b border-border bg-muted/70 px-1.5 text-muted-foreground">
        <span className="h-1.5 w-1.5 rounded-full bg-live/70" />
        <span className="h-1.5 w-1.5 rounded-full bg-pending/60" />
        <span className="h-1.5 w-1.5 rounded-full bg-observed/50" />
        <span className="ml-1 truncate">{SHARE_APP[sourceId] ?? "Window"}</span>
      </div>
      {sourceId === "sheet" && (
        <div className="grid h-[calc(100%-1rem)] grid-cols-[18px_repeat(4,1fr)] grid-rows-[14px_repeat(5,1fr)] bg-muted/25">
          {Array.from({ length: 30 }, (_, i) => (
            <span key={i} className={cn("border-b border-r border-border/70 px-1 py-0.5", i > 9 && i < 15 && "bg-secondary", i === 12 && "ring-1 ring-inset ring-confirmed")}>
              {i === 1 ? "Channel" : i === 2 ? "30d" : i === 3 ? "60d" : i === 4 ? "90d" : i === 11 ? "Partner" : i === 12 ? "6.0%" : i === 13 ? "11.8%" : i === 14 ? "14.2%" : ""}
            </span>
          ))}
        </div>
      )}
      {sourceId === "deck" && (
        <div className="flex h-[calc(100%-1rem)]">
          <div className="w-11 space-y-1 border-r border-border bg-muted/30 p-1">
            <span className="block aspect-video border border-primary bg-secondary" /><span className="block aspect-video border border-border bg-paper" /><span className="block aspect-video border border-border bg-paper" />
          </div>
          <div className="flex flex-1 flex-col justify-center px-4">
            <span className="font-display text-[10px] text-foreground">Q3 retention</span>
            <span className="mt-1 h-1 w-3/4 bg-muted" /><span className="mt-1 h-1 w-1/2 bg-accent" />
            <div className="mt-3 flex h-8 items-end gap-1 border-b border-border">
              {["h-3", "h-5", "h-4", "h-7", "h-6"].map((h, i) => <span key={i} className={cn("flex-1 bg-observed/50", h)} />)}
            </div>
          </div>
        </div>
      )}
      {sourceId === "tab" && (
        <div className="h-[calc(100%-1rem)] bg-muted/20 p-2">
          <div className="mb-2 flex h-3 items-center rounded-sm border border-border bg-paper px-2 text-muted-foreground">vendor-review.com/compare</div>
          <div className="grid grid-cols-3 gap-1.5">
            {["Northstar", "Clearpath", "Atlas"].map((name, i) => (
              <div key={name} className={cn("h-14 border bg-paper p-1.5", i === 1 ? "border-primary" : "border-border")}>
                <span className="font-medium text-foreground">{name}</span><span className="mt-1 block h-1 bg-muted" /><span className="mt-1 block h-1 w-3/4 bg-muted" />
              </div>
            ))}
          </div>
        </div>
      )}
      {(paused || stopped) && (
        <div className="absolute inset-0 flex items-center justify-center bg-paper/55">
          <span className="rounded-sm border border-border bg-paper px-2 py-1 text-[9px] font-semibold text-foreground">{paused ? "Preview paused" : "Preview stopped"}</span>
        </div>
      )}
    </div>
  );
}

export function Companion({ embedded = false }: { embedded?: boolean } = {}) {
  const { state, actions } = useTandem();
  const [open, setOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(true);
  const [pos, setPos] = useState({ x: 24, y: 24 }); // offset from bottom-right
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const electron = (window as any).require ? (window as any).require("electron") : null;
    if (!electron) return;
    const { ipcRenderer } = electron;
    const ro = new ResizeObserver(() => {
      ipcRenderer.send("tandem-resize", el.scrollHeight);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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
    <div
  ref={rootRef}
  style={embedded ? undefined : { right: pos.x, bottom: pos.y }}
  className={
    embedded
      ? "w-[320px] overflow-hidden rounded-xl border border-border bg-card shadow-xl"
      : "fixed z-50 w-[320px] overflow-hidden rounded-xl border border-border bg-card shadow-xl"
  }
>
      <div
  onPointerDown={embedded ? undefined : onDown}
  onPointerMove={embedded ? undefined : onMove}
  onPointerUp={embedded ? undefined : () => (drag.current = null)}
  className="flex cursor-grab items-center gap-2 border-b border-border bg-muted/60 px-3 py-2 active:cursor-grabbing [-webkit-app-region:drag]"
>
        <span className="font-display text-sm italic">Tandem</span>
        <span className="text-[11px] text-muted-foreground">companion preview</span>
        {state.role === "expert" && (
          <span className="ml-auto flex items-center gap-1.5 text-[11px]">
            <span className={live ? "live-dot h-2 w-2 rounded-full bg-live" : "h-2 w-2 rounded-full bg-muted-foreground/40"} />
            {live ? fmtTime(s.elapsed) : s.status === "paused" ? "Paused" : "Idle"}
          </span>
        )}
        <Button variant="ghost" size="sm" onPointerDown={(e) => e.stopPropagation()} onClick={() => setOpen(!open)} className={cn("h-6 w-6 p-0", state.role !== "expert" && "ml-auto")+ " [-webkit-app-region:no-drag]"} aria-label={open ? "Collapse" : "Expand"}>
          {open ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </Button>
      </div>
      
      {open && state.role === "expert" && (
        <div className="space-y-3 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="truncate text-muted-foreground">
              {src ? <><span className={cn("mr-1.5 inline-block h-2 w-2 rounded-full", live ? "live-dot bg-live" : s.status === "paused" ? "bg-pending" : "bg-muted-foreground/50")} /><span className="text-foreground">{live ? "Observing" : s.status === "paused" ? "Paused" : s.status === "stopped" ? "Stopped" : "Ready"}</span>{s.status !== "inactive" && ` · ${fmtTime(s.elapsed)}`}</> : "No window selected"}
            </span>
            <Button variant="ghost" size="sm" onClick={actions.toggleMic} disabled={s.status === "inactive" || s.status === "stopped"} className="h-6 gap-1 px-1.5 text-[11px]">
              {s.mic ? <Mic className="h-3.5 w-3.5 text-live" /> : <MicOff className="h-3.5 w-3.5" />} {s.mic ? "Mic on" : "Mic off"}
            </Button>
          </div>

          <div className="overflow-hidden rounded-md border border-border bg-paper">
            <div className="flex min-h-8 items-center gap-2 border-b border-border bg-muted/45 px-2.5 py-1.5">
              <AppWindow className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <p className="min-w-0 flex-1 truncate text-[11px] font-medium">
                {src ? `${s.status === "inactive" ? "Selected" : "Sharing"}: ${SHARE_APP[src.id] ?? src.app} — ${src.label}` : "Nothing selected to share"}
              </p>
              <Button variant="ghost" size="sm" className="h-5 w-5 shrink-0 p-0" onClick={() => setPreviewOpen((value) => !value)} aria-label={previewOpen ? "Collapse shared-screen preview" : "Expand shared-screen preview"}>
                {previewOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </Button>
            </div>
            {previewOpen && (src ? (
              <>
                <MockScreenPreview sourceId={src.id} paused={s.status === "paused"} stopped={s.status === "stopped"} />
                <div className="border-t border-border px-2.5 py-1 text-[10px] text-muted-foreground">Simulated preview · no screen capture</div>
              </>
            ) : (
              <div className="flex min-h-20 flex-col items-center justify-center px-5 py-3 text-center">
                <AppWindow className="mb-1.5 h-4 w-4 text-muted-foreground" />
                <p className="text-[11px] font-medium">Select a window or tab in Observe</p>
              </div>
            ))}
          </div>

          {active[0] ? <QuestionCard q={active[0]} compact /> : <p className="rounded-md bg-muted/60 p-3 text-xs text-muted-foreground">No questions right now. Tandem stays quiet until a moment seems worth asking about.</p>}
          <div className="flex gap-1.5">
            {s.status === "observing" && <CBtn onClick={actions.pause}><Pause className="h-3.5 w-3.5" />Pause</CBtn>}
            {s.status === "paused" && <CBtn onClick={actions.resume}><Play className="h-3.5 w-3.5" />Resume</CBtn>}
            {(s.status === "observing" || s.status === "paused") && <CBtn onClick={actions.stop}><Square className="h-3.5 w-3.5" />Stop</CBtn>}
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
    <Button variant="outline" size="sm" onClick={onClick} className="h-7 gap-1 px-2 text-xs">
      {children}
    </Button>
  );
}
