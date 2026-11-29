import { Schema, model, models } from "mongoose";

// Mirrors public.level_leg_counts - cumulative descendant counts per
// user/level/wing, the running inputs to the matching-bonus calculation in
// src/lib/commission.ts's processPairCommissions().
const levelLegCountSchema = new Schema({
  user_id: { type: Schema.Types.ObjectId, ref: "Profile", required: true },
  level: { type: Number, required: true, min: 1, max: 16 },
  wing: { type: String, enum: ["left", "right"], required: true },
  leg_count: { type: Number, default: 0 },
});

levelLegCountSchema.index({ user_id: 1, level: 1, wing: 1 }, { unique: true });

export const LevelLegCount =
  models.LevelLegCount || model("LevelLegCount", levelLegCountSchema, "level_leg_counts");
