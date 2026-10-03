import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Status } from "@/lib/tandem/data";

type Variant = "primary" | "secondary" | "ghost" | "outline" | "danger";
const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
  outline: "border border-border bg-paper text-foreground hover:bg-muted",
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
  danger: "text-destructive hover:bg-destructive/10",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      {...p}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-ring",
        size === "sm" && "h-8 px-3 text-sm",
        size === "md" && "h-9 px-4 text-sm",
        size === "lg" && "h-11 px-5 text-[15px]",
        variants[variant],
        className,
      )}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-lg border border-border bg-card", className)}>{children}</div>;
}

export function PageHeader({ eyebrow, title, lede, action }: { eyebrow: string; title: string; lede?: string; action?: ReactNode }) {
  return (
    <div className="mb-10 flex items-end justify-between gap-8 border-b border-border pb-8">
      <div className="max-w-2xl">
        <div className="eyebrow mb-3">{eyebrow}</div>
        <h1 className="text-4xl font-normal leading-tight">{title}</h1>
        {lede && <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{lede}</p>}
      </div>
      {action}
    </div>
  );
}

export type ProvKind = "observed" | "confirmed" | "inference" | "pending" | "reviewed" | "refined";
const provStyles: Record<ProvKind, { label: string; cls: string }> = {
  observed: { label: "Observed", cls: "bg-observed-soft text-observed border-observed/25" },
  confirmed: { label: "Expert-confirmed", cls: "bg-confirmed-soft text-confirmed border-confirmed/25" },
  inference: { label: "AI inference · unconfirmed", cls: "bg-inference-soft text-inference border-inference/50 border-dashed" },
  pending: { label: "Pending", cls: "bg-pending-soft text-pending border-pending/25" },
  reviewed: { label: "Reviewed", cls: "bg-reviewed-soft text-reviewed border-reviewed/25" },
  refined: { label: "Refined", cls: "bg-refined-soft text-refined border-refined/25" },
};

export function Prov({ kind, label }: { kind: ProvKind; label?: string }) {
  const s = provStyles[kind];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[11px] font-semibold tracking-wide", s.cls)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label ?? s.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  return <Prov kind={status.toLowerCase() as ProvKind} />;
}

export function Avatar({ initials, role, size = 32 }: { initials: string; role: "expert" | "junior"; size?: number }) {
  return (
    <span
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-display font-medium",
        role === "expert" ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground ring-1 ring-accent-foreground/20",
      )}
    >
      {initials}
    </span>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      {hint && <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>}
      <div className="mt-2">{children}</div>
    </label>
  );
}

export const inputCls =
  "w-full rounded-md border border-input bg-paper px-3 py-2 text-sm leading-relaxed placeholder:text-muted-foreground/70 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20";

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-border px-8 py-12 text-center">
      <p className="font-display text-lg">{title}</p>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-xl font-normal">{children}</h2>
      {aside}
    </div>
  );
}
