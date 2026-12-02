"use client";

import { createPortal } from "react-dom";
import { useActionState, useEffect, useState } from "react";
import { Pencil, Upload, User, X } from "lucide-react";
import { updateProfileAction } from "@/actions/admin";
import type { ActionState } from "@/actions/auth";
import { Field, Input, Label } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { UpdatePasswordButton } from "@/components/admin/UpdatePasswordButton";
import { EmployeeRoleSelect } from "@/components/admin/EmployeeRoleSelect";
import { ChainRoleSelect } from "@/components/admin/ChainRoleSelect";
import { useToast } from "@/components/providers/ToastProvider";
import { cx } from "@/lib/utils";
import type { Profile } from "@/types/database.types";

const initialState: ActionState = {};

// Admin/owner edit for any existing member, GM, or staff account - full
// name, contact, location, CNIC and profile picture, the same fields
// collected on "Add person", plus a Role management section
// (EmployeeRoleSelect/ChainRoleSelect below) that can change the
// account's employee role and GM/Sale Manager status at any time, not
// just at creation. Each of those applies immediately on its own, same
// as UpdatePasswordButton - none of the three are part of this form's
// own submit (a password can only ever be regenerated, not edited in
// place, since only its hash is stored).
export function EditUserDialog({
  profile,
  canCreateAdmin,
  compact,
}: {
  profile: Profile;
  canCreateAdmin: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(updateProfileAction, initialState);
  const toast = useToast();
  const [gender, setGender] = useState(profile.gender ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(profile.whatsapp_number ?? "");
  const [sameAsPhone, setSameAsPhone] = useState(
    Boolean(profile.phone && profile.whatsapp_number && profile.phone === profile.whatsapp_number)
  );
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
      <Button
        type="button"
        variant="secondary"
        size={compact ? "sm" : "md"}
        onClick={() => setOpen(true)}
      >
        <Pencil size={13} />
        Edit
      </Button>

      {open &&
        createPortal(
        <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="relative my-auto max-h-[calc(100vh-2rem)] w-full max-w-5xl overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl dark:border-white/10 dark:bg-card">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
                  <Pencil size={18} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Edit {profile.full_name}</h3>
                  <p className="text-xs text-muted-foreground">
                    Fixes this account&apos;s details - the Role management section below also
                    covers employee role and GM/Sale Manager status.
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
              <input type="hidden" name="user_id" value={profile.id} />
              <input type="hidden" name="gender" value={gender} />

              <div className="space-y-4">
                <div>
                  <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Personal details
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Field label="Full name" htmlFor="edit_full_name">
                      <Input
                        id="edit_full_name"
                        name="full_name"
                        type="text"
                        defaultValue={profile.full_name}
                        required
                      />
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

                    <Field label={`${guardianLabel} (optional)`} htmlFor="edit_guardian_name">
                      <Input
                        id="edit_guardian_name"
                        name="guardian_name"
                        autoComplete="off"
                        defaultValue={profile.guardian_name ?? ""}
                      />
                    </Field>

                    <Field label="CNIC (optional)" htmlFor="edit_cnic">
                      <Input
                        id="edit_cnic"
                        name="cnic"
                        pattern="\d{5}-\d{7}-\d{1}"
                        maxLength={15}
                        title="Format: 12345-1234567-1"
                        placeholder="12345-1234567-1"
                        autoComplete="off"
                        defaultValue={profile.cnic ?? ""}
                      />
                    </Field>
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Account &amp; contact
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Field label="Email (optional)" htmlFor="edit_email">
                      <Input
                        id="edit_email"
                        name="email"
                        type="email"
                        autoComplete="off"
                        defaultValue={profile.email ?? ""}
                      />
                    </Field>

                    <div>
                      <Label>Password</Label>
                      <UpdatePasswordButton userId={profile.id} fullName={profile.full_name} />
                    </div>

                    <Field label="Phone (optional)" htmlFor="edit_phone">
                      <Input
                        id="edit_phone"
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        pattern="0\d{10}"
                        maxLength={11}
                        title="11 digits starting with 0, e.g. 03001234567"
                        placeholder="03001234567"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (sameAsPhone) setWhatsapp(e.target.value);
                        }}
                      />
                    </Field>

                    <div>
                      <Field label="WhatsApp number (optional)" htmlFor="edit_whatsapp_number">
                        <Input
                          id="edit_whatsapp_number"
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
                    <Field label="City (optional)" htmlFor="edit_city">
                      <Input
                        id="edit_city"
                        name="city"
                        autoComplete="address-level2"
                        defaultValue={profile.city ?? ""}
                      />
                    </Field>

                    <div className="sm:col-span-2 lg:col-span-1">
                      <Field label="Address (optional)" htmlFor="edit_address">
                        <textarea
                          id="edit_address"
                          name="address"
                          rows={2}
                          defaultValue={profile.address ?? ""}
                          className="block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                        />
                      </Field>
                    </div>

                    <div>
                      <Label htmlFor="edit_profile_pic">Profile picture (optional)</Label>
                      <label
                        htmlFor="edit_profile_pic"
                        className="flex h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border bg-card px-3 text-xs text-muted-foreground transition-colors hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-700"
                      >
                        {profile.profile_pic_url && !profilePicName && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={profile.profile_pic_url}
                            alt=""
                            className="h-6 w-6 shrink-0 rounded-full object-cover"
                          />
                        )}
                        <Upload size={14} className="shrink-0" />
                        <span className="truncate">
                          {profilePicName ?? (profile.profile_pic_url ? "Replace photo" : "Upload a photo")}
                        </span>
                      </label>
                      <input
                        id="edit_profile_pic"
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
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <EmployeeRoleSelect
                      userId={profile.id}
                      fullName={profile.full_name}
                      currentRole={profile.role}
                      canCreateAdmin={canCreateAdmin}
                    />
                    <ChainRoleSelect
                      userId={profile.id}
                      fullName={profile.full_name}
                      isGm={profile.is_gm}
                      isSm={profile.is_sm}
                    />
                  </div>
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
                <SubmitButton pendingLabel="Saving...">
                  <Pencil size={15} />
                  Save changes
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
