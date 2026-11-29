"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { translations, type Locale, type TranslationKey } from "@/lib/i18n/translations";

const STORAGE_KEY = "locale";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function applyDocumentLocale(locale: Locale) {
  // Only `lang` is applied document-wide - it has no visual effect, so it's
  // safe globally. `dir="rtl"` is NOT applied here: most of the portal
  // (admin/dashboard/accountant) was built with plain `flex-row` layouts
  // that are not RTL-aware, and `dir="rtl"` flips `flex-direction: row`
  // visually, which would scramble icon/label order, sidebar layout, etc.
  // on every page, not just the ones that were actually designed for it.
  // RTL direction is instead applied locally, scoped to just the screens
  // that are RTL-ready (see LoginScreen.tsx), via their own `dir` attribute.
  document.documentElement.lang = locale === "ur" ? "ur" : "en";
}

// Portal-wide language switch (English / Urdu), same persistence pattern as
// ThemeToggle: a localStorage flag plus an attribute on <html> for `lang`.
// The Urdu font + right-to-left layout (globals.css's [dir="rtl"] rule) is
// opt-in per screen via a local `dir` attribute, not forced globally - see
// the note on applyDocumentLocale above.
export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "ur" || stored === "en") {
        setLocaleState(stored);
        applyDocumentLocale(stored);
      }
    } catch {
      // localStorage can be unavailable - default to English.
    }
  }, []);

  function setLocale(next: Locale) {
    setLocaleState(next);
    applyDocumentLocale(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore - choice just won't persist across reloads.
    }
  }

  function t(key: TranslationKey): string {
    return translations[key]?.[locale] ?? key;
  }

  return <LocaleContext.Provider value={{ locale, setLocale, t }}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used within a LocaleProvider");
  }
  return ctx;
}
