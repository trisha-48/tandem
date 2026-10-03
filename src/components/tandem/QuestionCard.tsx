import { useState } from "react";
import { toast } from "sonner";
import type { Confidence, Question } from "@/lib/tandem/data";
import { useTandem } from "@/lib/tandem/store";
import { cn } from "@/lib/utils";
import { Button, Prov, inputCls } from "./ui";

export function QuestionCard({ q, compact }: { q: Question; compact?: boolean }) {
  const { actions } = useTandem();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [conf, setConf] = useState<Confidence>(null);

  return (
    <div className={cn("rounded-lg border border-border bg-paper", compact ? "p-3" : "p-5", "animate-in fade-in slide-in-from-bottom-1")}>
      <div className="flex items-start gap-2 text-xs text-muted-foreground">
        <Prov kind="observed" />
        <span className="leading-5">{q.observed}</span>
      </div>
      <p className={cn("mt-3 font-display leading-snug", compact ? "text-[15px]" : "text-lg")}>{q.prompt}</p>
      {open ? (
        <div className="mt-3 space-y-3">
          <textarea autoFocus rows={compact ? 3 : 4} value={text} onChange={(e) => setText(e.target.value)} className={inputCls} placeholder="In your own words — a sentence or two is enough." />
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted-foreground">Confidence (optional):</span>
            {(["Low", "Moderate", "High"] as const).map((c) => (
              <button key={c} type="button" onClick={() => setConf(conf === c ? null : c)} className={cn("rounded-full border px-2.5 py-1", conf === c ? "border-primary bg-secondary text-secondary-foreground" : "border-border")}>
                {c}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Button size="sm" disabled={!text.trim()} onClick={() => { actions.answerQuestion(q.id, text.trim(), conf); toast.success("Explanation captured as expert-confirmed"); }}>
              Save answer
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex gap-1.5">
          <Button size="sm" onClick={() => setOpen(true)}>Answer</Button>
          <Button size="sm" variant="outline" onClick={() => { actions.setQuestion(q.id, "later"); toast("Saved for later"); }}>Later</Button>
          <Button size="sm" variant="ghost" onClick={() => { actions.setQuestion(q.id, "dismissed"); toast("Question dismissed"); }}>Dismiss</Button>
        </div>
      )}
    </div>
  );
}
