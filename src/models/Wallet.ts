import { Schema, model, models } from "mongoose";

// Mirrors public.wallets (one row per user).
const walletSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, ref: "Profile", required: true, unique: true },
    main_balance: { type: Number, default: 0 },
    withdrawable_balance: { type: Number, default: 0 },
    total_earned: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: false, updatedAt: "updated_at" } }
);

export const Wallet = models.Wallet || model("Wallet", walletSchema, "wallets");
