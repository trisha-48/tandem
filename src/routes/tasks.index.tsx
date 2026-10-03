import { Link, createFileRoute } from "@tanstack/react-router";
import { useTandem } from "@/lib/tandem/store";
import { Card, PageHeader, Prov, SectionTitle } from "@/components/tandem/ui";

export const Route = createFileRoute("/tasks/")({
  head: () => ({
    meta: [
      { title: "My Tasks — Tandem" },
      { name: "description", content: "Case-based tasks you investigate independently." },
      { property: "og:title", content: "My Tasks — Tandem" },
      { property: "og:description", content: "Investigate a case and record your own reasoning first." },
    ],
  }),
  component: Tasks,
});

function Tasks() {
  const { state } = useTandem();
  const groups = [
    { label: "Active", items: state.tasks.filter((t) => !t.completed) },
    { label: "Completed", items: state.tasks.filter((t) => t.completed) },
  ];
  return (
    <>
      <PageHeader eyebrow="My Tasks" title="Your cases, your reasoning." lede="Start with what you see. Precedents become available after you've recorded your own analysis." />
      {groups.map((g) => (
        <section key={g.label} className="mb-12">
          <SectionTitle>{g.label}</SectionTitle>
          <div className="grid grid-cols-2 gap-5">
            {g.items.map((t) => (
              <Link key={t.id} to="/tasks/$taskId" params={{ taskId: t.id }} className="group">
                <Card className="h-full p-6 group-hover:border-primary/40">
                  <div className="flex items-center justify-between">
                    <span className="eyebrow">{t.due.startsWith("Completed") ? t.due : `Due ${t.due}`}</span>
                    {t.completed ? <Prov kind="refined" label="Reflected" /> : t.savedAt ? <Prov kind="reviewed" label="Analysis recorded" /> : <Prov kind="pending" label="Not started" />}
                  </div>
                  <h3 className="mt-3 text-2xl font-normal group-hover:text-primary">{t.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.brief}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
