import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Eye } from "lucide-react";
import { PEOPLE } from "@/lib/tandem/data";
import { useTandem } from "@/lib/tandem/store";
import { Card, Prov, SectionTitle, StatusBadge } from "@/components/tandem/ui";
import { QuestionCard } from "@/components/tandem/QuestionCard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview — Tandem" },
      { name: "description", content: "Your Tandem overview: sessions, experiences, tasks and reflections." },
      { property: "og:title", content: "Overview — Tandem" },
      { property: "og:description", content: "Experience, shared. Judgment, developed." },
    ],
  }),
  component: Overview,
});

function Greeting({ name, line }: { name: string; line: string }) {
  return (
    <div className="mb-12 border-b border-border pb-10">
      <div className="eyebrow mb-3">Sunday, October 4</div>
      <h1 className="text-5xl font-light leading-tight">Good morning, <em>{name.split(" ")[0]}</em>.</h1>
      <p className="mt-3 max-w-xl text-[15px] text-muted-foreground">{line}</p>
    </div>
  );
}

function Overview() {
  const { state } = useTandem();
  return state.role === "expert" ? <ExpertOverview /> : <JuniorOverview />;
}

function ExpertOverview() {
  const { state } = useTandem();
  const open = state.questions.filter((q) => q.status === "later" || q.status === "active");
  const pending = state.experiences.filter((e) => e.status === "Pending");
  const updates = state.experiences.filter((e) => e.followUp?.reported).slice(0, 3);

  return (
    <>
      <div className="flex items-start justify-between">
        <Greeting name={PEOPLE.expert.name} line={`${open.length} questions are waiting for you, and ${pending.length} experience${pending.length === 1 ? "" : "s"} still need${pending.length === 1 ? "s" : ""} an outcome before they become lessons.`} />
        <Link to="/observe" className="mt-8 inline-flex h-12 items-center gap-2.5 rounded-md bg-primary px-6 text-[15px] font-medium text-primary-foreground hover:bg-primary/90">
          <Eye className="h-4 w-4" /> Start observing
        </Link>
      </div>

      <div className="grid grid-cols-[1.5fr_1fr] gap-12">
        <div className="space-y-12">
          <section>
            <SectionTitle aside={<Link to="/experiences" className="text-sm text-primary hover:underline">All experiences</Link>}>Captured experiences</SectionTitle>
            <div className="divide-y divide-border border-y border-border">
              {state.experiences.slice(0, 4).map((e) => (
                <Link key={e.id} to="/experiences/$id" params={{ id: e.id }} className="group flex items-center gap-6 py-4">
                  <span className="w-20 shrink-0 text-xs text-muted-foreground">{e.createdAt.slice(5)}</span>
                  <span className="flex-1 font-display text-[17px] group-hover:text-primary">{e.title}</span>
                  <StatusBadge status={e.status} />
                </Link>
              ))}
            </div>
          </section>

          <section>
            <SectionTitle>Unanswered questions</SectionTitle>
            {open.length ? (
              <div className="grid grid-cols-2 gap-4">{open.slice(0, 2).map((q) => <QuestionCard key={q.id} q={q} />)}</div>
            ) : (
              <p className="text-sm text-muted-foreground">You're all caught up.</p>
            )}
          </section>
        </div>

        <aside className="space-y-10">
          <section>
            <SectionTitle>Recent sessions</SectionTitle>
            <ul className="space-y-3">
              {state.sessions.slice(0, 4).map((s) => (
                <li key={s.id} className="flex items-baseline justify-between gap-4 text-sm">
                  <span><span className="font-medium">{s.title}</span><span className="block text-xs text-muted-foreground">{s.app} · {s.duration} · {s.moments} moments</span></span>
                  <span className="text-xs text-muted-foreground">{s.date}</span>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <SectionTitle>Awaiting validation</SectionTitle>
            <div className="space-y-2">
              {pending.map((e) => (
                <Link key={e.id} to="/follow-ups" className="block rounded-md border border-border bg-paper p-3 text-sm hover:border-primary/40">
                  <div className="font-medium">{e.title}</div>
                  <div className="mt-1 text-xs text-muted-foreground">Check-in {e.followUp?.checkIn}</div>
                </Link>
              ))}
            </div>
          </section>
          <section>
            <SectionTitle>Follow-up updates</SectionTitle>
            {updates.map((e) => (
              <div key={e.id} className="mb-4 border-l-2 border-reviewed pl-3 text-sm">
                <div className="mb-1"><StatusBadge status={e.status} /></div>
                <p className="text-muted-foreground">{e.followUp?.reported}</p>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </>
  );
}

function JuniorOverview() {
  const { state } = useTandem();
  const active = state.tasks.filter((t) => !t.completed);
  const explored = Array.from(new Set(state.reflections.flatMap((r) => r.precedentIds)))
    .map((id) => state.experiences.find((e) => e.id === id))
    .filter(Boolean);
  const next = active.find((t) => !t.savedAt);

  return (
    <>
      <Greeting name={PEOPLE.junior.name} line="Your work is your own. Precedents are here to inform your thinking — not to replace it." />
      <div className="grid grid-cols-[1.5fr_1fr] gap-12">
        <div className="space-y-12">
          <section>
            <SectionTitle>Active tasks</SectionTitle>
            <div className="space-y-4">
              {active.map((t) => (
                <Link key={t.id} to="/tasks/$taskId" params={{ taskId: t.id }} className="group block">
                  <Card className="p-6 transition-colors group-hover:border-primary/40">
                    <div className="flex items-center justify-between">
                      <span className="eyebrow">Due {t.due}</span>
                      {t.savedAt ? <Prov kind="reviewed" label="Analysis recorded" /> : <Prov kind="pending" label="Not started" />}
                    </div>
                    <h3 className="mt-2 text-2xl font-normal group-hover:text-primary">{t.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{t.brief}</p>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
          <section>
            <SectionTitle aside={<Link to="/reflections" className="text-sm text-primary hover:underline">Journal</Link>}>Recent decisions & reflections</SectionTitle>
            {state.reflections.slice(0, 3).map((r) => (
              <div key={r.id} className="border-t border-border py-4">
                <div className="text-xs text-muted-foreground">{r.createdAt} · {state.tasks.find((t) => t.id === r.taskId)?.title}</div>
                <p className="mt-1 font-display text-[17px]">“{r.learned}”</p>
              </div>
            ))}
          </section>
        </div>
        <aside className="space-y-10">
          {next && (
            <section className="rounded-lg bg-secondary/60 p-6">
              <div className="eyebrow mb-2">Suggested next</div>
              <p className="font-display text-xl leading-snug">Record your own read on “{next.title}” before looking at any precedent.</p>
              <Link to="/tasks/$taskId" params={{ taskId: next.id }} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary">Begin analysis <ArrowRight className="h-4 w-4" /></Link>
            </section>
          )}
          <section>
            <SectionTitle>Recent learning sessions</SectionTitle>
            <ul className="space-y-2 text-sm">
              <li className="flex justify-between"><span>Pricing experiment readout</span><span className="text-muted-foreground">Sep 12</span></li>
              <li className="flex justify-between"><span>Explored forecasting caveats</span><span className="text-muted-foreground">Sep 10</span></li>
            </ul>
          </section>
          <section>
            <SectionTitle>Experiences explored</SectionTitle>
            {explored.map((e) => e && (
              <Link key={e.id} to="/experiences/$id" params={{ id: e.id }} className="block border-t border-border py-3 text-sm hover:text-primary">{e.title}</Link>
            ))}
          </section>
        </aside>
      </div>
    </>
  );
}
