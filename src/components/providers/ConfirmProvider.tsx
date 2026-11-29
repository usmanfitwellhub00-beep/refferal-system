"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, HelpCircle, X } from "lucide-react";
import { cx } from "@/lib/utils";
import { useLocale } from "@/components/providers/LocaleProvider";

type ConfirmVariant = "default" | "danger";

type ConfirmOptions = {
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
};

type ConfirmState = {
  message: string;
  options: ConfirmOptions;
  resolve: (value: boolean) => void;
};

type ConfirmApi = (message: string, options?: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmApi | null>(null);

// App-wide custom confirmation dialog, replacing the browser's native
// confirm() (which renders as an unthemed, untranslatable "localhost
// says" popup). Any client component calls `const confirmDialog =
// useConfirm()` and `await confirmDialog("Are you sure?")` just like the
// native window.confirm, but gets this portal-rendered, on-brand modal
// instead - consistent every time, regardless of browser chrome.
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ConfirmState | null>(null);
  const { t } = useLocale();

  const confirm = useCallback<ConfirmApi>((message, options = {}) => {
    return new Promise<boolean>((resolve) => {
      setState({ message, options, resolve });
    });
  }, []);

  function close(result: boolean) {
    state?.resolve(result);
    setState(null);
  }

  const variant = state?.options.variant ?? "default";
  const isDanger = variant === "danger";

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state &&
        createPortal(
          <div className="fixed inset-0 z-[105] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60" onClick={() => close(false)} />
            <div className="relative w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-2xl dark:border-white/10 dark:bg-card">
              <div className="flex items-start gap-3">
                <div
                  className={cx(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                    isDanger
                      ? "bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400"
                      : "bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400"
                  )}
                >
                  {isDanger ? <AlertTriangle size={18} /> : <HelpCircle size={18} />}
                </div>
                <div className="flex-1 pt-1">
                  {state.options.title && (
                    <h3 className="mb-1 text-sm font-semibold text-foreground">
                      {state.options.title}
                    </h3>
                  )}
                  <p className="text-sm text-foreground">{state.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => close(false)}
                  className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => close(false)}
                  className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
                >
                  {state.options.cancelLabel ?? t("common.cancel")}
                </button>
                <button
                  type="button"
                  onClick={() => close(true)}
                  className={cx(
                    "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white transition-colors",
                    isDanger ? "bg-red-600 hover:bg-red-700" : "bg-brand-600 hover:bg-brand-700"
                  )}
                >
                  {state.options.confirmLabel ?? t("common.confirm")}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmApi {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm must be used within a ConfirmProvider");
  }
  return ctx;
}
