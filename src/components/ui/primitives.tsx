import { forwardRef, useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, BookOpen, CheckCircle2, Info, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------------- Button ---------------- */
type Variant = "primary" | "gold" | "outline" | "ghost" | "danger" | "soft";
type Size = "sm" | "md" | "icon";

const VARIANT: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground shadow-sm hover:brightness-110 active:brightness-95",
  gold: "bg-secondary text-secondary-foreground shadow-sm hover:brightness-105 active:brightness-95",
  soft: "bg-primary/10 text-primary hover:bg-primary/15",
  outline: "border border-border bg-card text-foreground hover:bg-muted",
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
  danger: "bg-destructive text-destructive-foreground shadow-sm hover:brightness-110",
};
const SIZE: Record<Size, string> = {
  sm: "h-9 gap-1.5 rounded-lg px-3 text-[13px]",
  md: "h-11 gap-2 rounded-xl px-4 text-sm",
  icon: "size-9 rounded-lg",
};

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }>(
  ({ variant = "primary", size = "md", className, type = "button", ...p }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn("inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-semibold transition disabled:pointer-events-none disabled:opacity-50", VARIANT[variant], SIZE[size], className)}
      {...p}
    />
  )
);
Button.displayName = "Button";

/* ---------------- Fields ---------------- */
export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string | null; children: (id: string, describedBy?: string) => ReactNode; className?: string }) {
  const id = useId();
  const dId = `${id}-d`;
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-[13px] font-semibold text-foreground/90">{label}</label>
      {children(id, error || hint ? dId : undefined)}
      {(error || hint) && (
        <p id={dId} className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}>{error ?? hint}</p>
      )}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  ({ className, invalid, ...p }, ref) => <input ref={ref} className={cn("field", invalid && "field-error", className)} aria-invalid={invalid || undefined} {...p} />
);
Input.displayName = "Input";

export function Select({ className, invalid, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return <select className={cn("field appearance-none bg-[length:1rem] bg-[right_0.9rem_center] bg-no-repeat pr-9", invalid && "field-error", className)}
    style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%23888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E\")" }} aria-invalid={invalid || undefined} {...p} />;
}

export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("field h-auto min-h-[5.5rem] py-2.5", className)} {...p} />;
}

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input className="field pl-10 pr-10" type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Hapus pencarian" className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted">
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

