import { useEffect, useRef, useState, type RefObject } from "react";
import { ArrowUpRight, Sparkles, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSiteContent } from "@/lib/content-store";
import {
  AppleScrubText,
  AppleText,
  Reveal,
  SectionHeader,
  PlaceholderBlock,
} from "./bits";
import { RajmaChawalPlate } from "./rajma-chawal";

export function Nav() {
  const { content } = useSiteContent();
  const nav = content.nav;
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const ghostNodes = document.getElementsByClassName("ghost-text") as HTMLCollectionOf<HTMLElement>;
    const spinNodes = document.getElementsByClassName("scroll-spin") as HTMLCollectionOf<HTMLElement>;

    const updateScrollVars = () => {
      raf = 0;
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, y / max));
      const shift = `${(Math.sin(y * 0.0035) * 7).toFixed(2)}px`;
      const spin = `${((y * 0.05) % 360).toFixed(2)}deg`;

      for (let i = 0; i < ghostNodes.length; i += 1) {
        ghostNodes[i]?.style.setProperty("--ghost-shift", shift);
      }
      for (let i = 0; i < spinNodes.length; i += 1) {
        spinNodes[i]?.style.setProperty("--scroll-spin", spin);
      }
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
    <header className="bg-paper/95 md:bg-paper/85 border-charcoal/15 sticky top-0 z-50 border-b md:backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-4">
        <a href="#top" data-cursor="Back to top" className="group flex items-center gap-2">
          <span className="font-display text-charcoal text-2xl tracking-tight">
            {nav.brandName || "KREDENCE"}
          </span>
        </a>
        <ul className="hidden items-center gap-9 md:flex">
          {nav.links.map((item) => (
            <li key={item.label}>
              <a
                href={item.href}
                data-cursor={`Go to ${item.label}`}
                className="nav-link font-mono text-charcoal text-xs tracking-[0.2em] uppercase"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <a
          href={nav.ctaHref || "#contact"}
          data-cursor="Start a project"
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

function SunburstBackdrop({
  sectionRef,
  hubRef,
  active,
}: {
  sectionRef: RefObject<HTMLElement | null>;
  hubRef: RefObject<HTMLDivElement | null>;
  active: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackRef = useRef<HTMLDivElement | null>(null);
  const angleRef = useRef(0);
  const drawFnRef = useRef<((angleRad: number) => void) | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    const sec = sectionRef.current;
    const hub = hubRef.current;
    if (!cv || !sec) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let cx = 0;
    let cy = 0;
    let rad = 0;

    const measure = () => {
      const sr = sec.getBoundingClientRect();
      w = Math.max(1, Math.round(sr.width));
      h = Math.max(1, Math.round(sr.height));
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      if (hub) {
        const hr = hub.getBoundingClientRect();
        cx = hr.left + hr.width / 2 - sr.left;
        cy = hr.top + hr.height / 2 - sr.top;
      } else {
        cx = w * 0.5;
        cy = h * 0.72;
      }
      rad = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) + 32;
    };

    const draw = (angleRad: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(100, 190, 207, 0.22)";
      ctx.beginPath();
      const step = (22.5 * Math.PI) / 180;
      const wedge = (11.25 * Math.PI) / 180;
      const base = angleRad - Math.PI / 2;
      for (let i = 0; i < 16; i += 1) {
        const a0 = base + i * step;
        const a1 = a0 + wedge;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a0) * rad, cy + Math.sin(a0) * rad);
        ctx.lineTo(cx + Math.cos(a1) * rad, cy + Math.sin(a1) * rad);
        ctx.closePath();
      }
      ctx.fill();
    };

    drawFnRef.current = draw;
    measure();
    draw(angleRef.current);
    if (fallbackRef.current) {
      fallbackRef.current.style.display = "none";
    }

    const ro = new ResizeObserver(() => {
      measure();
      draw(angleRef.current);
    });
    ro.observe(sec);
    if (hub) ro.observe(hub);

    return () => {
      drawFnRef.current = null;
      ro.disconnect();
    };
  }, [sectionRef, hubRef]);

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let last = performance.now();
    const speed = (Math.PI * 2) / 42000;

    const tick = (now: number) => {
      const dt = Math.min(80, Math.max(0, now - last));
      last = now;
      if (drawFnRef.current && dt > 0) {
        angleRef.current = (angleRef.current + dt * speed) % (Math.PI * 2);
        drawFnRef.current(angleRef.current);
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);

    return () => window.cancelAnimationFrame(raf);
  }, [active]);

  return (
    <div aria-hidden="true" className="hero-sunburst-enter pointer-events-none absolute inset-0 z-0">
      {/* Static SSR rays painted immediately before JS canvas takes over */}
      <div
        ref={fallbackRef}
        className="absolute inset-0 bg-[repeating-conic-gradient(from_0deg_at_50%_75%,rgba(100,190,207,0.22)_0deg_11.25deg,transparent_11.25deg_22.5deg)] lg:bg-[repeating-conic-gradient(from_0deg_at_75%_50%,rgba(100,190,207,0.22)_0deg_11.25deg,transparent_11.25deg_22.5deg)]"
      />
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}

