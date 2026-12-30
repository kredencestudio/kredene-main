import { checkAdminAuthFromRequest, readServerEnv } from "./admin-auth.server";

export interface CloudinaryStatus {
  configured: boolean;
  cloudName: string;
}

export interface CloudinaryUploadResult {
  ok: boolean;
  url?: string;
  publicId?: string;
  resourceType?: string;
  bytes?: number;
  error?: string;
}

function getCloudinaryConfig() {
  const cloudName = readServerEnv("CLOUDINARY_CLOUD_NAME").trim();
  const apiKey = readServerEnv("CLOUDINARY_API_KEY").trim();
  const apiSecret = readServerEnv("CLOUDINARY_API_SECRET").trim();
  return { cloudName, apiKey, apiSecret };
}

export function getCloudinaryStatusServer(): CloudinaryStatus {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  return {
    configured: Boolean(cloudName && apiKey && apiSecret),
    cloudName,
  };
}

async function sha1Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function uploadToCloudinaryServer(request: Request): Promise<CloudinaryUploadResult> {
  const { authenticated } = await checkAdminAuthFromRequest(request);
  if (!authenticated) {
    return { ok: false, error: "Admin session expired. Please unlock again." };
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  if (!cloudName || !apiKey || !apiSecret) {
    return {
      ok: false,
      error: "Cloudinary credentials are not configured in .env.",
    };
  }

  let incoming: FormData;
  try {
    incoming = await request.formData();
  } catch {
    return { ok: false, error: "Expected multipart/form-data with a file." };
  }

  const file = incoming.get("file");
  if (!file || !(file instanceof Blob) || file.size === 0) {
    return { ok: false, error: "No file provided for upload." };
  }

  const folderRaw = incoming.get("folder");
  const folder = typeof folderRaw === "string" && folderRaw.trim() ? folderRaw.trim() : "kredence";
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = await sha1Hex(`folder=${folder}&timestamp=${timestamp}${apiSecret}`);

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", apiKey);
  form.append("timestamp", timestamp);
  form.append("folder", folder);
  form.append("signature", signature);

  try {
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/auto/upload`,
      {
        method: "POST",
        body: form,
      },
    );
    const json = (await res.json()) as {
      secure_url?: string;
      public_id?: string;
      resource_type?: string;
      bytes?: number;
      error?: { message?: string };
    };

    if (!res.ok || !json.secure_url) {
      return {
        ok: false,
        error: json.error?.message || `Cloudinary upload failed (${res.status})`,
      };
    }

    return {
      ok: true,
      url: json.secure_url,
      ...(json.public_id ? { publicId: json.public_id } : {}),
      ...(json.resource_type ? { resourceType: json.resource_type } : {}),
      ...(typeof json.bytes === "number" ? { bytes: json.bytes } : {}),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to upload to Cloudinary.",
    };
  }
}
