"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import type { InputHTMLAttributes } from "react";

// Wraps Input with a show/hide toggle (eye icon) for password fields, so
// whoever is typing - an admin setting an employee's password - can check
// exactly what they typed before submitting, instead of trusting masked
// dots. This does NOT reveal an existing, already-saved password: that's
// a one-way bcrypt hash and can't be reversed (see Profile.password_hash)
// - it only toggles visibility of whatever is currently typed into this
// field, same as the show-password control on any login form.
export function PasswordInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={cn("pe-10", className)} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        tabIndex={-1}
        className="absolute inset-y-0 end-0 flex w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}
