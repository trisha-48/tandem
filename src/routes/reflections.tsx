import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useTandem } from "@/lib/tandem/store";
import type { Reflection } from "@/lib/tandem/data";
import { cn } from "@/lib/utils";
import { Button, Card, Field, PageHeader, Prov, SectionTitle, inputCls } from "@/components/tandem/ui";

export const Route = createFileRoute("/reflections")({
  validateSearch: (s: Record<string, unknown>): { task?: string | undefined } => ({ task: typeof s["task"] === "string" ? s["task"] : undefined }),
  head: () => ({
    meta: [
      { title: "My Reflections — Tandem" },
      { name: "description", content: "A personal learning journal for decisions, precedents and growth." },
      { property: "og:title", content: "My Reflections — Tandem" },
      { property: "og:description", content: "Where you agreed, disagreed, and what you learned." },
    ],
  }),
  component: Reflections,
});

function Reflections() {
  const { task } = Route.useSearch();
  const { state } = useTandem();
  const [composing, setComposing] = useState(!!task);
  return (
    <>
      <PageHeader eyebrow="My Reflections" title="A journal of your judgment." lede="Not a grade. A record of how your thinking develops — including where you chose differently, and why."
        action={!composing && <Button onClick={() => setComposing(true)}>New reflection</Button>} />
      {composing && <Composer initialTask={task} onDone={() => setComposing(false)} />}
      <SectionTitle>Entries</SectionTitle>
      <div className="space-y-6">
        {state.reflections.map((r) => <Entry key={r.id} r={r} />)}
      </div>
    </>
  );
}

function Entry({ r }: { r: Reflection }) {
  const { state } = useTandem();
  const t = state.tasks.find((x) => x.id === r.taskId);
  return (
    <Card className="grid grid-cols-[180px_1fr] gap-8 p-7">
      <div>
        <div className="text-xs text-muted-foreground">{r.createdAt}</div>
        <div className="mt-2 font-display text-lg leading-snug">{t?.title}</div>
        <div className="mt-3"><Prov kind={r.stance === "Agreed" ? "confirmed" : r.stance === "Disagreed" ? "pending" : "reviewed"} label={`${r.stance} with precedent`} /></div>
      </div>
      <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm">
        <div><div className="eyebrow mb-1">My decision</div>{r.original}</div>
        <div><div className="eyebrow mb-1">Precedents considered</div>{r.precedentIds.map((id) => state.experiences.find((e) => e.id === id)?.title).filter(Boolean).join("; ") || "—"}</div>
        <div><div className="eyebrow mb-1">Where I agreed / disagreed</div>{r.agreement}</div>
        <div><div className="eyebrow mb-1">What was different</div>{r.differences}</div>
        <div className="col-span-2 border-t border-border pt-4"><div className="eyebrow mb-1">What I learned</div><p className="font-display text-lg">{r.learned}</p></div>
        <div className="col-span-2"><div className="eyebrow mb-1">Next time</div>{r.nextTime}</div>
      </div>
    </Card>
  );
}

function Composer({ initialTask, onDone }: { initialTask?: string | undefined; onDone: () => void }) {
  const { state, actions } = useTandem();
  const tasks = state.tasks.filter((t) => t.savedAt);
  const [taskId, setTaskId] = useState(initialTask && tasks.some((t) => t.id === initialTask) ? initialTask : tasks[0]?.id ?? "");
  const task = state.tasks.find((t) => t.id === taskId);
  const [f, setF] = useState({ stance: "Partly agreed" as Reflection["stance"], agreement: "", differences: "", learned: "", nextTime: "" });
  const [prec, setPrec] = useState<string[]>(task?.precedents.map((p) => p.experienceId) ?? []);

  if (!tasks.length) return <Card className="mb-10 p-6 text-sm text-muted-foreground">Save an analysis on a task first — reflections build on your own decision.</Card>;

  return (
    <Card className="mb-12 space-y-5 bg-paper p-8">
      <h2 className="text-2xl font-normal">New reflection</h2>
      <Field label="Task">
        <select className={inputCls} value={taskId} onChange={(e) => { setTaskId(e.target.value); setPrec(state.tasks.find((t) => t.id === e.target.value)?.precedents.map((p) => p.experienceId) ?? []); }}>
          {tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
      </Field>
      {task && (
        <div className="rounded-md bg-muted/60 p-4 text-sm"><div className="eyebrow mb-1">Your original decision</div>{task.analysis.decision}</div>
      )}
      <Field label="Precedents considered">
        <div className="flex flex-wrap gap-2">
          {task?.precedents.map((p) => {
            const e = state.experiences.find((x) => x.id === p.experienceId);
            const on = prec.includes(p.experienceId);
            return e && (
              <button key={p.experienceId} type="button" onClick={() => setPrec(on ? prec.filter((x) => x !== p.experienceId) : [...prec, p.experienceId])}
                className={cn("rounded-md border px-3 py-1.5 text-left text-xs", on ? "border-primary bg-secondary" : "border-border")}>{e.title}</button>
            );
          })}
        </div>
      </Field>
      <Field label="Overall, did the precedent apply?">
        <div className="flex gap-2">
          {(["Agreed", "Partly agreed", "Disagreed"] as const).map((s) => (
            <button key={s} type="button" onClick={() => setF({ ...f, stance: s })} className={cn("rounded-full border px-3 py-1.5 text-sm", f.stance === s ? "border-primary bg-secondary" : "border-border")}>{s}</button>
          ))}
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-5">
        <Field label="Where did you agree or disagree?"><textarea rows={3} className={inputCls} value={f.agreement} onChange={(e) => setF({ ...f, agreement: e.target.value })} /></Field>
        <Field label="What was different about your situation?"><textarea rows={3} className={inputCls} value={f.differences} onChange={(e) => setF({ ...f, differences: e.target.value })} /></Field>
        <Field label="What did you learn?"><textarea rows={3} className={inputCls} value={f.learned} onChange={(e) => setF({ ...f, learned: e.target.value })} /></Field>
        <Field label="What would you do differently next time?"><textarea rows={3} className={inputCls} value={f.nextTime} onChange={(e) => setF({ ...f, nextTime: e.target.value })} /></Field>
      </div>
      <div className="flex gap-2">
        <Button disabled={!f.learned.trim() || !task} onClick={() => {
          actions.addReflection({ taskId, original: task!.analysis.decision, precedentIds: prec, ...f });
          toast.success("Reflection saved to your journal");
          onDone();
        }}>Save reflection</Button>
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </Card>
  );
}
