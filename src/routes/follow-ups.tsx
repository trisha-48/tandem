import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useTandem } from "@/lib/tandem/store";
import type { Experience, Status } from "@/lib/tandem/data";
import { cn } from "@/lib/utils";
import { Button, Card, PageHeader, Prov, StatusBadge, inputCls } from "@/components/tandem/ui";

export const Route = createFileRoute("/follow-ups")({
  head: () => ({
    meta: [
      { title: "Follow-ups — Tandem" },
      { name: "description", content: "Track decisions whose outcomes aren't yet known, and refine lessons over time." },
      { property: "og:title", content: "Follow-ups — Tandem" },
      { property: "og:description", content: "A decision isn't a lesson until its outcome is known." },
    ],
  }),
  component: FollowUps,
});

function FollowUps() {
  const { state } = useTandem();
  const [tab, setTab] = useState<Status>("Pending");
  const list = state.experiences.filter((e) => e.followUp && e.status === tab);
  return (
    <>
      <PageHeader eyebrow="Follow-ups" title="A decision is not yet a lesson." lede="Revisit outcomes, reflect on what actually happened, and refine what others should take from it." />
      <div className="mb-8 flex gap-1 border-b border-border">
        {(["Pending", "Reviewed", "Refined"] as Status[]).map((s) => {
          const n = state.experiences.filter((e) => e.followUp && e.status === s).length;
          return (
            <button key={s} onClick={() => setTab(s)} className={cn("-mb-px border-b-2 px-4 py-2.5 text-sm", tab === s ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {s} <span className="ml-1 text-xs text-muted-foreground">{n}</span>
            </button>
          );
        })}
      </div>
      <div className="space-y-6">
        {list.length ? list.map((e) => <FollowUpCard key={e.id} e={e} />) : <p className="text-sm text-muted-foreground">Nothing here.</p>}
      </div>
    </>
  );
}

function FollowUpCard({ e }: { e: Experience }) {
  const { actions } = useTandem();
  const fu = e.followUp!;
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ reported: fu.reported ?? "", reflection: fu.reflection ?? "", refinedLesson: fu.refinedLesson ?? "" });

  const save = (status: Status) => {
    actions.updateExperience(e.id, {
      status,
      outcome: f.reported || e.outcome,
      followUp: { ...fu, ...f },
    });
    toast.success(`Marked as ${status}`);
    setOpen(false);
  };

  return (
    <Card className="grid grid-cols-[1fr_1.1fr] gap-10 p-7">
      <div>
        <div className="flex items-center gap-3"><StatusBadge status={e.status} /><span className="text-xs text-muted-foreground">Check-in {fu.checkIn}</span></div>
        <Link to="/experiences/$id" params={{ id: e.id }} className="mt-3 block font-display text-2xl leading-snug hover:text-primary">{e.title}</Link>
        <p className="mt-3 text-sm"><span className="text-muted-foreground">Decision · </span>{e.decision}</p>
        <dl className="mt-5 space-y-3 text-sm">
          <div><dt className="eyebrow">Expected outcome</dt><dd className="mt-1">{fu.expected}</dd></div>
          <div><dt className="eyebrow">Conditions</dt><dd className="mt-1">{fu.conditions}</dd></div>
        </dl>
      </div>
      <div className="border-l border-border pl-10">
        {open ? (
          <div className="space-y-4">
            <label className="block text-sm font-semibold">Reported outcome<textarea rows={2} className={inputCls + " mt-2"} value={f.reported} onChange={(x) => setF({ ...f, reported: x.target.value })} placeholder="What actually happened?" /></label>
            <label className="block text-sm font-semibold">Your reflection<textarea rows={2} className={inputCls + " mt-2"} value={f.reflection} onChange={(x) => setF({ ...f, reflection: x.target.value })} placeholder="Did your reasoning hold? What surprised you?" /></label>
            <label className="block text-sm font-semibold">Refined lesson <span className="font-normal text-muted-foreground">(optional)</span><textarea rows={2} className={inputCls + " mt-2"} value={f.refinedLesson} onChange={(x) => setF({ ...f, refinedLesson: x.target.value })} placeholder="What should others take from this — and when wouldn't it apply?" /></label>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => save("Pending")}>Keep pending</Button>
              <Button size="sm" variant="secondary" disabled={!f.reported.trim()} onClick={() => save("Reviewed")}>Mark reviewed</Button>
              <Button size="sm" disabled={!f.refinedLesson.trim()} onClick={() => save("Refined")}>Mark refined</Button>
              <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            {fu.reported ? <div><Prov kind="reviewed" label="Reported outcome" /><p className="mt-2">{fu.reported}</p></div> : <p className="text-muted-foreground">No outcome reported yet.</p>}
            {fu.reflection && <div><Prov kind="confirmed" label="Expert reflection" /><p className="mt-2 italic">{fu.reflection}</p></div>}
            {fu.refinedLesson && <div><Prov kind="refined" label="Refined lesson" /><p className="mt-2 font-display text-lg">{fu.refinedLesson}</p></div>}
            <Button size="sm" variant="outline" onClick={() => setOpen(true)}>{fu.reported ? "Update follow-up" : "Record outcome"}</Button>
          </div>
        )}
      </div>
    </Card>
  );
}
