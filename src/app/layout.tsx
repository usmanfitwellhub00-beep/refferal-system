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
