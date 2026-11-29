import type { WingSide } from "@/types/database.types";

// MongoDB ObjectId: 24 hex characters. Replaces the old Postgres-UUID check
// now that owner ids in referral URLs are Mongo _id values.
export const OBJECT_ID_RE = /^[0-9a-f]{24}$/i;

type ParamValue = string | string[] | undefined | null;

export function parseWing(value: ParamValue): WingSide | null {
  const v = Array.isArray(value) ? value[0] : value;
  return v === "left" || v === "right" ? v : null;
}

export function parseRef(value: ParamValue): string | null {
  const v = Array.isArray(value) ? value[0] : value;
  return v && OBJECT_ID_RE.test(v) ? v : null;
}

// The current link format: one opaque "ref" param (owner id + a trailing
// L/R wing marker) instead of two separate, obviously-named "ref"/"wing"
// params - same {ownerId, wing} data, just not spelled out in the URL.
// "l"/"r" can never collide with a real ownerId char (hex is 0-9a-f only),
// so there's no ambiguity between this and the legacy format below.
const COMBINED_REF_RE = /^([0-9a-f]{24})(l|r)$/i;

export function parseCombinedRef(value: ParamValue): { ownerId: string; wing: WingSide } | null {
  const v = Array.isArray(value) ? value[0] : value;
  if (!v) return null;
  const match = COMBINED_REF_RE.exec(v);
  if (!match) return null;
  return {
    ownerId: match[1].toLowerCase(),
    wing: match[2].toLowerCase() === "l" ? "left" : "right",
  };
}
