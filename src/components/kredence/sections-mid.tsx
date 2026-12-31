import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSiteContent, type ReelItem } from "@/lib/content-store";
import { AppleText, Reveal, SectionHeader, PlaceholderBlock, DoodleStar } from "./bits";

function parseAspectRatio(format?: string): number | null {
  if (!format) return null;
  const match = format.trim().match(/^(\d+(?:\.\d+)?)\s*[:/x]\s*(\d+(?:\.\d+)?)$/i);
  if (!match) return null;
  const w = Number(match[1]);
  const h = Number(match[2]);
  if (!w || !h) return null;
  return Math.min(2.2, Math.max(0.45, w / h));
}

type VideoFormat = "9:16" | "4:5" | "1:1" | "16:9";

function inferVideoFormat(reel?: ReelItem): VideoFormat {
  if (
    reel?.format === "9:16" ||
    reel?.format === "4:5" ||
    reel?.format === "1:1" ||
    reel?.format === "16:9"
  ) {
    return reel.format;
  }
  const src = `${reel?.link || ""} ${reel?.embedUrl || ""}`.toLowerCase();
  if (
    (src.includes("youtube.com") || src.includes("youtu.be") || src.includes("vimeo.com")) &&
    !src.includes("/shorts/")
  ) {
    return "16:9";
  }
  if (src.includes("/p/")) return "4:5";
  return "9:16";
}

const VIDEO_FRAME_META: Record<
  VideoFormat,
  {
    maxW: string;
    aspect: string;
    fallbackHeight: number;
    outerRadius: string;
    innerRadius: string;
  }
> = {
  "9:16": {
    maxW: "max-w-[21rem]",
    aspect: "aspect-[9/16]",
    fallbackHeight: 540,
    outerRadius: "rounded-[2.25rem]",
    innerRadius: "rounded-[1.5rem]",
  },
  "4:5": {
    maxW: "max-w-[23.5rem]",
    aspect: "aspect-[4/5]",
    fallbackHeight: 495,
    outerRadius: "rounded-[1.75rem]",
    innerRadius: "rounded-[1.25rem]",
  },
  "1:1": {
    maxW: "max-w-[24.5rem]",
    aspect: "aspect-square",
    fallbackHeight: 440,
    outerRadius: "rounded-[1.75rem]",
    innerRadius: "rounded-[1.25rem]",
  },
  "16:9": {
    maxW: "max-w-full",
    aspect: "aspect-video",
    fallbackHeight: 380,
    outerRadius: "rounded-[1.35rem]",
    innerRadius: "rounded-[0.9rem]",
  },
};