export function Hero() {
  const { content } = useSiteContent();
  const hero = content.hero;
  const heroRef = useRef<HTMLElement | null>(null);
  const hubRef = useRef<HTMLDivElement | null>(null);
  const photoParallaxRef = useRef<HTMLDivElement | null>(null);
  const reelParallaxRef = useRef<HTMLDivElement | null>(null);
  const [heroInView, setHeroInView] = useState(true);
  const [isScrolling, setIsScrolling] = useState(false);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry) setHeroInView(entry.isIntersecting);
      },
      { threshold: 0.01 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    let timer = 0;
    const onScroll = () => {
      setIsScrolling((prev) => (prev ? prev : true));
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => setIsScrolling(false), 140);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let raf = 0;
    let tx = 0;
    let ty = 0;

    const apply = () => {
      raf = 0;
      if (photoParallaxRef.current) {
        photoParallaxRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      }
      if (reelParallaxRef.current) {
        reelParallaxRef.current.style.transform = `translate3d(${(-tx).toFixed(1)}px, ${(-ty).toFixed(1)}px, 0)`;
      }
    };

    const onMove = (e: MouseEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 16;
      ty = (e.clientY / window.innerHeight - 0.5) * 16;
      if (!raf) raf = window.requestAnimationFrame(apply);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <section
      ref={heroRef}
      id="top"
      className="bg-paper relative overflow-hidden px-6 pt-16 pb-24 lg:pt-24 lg:pb-28"
    >
      <SunburstBackdrop sectionRef={heroRef} hubRef={hubRef} active={heroInView && !isScrolling} />
      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Left: Editorial Headline + CTAs */}
        <div className="relative z-10 lg:col-span-7">
          <Reveal immediate rotate={0} className="mb-7 flex flex-wrap items-center gap-3">
            <span className="sticker font-mono text-charcoal inline-block -rotate-1 px-3 py-1 text-[11px] tracking-[0.22em] uppercase">
              {hero.badge}
            </span>
            <span className="border-charcoal/20 bg-paper font-mono text-charcoal/75 inline-flex items-center gap-2 border px-3 py-1 text-[10px] tracking-[0.2em] uppercase">
              <span className="bg-teal size-2 animate-pulse rounded-full" />
              {hero.studioLabel || "In-House Studio"}
            </span>
          </Reveal>

          <h1 className="font-display text-charcoal text-[3rem] leading-[0.88] sm:text-7xl xl:text-[6.25rem]">
            <AppleText immediate text={hero.titleLine1} staggerMs={28} />
            <br />
            <AppleText immediate text={hero.titleLine2} staggerMs={28} initialDelay={40} />{" "}
            <span
              className="hero-enter inline-block"
              style={{ animationDelay: "80ms", ["--hero-y" as string]: "10px" }}
            >
              <span className="bg-teal text-charcoal font-display inline-block -rotate-2 px-4 py-1 tracking-tight shadow-sticker">
                <AppleText immediate text={hero.humorHighlight} staggerMs={24} initialDelay={80} />
              </span>
            </span>
            <br />
            <span
              className="hero-enter font-body text-charcoal/90 mt-5 block text-xl font-medium tracking-tight sm:text-3xl"
              style={{ animationDelay: "120ms", ["--hero-y" as string]: "10px" }}
            >
              <span className="marker-underline text-charcoal">
                <AppleText immediate text={hero.subHighlight} staggerMs={20} initialDelay={120} />
              </span>{" "}
              <span className="font-mono text-teal font-bold">{hero.subHighlightTag}</span>
            </span>
          </h1>

          <div className="mt-7 max-w-xl">
            <p className="text-muted-foreground text-base leading-relaxed sm:text-lg">
              <AppleText immediate text={hero.description} staggerMs={10} initialDelay={150} />
            </p>
          </div>

          <Reveal immediate delay={180} rotate={0} className="mt-9 flex flex-wrap items-center gap-4">
            <a
              href={hero.primaryCtaHref || "#work"}
              data-cursor="Explore work"
              className="bg-charcoal text-paper font-mono group inline-flex items-center gap-3 px-6 py-4 text-xs tracking-[0.2em] uppercase transition-colors duration-300 hover:bg-teal hover:text-charcoal"
            >
              {hero.primaryCtaText || "See The Work"}
              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
            </a>
            <a
              href={hero.secondaryCtaHref || "#services"}
              data-cursor="See services"
              className="sticker font-mono text-charcoal inline-flex items-center gap-2 px-6 py-4 text-xs tracking-[0.2em] uppercase"
            >
              <Sparkles className="text-teal size-4" /> {hero.secondaryCtaText || "What We Do"}
            </a>
          </Reveal>

          <Reveal immediate delay={210} rotate={0} className="border-charcoal/15 mt-10 pt-6">
            <div className="flex flex-wrap items-center gap-2">
              {(hero.capabilities && hero.capabilities.length > 0
                ? hero.capabilities
                : ["Branding", "Video Editing", "Social", "Web Design", "Campaigns"]
              ).map((cap, i) => (
                <span
                  key={`${cap}-${i}`}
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
          <div ref={hubRef} className="relative z-10 mx-auto max-w-[30rem] py-6">
            {/* Crisp flat teal disc behind the plate at the sunburst hub — synced immediately with text */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div
                className="hero-disc-enter size-[23rem] rounded-full sm:size-[27.5rem]"
                style={{
                  backgroundColor: "color-mix(in oklab, var(--teal) 42%, var(--paper))",
                }}
              />
            </div>

            {/* Main Interactive Rajma Chawal Canvas — synced 1:1 with circular teal disc */}
            <div className="hero-disc-enter relative z-10">
              <div className="relative z-10 mx-auto w-full max-w-[26rem]">
                <RajmaChawalPlate />
              </div>

              {/* Floating studio photo (top-left) */}
              <div
                ref={photoParallaxRef}
                aria-hidden="true"
                className="pointer-events-none absolute -top-4 -left-1 z-20 w-24 sm:-top-3 sm:-left-3 sm:w-36 lg:w-40"
              >
                <div className="tape bg-card border-charcoal/25 -rotate-6 border p-1.5 shadow-lift sm:p-2">
                  <PlaceholderBlock
                    label="Photo"
                    image={hero.photoImage}
                    alt={hero.photoTag || "Studio photo"}
                    eager
                    className="h-20 sm:h-28 lg:h-32"
                  />
                  <p className="font-mono text-charcoal/65 mt-1 truncate text-[8px] tracking-widest uppercase sm:mt-1.5 sm:text-[10px]">
                    {hero.photoTag || "shoot_01.jpg"}
                  </p>
                </div>
              </div>

              {/* Floating reel preview (bottom-right) */}
              <div
                ref={reelParallaxRef}
                aria-hidden="true"
                className="pointer-events-none absolute -right-1 -bottom-2 z-20 w-24 sm:-right-3 sm:bottom-0 sm:w-36 lg:w-40"
              >
                <div className="bg-card border-charcoal/25 rotate-6 border p-1.5 shadow-lift sm:p-2">
                  <div className="relative">
                    <PlaceholderBlock
                      label="Reel"
                      image={hero.reelImage}
                      alt={hero.reelTag || "Reel preview"}
                      eager
                      className="h-20 sm:h-28 lg:h-32"
                    />
                    <span className="bg-teal text-charcoal border-charcoal absolute right-1.5 bottom-1.5 grid size-5 place-items-center border sm:right-2 sm:bottom-2 sm:size-6">
                      <Play className="size-2.5 fill-current sm:size-3" />
                    </span>
                  </div>
                  <p className="font-mono text-charcoal/65 mt-1 truncate text-[8px] tracking-widest uppercase sm:mt-1.5 sm:text-[10px]">
                    {hero.reelTag || "edit_v3.mp4"}
                  </p>
                </div>
              </div>

              {/* Sticky Note Prompt */}
              <div className="bg-teal border-charcoal font-mono text-charcoal pointer-events-none absolute bottom-1 left-2 z-30 -rotate-3 border-2 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sticker">
                Hover plate to mix
              </div>
            </div>
          </div>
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
