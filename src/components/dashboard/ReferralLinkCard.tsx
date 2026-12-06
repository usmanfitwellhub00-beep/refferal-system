"use client";

import { useState, useTransition } from "react";
import { Card } from "@/components/ui/Card";
import { regenerateReferralLinkAction } from "@/actions/dashboard";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { WingSide } from "@/types/database.types";

export function ReferralLinkCard({
  wing,
  url,
  usesCount,
  isUsed,
  isTimedOut,
  canRegenerate,
}: {
  wing: WingSide;
  url: string;
  usesCount: number;
  isUsed: boolean;
  isTimedOut: boolean;
  // Computed server-side (isLinkTimedOut() OR isUsedLinkOrphaned()) -
  // covers both the plain timed-out-unused case and a used link whose
  // member was since fully deleted, see regenerateReferralLinkAction.
  canRegenerate: boolean;
}) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can be unavailable (e.g. non-secure context) - ignore.
    }
  }

  function handleRegenerate() {
    setError(null);
    startTransition(async () => {
      const result = await regenerateReferralLinkAction(wing);
      if (result?.error) setError(result.error);
    });
  }

  const blocked = isUsed || isTimedOut;

  return (
    <Card>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">
          {t(wing === "left" ? "links.left" : "links.right")} {t("links.wing")}
        </p>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            blocked
              ? "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400"
              : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
          }`}
        >
          {isUsed ? t("links.used") : isTimedOut ? t("links.expired") : `${usesCount}/1 ${t("links.usesSuffix")}`}
        </span>
      </div>

      <p className="mt-2 break-all rounded-md bg-muted px-3 py-2 font-mono text-xs text-foreground">
        {url}
      </p>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      {canRegenerate ? (
        <button
          type="button"
          onClick={handleRegenerate}
          disabled={isPending}
          className="mt-3 w-full rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? t("links.regenerating") : t("links.regenerateLink")}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleCopy}
          disabled={blocked}
          className="mt-3 w-full rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          {copied ? t("links.copiedExclaim") : t("links.copyLink")}
        </button>
      )}
    </Card>
  );
}