/* Auto-sizing Instagram embed wrapper that listens to Instagram's MEASURE postMessage */
function InstagramEmbedFrame({
  src,
  title,
  fallbackHeight,
  maxHeight = 640,
  interactive = true,
  className,
}: {
  src: string;
  title: string;
  fallbackHeight: number;
  maxHeight?: number;
  interactive?: boolean;
  className?: string;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [measuredHeight, setMeasuredHeight] = useState<number | null>(null);

  useEffect(() => {
    setMeasuredHeight(null);
  }, [src, fallbackHeight]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      let payload: unknown = e.data;
      if (typeof payload === "string") {
        try {
          payload = JSON.parse(payload);
        } catch {
          return;
        }
      }
      if (!payload || typeof payload !== "object") return;
      const msg = payload as { type?: string; details?: { height?: number } };
      const rawHeight = msg.details?.height;
      if (msg.type === "MEASURE" && typeof rawHeight === "number" && rawHeight > 0) {
        const scaled = Math.min(maxHeight, Math.max(300, Math.round(rawHeight * 0.8)));
        setMeasuredHeight(scaled);
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [maxHeight]);

  const height = measuredHeight ?? fallbackHeight;

  return (
    <div
      style={{ height: `${height}px` }}
      className={cn(
        "relative w-full overflow-hidden bg-white transition-[height] duration-300",
        className,
      )}
    >
      <iframe
        ref={iframeRef}
        src={src}
        className={cn(
          "h-[125%] w-[125%] origin-top-left scale-[0.8] border-0 bg-white",
          !interactive && "pointer-events-none",
        )}
        title={title}
        loading="lazy"
        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
        allowFullScreen
        scrolling="no"
      />
    </div>
  );
}

export function Websites() {
  const { content } = useSiteContent();
  const sites = content.sites;
  const header = content.websitesHeader;
  const [activeIdx, setActiveIdx] = useState(0);

  const safeIdx = sites.length > 0 ? Math.min(activeIdx, sites.length - 1) : 0;
  const activeSite = sites[safeIdx];

  const goPrev = () => {
    if (sites.length === 0) return;
    setActiveIdx((safeIdx - 1 + sites.length) % sites.length);
  };

  const goNext = () => {
    if (sites.length === 0) return;
    setActiveIdx((safeIdx + 1) % sites.length);
  };

  return (
    <section id="work" className="bg-charcoal px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          index={header.index}
          label={header.label}
          title={header.title}
          ghost={header.ghost}
          invert
          note={header.note}
        />

        {sites.length === 0 ? (
          <div className="border-paper/20 border-2 p-10 text-center">
            <p className="font-mono text-paper/60 text-xs tracking-[0.2em] uppercase">
              No websites added yet.
            </p>
          </div>
        ) : (
          <>
            <Reveal rotate={0}>
              <div className="flex flex-col gap-3 lg:h-[34rem] lg:flex-row">
                {sites.map((s, i) => {
                  const isActive = i === safeIdx;
                  const num = String(i + 1).padStart(2, "0");
                  const href = s.url.startsWith("http") ? s.url : `https://${s.url}`;

                  return (
                    <div
                      key={s.id || s.name}
                      onMouseEnter={() => setActiveIdx(i)}
                      className={cn(
                        "relative overflow-hidden transition-[flex-grow] duration-500 ease-out",
                        isActive ? "lg:flex-[6]" : "lg:min-w-[5rem] lg:flex-[1]",
                      )}
                    >
                      {isActive ? (
                        <div className="bg-paper border-teal flex h-full w-full flex-col justify-between border-2 p-3 shadow-lift sm:p-4">
                          {/* Browser top chrome */}
                          <div className="border-charcoal/15 mb-3 flex items-center gap-2 border-b pb-2.5">
                            <span className="bg-teal size-2.5 shrink-0 rounded-full" />
                            <span className="bg-charcoal/25 size-2.5 shrink-0 rounded-full" />
                            <span className="bg-charcoal/25 size-2.5 shrink-0 rounded-full" />
                            <span className="bg-paper-dim font-mono text-charcoal/70 ml-2 flex-1 truncate px-2.5 py-1 text-[10px] tracking-wider">
                              {s.url}
                            </span>
                            <span className="bg-charcoal text-paper font-mono px-2 py-0.5 text-[10px] font-bold tracking-widest">
                              {num}
                            </span>
                          </div>

                          {/* Screenshot preview */}
                          <div className="border-charcoal/15 relative min-h-[15rem] flex-1 overflow-hidden border">
                            <PlaceholderBlock
                              label="Website Screenshot"
                              image={s.image}
                              alt={`${s.name} preview`}
                              imageClassName="object-top"
                              className="h-full w-full border-0"
                            />
                          </div>

                          {/* Footer info & visit CTA */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-baseline gap-3">
                              <h3 className="font-display text-charcoal text-2xl sm:text-3xl">
                                <AppleText key={s.id || s.name} text={s.name} staggerMs={40} />
                              </h3>
                              <span className="border-charcoal/20 bg-paper-dim font-mono text-charcoal/70 border px-2 py-0.5 text-[10px] tracking-[0.18em] uppercase">
                                {s.tag}
                              </span>
                            </div>

                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-cursor="Open live site"
                              className="bg-teal text-charcoal font-mono group inline-flex items-center gap-2 border-2 border-charcoal px-4 py-2 text-[11px] font-bold tracking-[0.18em] uppercase shadow-sticker transition-transform duration-200 hover:-translate-y-0.5"
                            >
                              Visit Website{" "}
                              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
                            </a>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveIdx(i)}
                          onFocus={() => setActiveIdx(i)}
                          aria-label={`Expand ${s.name}`}
                          data-cursor={`View ${s.name}`}
                          className="border-paper/20 bg-charcoal hover:border-teal group relative flex h-full w-full cursor-pointer items-center justify-between overflow-hidden border-2 px-4 py-3.5 text-left transition-colors duration-300 focus:outline-none lg:flex-col lg:px-3 lg:py-5"
                        >
                          {s.image && (
                            <img
                              src={s.image}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              decoding="async"
                              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top opacity-12 grayscale transition-opacity duration-300 group-hover:opacity-25"
                            />
                          )}

                          {/* Top / Left index */}
                          <span className="bg-paper/10 text-teal group-hover:bg-teal group-hover:text-charcoal font-mono relative z-10 px-2 py-1 text-[10px] font-bold tracking-widest transition-colors">
                            {num}
                          </span>

                          {/* Mobile horizontal title */}
                          <span className="font-display text-paper/85 group-hover:text-teal relative z-10 flex-1 truncate px-4 text-2xl uppercase transition-colors lg:hidden">
                            {s.name}
                          </span>

                          {/* Desktop vertical spine title */}
                          <span
                            className="font-display text-paper/75 group-hover:text-teal relative z-10 hidden text-2xl tracking-tight uppercase whitespace-nowrap transition-colors lg:block xl:text-3xl"
                            style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                          >
                            {s.name}
                          </span>

                          {/* Bottom / Right cue */}
                          <div className="relative z-10 flex items-center gap-2 lg:flex-col">
                            <span className="font-mono text-paper/50 text-[10px] tracking-[0.18em] uppercase lg:hidden">
                              {s.tag}
                            </span>
                            <span className="border-paper/25 text-teal group-hover:border-teal group-hover:bg-teal group-hover:text-charcoal grid size-7 place-items-center border font-mono text-xs transition-colors">
                              +
                            </span>
                          </div>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </Reveal>

            {/* Bottom transport strip */}
            <div className="border-paper/15 mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous website"
                    className="border-paper/25 text-paper hover:border-teal hover:bg-teal hover:text-charcoal grid size-9 cursor-pointer place-items-center border transition-colors"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next website"
                    className="border-paper/25 text-paper hover:border-teal hover:bg-teal hover:text-charcoal grid size-9 cursor-pointer place-items-center border transition-colors"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
                <span className="font-mono text-paper/75 text-xs tracking-[0.18em] uppercase">
                  <span className="text-teal font-bold">
                    {String(safeIdx + 1).padStart(2, "0")} / {String(sites.length).padStart(2, "0")}
                  </span>{" "}
                  · {activeSite?.name}
                </span>
              </div>

              <a
                href="#contact"
                data-cursor="Start a site"
                className="bg-paper text-charcoal font-mono group inline-flex items-center gap-2 border-2 border-transparent px-4 py-2 text-[11px] tracking-[0.2em] uppercase transition-colors hover:bg-teal"
              >
                Need a site built?{" "}
                <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
              </a>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export function Graphics() {
  const { content } = useSiteContent();
  const graphics = content.graphics;
  const header = content.graphicsHeader;
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [measuredRatios, setMeasuredRatios] = useState<Record<string, number>>({});

  const total = graphics.length;
  const safeIdx = total > 0 ? ((activeIdx % total) + total) % total : 0;

  useEffect(() => {
    if (total <= 1 || isPaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % total);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [total, isPaused]);

  const goPrev = () => {
    if (total === 0) return;
    setActiveIdx((prev) => (prev - 1 + total) % total);
  };

  const goNext = () => {
    if (total === 0) return;
    setActiveIdx((prev) => (prev + 1) % total);
  };

  const getRelativeOffset = (index: number) => {
    if (total === 0) return 0;
    let diff = index - safeIdx;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  return (
    <section
      id="graphics"
      className="paper-grain border-charcoal/15 relative overflow-hidden border-y px-6 py-28"
    >
      {/* Ambient glowing backdrop so frosted glass cards refract color & depth */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="bg-teal/28 floaty absolute top-1/4 left-[12%] size-80 rounded-full blur-3xl" />
        <div
          className="bg-teal/20 floaty absolute right-[10%] bottom-16 size-96 rounded-full blur-3xl"
          style={{ animationDelay: "-2.5s" }}
        />
        <div className="bg-charcoal/10 absolute top-1/2 left-1/2 size-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl">
        <SectionHeader
          index={header.index}
          label={header.label}
          title={header.title}
          ghost={header.ghost}
          note={header.note}
        />

        {total === 0 ? (
          <div className="border-charcoal/20 bg-white/60 border p-10 text-center backdrop-blur-xl">
            <p className="font-mono text-charcoal/60 text-xs tracking-[0.2em] uppercase">
              No graphics added yet.
            </p>
          </div>
        ) : (
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocus={() => setIsPaused(true)}
            onBlur={() => setIsPaused(false)}
          >
            {/* 3D Frosted-Glass Carousel Stage */}
            <div className="relative mx-auto h-[37rem] max-w-6xl sm:h-[40rem]">
              {graphics.map((graphic, i) => {
                const offset = getRelativeOffset(i);
                const absOffset = Math.abs(offset);
                const isCenter = offset === 0;
                const isVisible = absOffset <= 2;
                const graphicKey = graphic.id || graphic.title || String(i);
                const ratio =
                  measuredRatios[graphicKey] ?? parseAspectRatio(graphic.format) ?? 4 / 5;
                const isLandscape = ratio > 1.15;
                const isSquare = ratio >= 0.9 && ratio <= 1.15;
                const embedSrc =
                  graphic.embedUrl ||
                  (graphic.link.includes("instagram.com")
                    ? `${graphic.link.split("?")[0]}embed/`
                    : "");
                const isIgEmbed = !graphic.image && embedSrc.includes("instagram.com");
                const cardWidthClass = isIgEmbed
                  ? "w-[20rem] sm:w-[24rem]"
                  : isLandscape
                    ? "w-[20.5rem] sm:w-[30rem]"
                    : isSquare
                      ? "w-[19.5rem] sm:w-[24.5rem]"
                      : "w-[18.5rem] sm:w-[22.5rem]";

                const translatePercent = offset * 62;
                const scale = isCenter ? 1 : absOffset === 1 ? 0.86 : 0.72;
                const rotateDeg = offset * 3.5;
                const zIndex = 30 - absOffset * 10;
                const opacity = !isVisible ? 0 : isCenter ? 1 : absOffset === 1 ? 0.72 : 0.3;

                return (
                  <article
                    key={graphicKey}
                    onClick={!isCenter ? () => setActiveIdx(i) : undefined}
                    style={{
                      transform: `translate3d(calc(-50% + ${translatePercent}%), -50%, 0) scale(${scale}) rotate(${rotateDeg}deg)`,
                      zIndex,
                      opacity,
                    }}
                    className={cn(
                      "absolute top-1/2 left-1/2 flex flex-col rounded-2xl border p-3 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                      cardWidthClass,
                      "bg-white/60 backdrop-blur-xl",
                      isCenter
                        ? "border-white/90 shadow-[0_28px_60px_-15px_rgba(54,54,54,0.28),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-teal/40"
                        : "border-white/60 cursor-pointer shadow-[0_18px_40px_-15px_rgba(54,54,54,0.18)] blur-[0.8px] hover:opacity-90",
                      !isVisible && "pointer-events-none",
                    )}
                  >
                    {/* Glass Top Chrome */}
                    <div className="border-charcoal/10 mb-2.5 flex items-center justify-between border-b pb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "size-2 rounded-full transition-colors",
                            isCenter ? "bg-teal shadow-[0_0_8px_#64becf]" : "bg-charcoal/30",
                          )}
                        />
                        <span className="font-mono text-charcoal/70 text-[10px] font-bold tracking-wider uppercase">
                          0{i + 1} / {graphic.type}
                        </span>
                      </div>
                      <span className="border-charcoal/15 bg-white/55 font-mono text-charcoal/65 rounded-full border px-2 py-0.5 text-[10px] tracking-wider">
                        {graphic.format || (isLandscape ? "Wide" : isSquare ? "1:1" : "Portrait")}
                      </span>
                    </div>

                    {/* Adaptive Aspect-Ratio Graphic Viewport */}
                    {isIgEmbed ? (
                      <InstagramEmbedFrame
                        src={embedSrc}
                        title={graphic.title}
                        fallbackHeight={460}
                        maxHeight={495}
                        interactive={isCenter}
                        className="border-charcoal/15 rounded-xl border"
                      />
                    ) : (
                      <div
                        style={{ aspectRatio: String(ratio) }}
                        className="border-charcoal/15 bg-paper-dim/70 relative max-h-[26rem] w-full overflow-hidden rounded-xl border sm:max-h-[28rem]"
                      >
                        {graphic.image ? (
                          <img
                            src={graphic.image}
                            alt={graphic.title}
                            loading="lazy"
                            decoding="async"
                            onLoad={(e) => {
                              const { naturalWidth, naturalHeight } = e.currentTarget;
                              if (naturalWidth > 0 && naturalHeight > 0) {
                                const measured = Math.min(
                                  2.2,
                                  Math.max(0.45, naturalWidth / naturalHeight),
                                );
                                setMeasuredRatios((prev) =>
                                  prev[graphicKey] === measured
                                    ? prev
                                    : { ...prev, [graphicKey]: measured },
                                );
                              }
                            }}
                            className="h-full w-full object-contain"
                          />
                        ) : embedSrc ? (
                          <iframe
                            src={embedSrc}
                            className={cn(
                              "h-full w-full border-0 bg-white",
                              !isCenter && "pointer-events-none",
                            )}
                            title={graphic.title}
                            loading="lazy"
                            allow="encrypted-media"
                            scrolling="no"
                          />
                        ) : (
                          <PlaceholderBlock label="Static Graphic" className="h-full border-0" />
                        )}
                      </div>
                    )}

                    {/* Glass Bottom Footer */}
                    <div className="mt-3 flex items-center justify-between gap-2 px-1">
                      <h3 className="font-display text-charcoal truncate text-xl sm:text-2xl">
                        {graphic.title}
                      </h3>
                      {graphic.link && (
                        <a
                          href={graphic.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          data-cursor="View on IG"
                          className="border-charcoal/20 bg-white/75 text-charcoal hover:border-teal hover:bg-teal font-mono inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-[10px] font-bold tracking-wider uppercase transition-colors"
                        >
                          Instagram <ArrowUpRight className="size-3" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Glassy Navigation Dock */}
            <div className="mt-6 flex justify-center">
              <div className="border-white/80 inline-flex flex-wrap items-center gap-2.5 rounded-full border bg-white/60 px-3 py-2 shadow-[0_12px_32px_-10px_rgba(54,54,54,0.2),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous graphic"
                  className="border-charcoal/15 text-charcoal hover:border-teal hover:bg-teal grid size-8 cursor-pointer place-items-center rounded-full border bg-white/75 transition-colors"
                >
                  <ChevronLeft className="size-4" />
                </button>

                <div className="flex items-center gap-1.5 px-1">
                  {graphics.map((g, i) => {
                    const isCurrent = i === safeIdx;
                    return (
                      <button
                        key={g.id || `dot-${i}`}
                        type="button"
                        onClick={() => setActiveIdx(i)}
                        aria-label={`View graphic ${i + 1}: ${g.title}`}
                        className={cn(
                          "h-2 cursor-pointer rounded-full transition-all duration-300",
                          isCurrent
                            ? "bg-teal w-7 shadow-[0_0_10px_rgba(100,190,207,0.7)]"
                            : "bg-charcoal/25 hover:bg-charcoal/50 w-2",
                        )}
                      />
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next graphic"
                  className="border-charcoal/15 text-charcoal hover:border-teal hover:bg-teal grid size-8 cursor-pointer place-items-center rounded-full border bg-white/75 transition-colors"
                >
                  <ChevronRight className="size-4" />
                </button>

                <span className="bg-charcoal/15 h-4 w-px" aria-hidden="true" />

                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? "Resume carousel" : "Pause carousel"}
                  data-cursor={isPaused ? "Resume flow" : "Pause flow"}
                  className="border-charcoal/15 text-charcoal/75 hover:border-teal hover:text-charcoal font-mono inline-flex cursor-pointer items-center gap-1.5 rounded-full border bg-white/75 px-2.5 py-1 text-[10px] tracking-wider uppercase transition-colors"
                >
                  {isPaused ? (
                    <Play className="size-3 fill-current" />
                  ) : (
                    <Pause className="size-3" />
                  )}
                  <span>{isPaused ? "Paused" : "Auto"}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const REELS_PER_PAGE = 8;

export function Videos() {
  const { content } = useSiteContent();
  const reels = content.reels;
  const header = content.videosHeader;
  const [activeIdx, setActiveIdx] = useState(0);
  const [listPage, setListPage] = useState(0);
  const [ratioOverrides, setRatioOverrides] = useState<Record<number, VideoFormat>>({});

  const safeIdx = reels.length > 0 ? Math.min(activeIdx, reels.length - 1) : 0;
  const pageCount = Math.max(1, Math.ceil(reels.length / REELS_PER_PAGE));
  const safePage = Math.min(listPage, pageCount - 1);
  const pageStart = safePage * REELS_PER_PAGE;
  const visibleReels = reels.slice(pageStart, pageStart + REELS_PER_PAGE);

  const activeReel = reels[safeIdx];
  const embedSrc = activeReel
    ? activeReel.embedUrl ||
      (activeReel.link.includes("instagram.com") ? `${activeReel.link.split("?")[0]}embed/` : "")
    : "";
  const activeFormat: VideoFormat = ratioOverrides[safeIdx] ?? inferVideoFormat(activeReel);
  const frameMeta = VIDEO_FRAME_META[activeFormat];
  const mediaSrc = embedSrc || activeReel?.link || "";
  const isDirectVideo = /\.(mp4|webm|mov)(\?|$)/i.test(mediaSrc);
  const isInstagramEmbed = embedSrc.includes("instagram.com");

  const selectReel = (nextIdx: number) => {
    setActiveIdx(nextIdx);
    setListPage(Math.floor(nextIdx / REELS_PER_PAGE));
  };

  const goPrev = () => {
    if (reels.length === 0) return;
    selectReel((safeIdx - 1 + reels.length) % reels.length);
  };

  const goNext = () => {
    if (reels.length === 0) return;
    selectReel((safeIdx + 1) % reels.length);
  };

  return (
    <section id="videos" className="paper-grain relative overflow-hidden px-6 py-28">
      <div className="relative z-10 mx-auto max-w-7xl">
        <SectionHeader
          index={header.index}
          label={header.label}
          title={header.title}
          ghost={header.ghost}
          note={header.note}
        />

        {reels.length === 0 ? (
          <p className="font-mono text-charcoal/60 py-10 text-center text-xs tracking-[0.2em] uppercase">
            No reels added yet.
          </p>
        ) : (
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
            {/* Left: Portable Aspect-Ratio Video Frame */}
            <Reveal className="relative lg:col-span-5" rotate={0}>
              <div
                aria-hidden="true"
                className="bg-teal/22 pointer-events-none absolute top-1/2 left-1/2 size-80 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
              />

              <div
                className={cn(
                  "relative mx-auto w-full transition-all duration-500",
                  frameMeta.maxW,
                )}
              >
                <div
                  className={cn(
                    "bg-charcoal p-3 shadow-[0_28px_60px_-18px_rgba(54,54,54,0.45)] transition-all duration-500",
                    frameMeta.outerRadius,
                  )}
                >
                  {/* Top bezel bar + portable aspect ratio switcher */}
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-2">
                    <div className="flex items-center gap-2">
                      <span className="bg-teal size-2 animate-pulse rounded-full" />
                      <span className="font-mono text-paper/70 text-[10px] tracking-[0.2em] uppercase">
                        {String(safeIdx + 1).padStart(2, "0")} /{" "}
                        {String(reels.length).padStart(2, "0")}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 rounded-full bg-white/10 p-0.5">
                      {(["9:16", "4:5", "1:1", "16:9"] as const).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setRatioOverrides((prev) => ({ ...prev, [safeIdx]: fmt }))}
                          aria-label={`Set aspect ratio ${fmt}`}
                          className={cn(
                            "font-mono cursor-pointer rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wider transition-colors",
                            activeFormat === fmt
                              ? "bg-teal text-charcoal"
                              : "text-paper/60 hover:text-paper",
                          )}
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Adaptive Aspect-Ratio Video Viewport */}
                  {isInstagramEmbed && !isDirectVideo ? (
                    <InstagramEmbedFrame
                      key={`${activeReel?.id || activeReel?.link || safeIdx}-${activeFormat}`}
                      src={embedSrc}
                      title={activeReel?.title || `Reel ${safeIdx + 1}`}
                      fallbackHeight={frameMeta.fallbackHeight}
                      maxHeight={640}
                      className={frameMeta.innerRadius}
                    />
                  ) : (
                    <div
                      className={cn(
                        "relative w-full overflow-hidden bg-white transition-all duration-500",
                        frameMeta.aspect,
                        frameMeta.innerRadius,
                      )}
                    >
                      {isDirectVideo ? (
                        <video
                          key={mediaSrc}
                          src={mediaSrc}
                          controls
                          playsInline
                          className="h-full w-full bg-black object-contain"
                        />
                      ) : embedSrc ? (
                        <iframe
                          key={`${activeReel?.id || activeReel?.link || safeIdx}-${activeFormat}`}
                          src={embedSrc}
                          className="h-full w-full border-0 bg-white"
                          title={activeReel?.title || `Reel ${safeIdx + 1}`}
                          loading="lazy"
                          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                          allowFullScreen
                          scrolling="no"
                        />
                      ) : (
                        <PlaceholderBlock
                          label="Reel Preview"
                          className={cn("h-full border-0", frameMeta.innerRadius)}
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* Active title readout on mobile where tracklist is hidden */}
                <p className="font-display text-charcoal mt-4 truncate px-1 text-center text-2xl lg:hidden">
                  {activeReel?.title}
                </p>

                {/* Floating pill controls beneath the reel */}
                <div className="mt-3 flex items-center justify-between gap-3 px-1 lg:mt-5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous reel"
                      className="border-charcoal/20 bg-card text-charcoal hover:border-teal hover:bg-teal grid size-10 cursor-pointer place-items-center rounded-full border transition-colors shadow-paper"
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next reel"
                      className="border-charcoal/20 bg-card text-charcoal hover:border-teal hover:bg-teal grid size-10 cursor-pointer place-items-center rounded-full border transition-colors shadow-paper"
                    >
                      <ChevronRight className="size-4" />
                    </button>
                  </div>

                  {activeReel?.link && (
                    <a
                      href={activeReel.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="Watch reel"
                      className="bg-charcoal text-paper hover:bg-teal hover:text-charcoal font-mono inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[10px] font-bold tracking-[0.18em] uppercase transition-colors"
                    >
                      Open Reel <ArrowUpRight className="size-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </Reveal>

            {/* Right: Unboxed Editorial Reel Tracklist (8 at a time on desktop) */}
            <Reveal className="hidden lg:col-span-7 lg:block" delay={80} rotate={0}>
              <div>
                <div className="border-charcoal/15 mb-2 flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                  <span className="font-mono text-charcoal/55 text-[10px] font-bold tracking-[0.24em] uppercase">
                    Selected Edits · {reels.length} Cuts
                  </span>
                  {pageCount > 1 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {Array.from({ length: pageCount }, (_, pageIdx) => {
                        const from = pageIdx * REELS_PER_PAGE + 1;
                        const to = Math.min((pageIdx + 1) * REELS_PER_PAGE, reels.length);
                        const isPageActive = pageIdx === safePage;
                        return (
                          <button
                            key={pageIdx}
                            type="button"
                            onClick={() => setListPage(pageIdx)}
                            className={cn(
                              "font-mono cursor-pointer rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider transition-colors",
                              isPageActive
                                ? "border-charcoal bg-teal text-charcoal"
                                : "border-charcoal/20 text-charcoal/60 hover:border-charcoal hover:text-charcoal",
                            )}
                          >
                            {String(from).padStart(2, "0")}–{String(to).padStart(2, "0")}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="font-mono text-charcoal/45 text-[10px] tracking-[0.2em] uppercase">
                      Click any title to play
                    </span>
                  )}
                </div>

                <ul className="divide-charcoal/12 divide-y">
                  {visibleReels.map((reel, localIdx) => {
                    const globalIdx = pageStart + localIdx;
                    const isCurrent = globalIdx === safeIdx;
                    const num = String(globalIdx + 1).padStart(2, "0");

                    return (
                      <li key={reel.id || reel.link || globalIdx}>
                        <button
                          type="button"
                          onClick={() => selectReel(globalIdx)}
                          data-cursor={isCurrent ? "Now playing" : "Play reel"}
                          className="group flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left transition-colors focus:outline-none"
                        >
                          <div className="flex min-w-0 items-center gap-4 sm:gap-6">
                            <span
                              className={cn(
                                "grid size-9 shrink-0 place-items-center rounded-full transition-all duration-200",
                                isCurrent
                                  ? "bg-teal text-charcoal scale-105"
                                  : "bg-paper-dim text-charcoal/55 group-hover:bg-teal/35 group-hover:text-charcoal",
                              )}
                            >
                              {isCurrent ? (
                                <Play className="size-3.5 fill-current" />
                              ) : (
                                <span className="font-mono text-[10px] font-bold">{num}</span>
                              )}
                            </span>

                            <h3
                              className={cn(
                                "font-display truncate text-2xl transition-all duration-200 sm:text-3xl",
                                isCurrent
                                  ? "text-charcoal translate-x-1.5"
                                  : "text-charcoal/45 group-hover:text-charcoal group-hover:translate-x-1.5",
                              )}
                            >
                              {reel.title}
                            </h3>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <span
                              className={cn(
                                "font-mono rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.18em] uppercase transition-colors",
                                isCurrent
                                  ? "bg-teal text-charcoal"
                                  : "text-charcoal/40 group-hover:bg-paper-dim group-hover:text-charcoal",
                              )}
                            >
                              {isCurrent ? "Playing" : "Watch"}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="border-charcoal/15 mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-5">
                  <span className="font-mono text-charcoal/55 text-[10px] tracking-[0.22em] uppercase">
                    Showing {pageStart + 1}–{pageStart + visibleReels.length} of {reels.length} ·
                    Cut · Grade · Motion
                  </span>
                  <div className="flex items-center gap-2">
                    {pageCount > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setListPage((safePage - 1 + pageCount) % pageCount)}
                          aria-label="Previous 8 reels"
                          className="border-charcoal/20 text-charcoal hover:border-charcoal hover:bg-teal grid size-8 cursor-pointer place-items-center rounded-full border transition-colors"
                        >
                          <ChevronLeft className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setListPage((safePage + 1) % pageCount)}
                          aria-label="Next 8 reels"
                          className="border-charcoal/20 text-charcoal hover:border-charcoal hover:bg-teal grid size-8 cursor-pointer place-items-center rounded-full border transition-colors"
                        >
                          <ChevronRight className="size-3.5" />
                        </button>
                      </>
                    )}
                    <a
                      href="#contact"
                      className="bg-teal/25 text-charcoal hover:bg-teal font-mono inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[10px] font-bold tracking-[0.2em] uppercase transition-colors"
                    >
                      Book an edit <ArrowUpRight className="size-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        )}
      </div>
    </section>
  );
}

type LogoSurface = "paper" | "blueprint" | "dark";

export function Logos() {
  const { content } = useSiteContent();
  const { header, items } = content.logos;
  const [activeIdx, setActiveIdx] = useState(0);
  const [surface, setSurface] = useState<LogoSurface>("paper");
  const [zoom, setZoom] = useState(1);
  const [panOrigin, setPanOrigin] = useState({ x: 50, y: 50 });
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  const total = items.length;
  const safeIdx = total > 0 ? Math.min(activeIdx, total - 1) : 0;
  const activeLogo = items[safeIdx];
  const activeKey = activeLogo ? activeLogo.id || activeLogo.name : "";
  const showActiveImg = Boolean(activeLogo?.image) && !brokenIds[activeKey];

  const selectMark = (idx: number) => {
    setActiveIdx(idx);
    setZoom(1);
    setPanOrigin({ x: 50, y: 50 });
  };

  const goPrev = () => {
    if (total === 0) return;
    selectMark((safeIdx - 1 + total) % total);
  };

  const goNext = () => {
    if (total === 0) return;
    selectMark((safeIdx + 1) % total);
  };

  const zoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.25).toFixed(2)));
      if (next === 1) setPanOrigin({ x: 50, y: 50 });
      return next;
    });
  };

  const zoomIn = () => {
    setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))));
  };

  const toggleCanvasZoom = () => {
    if (zoom > 1) {
      setZoom(1);
      setPanOrigin({ x: 50, y: 50 });
    } else {
      setZoom(1.75);
    }
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
    setPanOrigin({ x, y });
  };

  const surfaceMeta: Record<
    LogoSurface,
    { label: string; note: string; canvasClass: string; imgClass: string; cropClass: string }
  > = {
    paper: {
      label: "Paper",
      note: "Full-color proof on off-white stock",
      canvasClass: "bg-card",
      imgClass: "mix-blend-multiply",
      cropClass: "border-charcoal/30",
    },
    blueprint: {
      label: "Blueprint",
      note: "Drafting grid & proportion check",
      canvasClass: "bg-teal-soft grid-lines",
      imgClass: "mix-blend-multiply",
      cropClass: "border-charcoal/45",
    },
    dark: {
      label: "Dark",
      note: "Monochrome white knockout proof",
      canvasClass: "bg-charcoal",
      imgClass: "brightness-0 invert",
      cropClass: "border-teal/65",
    },
  };

  const currentSurface = surfaceMeta[surface];
  const rulerTicks = Array.from({ length: 15 });

  return (
    <section className="bg-paper border-charcoal/15 relative overflow-hidden border-y px-6 py-28">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          index={header.index}
          label={header.label}
          title={header.title}
          ghost={header.ghost}
          note={header.note}
        />

        {total === 0 ? (
          <div className="border-charcoal/20 bg-card border-2 p-10 text-center shadow-paper">
            <p className="font-mono text-charcoal/60 text-xs tracking-[0.2em] uppercase">
              No logo marks added yet.
            </p>
          </div>
        ) : (
          <div className="grid items-stretch gap-6 lg:grid-cols-12">
            {/* Left Technical Drafting Wing */}
            <aside
              aria-hidden="true"
              className="hidden flex-col items-end justify-between py-4 lg:col-span-2 lg:flex"
            >
              <div className="flex flex-col items-end gap-3">
                <div className="border-charcoal/25 relative grid size-9 place-items-center rounded-full border">
                  <span className="bg-charcoal/35 h-px w-5" />
                  <span className="bg-charcoal/35 absolute h-5 w-px" />
                  <span className="bg-teal size-2 rounded-full" />
                </div>
                <span className="font-mono text-charcoal/55 text-[9px] tracking-[0.24em] uppercase">
                  Reg // 01
                </span>
              </div>

              <div className="flex items-center gap-4">
                <span
                  className="font-mono text-charcoal/45 text-[10px] tracking-[0.28em] uppercase"
                  style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                >
                  Marks Archive · Vol. 01
                </span>
                <div className="border-charcoal/20 flex flex-col items-end gap-3 border-r py-2 pr-2">
                  {rulerTicks.map((_, idx) => {
                    const isMajor = idx % 3 === 0;
                    const isMarkTick = Math.round((safeIdx / Math.max(1, total - 1)) * 14) === idx;
                    return (
                      <span
                        key={idx}
                        className={cn(
                          "block h-px transition-all duration-300",
                          isMarkTick
                            ? "bg-teal w-7"
                            : isMajor
                              ? "bg-charcoal/40 w-4"
                              : "bg-charcoal/20 w-2",
                        )}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="border-charcoal/20 bg-paper-dim/70 border px-3 py-2 text-right">
                <p className="font-mono text-charcoal/50 text-[9px] tracking-[0.2em] uppercase">
                  Proportion
                </p>
                <p className="font-mono text-charcoal text-[11px] font-bold tracking-widest">
                  1:1 VECTOR
                </p>
              </div>
            </aside>

            {/* Center Light-Table & Logo Selector */}
            <Reveal className="lg:col-span-8" rotate={0}>
              <div className="tape border-charcoal bg-paper-dim/55 flex h-full flex-col justify-between border-2 p-4 shadow-lift sm:p-6">
                {/* Top Toolbar: Specimen + Zoom + Surface */}
                <div className="border-charcoal/15 mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="bg-teal size-2.5 rounded-full" />
                    <span className="font-mono text-charcoal text-[11px] font-bold tracking-[0.2em] uppercase">
                      Mark {String(safeIdx + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Zoom Controls */}
                    <div className="border-charcoal/20 bg-paper inline-flex items-center border p-0.5">
                      <button
                        type="button"
                        onClick={zoomOut}
                        disabled={zoom <= 1}
                        aria-label="Zoom out logo"
                        className="text-charcoal hover:bg-teal/30 disabled:text-charcoal/30 grid size-7 cursor-pointer place-items-center transition-colors disabled:cursor-not-allowed"
                      >
                        <ZoomOut className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setZoom(1);
                          setPanOrigin({ x: 50, y: 50 });
                        }}
                        title="Reset zoom to 100%"
                        className="font-mono text-charcoal hover:text-teal min-w-[3.25rem] cursor-pointer px-1.5 text-[10px] font-bold tracking-wider"
                      >
                        {Math.round(zoom * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={zoomIn}
                        disabled={zoom >= 2.5}
                        aria-label="Zoom in logo"
                        className="text-charcoal hover:bg-teal/30 disabled:text-charcoal/30 grid size-7 cursor-pointer place-items-center transition-colors disabled:cursor-not-allowed"
                      >
                        <ZoomIn className="size-3.5" />
                      </button>
                    </div>

                    {/* Surface Switcher */}
                    <div className="border-charcoal/20 bg-paper inline-flex items-center border p-0.5">
                      {(["paper", "blueprint", "dark"] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setSurface(mode)}
                          data-cursor={`${surfaceMeta[mode].label} view`}
                          className={cn(
                            "font-mono cursor-pointer px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] uppercase transition-colors",
                            surface === mode
                              ? "bg-charcoal text-paper"
                              : "text-charcoal/65 hover:text-charcoal",
                          )}
                        >
                          {surfaceMeta[mode].label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Centered Interactive Zoom Loupe Canvas */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={toggleCanvasZoom}
                  onMouseMove={handleCanvasMove}
                  onMouseLeave={() => zoom > 1 && setPanOrigin({ x: 50, y: 50 })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleCanvasZoom();
                    }
                  }}
                  aria-label={
                    zoom > 1 ? "Click to reset logo zoom" : "Click to zoom into logo mark"
                  }
                  data-cursor={zoom > 1 ? "Reset zoom" : "Zoom to inspect"}
                  className={cn(
                    "border-charcoal/20 relative flex min-h-[20rem] flex-1 items-center justify-center overflow-hidden border-2 p-8 transition-colors duration-300 select-none focus:outline-none sm:min-h-[23rem]",
                    zoom > 1 ? "cursor-zoom-out" : "cursor-zoom-in",
                    currentSurface.canvasClass,
                  )}
                >
                  {/* Four drafting corner crop marks */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute top-4 left-4 size-4 border-t-2 border-l-2",
                      currentSurface.cropClass,
                    )}
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute top-4 right-4 size-4 border-t-2 border-r-2",
                      currentSurface.cropClass,
                    )}
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute bottom-4 left-4 size-4 border-b-2 border-l-2",
                      currentSurface.cropClass,
                    )}
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute right-4 bottom-4 size-4 border-r-2 border-b-2",
                      currentSurface.cropClass,
                    )}
                  />

                  {surface === "blueprint" && (
                    <>
                      <span
                        aria-hidden="true"
                        className="border-charcoal/20 pointer-events-none absolute inset-x-8 top-1/2 border-t border-dashed"
                      />
                      <span
                        aria-hidden="true"
                        className="border-charcoal/20 pointer-events-none absolute inset-y-8 left-1/2 border-l border-dashed"
                      />
                    </>
                  )}

                  {/* Zoom Hint Chip */}
                  <span
                    className={cn(
                      "font-mono pointer-events-none absolute right-4 bottom-4 z-20 border px-2 py-0.5 text-[9px] tracking-[0.18em] uppercase",
                      surface === "dark"
                        ? "border-paper/25 bg-charcoal/80 text-paper/75"
                        : "border-charcoal/20 bg-paper/85 text-charcoal/70",
                    )}
                  >
                    {zoom > 1 ? "Move cursor to inspect · Click to reset" : "Click to zoom"}
                  </span>

                  {showActiveImg && activeLogo?.image ? (
                    <img
                      key={`${activeKey}-${surface}`}
                      src={activeLogo.image}
                      alt={activeLogo.name}
                      loading="lazy"
                      decoding="async"
                      onError={() => setBrokenIds((prev) => ({ ...prev, [activeKey]: true }))}
                      style={{
                        transform: `scale(${zoom})`,
                        transformOrigin: `${panOrigin.x}% ${panOrigin.y}%`,
                      }}
                      className={cn(
                        "relative z-10 max-h-44 max-w-[76%] object-contain transition-transform duration-200 ease-out sm:max-h-52",
                        currentSurface.imgClass,
                      )}
                    />
                  ) : (
                    <div
                      style={{
                        transform: `scale(${zoom})`,
                        transformOrigin: `${panOrigin.x}% ${panOrigin.y}%`,
                      }}
                      className={cn(
                        "relative z-10 grid size-32 place-items-center border-2 transition-transform duration-200",
                        surface === "dark"
                          ? "border-teal text-paper"
                          : "border-charcoal text-charcoal",
                      )}
                    >
                      <span className="font-display text-6xl">{activeLogo?.name[0] || "K"}</span>
                    </div>
                  )}
                </div>

                {/* Centered Logo Thumbnail Strip */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous logo mark"
                    className="border-charcoal/25 bg-card text-charcoal hover:border-charcoal hover:bg-teal hidden size-11 cursor-pointer place-items-center border-2 transition-colors sm:grid"
                  >
                    <ChevronLeft className="size-4" />
                  </button>

                  {items.map((l, i) => {
                    const isCurrent = i === safeIdx;
                    const itemKey = l.id || l.name || String(i);
                    const hasImg = Boolean(l.image) && !brokenIds[itemKey];

                    return (
                      <button
                        key={itemKey}
                        type="button"
                        onClick={() => selectMark(i)}
                        title={l.name}
                        aria-label={`Inspect ${l.name}`}
                        data-cursor={`Inspect ${l.name}`}
                        className={cn(
                          "group relative grid size-12 cursor-pointer place-items-center border-2 p-1.5 transition-all duration-200 focus:outline-none sm:size-16",
                          isCurrent
                            ? "border-charcoal bg-teal -translate-y-1 shadow-sticker"
                            : "border-charcoal/20 bg-card hover:border-charcoal hover:-translate-y-0.5",
                        )}
                      >
                        {hasImg && l.image ? (
                          <img
                            src={l.image}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            decoding="async"
                            onError={() => setBrokenIds((prev) => ({ ...prev, [itemKey]: true }))}
                            className={cn(
                              "max-h-full max-w-full object-contain mix-blend-multiply transition-all duration-200",
                              isCurrent
                                ? "grayscale-0"
                                : "opacity-65 grayscale group-hover:opacity-100 group-hover:grayscale-0",
                            )}
                          />
                        ) : (
                          <span className="font-display text-charcoal text-lg">
                            {l.name[0] || "K"}
                          </span>
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next logo mark"
                    className="border-charcoal/25 bg-card text-charcoal hover:border-charcoal hover:bg-teal hidden size-11 cursor-pointer place-items-center border-2 transition-colors sm:grid"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>

                {/* Mobile Arrows Below Thumbnails */}
                <div className="mt-3 flex items-center justify-center gap-3 sm:hidden">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous logo mark"
                    className="border-charcoal/25 bg-card text-charcoal hover:border-charcoal hover:bg-teal grid size-11 cursor-pointer place-items-center border-2 transition-colors"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <span className="font-mono text-charcoal/65 px-2 text-xs font-bold tracking-widest">
                    {String(safeIdx + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
                  </span>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next logo mark"
                    className="border-charcoal/25 bg-card text-charcoal hover:border-charcoal hover:bg-teal grid size-11 cursor-pointer place-items-center border-2 transition-colors"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>

                {/* Bottom Loupe Info */}
                <div className="border-charcoal/15 mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                  <div>
                    <h3 className="font-display text-charcoal text-2xl sm:text-3xl">
                      <AppleText key={activeKey} text={activeLogo?.name || ""} staggerMs={40} />
                    </h3>
                    <p className="font-mono text-charcoal/60 mt-0.5 text-[10px] tracking-[0.18em] uppercase">
                      {currentSurface.note}
                    </p>
                  </div>

                  <a
                    href="#contact"
                    className="sticker font-mono text-charcoal inline-flex items-center gap-1.5 px-3.5 py-2 text-[10px] font-bold tracking-[0.18em] uppercase"
                  >
                    Need a mark? <ArrowUpRight className="text-teal size-3.5" />
                  </a>
                </div>
              </div>
            </Reveal>

            {/* Right Technical Drafting Wing */}
            <aside
              aria-hidden="true"
              className="hidden flex-col items-start justify-between py-4 lg:col-span-2 lg:flex"
            >
              <div className="flex items-center gap-3">
                <DoodleStar className="text-teal size-9 rotate-12" />
                <div>
                  <p className="font-mono text-charcoal/50 text-[9px] tracking-[0.2em] uppercase">
                    Loupe
                  </p>
                  <p className="font-mono text-charcoal text-[11px] font-bold tracking-widest">
                    {Math.round(zoom * 100)}% ZOOM
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="border-charcoal/20 flex flex-col items-start gap-3 border-l py-2 pl-2">
                  {rulerTicks.map((_, idx) => {
                    const isMajor = idx % 3 === 0;
                    const isMarkTick = Math.round((safeIdx / Math.max(1, total - 1)) * 14) === idx;
                    return (
                      <span
                        key={idx}
                        className={cn(
                          "block h-px transition-all duration-300",
                          isMarkTick
                            ? "bg-teal w-7"
                            : isMajor
                              ? "bg-charcoal/40 w-4"
                              : "bg-charcoal/20 w-2",
                        )}
                      />
                    );
                  })}
                </div>
                <span
                  className="font-mono text-charcoal/45 text-[10px] tracking-[0.28em] uppercase"
                  style={{ writingMode: "vertical-rl" }}
                >
                  Identity Systems · Kredence
                </span>
              </div>

              <div className="border-charcoal/20 bg-paper-dim/70 border px-3 py-2">
                <p className="font-mono text-charcoal/50 text-[9px] tracking-[0.2em] uppercase">
                  Active Mark
                </p>
                <p className="font-display text-charcoal max-w-[8rem] truncate text-lg leading-tight uppercase">
                  {activeLogo?.name}
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}

export function Brands() {
  const { content } = useSiteContent();
  const { header, items } = content.brands;
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  const activeIdx = hoveredIdx ?? pinnedIdx;
  const activeBrand = activeIdx !== null ? items[activeIdx] : null;

  // Partition brands cleanly across 2 kinetic bands while preserving global index
  const indexed = items.map((name, idx) => ({ name, idx }));
  const rowCount = 2;
  const rows = Array.from({ length: rowCount }, (_, r) =>
    indexed.filter((_, i) => i % rowCount === r),
  ).map((row) => (row.length > 0 ? row : indexed));

  // Repeat short rows enough times per half so the -50% loop never leaves gaps on wide viewports
  const buildHalf = (row: typeof indexed) => {
    const repeats = row.length === 0 ? 0 : Math.max(1, Math.ceil(7 / row.length));
    return Array.from({ length: repeats }, () => row).flat();
  };

  const bandConfigs = [
    { reverse: false, duration: "75s", variant: "solid" as const },
    { reverse: true, duration: "85s", variant: "outline" as const },
  ];

  return (
    <section className="paper-grain relative overflow-hidden px-6 py-28">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          index={header.index}
          label={header.label}
          title={header.title}
          ghost={header.ghost}
          note={header.note}
        />
      </div>

      {/* Centered, unboxed 2-band kinetic marquee */}
      <div className="relative mx-auto max-w-7xl">
        {rows.map((row, rowIdx) => {
          const cfg = bandConfigs[rowIdx]!;
          const half = buildHalf(row);

          return (
            <div key={rowIdx} className="overflow-hidden">
              <div className="marquee-fade overflow-hidden py-4 sm:py-5">
                <div
                  style={{ ["--marquee-duration" as string]: cfg.duration }}
                  className={cn(
                    "flex w-max items-center",
                    cfg.reverse ? "marquee-band-reverse" : "marquee-band",
                  )}
                >
                  {[0, 1].map((dupIdx) => {
                    const isClone = dupIdx === 1;
                    return (
                      <div
                        key={dupIdx}
                        aria-hidden={isClone || undefined}
                        className="flex shrink-0 items-center"
                      >
                        {half.map((item, k) => {
                          const num = String(item.idx + 1).padStart(2, "0");
                          const isActive = activeIdx === item.idx;
                          const isDimmed = activeIdx !== null && !isActive;

                          return (
                            <div
                              key={`${dupIdx}-${item.idx}-${k}`}
                              className="inline-flex items-center"
                            >
                              <button
                                type="button"
                                tabIndex={isClone ? -1 : 0}
                                onMouseEnter={() => setHoveredIdx(item.idx)}
                                onMouseLeave={() => setHoveredIdx(null)}
                                onFocus={() => setHoveredIdx(item.idx)}
                                onBlur={() => setHoveredIdx(null)}
                                onClick={() =>
                                  setPinnedIdx((prev) => (prev === item.idx ? null : item.idx))
                                }
                                className={cn(
                                  "group relative inline-flex items-center gap-2.5 px-4 py-1.5 transition-all duration-200 focus:outline-none sm:px-6",
                                  isActive && "scale-[1.06]",
                                  isDimmed && "opacity-35",
                                )}
                              >
                                {cfg.variant === "solid" && (
                                  <>
                                    <span
                                      aria-hidden="true"
                                      className={cn(
                                        "bg-teal/85 absolute inset-x-3 bottom-1.5 z-0 h-3 origin-left -rotate-1 transition-transform duration-200 sm:h-4",
                                        isActive ? "scale-x-100" : "scale-x-0",
                                      )}
                                    />
                                    <span
                                      className={cn(
                                        "font-mono relative z-10 text-[10px] tracking-widest transition-colors",
                                        isActive ? "text-charcoal font-bold" : "text-teal",
                                      )}
                                    >
                                      {num}
                                    </span>
                                    <span
                                      className={cn(
                                        "font-display relative z-10 text-4xl leading-none tracking-tight whitespace-nowrap transition-colors sm:text-5xl lg:text-6xl",
                                        isActive
                                          ? "text-charcoal"
                                          : "text-charcoal/45 group-hover:text-charcoal",
                                      )}
                                    >
                                      {item.name}
                                    </span>
                                  </>
                                )}

                                {cfg.variant === "outline" && (
                                  <>
                                    <span
                                      className={cn(
                                        "font-mono border px-1.5 py-0.5 text-[10px] tracking-widest transition-colors",
                                        isActive
                                          ? "border-charcoal bg-teal text-charcoal font-bold"
                                          : "border-charcoal/25 text-charcoal/55",
                                      )}
                                    >
                                      {num}
                                    </span>
                                    <span
                                      data-active={isActive}
                                      className="brand-outline-text font-display text-4xl leading-none tracking-tight whitespace-nowrap sm:text-5xl lg:text-6xl"
                                    >
                                      {item.name}
                                    </span>
                                  </>
                                )}
                              </button>

                              <span
                                aria-hidden="true"
                                className={cn(
                                  "font-mono px-1 text-xs select-none sm:px-2",
                                  rowIdx === 1 ? "text-teal" : "text-charcoal/25",
                                )}
                              >
                                {rowIdx === 1 ? "✳" : "//"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Spotlight & CTA bar */}
      <div className="mx-auto mt-8 max-w-7xl">
        <Reveal delay={80} rotate={0}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.18em]">
              <span className="bg-teal text-charcoal px-2.5 py-1 text-[10px] font-bold">
                {activeIdx !== null ? String(activeIdx + 1).padStart(2, "0") : `${items.length}+`}
              </span>
              <span className="text-charcoal font-semibold">
                {activeBrand ?? "Brands across luxury, real estate, tech & D2C"}
              </span>
              {pinnedIdx !== null ? (
                <button
                  type="button"
                  onClick={() => setPinnedIdx(null)}
                  className="border-charcoal/25 text-charcoal/65 hover:border-charcoal hover:text-charcoal border px-2 py-0.5 text-[10px] tracking-[0.15em] uppercase transition-colors"
                >
                  Pinned · Clear
                </button>
              ) : (
                <span className="text-charcoal/45 hidden text-[10px] tracking-[0.15em] sm:inline">
                  Hover to pause · Click to pin
                </span>
              )}
            </div>

            <a
              href="#contact"
              data-cursor="Join the wall"
              className="sticker font-mono text-charcoal group inline-flex items-center gap-2 px-4 py-2 text-[11px] tracking-[0.2em] uppercase"
            >
              <span>Put yours here</span>
              <ArrowUpRight className="text-teal size-4 transition-transform duration-300 group-hover:rotate-45" />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Industries() {
  const { content } = useSiteContent();
  const industries = content.industries;
  const header = content.industriesHeader;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  const activeIdx = hoveredIdx ?? pinnedIdx;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      setTilt({
        x: ((e.clientX - r.left) / r.width - 0.5) * 8,
        y: ((e.clientY - r.top) / r.height - 0.5) * 6,
      });
    };
    const onLeave = () => setTilt({ x: 0, y: 0 });
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <section className="bg-charcoal relative overflow-hidden px-6 py-20">
      {/* Subtle blueprint grid on dark canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(250,249,246,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(250,249,246,0.08) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl">
        <SectionHeader
          index={header.index}
          label={header.label}
          title={header.title}
          ghost={header.ghost}
          invert
          note={header.note}
        />

        <div ref={wrapRef} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {industries.map((tag, i) => {
            const num = String(i + 1).padStart(2, "0");
            const isActive = activeIdx === i;
            const isDimmed = activeIdx !== null && !isActive;

            return (
              <Reveal key={`${tag}-${i}`} delay={i * 35} rotate={0}>
                <button
                  type="button"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(i)}
                  onBlur={() => setHoveredIdx(null)}
                  onClick={() => setPinnedIdx((prev) => (prev === i ? null : i))}
                  data-cursor={isActive ? "Clear focus" : "Focus niche"}
                  style={{
                    transform: isActive
                      ? "translate3d(0, -4px, 0) rotate(0deg)"
                      : `translate3d(${tilt.x * ((i % 3) - 1) * 0.45}px, ${tilt.y * ((i % 2) - 0.5) * 0.45}px, 0) rotate(${i % 2 ? 0.6 : -0.6}deg)`,
                  }}
                  className={cn(
                    "group relative flex h-full w-full cursor-pointer flex-col justify-between border-2 px-5 py-4 text-left transition-all duration-250 focus:outline-none",
                    isActive
                      ? "border-paper bg-teal text-charcoal shadow-[4px_4px_0_#faf9f6]"
                      : "border-paper/20 bg-charcoal/90 text-paper hover:border-teal",
                    isDimmed && "opacity-45",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "font-mono px-1.5 py-0.5 text-[10px] font-bold tracking-[0.2em]",
                        isActive ? "bg-charcoal text-paper" : "bg-teal/20 text-teal",
                      )}
                    >
                      {num}
                    </span>
                    <span
                      className={cn(
                        "size-2 transition-colors",
                        isActive ? "bg-charcoal" : "bg-teal/40 group-hover:bg-teal",
                      )}
                    />
                  </div>

                  <span
                    className={cn(
                      "font-display mt-3 block text-2xl leading-none tracking-tight uppercase sm:text-3xl",
                      isActive ? "text-charcoal" : "text-paper group-hover:text-teal",
                    )}
                  >
                    <AppleText text={tag} staggerMs={35} initialDelay={i * 25} />
                  </span>
                </button>
              </Reveal>
            );
          })}

          {/* Final CTA slot completing the grid */}
          <Reveal delay={industries.length * 35} rotate={0}>
            <a
              href="#contact"
              data-cursor="Pitch your niche"
              className="border-teal/60 bg-teal/10 text-paper hover:border-paper hover:bg-teal hover:text-charcoal group flex h-full flex-col justify-between border-2 border-dashed px-5 py-4 transition-all duration-250 hover:-translate-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-teal group-hover:text-charcoal text-[10px] font-bold tracking-[0.2em] uppercase">
                  {String(industries.length + 1).padStart(2, "0")} · Open
                </span>
                <ArrowUpRight className="text-teal group-hover:text-charcoal size-4 transition-transform duration-300 group-hover:rotate-45" />
              </div>
              <span className="font-display mt-3 block text-2xl leading-none tracking-tight uppercase sm:text-3xl">
                {content.industriesCtaTitle || "Your Industry Next"}
              </span>
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function IndustryMarquee() {
  const { content } = useSiteContent();
  const industries = content.industries;

  return (
    <div className="bg-charcoal border-teal/25 overflow-hidden border-y py-4">
      <div className="marquee-track flex w-max gap-10">
        {[...industries, ...industries].map((t, i) => (
          <span key={`${t}-${i}`} className="font-display text-paper/25 text-3xl sm:text-4xl whitespace-nowrap">
            {t} <span className="text-teal">✳</span>
          </span>
        ))}
      </div>
    </div>
  );
}
