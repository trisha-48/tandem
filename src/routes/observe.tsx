import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppWindow, Lock, Mic, MicOff, Pause, Play, ShieldCheck, Square, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { SOURCES } from "@/lib/tandem/data";
import { fmtTime, useTandem, type ObsStatus } from "@/lib/tandem/store";
import { cn } from "@/lib/utils";
import { Button, Card, Empty, PageHeader, Prov, SectionTitle, inputCls } from "@/components/tandem/ui";
import { QuestionCard } from "@/components/tandem/QuestionCard";

export const Route = createFileRoute("/observe")({
  head: () => ({
    meta: [
      { title: "Observe — Tandem" },
      { name: "description", content: "Explicitly select content to observe and capture the reasoning behind decisions." },
      { property: "og:title", content: "Observe — Tandem" },
      { property: "og:description", content: "Capture reasoning while you work, fully in your control." },
    ],
  }),
  component: Observe,
});

const statusMeta: Record<ObsStatus, { label: string; cls: string }> = {
  inactive: { label: "Inactive", cls: "bg-muted text-muted-foreground" },
  observing: { label: "Observing", cls: "bg-live/10 text-live" },
  paused: { label: "Paused", cls: "bg-pending-soft text-pending" },
  stopped: { label: "Stopped", cls: "bg-observed-soft text-observed" },
};

const ROWS = [
  ["Direct", "4.1%", "5.6%", "5.9%", "Standard"],
  ["Partner referral", "6.0%", "11.8%", "14.2%", "Standard"],
  ["Paid search", "5.2%", "6.0%", "6.3%", "Lite"],
  ["Events", "3.8%", "4.4%", "4.9%", "Pro"],
  ["Content", "4.6%", "5.1%", "5.4%", "Lite"],
];

