#!/usr/bin/env node
// One-off / reusable helper for local testing: creates or updates a
// staff login directly in MongoDB, bypassing the registration flow (which
// requires a referral link + deposit approval). Connects using MONGODB_URI
// from .env.local (pass it via `node --env-file=.env.local ...`).
//
// Usage: node --env-file=.env.local scripts/seed-admin.mjs <email> <password> [role]

import dns from "node:dns";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// Works around a known Node.js 24-on-Windows bug where DNS SRV lookups
// (used by mongodb+srv:// connection strings) fail with querySrv
// ECONNREFUSED - forcing Node to query a public resolver directly instead
// of going through the Windows system resolver avoids it.
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const [, , emailArg, passwordArg, roleArg = "admin"] = process.argv;

if (!emailArg || !passwordArg) {
  console.error("Usage: node --env-file=.env.local scripts/seed-admin.mjs <email> <password> [role]");
  process.exit(1);
}

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is not set - check .env.local");
  process.exit(1);
}

const profileSchema = new mongoose.Schema(
  {
    full_name: String,
    cnic: { type: String, unique: true },
    phone: String,
    email: { type: String, unique: true, lowercase: true, trim: true },
    password_hash: String,
    payment_method: String,
    account_title: String,
    account_number: String,
    role: String,
    status: String,
    referral_code: { type: String, unique: true, sparse: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false }, collection: "profiles" }
);

const Profile = mongoose.models.Profile || mongoose.model("Profile", profileSchema);

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);

  const normalizedEmail = emailArg.toLowerCase();
  const passwordHash = await bcrypt.hash(passwordArg, 10);

  // Prefer replacing whichever account currently holds this role (the
  // oldest one, i.e. "the first one") - falls back to matching by email,
  // falls back to creating a brand new profile.
  let target =
    (await Profile.findOne({ role: roleArg }).sort({ created_at: 1 })) ||
    (await Profile.findOne({ email: normalizedEmail }));

  if (target) {
    const previousEmail = target.email;
    target.email = normalizedEmail;
    target.password_hash = passwordHash;
    target.role = roleArg;
    target.status = "active";
    await target.save();
    console.log(`Updated profile ${target._id} (was "${previousEmail}") -> email=${normalizedEmail}, role=${roleArg}`);
  } else {
    target = await Profile.create({
      full_name: "Admin",
      cnic: `seed-${Date.now()}`,
      phone: "03000000000",
      email: normalizedEmail,
      password_hash: passwordHash,
      payment_method: "easypaisa",
      account_title: "Admin",
      account_number: "0000000000000",
      role: roleArg,
      status: "active",
    });
    console.log(`Created new profile ${target._id} -> email=${normalizedEmail}, role=${roleArg}`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
