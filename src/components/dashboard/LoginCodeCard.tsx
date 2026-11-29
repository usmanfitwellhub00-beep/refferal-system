"use client";

import { useState } from "react";
import { KeyRound, Copy, Check } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/providers/ToastProvider";

// Shown once a member is active - this code is their password for the
// one-field Member Login screen going forward (see approveDepositAction /
// createRootMemberAction, which hash this same value into password_hash).
export function LoginCodeCard({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.info("Login code copied.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can be unavailable - ignore.
    }
  }

  return (
    <Card className="border-brand-200 bg-brand-50">
      <div className="flex items-center gap-2 text-brand-700">
        <KeyRound size={16} />
        <p className="text-sm font-medium">Your login code</p>
      </div>
      <p className="mt-2 text-xs text-brand-900/80">
        Use this code to sign in from now on - it works in place of a password.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <p className="flex-1 rounded-md border border-brand-300 bg-card px-3 py-2 font-mono text-lg font-semibold tracking-widest text-brand-900 dark:text-brand-50">
          {code}
        </p>
        <button
          type="button"
          onClick={handleCopy}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-brand-300 bg-card text-brand-700 transition hover:bg-brand-100 dark:text-brand-300"
          aria-label="Copy login code"
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>
    </Card>
  );
}
