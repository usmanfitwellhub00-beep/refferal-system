import type { Metadata } from "next";
import { Inter, Noto_Nastaliq_Urdu } from "next/font/google";
import { LocaleProvider } from "@/components/providers/LocaleProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { ConfirmProvider } from "@/components/providers/ConfirmProvider";
import { RouteLoadingOverlay } from "@/components/providers/RouteLoadingOverlay";
import "./globals.css";

// Default English UI font, applied portal-wide via globals.css's `body`
// rule (--font-sans). Best-guess match for the client's reference design
// (Inter is the standard choice for this kind of clean dashboard look) -
// a one-line swap here if the client names a different exact font.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

// Only actually applied when the viewer switches to Urdu - see globals.css's
// [dir="rtl"] rule, which is what turns this font on (it overrides the
// --font-sans rule above with higher selector specificity). Exposed as a
// CSS variable rather than a className so it doesn't affect English
// rendering at all until that attribute flips.
const notoNastaliqUrdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-urdu",
  display: "swap",
});

// Forces every route in the app to render dynamically (no build-time
// static prerendering anywhere) - this is the permanent fix for builds
// failing when MongoDB isn't reachable/valid at build time (see
// src/lib/mongodb.ts): every single page here is a personalized,
// authenticated, live-data page (deposits queues, dashboards, hierarchy
// trees) with nothing cacheable or public to prerender, so static
// generation was only ever a liability here, never a benefit. Without
// this, Next tries to pre-render pages like /accountant/deposits at
// build time, which means the build itself depends on MONGODB_URI being
// valid and the database being reachable from Vercel's build machine -
// a transient DB hiccup or a bad env var value then fails the WHOLE
// deploy instead of just that one request later. Set once, here, so it
// applies to every route and nobody has to remember to add it page by
// page.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Referral Portal",
  description: "Member referral & earnings portal",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${notoNastaliqUrdu.variable}`}>
      <body className="antialiased">
        <LocaleProvider>
          <ToastProvider>
            <ConfirmProvider>{children}</ConfirmProvider>
          </ToastProvider>
        </LocaleProvider>
        <RouteLoadingOverlay />
      </body>
    </html>
  );
}
