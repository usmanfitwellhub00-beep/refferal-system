import { Schema, model, models } from "mongoose";

// Mirrors public.binary_tree. The first-ever registrant is the tree root:
// parent_id/wing = null, depth_level = 0.
const binaryTreeNodeSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, ref: "Profile", required: true, unique: true },
    parent_id: { type: Schema.Types.ObjectId, ref: "Profile", default: null },
    wing: { type: String, enum: ["left", "right"], default: null },
    depth_level: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } }
);

binaryTreeNodeSchema.index({ parent_id: 1 });

export const BinaryTreeNode =
  models.BinaryTreeNode || model("BinaryTreeNode", binaryTreeNodeSchema, "binary_tree");
