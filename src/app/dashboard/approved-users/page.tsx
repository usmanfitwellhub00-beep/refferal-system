import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { Card } from "@/components/ui/Card";
import { getAppUrl } from "@/lib/constants";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { Tr } from "@/components/i18n/Tr";

// Converts an 11-digit local number (0300xxxxxxx) into the
// international format wa.me needs (92300xxxxxxx). Every active
// member has one - it is the same number collected (and required) on
// the registration form, labelled "WhatsApp Number" there precisely so
// this page can reach them the moment they are approved - see
// RegisterForm.tsx.
function toWhatsAppNumber(phone: string): string {
  return `92${phone.replace(/^0/, "")}`;
}

// Concise, Urdu, login-ready: the portal link plus the member's own
// code and the one instruction they need ("enter this on the login
// page") - nothing else, since that is genuinely all a freshly
// approved member needs to get into their dashboard (see "Sign in
// with your code" in LoginForm.tsx).
function buildWhatsAppMessage(name: string, code: string): string {
  const loginUrl = `${getAppUrl()}/login`;
  return [
    `السلام علیکم ${name}،`,
    "آپ کا ریفرل پورٹل اکاؤنٹ فعال کر دیا گیا ہے۔",
    `لاگ ان لنک: ${loginUrl}`,
    `آپ کا کوڈ: ${code}`,
    "لاگ ان پیج پر یہ کوڈ درج کریں اور اپنا ڈیش بورڈ کھولیں۔",
  ].join("\n");
}

export default async function ApprovedUsersPage() {
  const { profile } = await getSessionProfile();

  if (!profile?.is_gm) {
    redirect("/dashboard");
  }

  await connectToDatabase();
  const profileDocs = await Profile.find(
    { role: "user", status: "active" },
    "full_name referral_code phone"
  )
    .sort({ created_at: -1 })
    .lean();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground"><Tr k="approvedUsers.title" /></h1>
        <p className="text-sm text-muted-foreground">
          <Tr k="approvedUsers.subtitle" />
        </p>
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-center"><Tr k="approvedUsers.colCode" /></th>
              <th className="px-4 py-3 text-center"><Tr k="approvedUsers.colName" /></th>
              <th className="px-4 py-3 text-center"><Tr k="approvedUsers.colWhatsapp" /></th>
              <th className="px-4 py-3 text-end"><Tr k="approvedUsers.colAction" /></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {profileDocs.map((p) => {
              const name = p.full_name as string;
              const code = (p.referral_code as string | undefined) ?? null;
              const phone = (p.phone as string | undefined) ?? null;
              const waHref =
                code && phone
                  ? `https://wa.me/${toWhatsAppNumber(phone)}?text=${encodeURIComponent(
                      buildWhatsAppMessage(name, code)
                    )}`
                  : null;
              return (
                <tr key={p._id.toString()}>
                  <td className="px-4 py-3 text-center font-mono text-xs text-foreground">{code ?? "-"}</td>
                  <td className="px-4 py-3 text-center font-medium text-foreground">{name}</td>
                  <td className="px-4 py-3 text-center text-muted-foreground">{phone ?? "-"}</td>
                  <td className="px-4 py-3 text-end">
                    {waHref ? (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700"
                      >
                        <WhatsAppIcon size={13} />
                        <Tr k="approvedUsers.sendWhatsapp" />
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">-</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {profileDocs.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                  <Tr k="approvedUsers.none" />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
