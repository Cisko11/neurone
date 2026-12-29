import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function buttonClass(variant: "primary" | "secondary" | "ghost" | "danger" = "primary", size: "sm" | "md" = "md") {
  return clsx(
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors focus-ring disabled:opacity-50",
    size === "sm" ? "px-3.5 py-1.5 text-xs" : "px-5 py-2.5 text-sm",
    variant === "primary" && "bg-ink text-paper hover:bg-accent",
    variant === "secondary" && "border border-ink text-ink hover:bg-ink hover:text-paper",
    variant === "ghost" && "text-ink-soft hover:text-ink underline underline-offset-4 decoration-line",
    variant === "danger" && "border border-accent text-accent hover:bg-accent hover:text-paper",
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
}: {
  href: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={clsx(buttonClass(variant, size), className)}>
      {children}
    </Link>
  );
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-ink">
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-soft/60 focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink";

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {label && <Label>{label}</Label>}
      {children}
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={clsx(inputClass, props.className)} />;
}

export function Textarea(props: ComponentProps<"textarea">) {
  return <textarea {...props} className={clsx(inputClass, "min-h-24", props.className)} />;
}

export function Select(props: ComponentProps<"select">) {
  return <select {...props} className={clsx(inputClass, props.className)} />;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "accent" | "teal" | "gold" }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider",
        tone === "neutral" && "border-line text-ink-soft",
        tone === "accent" && "border-accent/40 text-accent",
        tone === "teal" && "border-teal/40 text-teal",
        tone === "gold" && "border-gold/50 text-gold",
      )}
    >
      {children}
    </span>
  );
}

export function Difficulty({ value }: { value: number }) {
  const labels = ["Novice", "Curieux", "Averti", "Érudit", "Encyclopédie"];
  return (
    <span className="inline-flex items-center gap-1.5" title={`Difficulté ${value}/5`}>
      <span className="flex gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={clsx("h-1.5 w-1.5 rounded-full", i <= value ? "bg-accent" : "bg-line")} />
        ))}
      </span>
      <span className="text-xs text-ink-soft">{labels[Math.max(0, Math.min(4, value - 1))]}</span>
    </span>
  );
}

export function SectionLabel({ index, children }: { index: string; children: ReactNode }) {
  return (
    <p className="label-mono flex items-center gap-3 text-ink-soft">
      <span>{index}</span>
      <span className="h-px w-8 bg-ink-soft/50" />
      <span>{children}</span>
    </p>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-surface/60 px-6 py-10 text-center">
      <p className="font-display text-xl">{title}</p>
      {children && <div className="mt-2 text-sm text-ink-soft">{children}</div>}
    </div>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "info" | "success"; children: ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={clsx(
        "rounded-md border px-3.5 py-2.5 text-sm",
        tone === "error" && "border-accent/40 bg-accent/5 text-accent-dark",
        tone === "info" && "border-line bg-surface text-ink-soft",
        tone === "success" && "border-teal/40 bg-teal/5 text-teal",
      )}
    >
      {children}
    </div>
  );
}

export function formatDuration(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
