import { Link, createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";
import { useTandem } from "@/lib/tandem/store";
import type { Experience, Status } from "@/lib/tandem/data";
import { cn } from "@/lib/utils";
import { Card, Empty, PageHeader, SectionTitle, StatusBadge, inputCls } from "@/components/tandem/ui";
import { WorkMap } from "@/components/tandem/WorkMap";

export const Route = createFileRoute("/experiences/")({
  head: () => ({
    meta: [
      { title: "Experiences — Tandem" },
      { name: "description", content: "A searchable library of captured professional experiences." },
      { property: "og:title", content: "Experiences — Tandem" },
      { property: "og:description", content: "Situations, decisions and the reasoning behind them." },
    ],
  }),
  component: ExperiencesPage,
});

export function useFiltered() {
  const { state } = useTandem();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<Status | "All">("All");
  const list = state.experiences.filter((e) => {
    const hay = (e.title + e.situation + e.decision + e.concepts.join(" ") + e.domain).toLowerCase();
    return (status === "All" || e.status === status) && hay.includes(q.toLowerCase());
  });
  return { q, setQ, status, setStatus, list, all: state.experiences };
}

export function FilterBar({ q, setQ, status, setStatus }: ReturnType<typeof useFiltered>) {
  return (
    <div className="mb-6 flex items-center gap-3">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search situations, decisions, concepts…" className={cn(inputCls, "pl-9")} />
      </div>
      {(["All", "Pending", "Reviewed", "Refined"] as const).map((s) => (
        <button key={s} onClick={() => setStatus(s)} className={cn("rounded-full border px-3 py-1.5 text-sm", status === s ? "border-primary bg-secondary text-secondary-foreground" : "border-border text-muted-foreground hover:bg-muted")}>
          {s}
        </button>
      ))}
    </div>
  );
}

export function ExperienceRow({ e }: { e: Experience }) {
  return (
    <Link to="/experiences/$id" params={{ id: e.id }} className="group block">
      <Card className="p-5 transition-colors group-hover:border-primary/40">
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="eyebrow">{e.domain}</span><span>·</span><span>{e.author}</span><span>·</span><span>{e.createdAt}</span>
          <span className="ml-auto"><StatusBadge status={e.status} /></span>
        </div>
        <h3 className="mt-2 text-xl font-normal group-hover:text-primary">{e.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{e.situation}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {e.concepts.map((c) => <span key={c} className="rounded-sm bg-muted px-2 py-0.5 text-xs italic text-muted-foreground">{c}</span>)}
        </div>
      </Card>
    </Link>
  );
}

function ExperiencesPage() {
  const f = useFiltered();
  return (
    <>
      <PageHeader eyebrow="Experiences" title="The library of reasoning." lede="Each experience is a contextual precedent — what was seen, what was decided, and why. Not a rule." />
      <FilterBar {...f} />
      <div className="grid grid-cols-[1fr_1fr] gap-10">
        <div className="space-y-4">
          {f.list.length ? f.list.map((e) => <ExperienceRow key={e.id} e={e} />) : <Empty title="No matching experiences" body="Try a different search term or status." />}
        </div>
        <aside>
          <div className="sticky top-24">
            <SectionTitle aside={<span className="text-xs text-muted-foreground">Hover to trace · click to open</span>}>Work Map</SectionTitle>
            <Card className="p-4"><WorkMap experiences={f.all} /></Card>
            <p className="mt-3 text-xs text-muted-foreground">Experiences on the left connect to recurring concepts on the right. Shared concepts suggest related judgment, not identical answers.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
