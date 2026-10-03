import { Link, createFileRoute } from "@tanstack/react-router";
import { AppWindow, ArrowLeft, FileText, Lock, Mic, MicOff, Pause, Play, ShieldCheck, Square } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { fmtTime, useTandem, type ObsStatus } from "@/lib/tandem/store";
import { SOURCES, type Analysis, type Experience, type Precedent, type Task } from "@/lib/tandem/data";
import { cn } from "@/lib/utils";
import { Button, Card, Empty, Field, Prov, StatusBadge, inputCls } from "@/components/tandem/ui";

export const Route = createFileRoute("/tasks/$taskId")({
  head: () => ({
    meta: [
      { title: "Task workspace — Tandem" },
      { name: "description", content: "Investigate a case and record your analysis before exploring precedents." },
      { property: "og:title", content: "Task workspace — Tandem" },
      { property: "og:description", content: "Your reasoning first, precedents second." },
    ],
  }),
  component: TaskWorkspace,
});

const FIELDS: { key: keyof Analysis; label: string; hint: string }[] = [
  { key: "observations", label: "What do you observe?", hint: "Facts only — what the materials show." },
  { key: "evidence", label: "Which evidence matters most?", hint: "And what are you choosing to set aside?" },
  { key: "interpretation", label: "Your interpretation", hint: "What do you think is going on?" },
  { key: "alternatives", label: "Possible alternatives", hint: "Other explanations or courses of action." },
  { key: "decision", label: "Your decision and rationale", hint: "What would you recommend, and why?" },
  { key: "uncertainties", label: "Uncertainties & further investigation", hint: "What would you want to know before committing?" },
];

const SHARE_APP: Record<string, string> = {
  sheet: "Excel",
  deck: "PowerPoint",
  tab: "Browser",
};

const statusMeta: Record<ObsStatus, { label: string; cls: string }> = {
  inactive: { label: "Not sharing", cls: "bg-muted text-muted-foreground" },
  observing: { label: "Sharing", cls: "bg-live/10 text-live" },
  paused: { label: "Paused", cls: "bg-pending-soft text-pending" },
  stopped: { label: "Stopped", cls: "bg-observed-soft text-observed" },
};

function SharedScreenPreview({ sourceId, status }: { sourceId: string; status: ObsStatus }) {
  const src = SOURCES.find((source) => source.id === sourceId);
  if (!src) return null;
  const dimmed = status === "paused" || status === "stopped";

  return (
    <div className={cn("relative overflow-hidden rounded-md border border-border bg-paper transition-opacity", dimmed && "opacity-60")}>
      <div className="flex items-center gap-2 border-b border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
        <AppWindow className="h-3.5 w-3.5" />
        <span className="font-medium text-foreground">{status === "inactive" ? "Selected" : "Sharing"}: {SHARE_APP[src.id] ?? src.app} — {src.label}</span>
        <span className="ml-auto rounded-sm border border-border px-1.5 py-0.5 text-[10px] uppercase tracking-wider">Simulated preview</span>
      </div>
      {sourceId === "sheet" && (
        <div className="grid grid-cols-[48px_repeat(4,1fr)] text-xs">
          {["", "Region", "30-day", "60-day", "90-day", "1", "Northwind", "91%", "81%", "78%", "2", "Southbank", "92%", "89%", "86%", "3", "Eastmere", "90%", "88%", "85%"].map((value, index) => (
            <span key={`${value}-${index}`} className={cn("border-b border-r border-border/70 px-2 py-2", index >= 5 && index <= 9 && "bg-accent/70", index < 5 && "bg-muted/50 font-medium text-muted-foreground")}>{value}</span>
          ))}
        </div>
      )}
      {sourceId === "deck" && (
        <div className="flex min-h-52">
          <div className="w-24 space-y-2 border-r border-border bg-muted/30 p-2">
            <span className="block aspect-video border border-primary bg-secondary" />
            <span className="block aspect-video border border-border bg-paper" />
            <span className="block aspect-video border border-border bg-paper" />
          </div>
          <div className="flex flex-1 flex-col justify-center px-8">
            <span className="font-display text-xl">Northwind retention</span>
            <span className="mt-3 h-2 w-3/4 rounded bg-muted" />
            <span className="mt-2 h-2 w-1/2 rounded bg-accent" />
            <div className="mt-6 flex h-16 items-end gap-2 border-b border-border">
              {["h-7", "h-11", "h-9", "h-14", "h-10"].map((height, index) => <span key={index} className={cn("flex-1 bg-observed/50", height)} />)}
            </div>
          </div>
        </div>
      )}
      {sourceId === "tab" && (
        <div className="min-h-52 bg-muted/20 p-5">
          <div className="mb-4 flex h-7 items-center rounded-sm border border-border bg-paper px-3 text-xs text-muted-foreground">vendor-review.com/compare</div>
          <div className="grid grid-cols-3 gap-3">
            {["Northstar", "Clearpath", "Atlas"].map((name, index) => (
              <div key={name} className={cn("border bg-paper p-3", index === 1 ? "border-primary" : "border-border")}>
                <span className="text-sm font-medium">{name}</span>
                <span className="mt-3 block h-2 rounded bg-muted" />
                <span className="mt-2 block h-2 w-3/4 rounded bg-muted" />
              </div>
            ))}
          </div>
        </div>
      )}
      {dimmed && (
        <div className="absolute inset-0 flex items-center justify-center bg-paper/55">
          <span className="rounded-sm border border-border bg-paper px-3 py-1.5 text-xs font-semibold">Sharing {status}</span>
        </div>
      )}
    </div>
  );
}