/* ---------------- Segmented ---------------- */
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string; count?: number }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-full border border-border bg-card p-0.5 scroll-thin">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn("relative h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition-colors", value === o.id ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {value === o.id && <motion.span layoutId={`seg-${label}`} className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
          <span className="relative">{o.label}{typeof o.count === "number" && <span className={cn("ml-1.5 tabular-nums", value === o.id ? "opacity-80" : "opacity-60")}>{o.count}</span>}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({ open, onClose, title, description, children, footer }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; footer?: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]");
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>("input, select, textarea")?.focus(), 60);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      clearTimeout(t);
      prev?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div className="absolute inset-0 bg-foreground/40 backdrop-blur-[3px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-border bg-card shadow-lift sm:max-w-lg sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border px-5 pb-4 pt-5 sm:px-6">
              <div className="min-w-0">
                <h2 id={titleId} className="text-xl font-semibold leading-tight">{title}</h2>
                {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
              </div>
              <button type="button" onClick={onClose} aria-label="Tutup" className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><X className="size-5" /></button>
            </div>
            <div className="scroll-thin overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
            {footer && <div className="flex flex-col-reverse gap-2 border-t border-border bg-muted/40 px-5 py-4 pb-[calc(1rem+var(--safe-b))] sm:flex-row sm:justify-end sm:px-6 sm:pb-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Kecil-kecil ---------------- */
export function Chip({ tone = "muted", children, className }: { tone?: "muted" | "ok" | "gold" | "bad" | "info"; children: ReactNode; className?: string }) {
  const t = {
    muted: "bg-muted text-muted-foreground",
    ok: "bg-primary/10 text-primary",
    gold: "bg-secondary/20 text-[hsl(38_70%_30%)] dark:text-[hsl(42_70%_70%)]",
    bad: "bg-destructive/10 text-destructive",
    info: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  }[tone];
  return <span className={cn("chip", t, className)}>{children}</span>;
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="surface grid place-items-center gap-3 px-6 py-14 text-center">
      <div className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">{icon}</div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}

const COVERS = [
  ["160 54% 23%", "160 40% 36%"],
  ["42 55% 52%", "34 62% 40%"],
  ["186 42% 28%", "190 46% 42%"],
  ["14 56% 44%", "24 64% 56%"],
  ["332 30% 30%", "340 36% 44%"],
  ["220 26% 20%", "212 24% 34%"],
];
export function Cover({ id, judul, className }: { id: number; judul: string; className?: string }) {
  const [a, b] = COVERS[Math.abs(id) % COVERS.length];
  return (
    <div className={cn("relative isolate flex overflow-hidden rounded-xl text-white", className)} style={{ backgroundImage: `linear-gradient(135deg, hsl(${a}), hsl(${b}))` }} aria-hidden="true">
      <div className="absolute inset-y-0 left-0 w-3 bg-black/20" />
      <div className="absolute inset-y-0 left-3 w-px bg-white/25" />
      <div className="absolute -right-6 -top-6 size-24 rounded-full bg-white/10" />
      <div className="absolute -bottom-8 right-2 size-20 rounded-full border border-white/15" />
      <div className="relative z-10 flex w-full flex-col justify-between p-4 pl-6">
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">No. {String(id).padStart(3, "0")}</span>
        <span className="line-clamp-3 font-display text-lg font-semibold leading-tight drop-shadow-sm">{judul}</span>
      </div>
    </div>
  );
}

export function MiniCover({ id, className }: { id: number; className?: string }) {
  const [a, b] = COVERS[Math.abs(id) % COVERS.length];
  return (
    <span className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-md text-white shadow-sm", className)} style={{ backgroundImage: `linear-gradient(135deg, hsl(${a}), hsl(${b}))` }} aria-hidden="true">
      <span className="absolute inset-y-0 left-1.5 w-px bg-white/30" />
      <BookOpen className="size-4 opacity-90" />
    </span>
  );
}

const AV = ["bg-primary/15 text-primary", "bg-secondary/25 text-[hsl(38_70%_30%)] dark:text-[hsl(42_70%_72%)]", "bg-sky-500/15 text-sky-700 dark:text-sky-300", "bg-rose-500/15 text-rose-700 dark:text-rose-300", "bg-violet-500/15 text-violet-700 dark:text-violet-300"];
export function Avatar({ id, nama, className }: { id: number; nama: string; className?: string }) {
  const ini = nama.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
  return <span className={cn("grid size-11 shrink-0 place-items-center rounded-full font-display text-base font-semibold", AV[Math.abs(id) % AV.length], className)} aria-hidden="true">{ini || "?"}</span>;
}

export function SectionTitle({ title, action, className }: { title: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3", className)}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {action}
    </div>
  );
}

/* ---------------- Toasts ---------------- */
import type { Toast } from "@/lib/store";
export function Toasts({ toasts, onClose }: { toasts: Toast[]; onClose: (id: number) => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3 md:inset-x-auto md:right-5 md:top-5 md:items-end" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24 }}
            role={t.type === "err" ? "alert" : "status"}
            className={cn("pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-card px-4 py-3 text-sm shadow-lift",
              t.type === "err" ? "border-destructive/40" : "border-primary/30")}
          >
            <span className={cn("mt-0.5 shrink-0", t.type === "err" ? "text-destructive" : t.type === "ok" ? "text-primary" : "text-sky-600")}>
              {t.type === "err" ? <AlertCircle className="size-5" /> : t.type === "ok" ? <CheckCircle2 className="size-5" /> : <Info className="size-5" />}
            </span>
            <p className="min-w-0 flex-1 leading-snug">{t.text}</p>
            <button onClick={() => onClose(t.id)} aria-label="Tutup pemberitahuan" className="text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
