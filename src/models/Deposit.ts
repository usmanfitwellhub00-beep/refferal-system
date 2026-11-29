import { Schema, model, models } from "mongoose";

export const DEPOSIT_STATUSES = ["pending", "approved", "rejected"] as const;

// Mirrors public.deposits. receipt_proof_url now holds a full Cloudinary
// URL (set by src/lib/cloudinary.ts) instead of a private Supabase Storage
// path.
const depositSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, ref: "Profile", required: true },
    amount: { type: Number, default: 1000 },
    receipt_proof_url: { type: String, required: true },
    trx_id: { type: String, default: null },
    status: { type: String, enum: DEPOSIT_STATUSES, default: "pending" },
    verified_by: { type: Schema.Types.ObjectId, ref: "Profile", default: null },
    verified_at: { type: Date, default: null },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } }
);

depositSchema.index({ status: 1 });
depositSchema.index({ user_id: 1 });

export const Deposit = models.Deposit || model("Deposit", depositSchema, "deposits");
