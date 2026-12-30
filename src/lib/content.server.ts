import { getRequestHeader, getRequestProtocol } from "@tanstack/react-start/server";
import { checkAdminAuthFromRequest, readServerEnv } from "./admin-auth.server";
import {
  DEFAULT_SITE_CONTENT,
  mergeSiteContentWithDefaults,
  type SiteContent,
} from "./content-store";
import { getMongoStatus, getSiteContentCollection, type MongoBackendStatus } from "./mongo.server";

const CONTENT_DOC_ID = "studio_main";
const MAX_BSON_PAYLOAD_BYTES = 14 * 1024 * 1024; // Safety margin below MongoDB's 16 MB BSON limit

const REQUIRED_KEYS: ReadonlyArray<keyof SiteContent> = [
  "nav",
  "hero",
  "about",
  "services",
  "sites",
  "graphics",
  "reels",
  "logos",
  "brands",
  "process",
  "testimonials",
  "footer",
];

function isValidSiteContentPayload(raw: unknown): raw is Partial<SiteContent> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const record = raw as Record<string, unknown>;
  return REQUIRED_KEYS.every((key) => record[key] !== undefined && record[key] !== null);
}

export function resolveSiteOrigin(request?: Request): string {
  const configured = readServerEnv("SITE_URL").trim().replace(/\/+$/, "");
  if (configured) return configured;

  if (request) {
    const fwdHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const fwdProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    if (fwdHost) {
      return `${fwdProto || "https"}://${fwdHost}`;
    }
    try {
      return new URL(request.url).origin;
    } catch {
      return "";
    }
  }

  try {
    const host = (getRequestHeader("x-forwarded-host") || getRequestHeader("host"))
      ?.split(",")[0]
      ?.trim();
    if (host) {
      const proto =
        getRequestHeader("x-forwarded-proto")?.split(",")[0]?.trim() || getRequestProtocol();
      return `${proto}://${host}`;
    }
  } catch {
    // Request context unavailable outside HTTP handler
  }
  return "";
}

export type SiteContentServerResult =
  | {
      ok: true;
      content: SiteContent;
      source: "mongodb";
      origin: string;
      updatedAt: string | null;
      status: MongoBackendStatus;
    }
  | {
      ok: false;
      source: "disconnected";
      origin: string;
      error: string;
      status: MongoBackendStatus;
    };

export async function getSiteContentServer(request?: Request): Promise<SiteContentServerResult> {
  const origin = resolveSiteOrigin(request);
  const { collection, status } = await getSiteContentCollection();
  if (!collection) {
    return {
      ok: false,
      source: "disconnected",
      origin,
      error:
        status.error || "MongoDB is not connected. Set MONGODB_URI and ensure MongoDB is running.",
      status,
    };
  }

  try {
    const existing = await collection.findOne({ _id: CONTENT_DOC_ID });
    if (!existing || !existing.data) {
      return {
        ok: false,
        source: "disconnected",
        origin,
        error: 'Site content document "studio_main" not found in MongoDB.',
        status,
      };
    }

    const merged = mergeSiteContentWithDefaults(existing.data);
    const updatedIso =
      existing.updatedAt instanceof Date
        ? existing.updatedAt.toISOString()
        : typeof existing.updatedAt === "string"
          ? existing.updatedAt
          : null;

    return {
      ok: true,
      content: merged,
      source: "mongodb",
      origin,
      updatedAt: updatedIso,
      status,
    };
  } catch (err) {
    return {
      ok: false,
      source: "disconnected",
      origin,
      error: err instanceof Error ? err.message : "Failed to fetch site content from MongoDB.",
      status: {
        ...status,
        connected: false,
        error: err instanceof Error ? err.message : "Failed to fetch site content from MongoDB.",
      },
    };
  }
}

export async function saveSiteContentServer(
  rawContent: unknown,
  request?: Request,
): Promise<{
  ok: boolean;
  storage?: "mongodb";
  content?: SiteContent;
  updatedAt?: string;
  error?: string;
}> {
  const { authenticated } = await checkAdminAuthFromRequest(request);
  if (!authenticated) {
    return { ok: false, error: "Admin session expired. Please unlock again." };
  }

  if (!isValidSiteContentPayload(rawContent)) {
    return { ok: false, error: "Invalid site content payload." };
  }

  const normalized = mergeSiteContentWithDefaults(rawContent);
  const byteSize = new TextEncoder().encode(JSON.stringify(normalized)).byteLength;
  if (byteSize > MAX_BSON_PAYLOAD_BYTES) {
    return {
      ok: false,
      error: "Content exceeds 14 MB limit. Replace large embedded images with image URLs.",
    };
  }

  const { collection, status } = await getSiteContentCollection();
  if (!collection) {
    return {
      ok: false,
      error: status.error || "MongoDB is not connected. Set MONGODB_URI in your environment.",
    };
  }

  try {
    const now = new Date();
    await collection.updateOne(
      { _id: CONTENT_DOC_ID },
      { $set: { data: normalized, updatedAt: now } },
      { upsert: true },
    );
    return {
      ok: true,
      storage: "mongodb",
      content: normalized,
      updatedAt: now.toISOString(),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save site content to MongoDB.",
    };
  }
}

export async function resetSiteContentServer(request?: Request): Promise<{
  ok: boolean;
  storage?: "mongodb";
  content?: SiteContent;
  updatedAt?: string;
  error?: string;
}> {
  const { authenticated } = await checkAdminAuthFromRequest(request);
  if (!authenticated) {
    return { ok: false, error: "Admin session expired. Please unlock again." };
  }

  const { collection, status } = await getSiteContentCollection();
  if (!collection) {
    return {
      ok: false,
      error: status.error || "MongoDB is not connected. Set MONGODB_URI in your environment.",
    };
  }

  try {
    const now = new Date();
    await collection.updateOne(
      { _id: CONTENT_DOC_ID },
      { $set: { data: DEFAULT_SITE_CONTENT, updatedAt: now } },
      { upsert: true },
    );
    return {
      ok: true,
      storage: "mongodb",
      content: DEFAULT_SITE_CONTENT,
      updatedAt: now.toISOString(),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to reset site content in MongoDB.",
    };
  }
}

export async function getBackendStatusServer(): Promise<MongoBackendStatus> {
  return getMongoStatus();
}
