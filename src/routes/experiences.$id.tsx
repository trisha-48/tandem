import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Lock, Pencil, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useTandem } from "@/lib/tandem/store";
import type { Confidence, Experience, Status } from "@/lib/tandem/data";
import { Button, Card, Empty, Prov, StatusBadge, inputCls, type ProvKind } from "@/components/tandem/ui";

export const Route = createFileRoute("/experiences/$id")({
  head: () => ({
    meta: [
      { title: "Experience — Tandem" },
      { name: "description", content: "A captured professional experience with its context, reasoning and provenance." },
      { property: "og:title", content: "Experience — Tandem" },
      { property: "og:description", content: "Context and reasoning behind a professional decision." },
    ],
  }),
  component: ExperienceDetail,
});

function Block({ title, kind, children }: { title: string; kind?: ProvKind; children: ReactNode }) {
  return (
    <section className="border-t border-border py-6">
      <div className="mb-3 flex items-center gap-3">
        <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{title}</h3>
        {kind && <Prov kind={kind} />}
      </div>
      {children}
    </section>
  );
}

const List = ({ items }: { items: string[] }) =>
  items.length ? (
    <ul className="space-y-2 text-[15px] leading-relaxed">{items.map((x, i) => <li key={i} className="flex gap-3"><span className="mt-2.5 h-1 w-3 shrink-0 bg-border" />{x}</li>)}</ul>
  ) : (
    <p className="text-sm italic text-muted-foreground">Not recorded.</p>
  );

