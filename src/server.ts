import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

async function handleSeoRequest(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (request.method !== "GET" && request.method !== "HEAD") return null;

  if (url.pathname === "/sitemap.xml") {
    const { resolveSiteOrigin } = await import("./lib/content.server");
    const origin = resolveSiteOrigin(request) || url.origin;
    const lastmod = new Date().toISOString().slice(0, 10);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin.replace(/\/+$/, "")}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
    return new Response(xml, {
      status: 200,
      headers: {
        "content-type": "application/xml; charset=utf-8",
        "cache-control": "public, max-age=3600",
      },
    });
  }

  if (url.pathname === "/robots.txt") {
    const { resolveSiteOrigin } = await import("./lib/content.server");
    const origin = resolveSiteOrigin(request) || url.origin;
    const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/

Sitemap: ${origin.replace(/\/+$/, "")}/sitemap.xml
`;
    return new Response(body, {
      status: 200,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "public, max-age=3600",
      },
    });
  }

  return null;
}

async function handleApiRequest(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/")) return null;

  if (url.pathname === "/api/ping" && (request.method === "GET" || request.method === "HEAD")) {
    return jsonResponse({ ok: true, ts: Date.now() }, 200);
  }

  if (url.pathname === "/api/health" && request.method === "GET") {
    const { getBackendStatusServer } = await import("./lib/content.server");
    const status = await getBackendStatusServer();
    return jsonResponse({ ok: status.connected, ...status }, 200);
  }

  if (url.pathname === "/api/content") {
    const { getSiteContentServer, saveSiteContentServer } = await import("./lib/content.server");
    if (request.method === "GET") {
      try {
        const data = await getSiteContentServer(request);
        return jsonResponse(data, data.ok ? 200 : 503);
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error:
              err instanceof Error ? err.message : "Failed to fetch site content from MongoDB.",
          },
          503,
        );
      }
    }
    if (request.method === "PUT" || request.method === "POST") {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ ok: false, error: "Invalid JSON body." }, 400);
      }
      const res = await saveSiteContentServer(body, request);
      const status = res.ok ? 200 : res.error?.includes("session expired") ? 401 : 400;
      return jsonResponse(res, status);
    }
  }

  if (url.pathname === "/api/cloudinary/status" && request.method === "GET") {
    const { getCloudinaryStatusServer } = await import("./lib/cloudinary.server");
    return jsonResponse(getCloudinaryStatusServer(), 200);
  }

  if (url.pathname === "/api/cloudinary/upload" && request.method === "POST") {
    const { uploadToCloudinaryServer } = await import("./lib/cloudinary.server");
    const res = await uploadToCloudinaryServer(request);
    const status = res.ok ? 200 : res.error?.includes("session expired") ? 401 : 400;
    return jsonResponse(res, status);
  }

  if (url.pathname === "/api/content/reset" && request.method === "POST") {
    const { resetSiteContentServer } = await import("./lib/content.server");
    const res = await resetSiteContentServer(request);
    const status = res.ok ? 200 : res.error?.includes("session expired") ? 401 : 400;
    return jsonResponse(res, status);
  }

  return jsonResponse({ ok: false, error: "Not found" }, 404);
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    if (env && typeof env === "object") {
      (globalThis as Record<string, unknown>)["__kredenceRuntimeEnv"] = env;
    }
    try {
      const seoRes = await handleSeoRequest(request);
      if (seoRes) return seoRes;

      const apiRes = await handleApiRequest(request);
      if (apiRes) return apiRes;

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
