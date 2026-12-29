"use client";

import { logout } from "@/lib/actions/auth";
import { buttonClass } from "@/components/ui";
import clsx from "clsx";

export function LogoutButton() {
  return (
    <form action={logout}>
      <button
        type="submit"
        className={clsx(buttonClass("ghost", "sm"), "no-underline text-xs")}
        title="Se déconnecter"
      >
        Quitter
      </button>
    </form>
  );
}

export function ConfirmButton({
  action,
  label,
  confirmMessage,
  variant = "danger",
  size = "sm",
  className,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  label: string;
  confirmMessage: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(confirmMessage)) e.preventDefault();
      }}
      className={clsx("inline", className)}
    >
      {children}
      <button type="submit" className={buttonClass(variant, size)}>
        {label}
      </button>
    </form>
  );
}
