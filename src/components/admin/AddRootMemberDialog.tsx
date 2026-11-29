"use client";

import { createPortal } from "react-dom";
import { useActionState, useEffect, useState } from "react";
import { Check, Copy, Crown, Upload, User, X } from "lucide-react";
import { createRootMemberAction } from "@/actions/admin";
import type { ActionState } from "@/actions/auth";
import { Field, Input, Label } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useToast } from "@/components/providers/ToastProvider";
import { cx } from "@/lib/utils";

const initialState: ActionState = {};

// Starts a brand-new chain - its own tree root, wallet, referral code and
// links. More than one GM can exist at once, each running an independent
// chain. There's no password to set here: the member's auto-generated
// login code (shown in the success message below, and later on their own
// dashboard) IS their password for the one-field Member Login screen.
export function AddRootMemberDialog() {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(createRootMemberAction, initialState);
  const toast = useToast();
  const [gender, setGender] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [sameAsPhone, setSameAsPhone] = useState(false);
  const [profilePicName, setProfilePicName] = useState<string | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);
  const guardianLabel =
    gender === "female"
      ? "Father/Husband Name"
      : gender === "male"
        ? "Father/Guardian Name"
        : "Father/Guardian/Husband Name";

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) {
      // Deliberately does NOT auto-close any more - the login code below
      // is the only way to get into this account (there's no password
      // field), so the admin needs time to actually read and copy it
      // before the dialog disappears on them.
      toast.success(state.code ? "GM added - login code below." : "GM added.");
    }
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

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl border border-brand-300 bg-brand-50 px-4 py-2 text-sm font-medium text-brand-700 transition-colors hover:bg-brand-100"
      >
        <Crown size={15} />
        Add GM
      </button>

      {open &&
        createPortal(
        <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="relative my-auto max-h-[calc(100vh-2rem)] w-full max-w-5xl overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl dark:border-white/10 dark:bg-card">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
                  <Crown size={18} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Add GM</h3>
                  <p className="text-xs text-muted-foreground">
                    Starts a new chain - activated immediately, with its own login code and both
                    referral links ready to share.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form action={formAction} className="space-y-4">
              <input type="hidden" name="gender" value={gender} />

              <div className="space-y-4">
                <div>
                  <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Personal details
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Field label="Full name" htmlFor="root_full_name">
                      <Input id="root_full_name" name="full_name" type="text" required />
                    </Field>

                    <div>
                      <Label>Gender</Label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setGender("male")}
                          aria-pressed={gender === "male"}
                          className={cx(
                            "flex flex-1 items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                            gender === "male"
                              ? "border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-200"
                              : "border-border bg-card text-muted-foreground hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-700"
                          )}
                        >
                          <User size={15} className="text-sky-600" />
                          Male
                        </button>
                        <button
                          type="button"
                          onClick={() => setGender("female")}
                          aria-pressed={gender === "female"}
                          className={cx(
                            "flex flex-1 items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                            gender === "female"
                              ? "border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-200"
                              : "border-border bg-card text-muted-foreground hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-700"
                          )}
                        >
                          <User size={15} className="text-pink-600" />
                          Female
                        </button>
                      </div>
                    </div>

                    <Field label={guardianLabel} htmlFor="root_guardian_name">
                      <Input id="root_guardian_name" name="guardian_name" autoComplete="off" />
                    </Field>

                    <Field label="CNIC (optional)" htmlFor="root_cnic">
                      <Input
                        id="root_cnic"
                        name="cnic"
                        pattern="\d{5}-\d{7}-\d{1}"
                        maxLength={15}
                        title="Format: 12345-1234567-1"
                        placeholder="12345-1234567-1"
                        autoComplete="off"
                      />
                    </Field>
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Contact
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Field label="Email (optional)" htmlFor="root_email">
                      <Input id="root_email" name="email" type="email" autoComplete="off" />
                    </Field>

                    <Field label="Password (optional)" htmlFor="root_password">
                      <Input
                        id="root_password"
                        name="password"
                        type="password"
                        minLength={8}
                        title="At least 8 characters"
                        placeholder="Leave blank to use the login code"
                        autoComplete="new-password"
                      />
                    </Field>

                    <Field label="Phone" htmlFor="root_phone">
                      <Input
                        id="root_phone"
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        pattern="0\d{10}"
                        maxLength={11}
                        title="11 digits starting with 0, e.g. 03001234567"
                        placeholder="03001234567"
                        required
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (sameAsPhone) setWhatsapp(e.target.value);
                        }}
                      />
                    </Field>

                    <div>
                      <Field label="WhatsApp number" htmlFor="root_whatsapp_number">
                        <Input
                          id="root_whatsapp_number"
                          name="whatsapp_number"
                          type="tel"
                          inputMode="numeric"
                          pattern="0\d{10}"
                          maxLength={11}
                          title="11 digits starting with 0, e.g. 03001234567"
                          placeholder="03001234567"
                          required
                          readOnly={sameAsPhone}
                          value={sameAsPhone ? phone : whatsapp}
                          onChange={(e) => setWhatsapp(e.target.value)}
                        />
                      </Field>
                      <label className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={sameAsPhone}
                          onChange={(e) => {
                            setSameAsPhone(e.target.checked);
                            if (e.target.checked) setWhatsapp(phone);
                          }}
                          className="h-3.5 w-3.5 rounded border-border"
                        />
                        Same as phone number
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Location &amp; photo
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <Field label="City" htmlFor="root_city">
                      <Input id="root_city" name="city" required autoComplete="address-level2" />
                    </Field>

                    <div className="sm:col-span-2 lg:col-span-1">
                      <Field label="Address (optional)" htmlFor="root_address">
                        <textarea
                          id="root_address"
                          name="address"
                          rows={2}
                          className="block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                        />
                      </Field>
                    </div>

                    <div>
                      <Label htmlFor="root_profile_pic">Profile picture (optional)</Label>
                      <label
                        htmlFor="root_profile_pic"
                        className="flex h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card text-xs text-muted-foreground transition-colors hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-700"
                      >
                        <Upload size={14} />
                        <span className="truncate">{profilePicName ?? "Upload a photo"}</span>
                      </label>
                      <input
                        id="root_profile_pic"
                        name="profile_pic"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setProfilePicName(e.target.files?.[0]?.name ?? null)}
                      />
                    </div>
                  </div>
                </div>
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
                        {codeCopied ? "Copied" : "Copy"}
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
                  {state.success ? "Close" : "Cancel"}
                </button>
                <SubmitButton pendingLabel="Adding...">
                  <Crown size={15} />
                  Add GM
                </SubmitButton>
              </div>
            </form>
          </div>
        </div>
          ,
          document.body
        )}
    </>
  );
}
