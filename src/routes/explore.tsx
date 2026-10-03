import { createFileRoute } from "@tanstack/react-router";
import { useTandem } from "@/lib/tandem/store";
import { Empty, PageHeader } from "@/components/tandem/ui";
import { ExperienceRow, FilterBar, useFiltered } from "./experiences.index";

export const Route = createFileRoute("/explore")({
  head: () => ({
    meta: [
      { title: "Explore Experiences — Tandem" },
      { name: "description", content: "Explore expert precedents relevant to your work — and decide whether they apply." },
      { property: "og:title", content: "Explore Experiences — Tandem" },
      { property: "og:description", content: "Precedents inform judgment; they don't replace it." },
    ],
  }),
  component: Explore,
});

function Explore() {
  const { state } = useTandem();
  const f = useFiltered();
  const relevantIds = new Set(state.tasks.filter((t) => !t.completed).flatMap((t) => t.precedents.map((p) => p.experienceId)));
  const relevant = f.list.filter((e) => relevantIds.has(e.id));
  const others = f.list.filter((e) => !relevantIds.has(e.id));

  return (
    <>
      <PageHeader eyebrow="Explore Experiences" title="Learn from how others reasoned." lede="A similar situation doesn't necessarily call for the same decision. Ask what would have to be true for a precedent to apply to you." />
      <FilterBar {...f} />
      <div className="grid grid-cols-2 gap-10">
        <section>
          <h2 className="mb-1 text-xl font-normal">Related to your active tasks</h2>
          <p className="mb-4 text-sm text-muted-foreground">Decisions stay hidden until you've recorded your own analysis.</p>
          <div className="space-y-4">{relevant.length ? relevant.map((e) => <ExperienceRow key={e.id} e={e} />) : <Empty title="None found" body="Try clearing your search." />}</div>
        </section>
        <section>
          <h2 className="mb-1 text-xl font-normal">More from the library</h2>
          <p className="mb-4 text-sm text-muted-foreground">Broader experiences shared by experts.</p>
          <div className="space-y-4">{others.map((e) => <ExperienceRow key={e.id} e={e} />)}</div>
        </section>
      </div>
    </>
  );
}