function ExperienceDetail() {
  const { id } = Route.useParams();
  const { state, actions } = useTandem();
  const navigate = useNavigate();
  const e = state.experiences.find((x) => x.id === id);
  const [editing, setEditing] = useState(false);

  if (!e) return <Empty title="Experience not found" body="It may have been deleted." action={<Link to="/" className="text-primary">Back to overview</Link>} />;

  const isExpert = state.role === "expert";
  const task = state.tasks.find((t) => t.precedents.some((p) => p.experienceId === e.id) && !t.completed) ?? state.tasks.find((t) => t.precedents.some((p) => p.experienceId === e.id));
  const prec = task?.precedents.find((p) => p.experienceId === e.id);
  const locked = !isExpert && task && !task.savedAt;
  const related = e.related.map((r) => state.experiences.find((x) => x.id === r)).filter(Boolean) as Experience[];

  return (
    <div className="grid grid-cols-[1fr_300px] gap-14">
      <article>
        <Link to={isExpert ? "/experiences" : "/explore"} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back to library</Link>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="eyebrow">{e.domain}</span><span>·</span><span>Captured by {e.author}</span><span>·</span><span>{e.createdAt}</span>
          <StatusBadge status={e.status} />
        </div>
        <h1 className="mt-3 text-4xl font-normal leading-tight">{e.title}</h1>

        {isExpert && (
          <div className="mt-5 flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(!editing)}><Pencil className="h-3.5 w-3.5" />{editing ? "Close editor" : "Review & edit"}</Button>
            <Button variant="danger" size="sm" onClick={() => { if (confirm("Delete this experience permanently?")) { actions.deleteExperience(e.id); toast("Experience deleted"); navigate({ to: "/experiences" }); } }}>
              <Trash2 className="h-3.5 w-3.5" />Delete
            </Button>
          </div>
        )}

        {editing && <Editor e={e} onDone={() => setEditing(false)} />}

        <Block title="Situation"><p className="text-[17px] leading-relaxed">{e.situation}</p><p className="mt-2 text-sm text-muted-foreground">{e.context}</p></Block>

        {locked ? (
          <Card className="my-6 flex items-start gap-4 bg-muted/50 p-6">
            <Lock className="mt-1 h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-display text-lg">Form your own view first.</p>
              <p className="mt-1 text-sm text-muted-foreground">Maya's decision and reasoning are hidden until you've recorded your analysis for “{task!.title}”. Your first read is valuable precisely because it's yours.</p>
              <Link to="/tasks/$taskId" params={{ taskId: task!.id }} className="mt-3 inline-block text-sm font-medium text-primary">Go to the task →</Link>
            </div>
          </Card>
        ) : (
          <>
            <Block title="Decision" kind="confirmed"><p className="font-display text-xl leading-snug">{e.decision || "—"}</p></Block>
            <Block title="What was observed" kind="observed"><List items={e.observed} /></Block>
            <Block title="Reasoning" kind="confirmed"><List items={e.reasoning} /></Block>
            {e.inferences.length > 0 && (
              <Block title="Possible interpretations" kind="inference">
                <ul className="space-y-2">
                  {e.inferences.map((x, i) => (
                    <li key={i} className="flex items-start gap-3 rounded-md border border-dashed border-inference/50 bg-inference-soft/50 p-3 text-sm">
                      <span className="flex-1 italic">{x}</span>
                      {isExpert && (
                        <span className="flex shrink-0 gap-1">
                          <Button size="sm" variant="outline" onClick={() => { actions.updateExperience(e.id, { inferences: e.inferences.filter((_, j) => j !== i), reasoning: [...e.reasoning, x.replace(/^Pre-authored example inference: /, "").replace(/ Not yet confirmed\.$/, "")] }); toast.success("Confirmed — moved to expert reasoning"); }}><Check className="h-3.5 w-3.5" />Confirm</Button>
                          <Button size="sm" variant="ghost" onClick={() => { actions.updateExperience(e.id, { inferences: e.inferences.filter((_, j) => j !== i) }); toast("Inference rejected"); }}>Reject</Button>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">Inferences are not facts. In this prototype they are pre-authored examples.</p>
              </Block>
            )}
            <div className="grid grid-cols-2 gap-x-10">
              <Block title="Evidence considered"><List items={e.evidence} /></Block>
              <Block title="Alternatives considered"><List items={e.alternatives} /></Block>
              <Block title="Constraints & assumptions"><List items={e.constraints} /></Block>
              <Block title="Uncertainty"><p className="text-[15px] leading-relaxed">{e.uncertainty}</p>{e.confidence && <p className="mt-2 text-sm text-muted-foreground">Stated confidence: <strong className="text-foreground">{e.confidence}</strong></p>}</Block>
            </div>
            <Block title="Outcome" kind={e.status.toLowerCase() as ProvKind}>
              <p className="text-[15px]">{e.outcome}</p>
              {e.followUp?.refinedLesson && <p className="mt-3 border-l-2 border-refined pl-4 font-display text-lg italic">{e.followUp.refinedLesson}</p>}
              {e.status === "Pending" && <p className="mt-2 text-xs text-muted-foreground">A decision was made, but its outcome isn't known. Treat this as a hypothesis, not a proven lesson.</p>}
            </Block>
          </>
        )}
      </article>

      <aside className="space-y-8 pt-14">
        {!isExpert && prec && !locked && (
          <Card className="p-5">
            <div className="eyebrow mb-3">Against your task</div>
            <p className="mb-4 text-sm font-medium">{task!.title}</p>
            <div className="mb-1 text-xs font-semibold text-confirmed">Similar</div>
            <ul className="mb-4 space-y-1.5 text-sm">{prec.similarities.map((x) => <li key={x}>— {x}</li>)}</ul>
            <div className="mb-1 text-xs font-semibold text-pending">Different</div>
            <ul className="space-y-1.5 text-sm">{prec.differences.map((x) => <li key={x}>— {x}</li>)}</ul>
            <p className="mt-4 rounded-md bg-muted p-3 text-xs leading-relaxed text-muted-foreground">A similar situation doesn't require the same decision. Which of these differences might change the answer?</p>
            <Link to="/reflections" search={{ task: task!.id }} className="mt-4 inline-block text-sm font-medium text-primary">Reflect on this precedent →</Link>
          </Card>
        )}
        <div>
          <div className="eyebrow mb-3">Provenance key</div>
          <div className="flex flex-wrap gap-1.5">{(["observed", "confirmed", "inference", "pending", "reviewed", "refined"] as const).map((k) => <Prov key={k} kind={k} />)}</div>
        </div>
        {related.length > 0 && (
          <div>
            <div className="eyebrow mb-3">Related experiences</div>
            {related.map((r) => <Link key={r.id} to="/experiences/$id" params={{ id: r.id }} className="block border-t border-border py-3 font-display text-[15px] hover:text-primary">{r.title}</Link>)}
          </div>
        )}
      </aside>
    </div>
  );
}

function Editor({ e, onDone }: { e: Experience; onDone: () => void }) {
  const { actions } = useTandem();
  const [f, setF] = useState({
    decision: e.decision,
    reasoning: e.reasoning.join("\n"),
    uncertainty: e.uncertainty,
    outcome: e.outcome,
    confidence: e.confidence ?? "",
    status: e.status,
  });
  return (
    <Card className="mt-6 space-y-4 bg-paper p-6">
      <div className="eyebrow">Review & edit</div>
      <label className="block text-sm font-semibold">Decision<textarea rows={2} className={inputCls + " mt-2"} value={f.decision} onChange={(x) => setF({ ...f, decision: x.target.value })} /></label>
      <label className="block text-sm font-semibold">Reasoning <span className="font-normal text-muted-foreground">(one point per line)</span><textarea rows={4} className={inputCls + " mt-2"} value={f.reasoning} onChange={(x) => setF({ ...f, reasoning: x.target.value })} /></label>
      <label className="block text-sm font-semibold">Uncertainty<textarea rows={2} className={inputCls + " mt-2"} value={f.uncertainty} onChange={(x) => setF({ ...f, uncertainty: x.target.value })} /></label>
      <label className="block text-sm font-semibold">Outcome<input className={inputCls + " mt-2"} value={f.outcome} onChange={(x) => setF({ ...f, outcome: x.target.value })} /></label>
      <div className="grid grid-cols-2 gap-4">
        <label className="block text-sm font-semibold">Confidence
          <select className={inputCls + " mt-2"} value={f.confidence} onChange={(x) => setF({ ...f, confidence: x.target.value })}>
            <option value="">Not stated</option><option>Low</option><option>Moderate</option><option>High</option>
          </select>
        </label>
        <label className="block text-sm font-semibold">Validation status
          <select className={inputCls + " mt-2"} value={f.status} onChange={(x) => setF({ ...f, status: x.target.value as Status })}>
            <option>Pending</option><option>Reviewed</option><option>Refined</option>
          </select>
        </label>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => {
          actions.updateExperience(e.id, { ...f, reasoning: f.reasoning.split("\n").map((s) => s.trim()).filter(Boolean), confidence: (f.confidence || null) as Confidence });
          toast.success("Experience updated in the shared library");
          onDone();
        }}>Save changes</Button>
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </Card>
  );
}
