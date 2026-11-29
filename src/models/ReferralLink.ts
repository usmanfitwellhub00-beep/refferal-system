import { Schema, model, models } from "mongoose";

// Mirrors public.referral_links - one row per (owner, wing). Capped at a
// single use per wing (a binary tree node has at most one left and one
// right direct child, so a second use of the same wing would never be a
// valid placement anyway) - a link now stays valid until it's used, with
// no time-based expiry. expires_at is legacy: an earlier version auto-
// expired unused links after 5 hours, which broke real-world sharing (a
// link sitting in a dashboard a while before anyone clicked it would die
// before it was ever used). Nothing sets this field any more, but it is
// kept (and still read by the admin Referral Links cleanup page) so any
// links created under the old rule can still be reviewed and removed.
const referralLinkSchema = new Schema(
  {
    owner_id: { type: Schema.Types.ObjectId, ref: "Profile", required: true },
    wing: { type: String, enum: ["left", "right"], required: true },
    uses_count: { type: Number, default: 0, min: 0, max: 1 },
    is_expired: { type: Boolean, default: false },
    expires_at: { type: Date },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } }
);

referralLinkSchema.index({ owner_id: 1, wing: 1 }, { unique: true });

export const ReferralLink =
  models.ReferralLink || model("ReferralLink", referralLinkSchema, "referral_links");
