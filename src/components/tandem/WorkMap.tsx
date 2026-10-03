import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { Experience } from "@/lib/tandem/data";

export function WorkMap({ experiences }: { experiences: Experience[] }) {
  const navigate = useNavigate();
  const [hover, setHover] = useState<string | null>(null);
  const concepts = Array.from(new Set(experiences.flatMap((e) => e.concepts))).slice(0, 9);
  const rowH = 54;
  const h = Math.max(experiences.length, concepts.length) * rowH + 30;
  const W = 760, ex = 20, cx = 560;
  const ey = (i: number) => 30 + i * ((h - 60) / Math.max(1, experiences.length - 1 || 1)) ;
  const cy = (i: number) => 30 + i * ((h - 60) / Math.max(1, concepts.length - 1 || 1));

  const isLit = (eid: string, c?: string) => !hover || hover === eid || (c && hover === "c:" + c);

  return (
    <svg viewBox={`0 0 ${W} ${h}`} className="w-full" role="img" aria-label="Work map connecting experiences to concepts">
      {experiences.map((e, i) =>
        e.concepts.map((c) => {
          const j = concepts.indexOf(c);
          if (j < 0) return null;
          const lit = isLit(e.id, c);
          const y1 = ey(i), y2 = cy(j);
          return (
            <path key={e.id + c} d={`M ${ex + 300} ${y1} C ${ex + 420} ${y1}, ${cx - 120} ${y2}, ${cx - 8} ${y2}`} fill="none"
              stroke="var(--color-primary)" strokeOpacity={lit ? 0.5 : 0.08} strokeWidth={lit && hover ? 1.6 : 1} />
          );
        }),
      )}
      {experiences.map((e, i) => (
        <g key={e.id} transform={`translate(${ex}, ${ey(i) - 18})`} className="cursor-pointer" opacity={isLit(e.id) || (hover?.startsWith("c:") && e.concepts.includes(hover.slice(2))) ? 1 : 0.35}
          onMouseEnter={() => setHover(e.id)} onMouseLeave={() => setHover(null)} onClick={() => navigate({ to: "/experiences/$id", params: { id: e.id } })}>
          <rect width="300" height="36" rx="6" fill="var(--color-paper)" stroke="var(--color-border)" />
          <circle cx="14" cy="18" r="4" fill={`var(--color-${e.status.toLowerCase()})`} />
          <text x="26" y="22" fontSize="12" fill="var(--color-foreground)">{e.title.length > 42 ? e.title.slice(0, 41) + "…" : e.title}</text>
        </g>
      ))}
      {concepts.map((c, j) => (
        <g key={c} transform={`translate(${cx}, ${cy(j)})`} onMouseEnter={() => setHover("c:" + c)} onMouseLeave={() => setHover(null)} className="cursor-default">
          <circle r="6" fill="var(--color-secondary)" stroke="var(--color-primary)" />
          <text x="14" y="4" fontSize="13" fontStyle="italic" fontFamily="var(--font-display)" fill="var(--color-foreground)">{c}</text>
        </g>
      ))}
    </svg>
  );
}
