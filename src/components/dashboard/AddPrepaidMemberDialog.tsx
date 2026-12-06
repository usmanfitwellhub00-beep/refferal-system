"use client";

import { createPortal } from "react-dom";
import { useActionState, useEffect, useState } from "react";
import { Check, Copy, UserPlus, X } from "lucide-react";
import { addPrepaidMemberAction, type AddPrepaidMemberState, type OpenSmSlot } from "@/actions/salesManager";
import { Field, Input, Label } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useToast } from "@/components/providers/ToastProvider";
import { useLocale } from "@/components/providers/LocaleProvider";

const initialState: AddPrepaidMemberState = {};

// The Sale Manager's one-screen equivalent of the public registration
// form - no referral link, no payment from the person being added (their
// seat was already paid for up front, see Profile.ts/is_sm). Placement
// still needs a specific open wing though, same as a normal referral
// link would encode - the dropdown below (built from getOpenSmSlots in
// src/actions/salesManager.ts) lists every still-open wing across the
// SM's own prepaid subtree so they pick exactly where this person lands.
export function AddPrepaidMemberDialog({
  seatsRemaining,
  slots,
}: {
  seatsRemaining: number;
  slots: OpenSmSlot[];
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(addPrepaidMemberAction, initialState);
  const toast = useToast();
  const [codeCopied, setCodeCopied] = useState(false);

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) toast.success(state.code ? t("addMember.addedToast") : state.success);
  }, [state]);

  async function copyCode() {
    if (!state.code) return;
    try {
      await navigator.clipboard.writeText(state.code);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 1500);
    } catch {
      // Clipboard API can be unavailable - the code is still visible to
      // read and type manually.
    }
  }

  if (seatsRemaining <= 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl border border-brand-300 bg-brand-50 px-4 py-2 text-sm font-medium text-brand-700 transition-colors hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-300"
      >
        <UserPlus size={15} />
        {t("addMember.triggerButton")} ({seatsRemaining}{" "}
        {seatsRemaining === 1 ? t("addMember.seatSingular") : t("addMember.seatPlural")})
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto p-4">
            <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
            <div className="relative my-auto max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl dark:border-white/10 dark:bg-card">
              <div className="mb-4 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
                    <UserPlus size={18} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{t("addMember.modalTitle")}</h3>
                    <p className="text-xs text-muted-foreground">
                      {t("addMember.noLinkNeeded")} {seatsRemaining} {t("addMember.remainingSeats")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={t("common.close")}
                >
                  <X size={18} />
                </button>
              </div>

              <form action={formAction} className="space-y-4">
                <Field label={t("addMember.fullName")} htmlFor="sm_full_name">
                  <Input id="sm_full_name" name="full_name" type="text" required />
                </Field>

                <Field label={t("addMember.cnic")} htmlFor="sm_cnic">
                  <Input
                    id="sm_cnic"
                    name="cnic"
                    pattern="\d{5}-\d{7}-\d{1}"
                    maxLength={15}
                    title="Format: 12345-1234567-1"
                    placeholder="12345-1234567-1"
                    required
                    autoComplete="off"
                  />
                </Field>

                <Field label={t("addMember.phone")} htmlFor="sm_phone">
                  <Input
                    id="sm_phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    pattern="0\d{10}"
                    maxLength={11}
                    title="11 digits starting with 0, e.g. 03001234567"
                    placeholder="03001234567"
                    required
                  />
                </Field>

                <div>
                  <Label htmlFor="sm_slot">{t("addMember.placeUnder")}</Label>
                  <select
                    id="sm_slot"
                    name="slot"
                    required
                    defaultValue=""
                    className="block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="" disabled>
                      {t("addMember.selectWing")}
                    </option>
                    {slots.map((slot) => (
                      <option key={`${slot.parentUserId}:${slot.wing}`} value={`${slot.parentUserId}:${slot.wing}`}>
                        {slot.parentLabel} - {slot.wing === "left" ? t("links.left") : t("links.right")} {t("links.wing")}
                      </option>
                    ))}
                  </select>
                </div>

                {state.error && <p className="text-sm text-red-600">{state.error}</p>}
                {state.success && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/30">
                    <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                      {state.success}
                    </p>
                    {state.code && (
                      <div className="mt-2 flex items-center gap-2">
                        <code className="flex-1 rounded-lg border border-emerald-300 bg-card px-3 py-2 font-mono text-base font-semibold tracking-wider text-foreground dark:border-emerald-900/50">
                          {state.code}
                        </code>
                        <button
                          type="button"
                          onClick={copyCode}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-card px-3 py-2 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-900/50 dark:text-emerald-400"
                        >
                          {codeCopied ? <Check size={14} /> : <Copy size={14} />}
                          {codeCopied ? t("common.copied") : t("common.copy")}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
                  >
                    <X size={15} />
                    {state.success ? t("common.close") : t("common.cancel")}
                  </button>
                  <SubmitButton pendingLabel={t("addMember.adding")}>
                    <UserPlus size={15} />
                    {t("addMember.triggerButton")}
                  </SubmitButton>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
