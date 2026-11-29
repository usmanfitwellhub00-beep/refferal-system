"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, User, MapPin, UserCheck } from "lucide-react";
import { completeProfileAction, type ActionState } from "@/actions/auth";
import { Field, Input } from "@/components/ui/Input";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/providers/ToastProvider";
import { cn } from "@/lib/utils";

const initialState: ActionState = {};

const SELECT_CLASSES =
  "block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";

const STEPS = [
  { title: "Personal details", icon: User },
  { title: "Contact & location", icon: MapPin },
] as const;

// Shown once, right after a member's deposit is approved - fills in
// everything the simplified registration form (name/CNIC/phone/password
// only - see RegisterForm.tsx) skipped. Same step-wizard visual pattern
// used elsewhere in the app (circles + connecting line, one step visible
// at a time, Next validates only its own step), just trimmed to the two
// steps this phase actually needs.
export function ProfileCompletionForm({ phone }: { phone: string }) {
  const [state, formAction] = useActionState(completeProfileAction, initialState);
  const toast = useToast();
  const [gender, setGender] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [sameAsPhone, setSameAsPhone] = useState(true);
  const [step, setStep] = useState(0);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  function validateStep(index: number): boolean {
    const container = stepRefs.current[index];
    if (!container) return true;
    const fields = Array.from(
      container.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
        "input, select, textarea"
      )
    );
    for (const field of fields) {
      if (!field.checkValidity()) {
        field.reportValidity();
        return false;
      }
    }
    return true;
  }

  function goNext() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goBack() {
    setStep((s) => Math.max(s - 1, 0));
  }

  const isLastStep = step === STEPS.length - 1;

  return (
    <form action={formAction} noValidate className="space-y-6">
      {/* Step indicator */}
      <div>
        <div className="flex items-center">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const isActive = i === step;
            const isDone = i < step;
            return (
              <div key={s.title} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors",
                      isDone
                        ? "border-brand-600 bg-brand-600 text-white"
                        : isActive
                          ? "border-brand-600 bg-white text-brand-600"
                          : "border-slate-300 bg-white text-slate-400"
                    )}
                  >
                    {isDone ? <Check size={16} /> : <Icon size={16} />}
                  </div>
                  <span
                    className={cn(
                      "hidden text-center text-[11px] font-medium leading-tight sm:block",
                      isActive || isDone ? "text-slate-900" : "text-slate-400"
                    )}
                  >
                    {s.title}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={cn(
                      "mx-1.5 h-0.5 flex-1 rounded-full sm:mx-2",
                      isDone ? "bg-brand-600" : "bg-slate-200"
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-center text-xs font-medium text-slate-500 sm:hidden">
          Step {step + 1} of {STEPS.length} &middot; {STEPS[step].title}
        </p>
      </div>

      {/* Step 1: Personal details */}
      <div
        ref={(el) => {
          stepRefs.current[0] = el;
        }}
        className={cn("space-y-4", step !== 0 && "hidden")}
      >
        <Field label="Gender" htmlFor="gender">
          <select
            id="gender"
            name="gender"
            required
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className={SELECT_CLASSES}
          >
            <option value="" disabled>
              Select gender
            </option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </Field>

        <Field
          label={
            gender === "female"
              ? "Father/Husband Name"
              : gender === "male"
                ? "Father/Guardian Name"
                : "Father/Guardian/Husband Name"
          }
          htmlFor="guardian_name"
        >
          <Input id="guardian_name" name="guardian_name" autoComplete="off" />
        </Field>

        <Field label="Profile picture (optional)" htmlFor="profile_pic">
          <Input id="profile_pic" name="profile_pic" type="file" accept="image/*" />
        </Field>
      </div>

      {/* Step 2: Contact & location */}
      <div
        ref={(el) => {
          stepRefs.current[1] = el;
        }}
        className={cn("space-y-4", step !== 1 && "hidden")}
      >
        <Field label="Email (optional)" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" />
        </Field>

        <div>
          <Field label="WhatsApp number" htmlFor="whatsapp_number">
            <Input
              id="whatsapp_number"
              name="whatsapp_number"
              type="tel"
              inputMode="numeric"
              pattern="0\d{10}"
              maxLength={11}
              title="11 digits starting with 0, e.g. 03001234567"
              placeholder="03001234567"
              required
              readOnly={sameAsPhone}
              value={sameAsPhone ? phone : whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
            />
          </Field>
          <label className="mt-1.5 flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={sameAsPhone}
              onChange={(e) => {
                setSameAsPhone(e.target.checked);
                if (e.target.checked) setWhatsapp(phone);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300"
            />
            Same as phone number
          </label>
        </div>

        <Field label="City" htmlFor="city">
          <Input id="city" name="city" required autoComplete="address-level2" />
        </Field>

        <Field label="Address (optional)" htmlFor="address">
          <textarea
            id="address"
            name="address"
            rows={2}
            className="block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </Field>
      </div>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <div className="flex items-center gap-3">
        {step > 0 && (
          <Button type="button" variant="secondary" onClick={goBack} className="flex-1">
            <ChevronLeft size={15} />
            Back
          </Button>
        )}

        {!isLastStep ? (
          <Button type="button" variant="primary" onClick={goNext} className="flex-1">
            Next
            <ChevronRight size={15} />
          </Button>
        ) : (
          <SubmitButton
            className="flex-1"
            pendingLabel="Saving..."
            onClick={(e) => {
              if (!validateStep(step)) e.preventDefault();
            }}
          >
            <UserCheck size={15} />
            Finish &amp; go to dashboard
          </SubmitButton>
        )}
      </div>
    </form>
  );
}
