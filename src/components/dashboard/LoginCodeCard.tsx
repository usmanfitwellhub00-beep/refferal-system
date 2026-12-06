"use client";

import { useState } from "react";
import { KeyRound, Copy, Check } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/providers/ToastProvider";
import { useLocale } from "@/components/providers/LocaleProvider";

// Shown once a member is active - this code is their password for the
// one-field Member Login screen going forward (see approveDepositAction /
// createPersonAction, which hash this same value into password_hash).
export function LoginCodeCard({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const { t } = useLocale();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.info(t("loginCode.copiedToast"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can be unavailable - ignore.
    }
  }

  return (
    <Card className="border-brand-200 bg-brand-50 dark:border-brand-900 dark:bg-brand-950/40">
      <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300">
        <KeyRound size={16} />
        <p className="text-sm font-medium">{t("loginCode.title")}</p>
      </div>
      <p className="mt-2 text-xs text-brand-900/80 dark:text-brand-200/80">
        {t("loginCode.description")}
      </p>
      <div className="mt-3 flex items-center gap-2">
        <p className="flex-1 rounded-md border border-brand-300 bg-card px-3 py-2 font-mono text-lg font-semibold tracking-widest text-brand-900 dark:border-brand-700 dark:text-brand-50">
          {code}
        </p>
        <button
          type="button"
          onClick={handleCopy}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-brand-300 bg-card text-brand-700 transition hover:bg-brand-100 dark:border-brand-700 dark:text-brand-300"
          aria-label={t("loginCode.copyAria")}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>
    </Card>
  );
}
