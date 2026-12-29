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

interface MongoCollectionLike<T> {
  findOne: (filter: Record<string, unknown>) => Promise<T | null>;
  updateOne: (
    filter: Record<string, unknown>,
    update: Record<string, unknown>,
    options?: { upsert?: boolean },
  ) => Promise<unknown>;
}

interface MongoDbLike {
  command: (cmd: Record<string, unknown>) => Promise<unknown>;
  collection: <T>(name: string) => MongoCollectionLike<T>;
}

interface MongoClientLike {
  connect: () => Promise<MongoClientLike>;
  db: (name: string) => MongoDbLike;
}

type MongoModule = {
  MongoClient: new (uri: string, options?: Record<string, unknown>) => MongoClientLike;
};

declare global {
  var __kredenceMongoClientPromise: Promise<MongoClientLike> | undefined;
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

async function loadMongoModule(): Promise<MongoModule | null> {
  try {
    const pkg = "mongodb";
    const mod = (await import(/* @vite-ignore */ pkg)) as Partial<MongoModule>;
    if (typeof mod?.MongoClient !== "function") {
      return null;
    }
    return mod as MongoModule;
  } catch {
    return null;
  }
}

async function getConnectedClient(): Promise<{
  client: MongoClientLike | null;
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

  const mod = await loadMongoModule();
  if (!mod) {
    return {
      client: null,
      status: {
        configured: true,
        driverInstalled: false,
        connected: false,
        database: dbName,
        error: "Run `npm install mongodb` to enable MongoDB connection.",
      },
    };
  }

  try {
    if (!globalThis.__kredenceMongoClientPromise || globalThis.__kredenceMongoUri !== uri) {
      const client = new mod.MongoClient(uri, {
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
  collection: MongoCollectionLike<SiteContentDocument> | null;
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

