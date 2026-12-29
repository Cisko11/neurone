"use client";

import { useActionState } from "react";
import clsx from "clsx";
import { buttonClass } from "@/components/ui";

export type ActionState = { error?: string; success?: string } | null;

export function Form({
  action,
  children,
  submitLabel,
  pendingLabel = "Enregistrement…",
  variant = "primary",
  size = "md",
  className,
  footer,
  confirmMessage,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children?: React.ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  className?: string;
  footer?: React.ReactNode;
  confirmMessage?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form
      action={formAction}
      className={clsx("space-y-4", className)}
      onSubmit={(e) => {
        if (confirmMessage && !window.confirm(confirmMessage)) e.preventDefault();
      }}
    >
      {children}
      {state?.error && (
        <p role="alert" className="rounded-md border border-accent/40 bg-accent/5 px-3 py-2 text-sm text-accent-dark">
          {state.error}
        </p>
      )}
      {state?.success && (
        <p role="status" className="rounded-md border border-teal/40 bg-teal/5 px-3 py-2 text-sm text-teal">
          {state.success}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button type="submit" disabled={pending} className={buttonClass(variant, size)}>
          {pending ? pendingLabel : submitLabel}
        </button>
        {footer}
      </div>
    </form>
  );
}
