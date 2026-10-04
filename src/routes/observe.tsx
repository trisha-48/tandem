import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, CalendarClock, Library } from "lucide-react";
import { QuestionCard } from "@/components/tandem/QuestionCard";
import { Card, Empty, PageHeader, Prov, SectionTitle, StatusBadge } from "@/components/tandem/ui";
import { useTandem } from "@/lib/tandem/store";

export const Route = createFileRoute("/observe")({
  head: () => ({
    meta: [
      { title: "Expert workspace — Tandem" },
      { name: "description", content: "Answer open questions, review captured experience, and revisit scheduled follow-ups." },
      { property: "og:title", content: "Expert workspace — Tandem" },
      { property: "og:description", content: "Shape captured experience into practical judgment others can learn from." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExpertWorkspace,
});

function ExpertWorkspace() {
  const { state } = useTandem();
  const openQuestions = state.questions.filter((question) => question.status === "active" || question.status === "later");
  const followUps = state.experiences
    .filter((experience) => experience.followUp)
    .sort((a, b) => (a.followUp?.checkIn ?? "").localeCompare(b.followUp?.checkIn ?? ""));

  return (
    <>
      <PageHeader
        eyebrow="Expert workspace"
        title="Shape what your experience can teach."
        lede="Answer the moments that still need your judgment, refine what was captured, and return to decisions when their outcomes are known."
      />

      <div className="grid grid-cols-[minmax(0,1fr)_340px] gap-12">
        <div className="space-y-12">
          <section>
            <SectionTitle aside={<span className="text-xs text-muted-foreground">{openQuestions.length} awaiting you</span>}>Questions for you</SectionTitle>
            {openQuestions.length ? (
              <div className="space-y-4">
                {openQuestions.map((question) => (
                  <div key={question.id}>
                    {question.status === "later" && <div className="mb-2"><Prov kind="pending" label="Saved for later" /></div>}
                    <QuestionCard q={question} />
                  </div>
                ))}
              </div>
            ) : (
              <Empty title="You're all caught up" body="New questions captured by the desktop widget will appear here when they need your perspective." />
            )}
          </section>

          <section>
            <SectionTitle aside={<span className="text-xs text-muted-foreground">{state.experiences.length} entries</span>}>Second brain</SectionTitle>
            {state.experiences.length ? (
              <div className="divide-y divide-border border-y border-border">
                {state.experiences.map((experience) => (
                  <Link
                    key={experience.id}
                    to="/experiences/$id"
                    params={{ id: experience.id }}
                    className="group grid grid-cols-[minmax(0,1fr)_auto] gap-6 py-5"
                  >
                    <div>
                      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>{experience.domain}</span>
                        <span aria-hidden="true">·</span>
                        <span>{experience.createdAt}</span>
                      </div>
                      <h3 className="font-display text-xl leading-snug transition-colors group-hover:text-primary">{experience.title}</h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{experience.decision}</p>
                    </div>
                    <div className="flex items-center gap-3 self-center">
                      <StatusBadge status={experience.status} />
                      <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <Empty title="No experiences yet" body="Entries captured by the desktop widget will collect here for review and refinement." />
            )}
          </section>
        </div>

        <aside>
          <div className="sticky top-24">
            <SectionTitle>Scheduled follow-ups</SectionTitle>
            {followUps.length ? (
              <div className="space-y-3">
                {followUps.map((experience) => {
                  const followUp = experience.followUp;
                  if (!followUp) return null;
                  return (
                    <Card key={experience.id} className="p-5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <CalendarClock className="h-3.5 w-3.5" />
                          {followUp.checkIn}
                        </span>
                        <StatusBadge status={experience.status} />
                      </div>
                      <Link to="/experiences/$id" params={{ id: experience.id }} className="mt-3 block font-display text-lg leading-snug hover:text-primary">
                        {experience.title}
                      </Link>
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{followUp.expected}</p>
                      <div className="mt-4"><Prov kind={followUp.reported ? "reviewed" : "pending"} label={followUp.reported ? "Outcome recorded" : "Awaiting outcome"} /></div>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Empty title="No follow-ups scheduled" body="Decisions with a future check-in will appear here." />
            )}
          </div>
        </aside>
      </div>

      <div className="mt-12 flex items-center gap-2 border-t border-border pt-5 text-xs text-muted-foreground">
        <Library className="h-4 w-4" />
        Capture stays in the desktop widget. This workspace is for reviewing and refining what was learned.
      </div>
    </>
  );
}