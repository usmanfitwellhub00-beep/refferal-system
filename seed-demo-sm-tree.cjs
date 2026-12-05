// One-off helper for a client demo - creates a single new, INDEPENDENT
// Sale Manager account (a fresh chain root of its own, never attached to
// any real GM's tree - same pattern admin.ts's updateChainRoleAction
// uses for a brand-new chain root) plus a small downline reaching depth
// 9, so /dashboard/tree has something real to show.
//
// Run from the project root, on a machine with real internet access to
// your MongoDB Atlas cluster (NOT inside the Claude bridge VM, which has
// no route to Atlas at all):
//
//   node seed-demo-sm-tree.cjs              -> creates the demo tree, prints the SM's login code
//   node seed-demo-sm-tree.cjs --cleanup     -> deletes everything this script created
//
// Every record this creates has its full_name prefixed "DEMO - ", which
// is exactly what --cleanup matches on - nothing else in the real data
// is ever touched either way.
//
// Shape of the tree: fully branching (both wings) through level 6 (126
// members: 2+4+8+16+32+64), then one single-file chain continuing down
// through level 20 (14 more members) off the first level-6 branch - a
// literally complete tree reaching depth_level this far would need
// hundreds of thousands of members (step N needs 2^(N-1) people on EACH
// wing - see steps.ts - so a FULLY populated tree through step 16 alone
// is 131,070 members), nowhere near practical to seed or to look at on a
// phone screen. Branching through level 6 is enough to actually SEE the
// exponential shape (each level roughly doubling the last) rather than
// just the first couple of levels, while still being a few hundred
// records, not hundreds of thousands. The step-progress badge separately
// reads "16 of 16" - by writing the level_leg_counts rows directly (see
// the legCounts block below) rather than by actually growing the tree to
// a completed step-16 size. Wallets are a flat Rs 1000 placeholder each
// (the signup amount), not a simulated commission run - this is a
// structural/visual demo, not a financial one.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

function loadEnvLocal() {
  const envPath = path.join(__dirname, ".env.local");
  if (!fs.existsSync(envPath)) {
    console.error(".env.local not found - run this script from the project root.");
    process.exit(1);
  }
  const raw = fs.readFileSync(envPath, "utf-8");
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}
loadEnvLocal();

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("MONGODB_URI not found in .env.local.");
  process.exit(1);
}

const DEMO_PREFIX = "DEMO - ";
const MAX_DEPTH = 20;

// Minimal schemas mirroring src/models exactly (same field names and
// collection names) - kept standalone so this script has zero
// dependency on the app's own TS build/ts-node, which the bridge VM
// can't run anyway.
const ProfileSchema = new mongoose.Schema(
  {
    full_name: String,
    phone: String,
    password_hash: String,
    role: { type: String, default: "user" },
    is_gm: { type: Boolean, default: false },
    is_sm: { type: Boolean, default: false },
    sm_seats_remaining: { type: Number, default: 0 },
    sm_next_seat_number: { type: Number, default: 1 },
    sm_seats_granted_total: { type: Number, default: 0 },
    status: { type: String, default: "active" },
    referral_code: { type: String },
    profile_completed: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } }
);
const BinaryTreeNodeSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
    parent_id: { type: mongoose.Schema.Types.ObjectId, default: null },
    wing: { type: String, default: null },
    depth_level: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } }
);
const WalletSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
    main_balance: { type: Number, default: 0 },
    withdrawable_balance: { type: Number, default: 0 },
    total_earned: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: false, updatedAt: "updated_at" } }
);
const LevelLegCountSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, required: true },
  level: { type: Number, required: true, min: 1, max: 16 },
  wing: { type: String, enum: ["left", "right"], required: true },
  leg_count: { type: Number, default: 0 },
});

const Profile = mongoose.model("Profile", ProfileSchema, "profiles");
const BinaryTreeNode = mongoose.model("BinaryTreeNode", BinaryTreeNodeSchema, "binary_tree");
const Wallet = mongoose.model("Wallet", WalletSchema, "wallets");
const LevelLegCount = mongoose.model("LevelLegCount", LevelLegCountSchema, "level_leg_counts");

// NOT makeReferralCode's real slice(userId,0,8) algorithm - a MongoDB
// ObjectId's first 4 bytes are a unix-timestamp, shared by every
// document created in the same second, so this script's own tight back-
// to-back creates collide on that approach almost immediately (hit this
// for real on the first run). A random 8-hex-char code is the same
// shape (still matches CODE_RE in src/auth.ts, still a normal code-login)
// and is checked against both this run's own codes and the database
// before being assigned.
const usedCodesThisRun = new Set();
async function uniqueReferralCode() {
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = crypto.randomBytes(4).toString("hex").toUpperCase();
    if (usedCodesThisRun.has(candidate)) continue;
    const exists = await Profile.exists({ referral_code: candidate });
    if (!exists) {
      usedCodesThisRun.add(candidate);
      return candidate;
    }
  }
  throw new Error("Could not generate a unique referral code after 20 attempts.");
}

function randomPassword(length = 12) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