function Preview({ sourceId, focus, dim }: { sourceId: string; focus: number; dim: boolean }) {
  const src = SOURCES.find((s) => s.id === sourceId)!;
  return (
    <div className={cn("overflow-hidden rounded-md border border-border bg-paper transition-opacity", dim && "opacity-50")}>
      <div className="flex items-center gap-2 border-b border-border bg-muted px-3 py-1.5 text-xs text-muted-foreground">
        <AppWindow className="h-3.5 w-3.5" /> {src.label} — {src.app}
        <span className="ml-auto rounded-sm border border-border px-1.5 py-0.5 text-[10px] uppercase tracking-wider">Simulated preview</span>
      </div>
      {sourceId === "sheet" ? (
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              {["Channel", "30-day churn", "60-day churn", "90-day churn", "Top tier"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {ROWS.map((r, i) => (
              <tr key={r[0]} className={cn("border-b border-border/60 transition-colors", focus >= 3 && i === 1 && "bg-accent")}>
                {r.map((c, j) => <td key={j} className="px-3 py-2">{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="space-y-3 p-6">
          <div className="h-4 w-1/2 rounded bg-muted" /><div className="h-3 w-5/6 rounded bg-muted" /><div className="h-3 w-4/6 rounded bg-muted" /><div className="h-24 rounded bg-muted/70" />
        </div>
      )}
      {sourceId === "sheet" && focus >= 1 && (
        <div className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
          {focus >= 2 ? "Filter: acquired after Mar 1 · Sorted by channel" : "Sorted by channel"}
          {focus >= 5 && " · Comment: “Revisit in 6 weeks”"}
        </div>
      )}
    </div>
  );
}

function Observe() {
  const { state, actions } = useTandem();
  const navigate = useNavigate();
  const s = state.session;
  const [title, setTitle] = useState("Partner-referral churn: hold the price change");
  const active = state.questions.filter((q) => q.status === "active");
  const later = state.questions.filter((q) => q.status === "later");
  const running = s.status === "observing" || s.status === "paused";

  return (
    <>
      <PageHeader
        eyebrow="Observe"
        title="Work as you normally would."
        lede="Choose exactly what Tandem may see. It will only ask about moments that seem meaningful — and you decide whether, and when, to answer."
      />

      <div className="mb-8 flex items-center gap-4 rounded-lg border border-confirmed/30 bg-confirmed-soft px-5 py-3 text-sm text-confirmed">
        <ShieldCheck className="h-5 w-5 shrink-0" />
        <span className="flex-1">
          <strong>You're in control.</strong> Tandem observes only the window you select, never your whole desktop. This prototype does not access your screen or microphone — the preview is simulated.
        </span>
      </div>

      <div className="grid grid-cols-[1.6fr_1fr] gap-10">
        <div className="space-y-6">
          <Card className="p-5">
            <div className="mb-4 flex items-center gap-3">
              <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold", statusMeta[s.status].cls)}>
                <span className={cn("h-2 w-2 rounded-full bg-current", s.status === "observing" && "live-dot")} />
                {statusMeta[s.status].label}
              </span>
              {running && <span className="font-mono text-sm tabular-nums text-muted-foreground">{fmtTime(s.elapsed)}</span>}
              <button
                onClick={actions.toggleMic}
                disabled={!running}
                className={cn("ml-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs disabled:opacity-40", s.mic ? "border-live/40 text-live" : "border-border text-muted-foreground")}
              >
                {s.mic ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                {s.mic ? "Microphone on (simulated)" : "Microphone off"}
              </button>
            </div>

            {s.status === "inactive" && (
              <div>
                <div className="eyebrow mb-3">1 · Select one window or tab</div>
                <div className="grid grid-cols-3 gap-3">
                  {SOURCES.map((src) => (
                    <button key={src.id} onClick={() => actions.selectSource(src.id)}
                      className={cn("rounded-md border p-4 text-left transition-colors", s.sourceId === src.id ? "border-primary bg-secondary/60" : "border-border hover:bg-muted")}>
                      <AppWindow className="mb-3 h-5 w-5 text-muted-foreground" />
                      <div className="text-sm font-medium">{src.label}</div>
                      <div className="text-xs text-muted-foreground">{src.app}</div>
                    </button>
                  ))}
                </div>
                {s.sourceId && <div className="mt-5"><div className="eyebrow mb-3">2 · Check exactly what will be shared</div><Preview sourceId={s.sourceId} focus={0} dim={false} /></div>}
                <div className="mt-5 flex items-center gap-3">
                  <Button size="lg" disabled={!s.sourceId} onClick={() => { actions.start(); toast("Observation started — only the selected window"); }}>
                    <Play className="h-4 w-4" /> Start observing
                  </Button>
                  <span className="text-xs text-muted-foreground">You can pause or stop at any time.</span>
                </div>
              </div>
            )}

            {running && s.sourceId && (
              <>
                <Preview sourceId={s.sourceId} focus={s.revealed} dim={s.status === "paused"} />
                {s.status === "paused" && <p className="mt-3 flex items-center gap-2 text-sm text-pending"><Lock className="h-4 w-4" />Paused. Nothing is being observed.</p>}
                <div className="mt-4 flex gap-2">
                  {s.status === "observing" ? (
                    <Button variant="outline" onClick={actions.pause}><Pause className="h-4 w-4" />Pause</Button>
                  ) : (
                    <Button variant="outline" onClick={actions.resume}><Play className="h-4 w-4" />Resume</Button>
                  )}
                  <Button variant="outline" onClick={() => { actions.stop(); toast("Observation stopped"); }}><Square className="h-4 w-4" />Stop</Button>
                </div>
              </>
            )}

            {s.status === "stopped" && (
              <div>
                <p className="text-sm text-muted-foreground">Session ended after {fmtTime(s.elapsed)}. Review what was captured — nothing is saved until you choose to.</p>
                <div className="mt-5 space-y-4">
                  <label className="block">
                    <span className="text-sm font-semibold">Experience title</span>
                    <input value={title} onChange={(e) => setTitle(e.target.value)} className={cn(inputCls, "mt-2")} />
                  </label>
                  <div className="flex gap-2">
                    <Button disabled={!s.moments.length || !title.trim()} onClick={() => {
                      const id = actions.saveSessionAsExperience(title.trim());
                      toast.success("Saved to the shared library as Pending");
                      navigate({ to: "/experiences/$id", params: { id } });
                    }}>Save as experience</Button>
                    <Button variant="ghost" onClick={() => { actions.discardSession(); toast("Session discarded — nothing kept"); }}>Discard session</Button>
                  </div>
                  {!s.moments.length && <p className="text-xs text-muted-foreground">Answer at least one question to save an experience.</p>}
                </div>
              </div>
            )}
          </Card>

          <section>
            <SectionTitle aside={<span className="text-xs text-muted-foreground">{s.moments.length} captured</span>}>Captured moments</SectionTitle>
            {s.moments.length ? (
              <ol className="space-y-3">
                {s.moments.map((m, i) => (
                  <li key={m.id} className="grid grid-cols-[28px_1fr_auto] gap-3 rounded-md border border-border bg-paper p-4">
                    <span className="font-display text-lg text-muted-foreground">{i + 1}</span>
                    <div className="space-y-2 text-sm">
                      <div className="flex gap-2"><Prov kind="observed" /><span className="text-muted-foreground">{m.observed}</span></div>
                      <div className="text-xs italic text-muted-foreground">{m.prompt}</div>
                      <div className="flex gap-2"><Prov kind="confirmed" /><span>{m.answer}{m.confidence && <span className="text-muted-foreground"> · {m.confidence} confidence</span>}</span></div>
                    </div>
                    <button onClick={() => actions.removeMoment(m.id)} className="self-start text-muted-foreground hover:text-destructive" aria-label="Delete moment"><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ol>
            ) : (
              <Empty title="Nothing captured yet" body="When you answer a question, the moment and your explanation appear here for review." />
            )}
          </section>
        </div>

        <aside className="space-y-8">
          <section>
            <SectionTitle>Questions</SectionTitle>
            {active.length ? (
              <div className="space-y-3">{active.map((q) => <QuestionCard key={q.id} q={q} />)}</div>
            ) : (
              <p className="rounded-md bg-muted/60 p-4 text-sm text-muted-foreground">
                {running ? "Tandem is quiet for now. Questions appear only when a moment looks worth explaining." : "Questions will appear here during an observation session."}
              </p>
            )}
          </section>
          {later.length > 0 && (
            <section>
              <SectionTitle>Saved for later</SectionTitle>
              <div className="space-y-3">{later.map((q) => <QuestionCard key={q.id} q={q} />)}</div>
            </section>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">
            Questions in this prototype are pre-authored examples. Tandem never infers readiness from your mouse or typing — you choose when to answer.
          </p>
        </aside>
      </div>
    </>
  );
}
