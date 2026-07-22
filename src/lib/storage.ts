import { createAdminClient } from "@/lib/supabase/admin";

export const POSTERS_BUCKET = "posters";

export async function ensurePostersBucket() {
  const admin = createAdminClient();
  const { data: buckets } = await admin.storage.listBuckets();
  const exists = buckets?.some((b) => b.name === POSTERS_BUCKET);
  if (!exists) {
    const { error } = await admin.storage.createBucket(POSTERS_BUCKET, {
      public: true,
      fileSizeLimit: 5 * 1024 * 1024,
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    });
    if (error && !error.message.toLowerCase().includes("already")) {
      throw error;
    }
  }
}

export async function uploadPoster(
  file: File,
  movieIdHint?: string,
): Promise<string> {
  await ensurePostersBucket();
  const admin = createAdminClient();

  const ext =
    file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ||
    "jpg";
  const safeExt = ["jpg", "jpeg", "png", "webp", "gif"].includes(ext)
    ? ext
    : "jpg";
  const path = `${movieIdHint || "new"}-${Date.now()}.${safeExt}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await admin.storage
    .from(POSTERS_BUCKET)
    .upload(path, buffer, {
      contentType: file.type || `image/${safeExt}`,
      upsert: true,
    });

  if (error) throw new Error(error.message);

  const { data } = admin.storage.from(POSTERS_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
