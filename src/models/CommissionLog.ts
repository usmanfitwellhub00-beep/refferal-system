import { Schema, model, models } from "mongoose";

// Mirrors public.commission_logs - one row per commission paid.
const commissionLogSchema = new Schema(
  {
    beneficiary_id: { type: Schema.Types.ObjectId, ref: "Profile", required: true },
    source_user_id: { type: Schema.Types.ObjectId, ref: "Profile", default: null },
    source_pair_level: { type: Number, required: true, min: 1, max: 16 },
    amount: { type: Number, required: true, min: 0.01 },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } }
);

commissionLogSchema.index({ beneficiary_id: 1 });

export const CommissionLog =
  models.CommissionLog || model("CommissionLog", commissionLogSchema, "commission_logs");
