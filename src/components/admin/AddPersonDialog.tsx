"use client";

import { createPortal } from "react-dom";
import { useActionState, useEffect, useState } from "react";
import { Check, Copy, UserPlus, Upload, User, X, Crown, Sparkles } from "lucide-react";
import { createPersonAction } from "@/actions/admin";
import type { ActionState } from "@/actions/auth";
import { Field, Input, Label } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useToast } from "@/components/providers/ToastProvider";
import { cx } from "@/lib/utils";

const initialState: ActionState = {};

// Replaces the old separate "Add GM" and "Add employee" dialogs with one
// form: every person gets asked the same full set of details, and a Role
// management section at the end decides what they become - an employee
// (accountant/HR/admin, picked from a dropdown), a GM (checked by default),
// or both at once. At least one of the two must be chosen; both are
// allowed together (a staff member who also runs their own GM chain). See
// createPersonAction for exactly what each combination creates.
export function AddPersonDialog({ canCreateAdmin }: { canCreateAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(createPersonAction, initialState);
  const toast = useToast();
  const [gender, setGender] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [sameAsPhone, setSameAsPhone] = useState(false);
  const [profilePicName, setProfilePicName] = useState<string | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);
  const [employeeRole, setEmployeeRole] = useState("");
  // Mutually exclusive - a person is never both a GM and a Sale Manager
  // at once (see Profile.ts/is_gm, is_sm), so this is a single 3-way
  // choice rather than two independent checkboxes.
  const [chainRole, setChainRole] = useState<"none" | "gm" | "sm">("gm");
  const isEmployee = employeeRole !== "";
  const guardianLabel =
    gender === "female"
      ? "Father/Husband Name"
      : gender === "male"
        ? "Father/Guardian Name"
        : "Father/Guardian/Husband Name";

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) {
      // Deliberately does NOT auto-close - when a code is generated it's
      // the only way to get into the GM side of this account, so the admin
      // needs time to actually read and copy it before the dialog closes.
      toast.success(state.code ? "Person added - login code below." : "Person added.");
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
        className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
      >
        <UserPlus size={15} />
        Add person
      </button>

      {open &&
        createPortal(
        <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="relative my-auto max-h-[calc(100vh-2rem)] w-full max-w-5xl overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl dark:border-white/10 dark:bg-card">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
                  <UserPlus size={18} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Add person</h3>
                  <p className="text-xs text-muted-foreground">
                    Fill in their details, then pick a role below - an employee role, GM, or both.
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
                    <Field label="Full name" htmlFor="person_full_name">
                      <Input id="person_full_name" name="full_name" type="text" required />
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

                    <Field label={guardianLabel} htmlFor="person_guardian_name">
                      <Input id="person_guardian_name" name="guardian_name" autoComplete="off" />
                    </Field>

                    <Field label="CNIC (optional)" htmlFor="person_cnic">
                      <Input
                        id="person_cnic"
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
                    <Field label={isEmployee ? "Email" : "Email (optional)"} htmlFor="person_email">
                      <Input id="person_email" name="email" type="email" required={isEmployee} autoComplete="off" />
                    </Field>

                    <Field label="Phone" htmlFor="person_phone">
                      <Input
                        id="person_phone"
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
                      <Field label="WhatsApp number" htmlFor="person_whatsapp_number">
                        <Input
                          id="person_whatsapp_number"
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

                    <Field label="City" htmlFor="person_city">
                      <Input id="person_city" name="city" required autoComplete="address-level2" />
                    </Field>
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Location &amp; photo
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="sm:col-span-2 lg:col-span-2">
                      <Field label="Address (optional)" htmlFor="person_address">
                        <textarea
                          id="person_address"
                          name="address"
                          rows={2}
                          className="block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                        />
                      </Field>
                    </div>

                    <div>
                      <Label htmlFor="person_profile_pic">Profile picture (optional)</Label>
                      <label
                        htmlFor="person_profile_pic"
                        className="flex h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card text-xs text-muted-foreground transition-colors hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-700"
                      >
                        <Upload size={14} />
                        <span className="truncate">{profilePicName ?? "Upload a photo"}</span>
                      </label>
                      <input
                        id="person_profile_pic"
                        name="profile_pic"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setProfilePicName(e.target.files?.[0]?.name ?? null)}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Role management
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <Label htmlFor="person_employee_role">Employee role (optional)</Label>
                      <select
                        id="person_employee_role"
                        name="employee_role"
                        value={employeeRole}
                        onChange={(e) => setEmployeeRole(e.target.value)}
                        className="block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                      >
                        <option value="">None - not an employee</option>
                        <option value="accountant">Accountant</option>
                        <option value="hr">HR</option>
                        {canCreateAdmin && <option value="admin">Admin</option>}
                      </select>
                    </div>

                    <Field label={isEmployee ? "Password" : "Password (only if an employee role is picked)"} htmlFor="person_password">
                      <PasswordInput
                        id="person_password"
                        name="password"
                        minLength={8}
                        title="At least 8 characters"
                        required={isEmployee}
                        disabled={!isEmployee}
                        placeholder={isEmployee ? undefined : "Pick an employee role first"}
                        autoComplete="new-password"
                      />
                    </Field>

                    <div>
                      <input type="hidden" name="chain_role" value={chainRole} />
                      <Label>Chain role</Label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setChainRole("none")}
                          aria-pressed={chainRole === "none"}
                          className={cx(
                            "flex flex-1 items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-xs font-medium transition-colors",
                            chainRole === "none"
                              ? "border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-200"
                              : "border-border bg-card text-muted-foreground hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-700"
                          )}
                        >
                          None
                        </button>
                        <button
                          type="button"
                          onClick={() => setChainRole("gm")}
                          aria-pressed={chainRole === "gm"}
                          className={cx(
                            "flex flex-1 items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-xs font-medium transition-colors",
                            chainRole === "gm"
                              ? "border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-200"
                              : "border-border bg-card text-muted-foreground hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-700"
                          )}
                        >
                          <Crown size={13} className="shrink-0 text-amber-600" />
                          GM
                        </button>
                        <button
                          type="button"
                          onClick={() => setChainRole("sm")}
                          aria-pressed={chainRole === "sm"}
                          className={cx(
                            "flex flex-1 items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-xs font-medium transition-colors",
                            chainRole === "sm"
                              ? "border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-200"
                              : "border-border bg-card text-muted-foreground hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-700"
                          )}
                        >
                          <Sparkles size={13} className="shrink-0 text-violet-600" />
                          Sale Manager
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        GM or Sale Manager gets their own chain (tree root, wallet, referral
                        links) - never both at once. A chain-only person (not also an employee)
                        must pay the standard deposit and be approved before their dashboard
                        opens, same as any other member.
                      </p>
                    </div>
                  </div>
                  {!isEmployee && chainRole === "none" && (
                    <p className="mt-2 text-xs text-red-600">
                      Pick an employee role, or a chain role (GM / Sale Manager).
                    </p>
                  )}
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
                  <UserPlus size={15} />
                  Add person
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
