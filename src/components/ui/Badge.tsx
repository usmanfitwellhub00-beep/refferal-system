import { cx } from "@/lib/utils";

const STATUS_CLASSES: Record<string, string> = {
  pending_payment: "bg-amber-100/80 text-amber-800 ring-1 ring-amber-200",
  pending: "bg-amber-100/80 text-amber-800 ring-1 ring-amber-200",
  active: "bg-emerald-100/80 text-emerald-800 ring-1 ring-emerald-200",
  approved: "bg-emerald-100/80 text-emerald-800 ring-1 ring-emerald-200",
  rejected: "bg-red-100/80 text-red-800 ring-1 ring-red-200",
};

export function Badge({ status, label }: { status: string; label: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        STATUS_CLASSES[status] ?? "bg-slate-100/80 text-slate-700 ring-1 ring-slate-200"
      )}
    >
      {label}
    </span>
  );
}
