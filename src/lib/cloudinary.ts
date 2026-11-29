import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Deposit receipts (image or PDF) uploaded straight from the server action -
// the browser never sees the Cloudinary API secret. Stored under a
// per-user-prefixed public_id in the "receipts" folder. The returned URL is
// an ordinary public Cloudinary URL (unguessable id, but not access-gated) -
// good enough for now; ask if you want signed/authenticated delivery later.
export async function uploadReceipt(buffer: Buffer, userId: string): Promise<string> {
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    throw new Error(
      "Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET to .env.local."
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "receipts",
        public_id: `${userId}-${Date.now()}`,
        resource_type: "auto",
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary upload failed"));
          return;
        }
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}

// Optional profile picture, same upload-stream pattern as uploadReceipt
// above, kept in its own "profile-pics" folder. Always an image (unlike
// receipts, which also accept PDFs).
export async function uploadProfilePic(buffer: Buffer, userId: string): Promise<string> {
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    throw new Error(
      "Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET to .env.local."
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "profile-pics",
        public_id: `${userId}-${Date.now()}`,
        resource_type: "image",
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary upload failed"));
          return;
        }
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}

// Extracts {publicId, resourceType} out of an ordinary Cloudinary delivery
// URL, e.g. https://res.cloudinary.com/<cloud>/image/upload/v169.../receipts/<id>.jpg
// -> { publicId: "receipts/<id>", resourceType: "image" }. The URL always
// bakes in the REAL resource_type Cloudinary stored it as (never "auto" -
// that is only an upload-time instruction), so this is exact, not a guess.
function extractPublicId(url: string): { publicId: string; resourceType: string } | null {
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    const uploadIdx = parts.indexOf("upload");
    if (uploadIdx < 2) return null;
    const resourceType = parts[uploadIdx - 1];
    let rest = parts.slice(uploadIdx + 1);
    if (/^v\d+$/.test(rest[0] ?? "")) rest = rest.slice(1);
    if (rest.length === 0) return null;
    const last = rest[rest.length - 1].replace(/\.[^.]+$/, "");
    const publicId = [...rest.slice(0, -1), last].join("/");
    return { publicId, resourceType };
  } catch {
    return null;
  }
}

// Permanently removes one uploaded file (a profile picture or a deposit
// receipt) from Cloudinary, given the URL stored on the Profile/Deposit
// document. Used by deleteProfileAction (src/actions/admin.ts) so that
// deleting a person also clears their media out of Cloudinary storage,
// not just their database rows. Best-effort by design: a missing/invalid
// URL or a Cloudinary-side failure is swallowed (logged, not thrown) so
// it never blocks or reverses the account deletion itself.
export async function deleteCloudinaryAsset(url: string | null | undefined): Promise<void> {
  if (!url || !process.env.CLOUDINARY_CLOUD_NAME) return;
  const parsed = extractPublicId(url);
  if (!parsed) return;
  try {
    await cloudinary.uploader.destroy(parsed.publicId, {
      resource_type: parsed.resourceType as "image" | "video" | "raw",
    });
  } catch (err) {
    console.error(`Cloudinary delete failed for ${parsed.publicId}:`, err);
  }
}
