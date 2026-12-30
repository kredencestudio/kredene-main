import type { SiteContent } from "./content-store";

export const SITE_TITLE = "Kredence — Multidisciplinary Creative Studio";
export const SITE_DESCRIPTION =
  "Kredence is a Mumbai-based creative studio for branding, logo design, video editing, content, web design and marketing campaigns.";
export const OG_IMAGE_PATH = "/og-image.jpg";

export function joinOriginUrl(origin: string, path: string): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return cleanOrigin ? `${cleanOrigin}${cleanPath}` : cleanPath;
}

export function buildStudioJsonLd(content: SiteContent, origin: string): string {
  const baseUrl = origin ? `${origin.replace(/\/+$/, "")}/` : undefined;
  const logoUrl = origin ? joinOriginUrl(origin, "/logo_white.png") : "/logo_white.png";
  const imageUrl = origin ? joinOriginUrl(origin, OG_IMAGE_PATH) : OG_IMAGE_PATH;
  const sameAs = [content.contact.instagram, content.contact.linkedin].filter(
    (link) => Boolean(link) && !/^https:\/\/(instagram|linkedin)\.com\/?$/i.test(link.trim()),
  );

  const brandName = content.nav.brandName
    ? content.nav.brandName.charAt(0).toUpperCase() + content.nav.brandName.slice(1)
    : "Kredence";

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        "@id": baseUrl ? `${baseUrl}#organization` : "#organization",
        name: brandName,
        description: content.footer.summary || content.contact.tagline || SITE_DESCRIPTION,
        ...(baseUrl ? { url: baseUrl } : {}),
        logo: logoUrl,
        image: imageUrl,
        email: content.contact.email,
        telephone: content.contact.phone,
        address: {
          "@type": "PostalAddress",
          addressLocality: "Mumbai",
          addressRegion: "MH",
          addressCountry: "IN",
        },
        ...(sameAs.length > 0 ? { sameAs } : {}),
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Studio Services",
          itemListElement: content.services.items.map((srv) => ({
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: srv.title,
              description: srv.blurb,
            },
          })),
        },
      },
      {
        "@type": "WebSite",
        "@id": baseUrl ? `${baseUrl}#website` : "#website",
        name: brandName,
        ...(baseUrl ? { url: baseUrl } : {}),
        description: content.footer.summary || SITE_DESCRIPTION,
      },
    ],
  };

  return JSON.stringify(schema).replace(/</g, "\\u003c");
}

