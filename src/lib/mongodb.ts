import dns from "node:dns";
import mongoose from "mongoose";

// Works around a known Node.js 24-on-Windows bug where DNS SRV lookups
// (used by mongodb+srv:// connection strings) fail with querySrv
// ECONNREFUSED - forcing Node to query a public resolver directly instead
// of going through the Windows system resolver avoids it. Harmless on any
// other platform/Node version.
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const MONGODB_URI = process.env.MONGODB_URI;

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

// Reuse one connection across hot-reloads in dev and across server-action /
// server-component invocations in prod. Without this, Next.js's module
// system would open a fresh connection on every request.
declare global {
  // eslint-disable-next-line no-var
  var _mongooseCache: MongooseCache | undefined;
}

const cache: MongooseCache = global._mongooseCache ?? { conn: null, promise: null };
global._mongooseCache = cache;

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;

  if (!MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is not set. Add it to .env.local (see .env.example)."
    );
  }

  if (!cache.promise) {
    cache.promise = mongoose.connect(MONGODB_URI, { bufferCommands: false });
  }

  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    throw err;
  }

  // Self-heal stale indexes (dev/test only - never on a live prod DB).
  // A schema's `unique`/`sparse` options only shape a BRAND NEW index.
  // If an index with the same name already exists from before a schema
  // change (e.g. cnic/email/referral_code's unique index predating
  // `sparse: true` being added), Mongoose's autoIndex only CREATES
  // missing indexes - it never alters one that's already there. The old,
  // non-sparse index keeps treating every document that simply has no
  // cnic/email/referral_code as if it had cnic: null, so the second such
  // document ever inserted throws a false "duplicate key" error forever,
  // no matter how correct the schema file is. This rebuilds every
  // already-registered model's indexes to match its current schema the
  // first time the app connects, so a schema fix here actually takes
  // effect without a manual `db.<collection>.dropIndex(...)` in mongosh.
  if (process.env.NODE_ENV !== "production") {
    await Promise.all(
      Object.values(cache.conn.connection.models).map((model) =>
        model.syncIndexes().catch((err) => {
          console.warn(`[mongodb] syncIndexes failed for ${model.modelName}:`, err);
        })
      )
    );
  }

  return cache.conn;
}
