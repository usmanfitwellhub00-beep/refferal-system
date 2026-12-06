"use client";

import { useActionState, useEffect, useState } from "react";
import { ArrowLeft, Briefcase, KeyRound, LogIn } from "lucide-react";
import { loginUser, type ActionState } from "@/actions/auth";
import { Field, Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { useToast } from "@/components/providers/ToastProvider";
import { useLocale } from "@/components/providers/LocaleProvider";

const initialState: ActionState = {};

type Mode = "member" | "employee";

// One shared form + server action (loginUser) behind two modes:
//
// - Member (default): a single visible field - the login code a member
//   gets once their deposit is approved (shown on their dashboard from
//   then on). The code is both the lookup key (Profile.referral_code) and
//   the password (its hash is what's stored) - so the one field the member
//   sees is mirrored into both hidden "identifier" and "password" inputs
//   the shared action expects.
// - Employee: admin-created accountant/HR/admin accounts sign in with
//   their email OR phone, plus their real password.
//
// Neither mode links to a register screen - registration only ever
// happens via a referral link. Now reads the portal-wide locale toggle
// (see LoginScreen.tsx for the toggle itself) instead of always English.
export function LoginForm({ showIdleNotice }: { showIdleNotice?: boolean }) {
  const [mode, setMode] = useState<Mode>("member");
  const [code, setCode] = useState("");
  const [state, formAction] = useActionState(loginUser, initialState);
  const toast = useToast();
  const { t } = useLocale();
  const isEmployee = mode === "employee";

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
          {isEmployee ? <Briefcase size={20} /> : <KeyRound size={20} />}
        </div>
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            {isEmployee ? t("login.employeeTitle") : t("login.memberTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isEmployee ? t("login.employeeHint") : t("login.memberHint")}
          </p>
        </div>
      </div>

      {showIdleNotice && (
        <p className="mb-5 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900 dark:border-brand-900 dark:bg-brand-950/40 dark:text-brand-100">
          {t("login.idleNotice")}
        </p>
      )}

      {isEmployee ? (
        <form action={formAction} className="space-y-4" key="employee">
          <Field label={t("login.emailOrPhone")} htmlFor="identifier">
            <Input
              id="identifier"
              name="identifier"
              type="text"
              placeholder={t("login.emailOrPhonePlaceholder")}
              required
              autoComplete="off"
            />
          </Field>

          <Field label={t("login.password")} htmlFor="password">
            <Input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
          </Field>

          {state.error && <p className="text-sm text-red-600">{state.error}</p>}

          <SubmitButton className="w-full" pendingLabel={t("login.signingIn")}>
            <LogIn size={15} />
            {t("login.signIn")}
          </SubmitButton>
        </form>
      ) : (
        <form action={formAction} className="space-y-4" key="member">
          <Field label={t("loginCode.title")} htmlFor="login_code">
            <Input
              id="login_code"
              type="text"
              placeholder="e.g. 65F3A21C"
              required
              autoComplete="off"
              autoCapitalize="characters"
              className="tracking-widest"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </Field>
          <input type="hidden" name="identifier" value={code} />
          <input type="hidden" name="password" value={code} />

          {state.error && <p className="text-sm text-red-600">{state.error}</p>}

          <SubmitButton className="w-full" pendingLabel={t("login.signingIn")}>
            <LogIn size={15} />
            {t("login.signIn")}
          </SubmitButton>
        </form>
      )}

      <div className="mt-5 border-t border-border pt-4 text-center">
        {isEmployee ? (
          <button
            type="button"
            onClick={() => setMode("member")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={14} />
            {t("login.backToMember")}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMode("employee")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:text-brand-800"
          >
            <Briefcase size={14} />
            {t("login.employeeLogin")}
          </button>
        )}
      </div>
    </div>
  );
}
