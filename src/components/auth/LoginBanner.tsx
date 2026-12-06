import { Network } from "lucide-react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { Tr } from "@/components/i18n/Tr";

// The dark gradient strip across the top of /login - no theme switch on
// this screen by design: it's the first thing anyone sees, so it stays
// in one fixed look (this dark brand gradient) regardless of light/dark
// mode. The LANGUAGE toggle is the one exception - the portal-wide locale
// now applies here too (previously this screen was always English with
// no way to change it), so it gets its own toggle in the corner since
// this is the one screen reached before anyone is signed in.
export function LoginBanner() {
  return (
    <div className="bg-gradient-to-br from-brand-700 to-brand-900 px-4 pb-14 pt-6 sm:px-8">
      <div className="mx-auto flex max-w-5xl items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-100">
            <Network size={13} />
            <Tr k="login.referralPortal" />
          </span>
          <h1 className="text-2xl font-semibold text-white sm:text-3xl">
            <Tr k="login.welcomeBack" />
          </h1>
        </div>
        <LanguageToggle className="border-white/25 bg-white/10 text-white hover:bg-white/20" />
      </div>
    </div>
  );
}
