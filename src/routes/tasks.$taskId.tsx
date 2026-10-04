import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, FileText, Lock, Scale } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, Card, Empty, Field, Prov, StatusBadge, inputCls } from "@/components/tandem/ui";
import type { Analysis, Experience, Precedent } from "@/lib/tandem/data";
import { useTandem } from "@/lib/tandem/store";

export const Route = createFileRoute("/tasks/$taskId")({
  head: () => ({
    meta: [
      { title: "Task workspace — Tandem" },
      { name: "description", content: "Develop your own analysis before considering relevant expert experience." },
      { property: "og:title", content: "Task workspace — Tandem" },
      { property: "og:description", content: "Your reasoning first, relevant experience second." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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

function ExperienceComparison({ experience, precedent, taskId }: { experience: Experience; precedent: Precedent; taskId: string }) {
  return (
    <Card className="p-6 animate-in fade-in">
      <div className="flex items-start justify-between gap-5">
        <div>
          <div className="eyebrow">Experience to consider</div>
          <h3 className="mt-2 font-display text-2xl leading-snug">{experience.title}</h3>
        </div>
        <StatusBadge status={experience.status} />
      </div>

      <div className="mt-5 rounded-md bg-secondary/60 p-4">
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-primary" />
          <p className="font-display text-lg">Does this reasoning apply here?</p>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">Treat Maya's decision as a precedent to test, not an answer to copy.</p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-x-8 gap-y-6 text-sm">
        <div>
          <div className="eyebrow mb-2">Maya's situation</div>
          <p className="leading-relaxed">{experience.situation}</p>
        </div>
        <div>
          <div className="eyebrow mb-2">What she decided</div>
          <p className="leading-relaxed">{experience.decision}</p>
        </div>
        <div>
          <div className="mb-2 flex items-center gap-2"><Prov kind="confirmed" label="Original reasoning" /></div>
          <ul className="space-y-2 leading-relaxed">{experience.reasoning.map((reason) => <li key={reason}>— {reason}</li>)}</ul>
        </div>
        <div>
          <div className="eyebrow mb-2">Alternatives she considered</div>
          <ul className="space-y-2 leading-relaxed">{experience.alternatives.map((alternative) => <li key={alternative}>— {alternative}</li>)}</ul>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2 border-y border-border py-3 text-sm">
        <span className="font-semibold">Confidence</span>
        <span className="text-muted-foreground">{experience.confidence ?? "Not recorded"}</span>
        {experience.uncertainty && <span className="ml-2 border-l border-border pl-3 text-muted-foreground">{experience.uncertainty}</span>}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
        <div>
          <div className="mb-2 text-xs font-semibold text-confirmed">What is comparable</div>
          <ul className="space-y-1.5">{precedent.similarities.map((item) => <li key={item}>— {item}</li>)}</ul>
        </div>
        <div>
          <div className="mb-2 text-xs font-semibold text-pending">What differs in your task</div>
          <ul className="space-y-1.5">{precedent.differences.map((item) => <li key={item}>— {item}</li>)}</ul>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-4 border-t border-border pt-5">
        <Link to="/reflections" search={{ task: taskId }} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Reflect on the comparison</Link>
        <Link to="/experiences/$id" params={{ id: experience.id }} className="text-sm font-medium text-primary hover:underline">Explore full experience →</Link>
      </div>
    </Card>
  );
}

function TaskWorkspace() {
  const { taskId } = Route.useParams();
  const { state, actions } = useTandem();
  const task = state.tasks.find((item) => item.id === taskId);
  const [analysis, setAnalysis] = useState<Analysis | null>(task?.analysis ?? null);

  useEffect(() => {
    if (task) setAnalysis(task.analysis);
  }, [task?.id, task?.savedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!task || !analysis) return <Empty title="Task not found" body="This task is no longer available." />;

  const ready = Boolean(analysis.interpretation.trim() && analysis.decision.trim());
  const relevantExperiences = task.precedents.flatMap((precedent) => {
    const experience = state.experiences.find((item) => item.id === precedent.experienceId);
    return experience && precedent.differences.length ? [{ experience, precedent }] : [];
  });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_340px] gap-12">
      <div>
        <Link to="/tasks" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />My Tasks</Link>
        <div className="eyebrow">{task.due.startsWith("Completed") ? task.due : `Due ${task.due}`}</div>
        <h1 className="mt-2 text-4xl font-normal">{task.title}</h1>
        <p className="mt-4 max-w-2xl text-[16px] leading-relaxed">{task.brief}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {task.materials.map((material) => <span key={material} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-paper px-3 py-1.5 text-xs"><FileText className="h-3.5 w-3.5 text-muted-foreground" />{material}</span>)}
        </div>

        <section className="mt-12 space-y-6">
          <div className="flex items-baseline justify-between border-b border-border pb-4">
            <div>
              <div className="eyebrow mb-2">Your thinking first</div>
              <h2 className="text-2xl font-normal">Record your analysis</h2>
            </div>
            {task.savedAt && <span className="text-xs text-muted-foreground">Last saved {task.savedAt}</span>}
          </div>
          {FIELDS.map((field) => (
            <Field key={field.key} label={field.label} hint={field.hint}>
              <textarea rows={3} className={inputCls} value={analysis[field.key]} onChange={(event) => setAnalysis({ ...analysis, [field.key]: event.target.value })} />
            </Field>
          ))}
          <div className="flex items-center gap-3">
            <Button size="lg" disabled={!ready} onClick={() => {
              actions.saveAnalysis(task.id, analysis);
              toast.success(task.savedAt ? "Analysis updated" : "Analysis saved — relevant experience is now available");
            }}>
              {task.savedAt ? "Update analysis" : "Save analysis"}
            </Button>
            {!ready && <span className="text-xs text-muted-foreground">Add at least an interpretation and a decision.</span>}
          </div>
        </section>

        {task.savedAt && (
          <section id="experience-to-consider" className="mt-14 scroll-mt-24">
            <div className="mb-5">
              <div className="eyebrow mb-2">Compare, don't copy</div>
              <h2 className="text-2xl font-normal">Relevant past experience</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">You have recorded your own position. Now test it against decisions made in situations that were similar, but not the same.</p>
            </div>
            {relevantExperiences.length ? (
              <div className="space-y-5">{relevantExperiences.map(({ experience, precedent }) => <ExperienceComparison key={experience.id} experience={experience} precedent={precedent} taskId={task.id} />)}</div>
            ) : (
              <Empty title="No differing precedent found" body="There is no closely related experience in the shared library yet." />
            )}
          </section>
        )}
      </div>

      <aside className="pt-14">
        <div className="sticky top-24">
          {!task.savedAt ? (
            <Card className="bg-muted/50 p-6">
              <Lock className="mb-3 h-5 w-5 text-muted-foreground" />
              <div className="eyebrow mb-2">Relevant experience</div>
              <p className="font-display text-lg leading-snug">Your view comes first.</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Save your interpretation and decision before seeing Maya's reasoning, so you can compare judgment rather than inherit an answer.</p>
            </Card>
          ) : (
            <Card className="p-6">
              <Prov kind="confirmed" label="Your analysis saved" />
              <p className="mt-3 font-display text-lg leading-snug">{relevantExperiences.length} experience{relevantExperiences.length === 1 ? "" : "s"} may challenge your approach.</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Differences are prompts for reflection, not corrections.</p>
              {relevantExperiences.length > 0 && <a href="#experience-to-consider" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">Review the comparison →</a>}
            </Card>
          )}
        </div>
      </aside>
    </div>
  );
}