function JuniorShareScreen({ task, experience, precedent }: { task: Task; experience: Experience | undefined; precedent: Precedent | undefined }) {
  const { state, actions } = useTandem();
  const session = state.session;
  const [reasoning, setReasoning] = useState("");
  const [submittedReasoning, setSubmittedReasoning] = useState("");
  const [reflection, setReflection] = useState("");
  const running = session.status === "observing" || session.status === "paused";
  const promptVisible = session.status === "paused" || session.status === "stopped" || (session.status === "observing" && session.elapsed >= 4);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 rounded-lg border border-confirmed/30 bg-confirmed-soft px-5 py-3 text-sm text-confirmed">
        <ShieldCheck className="h-5 w-5 shrink-0" />
        <span><strong>You choose what Tandem may see.</strong> This is a simulated preview; Tandem is not accessing your screen or microphone.</span>
      </div>

      <Card className="p-5">
        <div className="mb-4 flex items-center gap-3">
          <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold", statusMeta[session.status].cls)}>
            <span className={cn("h-2 w-2 rounded-full bg-current", session.status === "observing" && "live-dot")} />
            {statusMeta[session.status].label}
          </span>
          {session.status !== "inactive" && <span className="font-mono text-sm tabular-nums text-muted-foreground">{fmtTime(session.elapsed)}</span>}
          <Button variant="outline" size="sm" onClick={actions.toggleMic} disabled={!running} className={cn("ml-auto", session.mic && "border-live/40 text-live")}>
            {session.mic ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
            {session.mic ? "Microphone on (simulated)" : "Microphone off"}
          </Button>
        </div>

        {session.status === "inactive" && (
          <div>
            <div className="eyebrow mb-3">Select one window or tab</div>
            <div className="grid grid-cols-3 gap-3">
              {SOURCES.map((source) => (
                <Button key={source.id} variant="outline" onClick={() => actions.selectSource(source.id)} className={cn("h-auto flex-col items-start p-4 text-left", session.sourceId === source.id && "border-primary bg-secondary/60")}>
                  <AppWindow className="h-5 w-5 text-muted-foreground" />
                  <span className="mt-1 text-sm font-medium">{source.label}</span>
                  <span className="text-xs font-normal text-muted-foreground">{source.app}</span>
                </Button>
              ))}
            </div>
            {session.sourceId && <div className="mt-5"><SharedScreenPreview sourceId={session.sourceId} status={session.status} /></div>}
            <div className="mt-5 flex items-center gap-3">
              <Button size="lg" disabled={!session.sourceId} onClick={() => { setReasoning(""); setSubmittedReasoning(""); setReflection(""); actions.start(); toast("Screen sharing started — simulated preview only"); }}>
                <Play className="h-4 w-4" /> Share screen
              </Button>
              <span className="text-xs text-muted-foreground">You can pause or stop at any time.</span>
            </div>
          </div>
        )}

        {session.sourceId && session.status !== "inactive" && (
          <>
            <SharedScreenPreview sourceId={session.sourceId} status={session.status} />
            {session.status === "paused" && <p className="mt-3 flex items-center gap-2 text-sm text-pending"><Lock className="h-4 w-4" />Paused. Nothing is being observed.</p>}
            {running && (
              <div className="mt-4 flex gap-2">
                {session.status === "observing" ? <Button variant="outline" onClick={actions.pause}><Pause className="h-4 w-4" />Pause</Button> : <Button variant="outline" onClick={actions.resume}><Play className="h-4 w-4" />Resume</Button>}
                <Button variant="outline" onClick={() => { actions.stop(); toast("Screen sharing stopped"); }}><Square className="h-4 w-4" />Stop sharing</Button>
              </div>
            )}
            {session.status === "stopped" && <p className="mt-4 text-sm text-muted-foreground">Sharing ended after {fmtTime(session.elapsed)}. Nothing from this simulated session was saved automatically.</p>}
          </>
        )}
      </Card>

      {running && !promptVisible && (
        <p className="rounded-md bg-muted/60 p-4 text-sm text-muted-foreground">Tandem is quiet for now. A question will appear only when a decision point seems worth examining.</p>
      )}

      {promptVisible && (
        <Card className="p-5">
          <Prov kind="inference" label="Pre-authored prompt" />
          <p className="mt-3 font-display text-xl leading-snug">You appear to be testing the assumed cause before making a recommendation. What is leading you to this approach, and what evidence might change your mind?</p>
          {!submittedReasoning ? (
            <div className="mt-5">
              <textarea rows={4} className={inputCls} value={reasoning} onChange={(event) => setReasoning(event.target.value)} placeholder="Explain your reasoning in your own words…" />
              <Button className="mt-3" disabled={!reasoning.trim()} onClick={() => { setSubmittedReasoning(reasoning.trim()); toast.success("Reasoning submitted — a relevant precedent is now available"); }}>Submit reasoning</Button>
            </div>
          ) : (
            <div className="mt-4 rounded-md bg-confirmed-soft p-4 text-sm">
              <Prov kind="confirmed" label="Your reasoning" />
              <p className="mt-2 leading-relaxed">{submittedReasoning}</p>
            </div>
          )}
        </Card>
      )}

      {submittedReasoning && experience && precedent && (
        <Card className="p-6 animate-in fade-in">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">A relevant precedent from Maya Chen</div>
              <h2 className="mt-2 text-2xl font-normal">{experience.title}</h2>
            </div>
            <StatusBadge status={experience.status} />
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">This is one comparable decision, not the correct answer for your task.</p>
          <div className="mt-6 grid grid-cols-2 gap-x-8 gap-y-5 text-sm">
            <div><div className="eyebrow mb-2">Context</div><p className="leading-relaxed">{experience.context}</p></div>
            <div><div className="eyebrow mb-2">What Maya decided</div><p className="leading-relaxed">{experience.decision}</p></div>
            <div><div className="eyebrow mb-2">Why</div><ul className="space-y-1.5">{experience.reasoning.map((item) => <li key={item}>— {item}</li>)}</ul></div>
            <div><div className="eyebrow mb-2">Alternatives considered</div><ul className="space-y-1.5">{experience.alternatives.map((item) => <li key={item}>— {item}</li>)}</ul></div>
            <div><div className="mb-2 text-xs font-semibold text-confirmed">Comparable</div><ul className="space-y-1.5">{precedent.similarities.map((item) => <li key={item}>— {item}</li>)}</ul></div>
            <div><div className="mb-2 text-xs font-semibold text-pending">Different here</div><ul className="space-y-1.5">{precedent.differences.map((item) => <li key={item}>— {item}</li>)}</ul></div>
          </div>
          <div className="mt-6 border-t border-border pt-5">
            <Field label="What does this comparison change — or not change — in your reasoning?">
              <textarea rows={3} className={inputCls} value={reflection} onChange={(event) => setReflection(event.target.value)} />
            </Field>
            <div className="mt-3 flex items-center gap-3">
              <Button disabled={!reflection.trim()} onClick={() => toast.success("Reflection noted for this simulated session")}>Submit reflection</Button>
              <Link to="/reflections" search={{ task: task.id }} className="text-sm font-medium text-primary hover:underline">Open full reflection →</Link>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

function TaskWorkspace() {
  const { taskId } = Route.useParams();
  const { state, actions } = useTandem();
  const task = state.tasks.find((t) => t.id === taskId);
  const [a, setA] = useState<Analysis | null>(task?.analysis ?? null);
  const [tab, setTab] = useState<"analysis" | "share">("analysis");
  useEffect(() => { if (task) setA(task.analysis); }, [task?.id, task?.savedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!task || !a) return <Empty title="Task not found" body="" />;
  const ready = a.interpretation.trim() && a.decision.trim();
  const sharePrecedent = task.precedents[0];
  const shareExperience = sharePrecedent ? state.experiences.find((experience) => experience.id === sharePrecedent.experienceId) : undefined;

  return (
    <div className="grid grid-cols-[1fr_340px] gap-12">
      <div>
        <Link to="/tasks" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />My Tasks</Link>
        <div className="eyebrow">{task.due.startsWith("Completed") ? task.due : `Due ${task.due}`}</div>
        <h1 className="mt-2 text-4xl font-normal">{task.title}</h1>
        <p className="mt-4 max-w-2xl text-[16px] leading-relaxed">{task.brief}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {task.materials.map((m) => <span key={m} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-paper px-3 py-1.5 text-xs"><FileText className="h-3.5 w-3.5 text-muted-foreground" />{m}</span>)}
        </div>

        <div className="mt-10 flex border-b border-border" role="tablist" aria-label="Task workspace">
          <Button variant="ghost" role="tab" aria-selected={tab === "analysis"} onClick={() => setTab("analysis")} className={cn("h-11 rounded-none border-b-2 px-4", tab === "analysis" ? "border-primary text-foreground" : "border-transparent")}>Your analysis</Button>
          <Button variant="ghost" role="tab" aria-selected={tab === "share"} onClick={() => setTab("share")} className={cn("h-11 rounded-none border-b-2 px-4", tab === "share" ? "border-primary text-foreground" : "border-transparent")}><AppWindow className="h-4 w-4" />Share Screen</Button>
        </div>

        {tab === "analysis" ? <div className="space-y-6 pt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="text-2xl font-normal">Your analysis</h2>
            {task.savedAt && <span className="text-xs text-muted-foreground">Last saved {task.savedAt}</span>}
          </div>
          {FIELDS.map((f) => (
            <Field key={f.key} label={f.label} hint={f.hint}>
              <textarea rows={3} className={inputCls} value={a[f.key]} onChange={(e) => setA({ ...a, [f.key]: e.target.value })} />
            </Field>
          ))}
          <div className="flex items-center gap-3">
            <Button size="lg" disabled={!ready} onClick={() => { actions.saveAnalysis(task.id, a); toast.success(task.savedAt ? "Analysis updated" : "Analysis saved — relevant precedents are now available"); }}>
              {task.savedAt ? "Update analysis" : "Save analysis"}
            </Button>
            {!ready && <span className="text-xs text-muted-foreground">Add at least an interpretation and a decision.</span>}
          </div>
        </div> : <div className="pt-8"><JuniorShareScreen task={task} experience={shareExperience} precedent={sharePrecedent} /></div>}
      </div>

      <aside className="pt-14">
        <div className="sticky top-24 space-y-4">
          <div className="eyebrow">Relevant precedents</div>
          {!task.savedAt ? (
            <Card className="bg-muted/50 p-6">
              <Lock className="mb-3 h-5 w-5 text-muted-foreground" />
              <p className="font-display text-lg leading-snug">{task.precedents.length} expert experience{task.precedents.length > 1 ? "s" : ""} may relate to this case.</p>
              <p className="mt-2 text-sm text-muted-foreground">They'll open once you've saved your own interpretation and decision — so you can compare, not copy.</p>
            </Card>
          ) : (
            <>
              {task.precedents.map((p) => {
                const e = state.experiences.find((x) => x.id === p.experienceId);
                if (!e) return null;
                return (
                  <Card key={p.experienceId} className="p-5 animate-in fade-in">
                    <div className="mb-2 flex items-center justify-between"><span className="text-xs text-muted-foreground">{e.author}</span><StatusBadge status={e.status} /></div>
                    <Link to="/experiences/$id" params={{ id: e.id }} className="font-display text-[17px] leading-snug hover:text-primary">{e.title}</Link>
                    <div className="mt-4 text-xs font-semibold text-confirmed">Similar</div>
                    <ul className="mt-1 space-y-1 text-sm">{p.similarities.map((s) => <li key={s}>— {s}</li>)}</ul>
                    <div className="mt-3 text-xs font-semibold text-pending">Different</div>
                    <ul className="mt-1 space-y-1 text-sm">{p.differences.map((s) => <li key={s}>— {s}</li>)}</ul>
                    <Link to="/experiences/$id" params={{ id: e.id }} className="mt-4 inline-block text-sm font-medium text-primary">Explore precedent →</Link>
                  </Card>
                );
              })}
              <p className="text-xs text-muted-foreground"><Prov kind="inference" label="Pre-authored comparison" /> Similarities and differences are illustrative and should be questioned.</p>
              <Link to="/reflections" search={{ task: task.id }} className="block rounded-md bg-secondary/70 p-4 text-sm hover:bg-secondary">
                <span className="font-medium">Ready to reflect?</span>
                <span className="mt-1 block text-muted-foreground">Record where you agree, disagree, and why your situation differs.</span>
              </Link>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
