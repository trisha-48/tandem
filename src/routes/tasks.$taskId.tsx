import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, FileText, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useTandem } from "@/lib/tandem/store";
import type { Analysis } from "@/lib/tandem/data";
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

function TaskWorkspace() {
  const { taskId } = Route.useParams();
  const { state, actions } = useTandem();
  const task = state.tasks.find((t) => t.id === taskId);
  const [a, setA] = useState<Analysis | null>(task?.analysis ?? null);
  useEffect(() => { if (task) setA(task.analysis); }, [task?.id, task?.savedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!task || !a) return <Empty title="Task not found" body="" />;
  const ready = a.interpretation.trim() && a.decision.trim();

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

        <div className="mt-10 space-y-6 border-t border-border pt-8">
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
        </div>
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
