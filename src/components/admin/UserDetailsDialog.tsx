"use client";

import { createPortal } from "react-dom";
import { useState } from "react";
import { Eye, X } from "lucide-react";
import { formatPKR, formatDateTime } from "@/lib/utils";
import { ROLE_LABELS, STATUS_LABELS, PAYMENT_ACCOUNTS, GENDER_LABELS } from "@/lib/constants";
import type { Profile, Wallet } from "@/types/database.types";

export function UserDetailsDialog({
  profile,
  wallet,
}: {
  profile: Profile;
  wallet: Wallet | null;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline dark:text-brand-300"
      >
        <Eye size={14} /> View
      </button>

      {open &&
        createPortal(
        <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="relative my-auto max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl dark:border-white/10 dark:bg-card">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-start gap-3">
                {profile.profile_pic_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.profile_pic_url}
                    alt={profile.full_name}
                    className="h-12 w-12 flex-shrink-0 rounded-full border border-border object-cover"
                  />
                )}
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{profile.full_name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {ROLE_LABELS[profile.role]} · {STATUS_LABELS[profile.status] ?? profile.status}
                    {profile.is_gm && " · GM"}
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

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="break-all font-medium text-foreground">{profile.email ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Phone</dt>
                <dd className="font-medium text-foreground">{profile.phone ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">WhatsApp number</dt>
                <dd className="font-medium text-foreground">{profile.whatsapp_number ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">CNIC</dt>
                <dd className="font-medium text-foreground">{profile.cnic ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Gender</dt>
                <dd className="font-medium text-foreground">
                  {profile.gender ? GENDER_LABELS[profile.gender] ?? profile.gender : "-"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">
                  {profile.gender === "female"
                    ? "Father/Husband Name"
                    : profile.gender === "male"
                      ? "Father/Guardian Name"
                      : "Father/Guardian/Husband Name"}
                </dt>
                <dd className="font-medium text-foreground">{profile.guardian_name ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">City</dt>
                <dd className="font-medium text-foreground">{profile.city ?? "-"}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">Address</dt>
                <dd className="font-medium text-foreground">{profile.address ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Referral code</dt>
                <dd className="font-medium text-foreground">{profile.referral_code ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Payment method</dt>
                <dd className="font-medium text-foreground">
                  {profile.payment_method ? PAYMENT_ACCOUNTS[profile.payment_method]?.label ?? profile.payment_method : "-"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Receiving account</dt>
                <dd className="font-medium text-foreground">
                  {profile.account_title ?? "-"} ({profile.account_number ?? "-"})
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Joined</dt>
                <dd className="font-medium text-foreground">{formatDateTime(profile.created_at)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">User ID</dt>
                <dd className="break-all font-mono text-xs text-muted-foreground">{profile.id}</dd>
              </div>
            </dl>

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
              <div>
                <p className="text-xs text-muted-foreground">Main balance</p>
                <p className="text-base font-semibold text-foreground">
                  {formatPKR(wallet?.main_balance ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Withdrawable</p>
                <p className="text-base font-semibold text-foreground">
                  {formatPKR(wallet?.withdrawable_balance ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total earned</p>
                <p className="text-base font-semibold text-foreground">
                  {formatPKR(wallet?.total_earned ?? 0)}
                </p>
              </div>
            </div>
          </div>
        </div>
          ,
          document.body
        )}
    </>
  );
}
