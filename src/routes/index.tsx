import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Nav, Hero, About, Services } from "@/components/kredence/sections-top";
import {
  Websites,
  Graphics,
  Videos,
  Logos,
  Brands,
  Industries,
  IndustryMarquee,
} from "@/components/kredence/sections-mid";
import { Process, Testimonials, FinalCTA, Footer } from "@/components/kredence/sections-end";
import { KredenceCursorLoader } from "@/components/kredence/kredence-cursor";
import { getSiteContentFn } from "@/lib/content-api";
import { setServerSiteContentCache } from "@/lib/content-store";

function BackendDisconnectedScreen({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  const router = useRouter();
  return (
    <div className="bg-paper text-charcoal grid min-h-screen place-items-center px-6 py-16">
      <div className="border-charcoal bg-card w-full max-w-md border-2 p-8 text-center shadow-sticker">
        <span className="bg-charcoal text-paper font-mono inline-block px-3 py-1 text-[10px] font-bold tracking-[0.22em] uppercase">
          Backend Offline
        </span>
        <h1 className="font-display text-charcoal mt-5 text-4xl leading-none uppercase">
          Database Not Connected
        </h1>
        <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
          {message || "Unable to connect to the backend database right now."}
        </p>
        <button
          type="button"
          onClick={() => {
            if (onRetry) {
              onRetry();
            } else {
              void router.invalidate();
            }
          }}
          className="bg-teal border-charcoal text-charcoal font-mono mt-6 inline-flex cursor-pointer items-center justify-center border-2 px-5 py-2.5 text-xs font-bold tracking-[0.18em] uppercase shadow-sticker transition-transform hover:-translate-y-0.5"
        >
          Retry Connection
        </button>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/")({
  loader: () => getSiteContentFn(),
  component: Index,
  errorComponent: ({ error, reset }) => (
    <BackendDisconnectedScreen
      message={error instanceof Error ? error.message : "Failed to connect to the backend."}
      onRetry={reset}
    />
  ),
  head: () => ({
    meta: [
      { title: "Kredence — Multidisciplinary Creative Studio" },
      {
        name: "description",
        content:
          "Kredence is a creative studio for branding, logo design, video editing, content, web design and marketing campaigns.",
      },
      { property: "og:title", content: "Kredence — Multidisciplinary Creative Studio" },
      {
        property: "og:description",
        content:
          "Branding, digital, content, video editing and marketing — built in-house by Kredence.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function Index() {
  const loaderData = Route.useLoaderData();
  if (!loaderData.ok) {
    return <BackendDisconnectedScreen message={loaderData.error} />;
  }

  setServerSiteContentCache(loaderData);

  return (
    <div className="bg-background text-foreground min-h-screen">
      <KredenceCursorLoader style="blob" />
      <Nav />
      <main>
        <Hero />
        <IndustryMarquee />
        <About />
        <Services />
        <Websites />
        <Graphics />
        <Videos />
        <Logos />
        <Brands />
        <Industries />
        <Process />
        <Testimonials />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
