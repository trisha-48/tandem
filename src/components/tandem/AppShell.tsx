import { Link, useNavigate } from "@tanstack/react-router";
import { Check, ChevronDown, RotateCcw, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { PEOPLE, type Role } from "@/lib/tandem/data";
import { useTandem } from "@/lib/tandem/store";
import { Avatar } from "./ui";
import { Companion } from "./Companion";

const NAV = {
  expert: [
    { to: "/", label: "Overview" },
    { to: "/observe", label: "Observe" },
    { to: "/experiences", label: "Experiences" },
    { to: "/follow-ups", label: "Follow-ups" },
  ],
  junior: [
    { to: "/", label: "Overview" },
    { to: "/tasks", label: "My Tasks" },
    { to: "/explore", label: "Explore Experiences" },
    { to: "/reflections", label: "My Reflections" },
  ],
} as const;

function ProfileMenu() {
  const { state, actions } = useTandem();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const me = PEOPLE[state.role];

  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const switchTo = (r: Role) => {
    setOpen(false);
    if (r === state.role) return;
    actions.setRole(r);
    navigate({ to: "/" });
    toast(`Now viewing as ${PEOPLE[r].name}`);
  };

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2.5 rounded-md py-1 pl-1 pr-2 hover:bg-muted" aria-label="Profile menu">
        <Avatar initials={me.initials} role={state.role} />
        <span className="text-left leading-tight">
          <span className="block text-sm font-semibold">{me.name}</span>
          <span className="block text-xs text-muted-foreground">{state.role === "expert" ? "Expert" : "Junior"}</span>
        </span>
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-72 rounded-lg border border-border bg-popover p-2 shadow-lg animate-in fade-in slide-in-from-top-1">
          <div className="eyebrow px-2 pb-2 pt-1">Demo profiles</div>
          {(["expert", "junior"] as Role[]).map((r) => (
            <button key={r} onClick={() => switchTo(r)} className="flex w-full items-center gap-3 rounded-md px-2 py-2.5 text-left hover:bg-muted">
              <Avatar initials={PEOPLE[r].initials} role={r} size={36} />
              <span className="flex-1 leading-tight">
                <span className="block text-sm font-semibold">{PEOPLE[r].name}</span>
                <span className="block text-xs text-muted-foreground">
                  {r === "expert" ? "Expert" : "Junior"} · {PEOPLE[r].title}
                </span>
              </span>
              {state.role === r && <Check className="h-4 w-4 text-primary" />}
            </button>
          ))}
          <div className="mt-1 border-t border-border pt-1">
            <button
              onClick={() => {
                actions.reset();
                setOpen(false);
                navigate({ to: "/" });
                toast("Demo data reset");
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-xs text-muted-foreground hover:bg-muted"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset demo data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PrivacyChip() {
  const { state } = useTandem();
  const s = state.session;
  if (state.role !== "expert") return null;
  const on = s.status === "observing";
  return (
    <Link to="/observe" className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs hover:bg-muted">
      {on ? <span className="live-dot h-2 w-2 rounded-full bg-live" /> : <ShieldCheck className="h-3.5 w-3.5 text-primary" />}
      <span>{on ? "Observing selected window" : s.status === "paused" ? "Observation paused" : "Not observing"}</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state } = useTandem();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-10 px-8">
          <Link to="/" className="flex items-baseline gap-2">
            <span className="font-display text-2xl italic">Tandem</span>
          </Link>
          <nav className="flex items-center gap-1">
            {NAV[state.role].map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: n.to === "/" }}
                className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{ className: "!text-foreground bg-secondary/70 font-medium" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <PrivacyChip />
            <ProfileMenu />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1280px] px-8 pb-32 pt-12">{children}</main>
      <footer className="mx-auto max-w-[1280px] border-t border-border px-8 py-6 text-xs text-muted-foreground">
        Tandem prototype · Experience, shared. Judgment, developed. · All data is fictional and stored only in this browser. Questions and inferences are pre-authored, not generated by a live model.
      </footer>
      <Companion />
    </div>
  );
}
