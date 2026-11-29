import { Network } from "lucide-react";

// The dark gradient strip across the top of /login - no theme or language
// switch on this screen by design: it's the first thing anyone sees, so
// it stays in one fixed look (this dark brand gradient) and always in
// English. Both switches live inside the portal instead (AdminTopbar/
// Navbar), once someone's signed in.
export function LoginBanner() {
  return (
    <div className="bg-gradient-to-br from-brand-700 to-brand-900 px-4 pb-14 pt-6 sm:px-8">
      <div className="mx-auto flex max-w-5xl items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-100">
            <Network size={13} />
            Referral Portal
          </span>
          <h1 className="text-2xl font-semibold text-white sm:text-3xl">Welcome back</h1>
        </div>
      </div>
    </div>
  );
}
