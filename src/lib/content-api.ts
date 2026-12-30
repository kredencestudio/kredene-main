import { createServerFn } from "@tanstack/react-start";
import type { SiteContent } from "./content-store";

export const getSiteContentFn = createServerFn({ method: "GET" }).handler(async () => {
  const { getSiteContentServer } = await import("./content.server");
  return getSiteContentServer();
});

export const getBackendStatusFn = createServerFn({ method: "GET" }).handler(async () => {
  const { getBackendStatusServer } = await import("./content.server");
  return getBackendStatusServer();
});

export const getCloudinaryStatusFn = createServerFn({ method: "GET" }).handler(async () => {
  const { getCloudinaryStatusServer } = await import("./cloudinary.server");
  return getCloudinaryStatusServer();
});

export const saveSiteContentFn = createServerFn({ method: "POST" })
  .validator((data: SiteContent) => {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Invalid site content payload.");
    }
    return data;
  })
  .handler(async ({ data }) => {
    const { saveSiteContentServer } = await import("./content.server");
    return saveSiteContentServer(data);
  });

export const resetSiteContentFn = createServerFn({ method: "POST" }).handler(async () => {
  const { resetSiteContentServer } = await import("./content.server");
  return resetSiteContentServer();
});
