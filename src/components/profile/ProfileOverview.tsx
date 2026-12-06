// Shared "profile management" card stack - avatar, name, role badge, ID,
// change-password trigger, plus the contact-details grid. One component
// behind every role's own /profile page (admin/hr/accountant/dashboard)
// so the four pages stay pixel-identical and only differ in which guard
// and layout chrome wraps them. Lifted verbatim out of the admin profile
// page, which was the only one of these that existed before.
import { Mail, Phone, MapPin, Calendar, Hash, Crown } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { Card } from "@/components/ui/Card";
import { ChangePasswordDialog } from "@/components/admin/ChangePasswordDialog";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { ROLE_LABELS, isStaffRole } from "@/lib/constants";
import { formatDateTime, shortId } from "@/lib/utils";
import type { Profile as ProfileDTO } from "@/types/database.types";

export function ProfileOverview({ profile }: { profile: ProfileDTO }) {
  const roleLabel = ROLE_LABELS[profile.role] ?? profile.role;
  const displayId = shortId(profile.id, profile.role);
  // Only staff (admin/hr/accountant/owner) have a real, user-set
  // password - a plain member/GM/SM signs in with their referral code
  // instead (assigned, not chosen), so there is nothing to change here.
  const canChangePassword = isStaffRole(profile.role);
  // is_gm is a flag, not a role - an accountant/hr/admin account can also
  // be a GM (see Profile.ts). For everyone except admin/owner, that GM
  // identity REPLACES their employee-role badge on their own profile
  // (show only the "GM" crown, not "HR"/"Accountant"/"Member" as well) -
  // admin/owner is the one exception that always shows its full role,
  // GM or not.
  const isAdminRole = profile.role === "admin" || profile.role === "owner";
  const showRoleBadge = isAdminRole || !profile.is_gm;
  const details = [
    profile.email && { icon: Mail, label: "Email", value: profile.email },
    profile.phone && { icon: Phone, label: "Phone", value: profile.phone },
    profile.whatsapp_number && { icon: WhatsAppIcon, label: "WhatsApp", value: profile.whatsapp_number },
    profile.city && { icon: MapPin, label: "City", value: profile.city },
    { icon: Calendar, label: "Joined", value: formatDateTime(profile.created_at) },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string }[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Profile</h1>
        <p className="text-sm text-muted-foreground">Your account details.</p>
      </div>
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xl font-semibold text-white">
              {profile.full_name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-foreground">{profile.full_name}</h2>
                {showRoleBadge && (
                  <span className="inline-flex items-center rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">{roleLabel}</span>
                )}
                {profile.is_gm && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                    <Crown size={12} /> GM
                  </span>
                )}
              </div>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                <Hash size={12} /> {displayId}
              </p>
            </div>
          </div>
          {/* Its own row, full-width, on mobile (two buttons next to a
              name+avatar block was crowding/wrapping badly on a phone) -
              pushed to the right of that block instead once there's room
              at sm+. */}
          <div className="flex flex-wrap items-center gap-2 sm:ms-auto sm:shrink-0">
            {canChangePassword && <ChangePasswordDialog />}
            <LogoutButton />
          </div>
        </div>
      </Card>
      <Card>
        <h3 className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Contact &amp; details</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {details.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Icon size={16} /></span>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="truncate text-sm font-medium text-foreground">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
