import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatPKR(amount: number): string {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

const ROLE_ID_PREFIX: Record<string, string> = {
  owner: "OWN",
  admin: "ADM",
  accountant: "ACC",
  hr: "HR",
  user: "MEM",
};

// Short, human-readable display ID (e.g. "ADM-A1B2C3") derived from a
// profile's Mongo ObjectId - there's no separate sequential ID field in the
// schema, so this is computed rather than stored.
export function shortId(id: string, role: string): string {
  const prefix = ROLE_ID_PREFIX[role] ?? "ID";
  return `${prefix}-${id.slice(-6).toUpperCase()}`;
}
