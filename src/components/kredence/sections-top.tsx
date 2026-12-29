import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Sparkles, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSiteContent } from "@/lib/content-store";
import {
  AppleScrubText,
  AppleText,
  Reveal,
  SectionHeader,
  useCursorParallax,
  PlaceholderBlock,
} from "./bits";
import { RajmaChawalPlate } from "./rajma-chawal";

export function Nav() {
  const { content } = useSiteContent();
  const nav = content.nav;
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const updateScrollVars = () => {
      raf = 0;
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, y / max));
      const rootStyle = document.documentElement.style;
      rootStyle.setProperty("--ghost-shift", `${(Math.sin(y * 0.0035) * 7).toFixed(2)}px`);
      rootStyle.setProperty("--scroll-spin", `${((y * 0.05) % 360).toFixed(2)}deg`);
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress})`;
      }
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateScrollVars);
    };

    updateScrollVars();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <header className="bg-paper/85 border-charcoal/15 sticky top-0 z-50 border-b backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-4">
        <a href="#top" className="group flex items-center gap-2">
          <span className="font-display text-charcoal text-2xl tracking-tight">
            {nav.brandName || "KREDENCE"}
          </span>
        </a>
        <ul className="hidden items-center gap-9 md:flex">
          {nav.links.map((item) => (
            <li key={item.label}>
              <a
                href={item.href}
                className="nav-link font-mono text-charcoal text-xs tracking-[0.2em] uppercase"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <a
          href={nav.ctaHref || "#contact"}
          className="bg-teal font-mono text-charcoal group inline-flex items-center gap-2 border-2 border-transparent px-4 py-2 text-xs tracking-[0.18em] uppercase transition-all duration-300 hover:border-charcoal hover:shadow-sticker"
        >
          {nav.ctaText || "Let's Talk"}
          <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
        </a>
      </nav>
      {/* Live scroll progress indicator */}
      <div
        ref={barRef}
        aria-hidden="true"
        style={{ transform: "scaleX(0)" }}
        className="bg-teal h-[2.5px] w-full origin-left"
      />
    </header>
  );
}

const SUNBURST_RAYS = Array.from({ length: 16 }, (_, i) => {
  const start = ((i * 22.5 - 90) * Math.PI) / 180;
  const end = start + (11.25 * Math.PI) / 180;
  const r = 1500;
  const x1 = (Math.cos(start) * r).toFixed(2);
  const y1 = (Math.sin(start) * r).toFixed(2);
  const x2 = (Math.cos(end) * r).toFixed(2);
  const y2 = (Math.sin(end) * r).toFixed(2);
  return `M 0 0 L ${x1} ${y1} L ${x2} ${y2} Z`;
}).join(" ");

export function Hero() {
  const { content } = useSiteContent();
  const hero = content.hero;
  const p = useCursorParallax(18);

  return (
    <section
      id="top"
      className="bg-paper relative overflow-hidden px-6 pt-16 pb-24 lg:pt-24 lg:pb-28"
    >
      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Left: Editorial Headline + CTAs */}
        <div className="relative z-10 lg:col-span-7">
          <Reveal rotate={0} className="mb-7 flex flex-wrap items-center gap-3">
            <span className="sticker font-mono text-charcoal inline-block -rotate-1 px-3 py-1 text-[11px] tracking-[0.22em] uppercase">
              {hero.badge}
            </span>
            <span className="border-charcoal/20 bg-paper font-mono text-charcoal/75 inline-flex items-center gap-2 border px-3 py-1 text-[10px] tracking-[0.2em] uppercase">
              <span className="bg-teal size-2 animate-pulse rounded-full" />
              In-House Studio
            </span>
          </Reveal>

          <h1 className="font-display text-charcoal text-[3rem] leading-[0.88] sm:text-7xl xl:text-[6.25rem]">
            <AppleText text={hero.titleLine1} staggerMs={65} />
            <br />
            <AppleText text={hero.titleLine2} staggerMs={65} initialDelay={90} />{" "}
            <span className="bg-teal text-charcoal font-display inline-block -rotate-2 px-4 py-1 tracking-tight shadow-sticker">
              <AppleText text={hero.humorHighlight} staggerMs={65} initialDelay={150} />
            </span>
            <br />
            <span className="font-body text-charcoal/90 mt-5 block text-xl font-medium tracking-tight sm:text-3xl">
              <span className="marker-underline text-charcoal">
                <AppleText text={hero.subHighlight} staggerMs={35} initialDelay={220} />
              </span>{" "}
              <span className="font-mono text-teal font-bold">{hero.subHighlightTag}</span>
            </span>
          </h1>

          <div className="mt-7 max-w-xl">
            <p className="text-muted-foreground text-base leading-relaxed sm:text-lg">
              <AppleText text={hero.description} staggerMs={16} initialDelay={260} />
            </p>
          </div>

          <Reveal delay={190} rotate={0} className="mt-9 flex flex-wrap items-center gap-4">
            <a
              href={hero.primaryCtaHref || "#work"}
              className="bg-charcoal text-paper font-mono group inline-flex items-center gap-3 px-6 py-4 text-xs tracking-[0.2em] uppercase transition-colors duration-300 hover:bg-teal hover:text-charcoal"
            >
              {hero.primaryCtaText || "See The Work"}
              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
            </a>
            <a
              href={hero.secondaryCtaHref || "#services"}
              className="sticker font-mono text-charcoal inline-flex items-center gap-2 px-6 py-4 text-xs tracking-[0.2em] uppercase"
            >
              <Sparkles className="text-teal size-4" /> {hero.secondaryCtaText || "What We Do"}
            </a>
          </Reveal>

          <Reveal delay={240} rotate={0} className="border-charcoal/15 mt-10 pt-6">
            <div className="flex flex-wrap items-center gap-2">
              {["Branding", "Video Editing", "Social", "Web Design", "Campaigns"].map((cap, i) => (
                <span
                  key={cap}
                  className="border-charcoal/15 bg-paper/80 font-mono text-charcoal/70 border px-2.5 py-1 text-[10px] tracking-[0.18em] uppercase"
                >
                  0{i + 1} · {cap}
                </span>
              ))}
            </div>
          </Reveal>
        </div>

        {/* Right: Open Showcase — Rotating Quiet Sunburst + Rajma Chawal Plate */}
        <div className="relative z-0 lg:col-span-5">
          {/* Rotating quiet sunburst rays centered behind the plate */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 z-0 size-[260vmax] max-w-none -translate-x-1/2 -translate-y-1/2"
          >
            <svg viewBox="-1000 -1000 2000 2000" className="sunburst-spin h-full w-full">
              <path d={SUNBURST_RAYS} fill="rgba(100, 190, 207, 0.22)" />
            </svg>
          </div>

          <Reveal delay={120} rotate={0} className="relative z-10">
            <div className="relative mx-auto max-w-[30rem] py-6">
              {/* Crisp flat teal disc behind the plate at the sunburst hub */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 size-[23rem] -translate-x-1/2 -translate-y-1/2 rounded-full sm:size-[27.5rem]"
                style={{
                  backgroundColor: "color-mix(in oklab, var(--teal) 42%, var(--paper))",
                }}
              />

              {/* Main Interactive Rajma Chawal Canvas */}
              <div className="relative z-10 mx-auto w-full max-w-[26rem]">
                <RajmaChawalPlate />
              </div>

              {/* Floating studio photo (top-left) */}
              <div
                aria-hidden="true"
                style={{ transform: `translate3d(${p.x * 0.45}px, ${p.y * 0.45}px, 0)` }}
                className="pointer-events-none absolute -top-3 -left-3 z-20 hidden w-36 sm:block lg:w-40"
              >
                <div className="tape bg-card border-charcoal/25 -rotate-6 border p-2 shadow-lift">
                  <PlaceholderBlock
                    label="Photo"
                    image={hero.photoImage}
                    alt={hero.photoTag || "Studio photo"}
                    className="h-28 sm:h-32"
                  />
                  <p className="font-mono text-charcoal/65 mt-1.5 truncate text-[10px] tracking-widest uppercase">
                    {hero.photoTag || "shoot_01.jpg"}
                  </p>
                </div>
              </div>

              {/* Floating reel preview (bottom-right) */}
              <div
                aria-hidden="true"
                style={{ transform: `translate3d(${-p.x * 0.45}px, ${-p.y * 0.45}px, 0)` }}
                className="pointer-events-none absolute -right-3 bottom-0 z-20 hidden w-36 sm:block lg:w-40"
              >
                <div className="bg-card border-charcoal/25 rotate-6 border p-2 shadow-lift">
                  <div className="relative">
                    <PlaceholderBlock
                      label="Reel"
                      image={hero.reelImage}
                      alt={hero.reelTag || "Reel preview"}
                      className="h-28 sm:h-32"
                    />
                    <span className="bg-teal text-charcoal border-charcoal absolute right-2 bottom-2 grid size-6 place-items-center border">
                      <Play className="size-3 fill-current" />
                    </span>
                  </div>
                  <p className="font-mono text-charcoal/65 mt-1.5 truncate text-[10px] tracking-widest uppercase">
                    {hero.reelTag || "edit_v3.mp4"}
                  </p>
                </div>
              </div>

              {/* Sticky Note Prompt */}
              <div className="bg-teal border-charcoal font-mono text-charcoal pointer-events-none absolute bottom-1 left-2 z-30 -rotate-3 border-2 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sticker">
                Hover plate to mix
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function About() {
  const { content } = useSiteContent();
  const about = content.about;

  return (
    <section id="about" className="bg-paper-dim border-charcoal/15 border-y px-6 py-28">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          index={about.header.index}
          label={about.header.label}
          title={about.header.title}
          ghost={about.header.ghost}
          note={about.header.note}
        />

        <div className="grid gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-5" rotate={-2}>
            <div className="tape bg-card border-charcoal/20 relative border p-3 shadow-paper transition-transform duration-500 hover:rotate-1">
              <PlaceholderBlock
                label={about.photoLabel || "Studio Photo"}
                image={about.photoImage}
                alt={about.photoLabel || about.photoTag || "Studio Photo"}
                className="h-56 sm:h-72"
                imageClassName="object-[center_30%]"
              />
              <p className="font-mono text-charcoal/60 mt-3 text-[10px] tracking-[0.2em] uppercase">
                {about.photoTag || "the_desk.jpg"}
              </p>
              <span className="bg-teal font-mono text-charcoal absolute -right-5 -bottom-6 rotate-[-6deg] px-3 py-2 text-[10px] tracking-widest uppercase shadow-sticker">
                {about.photoYear || "2026"}
              </span>
            </div>
          </Reveal>

          <div className="space-y-8 lg:col-span-7">
            <p className="font-display text-charcoal text-4xl leading-[0.95] md:text-5xl">
              <AppleScrubText text={about.headline} />
            </p>
            <p className="text-muted-foreground max-w-2xl leading-relaxed">
              <AppleScrubText text={about.description} />
            </p>
            <div className="flex flex-wrap gap-4">
              {about.stats.map((s, i) => (
                <Reveal key={`${s.k}-${i}`} delay={120 + i * 80} rotate={i % 2 ? 2 : -2}>
                  <div className="sticker px-5 py-4">
                    <p className="font-display text-charcoal text-3xl">{s.k}</p>
                    <p className="font-mono text-charcoal/60 text-[10px] tracking-[0.2em] uppercase">
                      {s.v}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
            {about.handwrittenNote && (
              <Reveal delay={200} rotate={0}>
                <div className="relative inline-block">
                  <p className="font-mono text-teal text-sm -rotate-2">
                    {about.handwrittenNote}
                  </p>
                </div>
              </Reveal>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export { Services } from "./services-puzzle";
