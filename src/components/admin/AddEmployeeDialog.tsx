"use client";

import { createPortal } from "react-dom";
import { useActionState, useEffect, useState } from "react";
import { Upload, User, UserPlus, X } from "lucide-react";
import { createStaffAccountAction } from "@/actions/admin";
import type { ActionState } from "@/actions/auth";
import { Field, Input, Label } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useToast } from "@/components/providers/ToastProvider";
import { cx } from "@/lib/utils";

const initialState: ActionState = {};

// Admin-only way to create accountant/HR/admin accounts - there is no
// public staff signup. Role is a plain dropdown pick, never inferred from
// anything about the person. Laid out the same wide, grouped way as
// AddRootMemberDialog (Add GM) - same section headers, same gender
// pills/WhatsApp/photo pattern - so the two "create an account" dialogs
// read as one consistent form instead of two different ones. Unlike Add
// GM, every one of these extra fields stays optional here: a staff
// account skips the public, paid registration flow entirely (see
// Profile.ts), so there's nothing that forces them to be filled in - the
// fields just needed to exist and be wired through, per the client's
// request for field parity between the two "add" forms. CNIC and payment
// fields are deliberately left out of both - see Profile.ts's own schema
// comments for why those are registration-flow-only.
export function AddEmployeeDialog({ canCreateAdmin }: { canCreateAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(createStaffAccountAction, initialState);
  const toast = useToast();
  const [gender, setGender] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [sameAsPhone, setSameAsPhone] = useState(false);
  const [profilePicName, setProfilePicName] = useState<string | null>(null);
  const guardianLabel =
    gender === "female"
      ? "Father/Husband Name"
      : gender === "male"
        ? "Father/Guardian Name"
        : "Father/Guardian/Husband Name";

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) {
      toast.success(state.success);
      const timer = setTimeout(() => setOpen(false), 1200);
      return () => clearTimeout(timer);
    }
  }, [state]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
      >
        <UserPlus size={15} />
        Add employee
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
                  <h3 className="text-lg font-semibold text-foreground">Add employee</h3>
                  <p className="text-xs text-muted-foreground">
                    Creates an active staff account directly - no registration link needed.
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
                    <Field label="Full name" htmlFor="emp_full_name">
                      <Input id="emp_full_name" name="full_name" type="text" required />
                    </Field>

                    <div>
                      <Label>Gender (optional)</Label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setGender((g) => (g === "male" ? "" : "male"))}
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
                          onClick={() => setGender((g) => (g === "female" ? "" : "female"))}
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

                    <Field label={`${guardianLabel} (optional)`} htmlFor="emp_guardian_name">
                      <Input id="emp_guardian_name" name="guardian_name" autoComplete="off" />
                    </Field>

                    <Field label="CNIC (optional)" htmlFor="emp_cnic">
                      <Input
                        id="emp_cnic"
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
                    Account &amp; contact
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <Field label="Email" htmlFor="emp_email">
                      <Input id="emp_email" name="email" type="email" required autoComplete="off" />
                    </Field>

                    <Field label="Phone (optional, enables number login)" htmlFor="emp_phone">
                      <Input
                        id="emp_phone"
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        pattern="0\d{10}"
                        maxLength={11}
                        title="11 digits starting with 0, e.g. 03001234567"
                        placeholder="03001234567"
                        autoComplete="off"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (sameAsPhone) setWhatsapp(e.target.value);
                        }}
                      />
                    </Field>

                    <div>
                      <Field label="WhatsApp number (optional)" htmlFor="emp_whatsapp_number">
                        <Input
                          id="emp_whatsapp_number"
                          name="whatsapp_number"
                          type="tel"
                          inputMode="numeric"
                          pattern="0\d{10}"
                          maxLength={11}
                          title="11 digits starting with 0, e.g. 03001234567"
                          placeholder="03001234567"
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
                    <Field label="City (optional)" htmlFor="emp_city">
                      <Input id="emp_city" name="city" autoComplete="address-level2" />
                    </Field>

                    <div className="sm:col-span-2 lg:col-span-1">
                      <Field label="Address (optional)" htmlFor="emp_address">
                        <textarea
                          id="emp_address"
                          name="address"
                          rows={2}
                          className="block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                        />
                      </Field>
                    </div>

                    <div>
                      <Label htmlFor="emp_profile_pic">Profile picture (optional)</Label>
                      <label
                        htmlFor="emp_profile_pic"
                        className="flex h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card text-xs text-muted-foreground transition-colors hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-700"
                      >
                        <Upload size={14} />
                        <span className="truncate">{profilePicName ?? "Upload a photo"}</span>
                      </label>
                      <input
                        id="emp_profile_pic"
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
                    Role &amp; access
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <Label htmlFor="emp_role">Role</Label>
                      <select
                        id="emp_role"
                        name="role"
                        required
                        defaultValue=""
                        className="block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                      >
                        <option value="" disabled>
                          Choose a role...
                        </option>
                        <option value="accountant">Accountant</option>
                        <option value="hr">HR</option>
                        {canCreateAdmin && <option value="admin">Admin</option>}
                      </select>
                    </div>

                    <Field label="Password" htmlFor="emp_password">
                      <Input
                        id="emp_password"
                        name="password"
                        type="password"
                        required
                        autoComplete="new-password"
                      />
                    </Field>
                  </div>

                  <label className="mt-3 flex items-start gap-2 rounded-xl border border-border bg-muted px-3 py-2.5 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      name="make_gm"
                      className="mt-0.5 h-3.5 w-3.5 rounded border-border"
                    />
                    Also make this employee a GM (their own chain - tree root, wallet and
                    referral links - on top of this role)
                  </label>
                </div>
              </div>

              {state.error && <p className="text-sm text-red-600">{state.error}</p>}
              {state.success && (
                <p className="text-sm font-medium text-emerald-600">{state.success}</p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
                >
                  <X size={15} />
                  Cancel
                </button>
                <SubmitButton pendingLabel="Adding...">
                  <UserPlus size={15} />
                  Add employee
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
