import { MongoClient, type Collection } from "mongodb";
import { readServerEnv } from "./admin-auth.server";

export interface MongoBackendStatus {
  configured: boolean;
  driverInstalled: boolean;
  connected: boolean;
  database: string;
  error?: string;
}

export interface SiteContentDocument {
  _id: string;
  data: unknown;
  updatedAt: Date;
}

declare global {
  var __kredenceMongoClientPromise: Promise<MongoClient> | undefined;
  var __kredenceMongoUri: string | undefined;
}

const DEFAULT_DB_NAME = "kredence";
const COLLECTION_NAME = "site_content";

function sanitizeMongoError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  // Scrub credentials if any driver error echoes part of the connection URI
  return raw.replace(/\/\/([^/:@\s]+):([^/@\s]+)@/g, "//***:***@");
}

function getMongoConfig() {
  const uri = readServerEnv("MONGODB_URI").trim();
  const dbName = readServerEnv("MONGODB_DB").trim() || DEFAULT_DB_NAME;
  return { uri, dbName };
}

async function getConnectedClient(): Promise<{
  client: MongoClient | null;
  status: MongoBackendStatus;
}> {
  const { uri, dbName } = getMongoConfig();
  if (!uri) {
    return {
      client: null,
      status: {
        configured: false,
        driverInstalled: true,
        connected: false,
        database: dbName,
      },
    };
  }

  try {
    if (!globalThis.__kredenceMongoClientPromise || globalThis.__kredenceMongoUri !== uri) {
      const client = new MongoClient(uri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
        maxPoolSize: 10,
      });
      globalThis.__kredenceMongoUri = uri;
      globalThis.__kredenceMongoClientPromise = client.connect().catch((err) => {
        globalThis.__kredenceMongoClientPromise = undefined;
        throw err;
      });
    }

    const client = await globalThis.__kredenceMongoClientPromise;
    return {
      client,
      status: {
        configured: true,
        driverInstalled: true,
        connected: true,
        database: dbName,
      },
    };
  } catch (err) {
    globalThis.__kredenceMongoClientPromise = undefined;
    return {
      client: null,
      status: {
        configured: true,
        driverInstalled: true,
        connected: false,
        database: dbName,
        error: sanitizeMongoError(err),
      },
    };
  }
}

export async function getMongoStatus(): Promise<MongoBackendStatus> {
  const { client, status } = await getConnectedClient();
  if (!client) return status;
  try {
    await client.db(status.database).command({ ping: 1 });
    return status;
  } catch (err) {
    globalThis.__kredenceMongoClientPromise = undefined;
    return {
      ...status,
      connected: false,
      error: sanitizeMongoError(err),
    };
  }
}

export async function getSiteContentCollection(): Promise<{
  collection: Collection<SiteContentDocument> | null;
  status: MongoBackendStatus;
}> {
  const { client, status } = await getConnectedClient();
  if (!client) {
    return { collection: null, status };
  }
  return {
    collection: client.db(status.database).collection<SiteContentDocument>(COLLECTION_NAME),
    status,
  };
}