async function cleanup() {
  const demoProfiles = await Profile.find({ full_name: new RegExp("^" + DEMO_PREFIX) }, "_id").lean();
  const ids = demoProfiles.map((p) => p._id);
  if (ids.length === 0) {
    console.log("No demo records found - nothing to clean up.");
    return;
  }
  await BinaryTreeNode.deleteMany({ user_id: { $in: ids } });
  await Wallet.deleteMany({ user_id: { $in: ids } });
  await LevelLegCount.deleteMany({ user_id: { $in: ids } });
  await Profile.deleteMany({ _id: { $in: ids } });
  console.log(`Removed ${ids.length} demo profile(s) and their tree/wallet/step rows.`);
}

async function seed() {
  const existing = await Profile.countDocuments({ full_name: new RegExp("^" + DEMO_PREFIX) });
  if (existing > 0) {
    console.log(
      `Found ${existing} existing demo record(s) already - run "node seed-demo-sm-tree.cjs --cleanup" first if you want a fresh one.`
    );
    process.exit(1);
  }

  // 1. The demo Sale Manager - a brand-new, independent chain root.
  const sm = await Profile.create({
    full_name: `${DEMO_PREFIX}Sale Manager`,
    phone: "03000000000",
    password_hash: await bcrypt.hash(randomPassword(), 10),
    role: "user",
    is_gm: false,
    is_sm: true,
    sm_seats_remaining: 0,
    sm_seats_granted_total: 0,
    status: "active",
    profile_completed: true,
  });
  sm.referral_code = await uniqueReferralCode();
  await sm.save();

  await BinaryTreeNode.create({ user_id: sm._id, parent_id: null, wing: null, depth_level: 0 });
  await Wallet.create({ user_id: sm._id, main_balance: 1000, withdrawable_balance: 0, total_earned: 1000 });

  let created = 0;
  async function addChild(parentId, wing, depth) {
    created += 1;
    const member = await Profile.create({
      full_name: `${DEMO_PREFIX}Member ${created}`,
      phone: `030000${String(created).padStart(5, "0")}`,
      password_hash: await bcrypt.hash(randomPassword(), 10),
      role: "user",
      is_gm: false,
      is_sm: false,
      status: "active",
      profile_completed: true,
    });
    member.referral_code = await uniqueReferralCode();
    await member.save();
    await BinaryTreeNode.create({ user_id: member._id, parent_id: parentId, wing, depth_level: depth });
    await Wallet.create({ user_id: member._id, main_balance: 1000, withdrawable_balance: 0, total_earned: 1000 });
    return member._id;
  }

  // Levels 1-6, fully branching both wings (2+4+8+16+32+64 = 126
  // members) - enough levels to make the doubling-each-level growth
  // actually visible, still a small, fast seed.
  const FULL_BRANCH_DEPTH = 6;
  let level = [{ id: sm._id }];
  for (let depth = 1; depth <= FULL_BRANCH_DEPTH; depth++) {
    const next = [];
    for (const node of level) {
      next.push({ id: await addChild(node.id, "left", depth) });
      next.push({ id: await addChild(node.id, "right", depth) });
    }
    level = next;
  }

  // One deep chain, levels FULL_BRANCH_DEPTH+1 through MAX_DEPTH,
  // continuing off the first level-6 node (the root's
  // left-left-left-left-left-left branch) - purely to give the tree UI
  // something deep and narrow to render (single-child links all the way
  // down), well past the depths exercised by the branching portion above.
  let tailParent = level[0].id;
  for (let depth = FULL_BRANCH_DEPTH + 1; depth <= MAX_DEPTH; depth++) {
    const wing = depth % 2 === 0 ? "left" : "right";
    tailParent = await addChild(tailParent, wing, depth);
  }

  // Step-progress counters (level_leg_counts) for the SM root, so the
  // Overview tab's "Your network steps" strip reads "Step 16 of 16"
  // (TOTAL_STEPS in src/lib/steps.ts) - deliberately NOT derived from
  // the actual tree above (which only has a handful of real members per
  // level, not the 2^(level-1) per wing a genuinely complete level
  // needs): these are plain data rows read straight by
  // computeStepProgress(), not a live commission run, so nothing gets
  // paid out for them and nothing elsewhere cross-checks them against
  // real downline counts. This is what lets the demo show "fully maxed
  // out" step math without an actually-complete (131,070-member) tree.
  const legCounts = [];
  for (let lvl = 1; lvl <= 16; lvl++) {
    const capacityPerWing = 2 ** (lvl - 1);
    legCounts.push({ level: lvl, wing: "left", leg_count: capacityPerWing });
    legCounts.push({ level: lvl, wing: "right", leg_count: capacityPerWing });
  }
  await LevelLegCount.insertMany(legCounts.map((lc) => ({ user_id: sm._id, ...lc })));

  console.log(`Created demo Sale Manager - login code: ${sm.referral_code}`);
  console.log(`Created ${created} demo downline member(s), reaching depth ${MAX_DEPTH}.`);
  console.log(`Log in at /login with this code (same code login GM/SM already use): ${sm.referral_code}`);
}

async function main() {
  await mongoose.connect(MONGODB_URI);
  try {
    if (process.argv.includes("--cleanup")) {
      await cleanup();
    } else {
      await seed();
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error("Failed:", err);
  process.exit(1);
});
