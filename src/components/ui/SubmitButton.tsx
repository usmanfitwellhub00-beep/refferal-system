"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import type React from "react";
import { Button } from "@/components/ui/Button";

export function SubmitButton({
  children,
  pendingLabel,
  className,
  variant,
  onClick,
}: {
  children: ReactNode;
  pendingLabel?: string;
  className?: string;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  // Runs before the real submit - e.g. a last-step validation check on a
  // multi-step form. Call e.preventDefault() inside it to block
  // submission; otherwise the form submits normally.
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      disabled={pending}
      className={className}
      variant={variant}
      onClick={onClick}
    >
      {pending ? (pendingLabel ?? "Please wait...") : children}
    </Button>
  );
}
