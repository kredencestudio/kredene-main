import { createElement, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* Bidirectional scroll reveal wrapper — replays smoothly on scroll up & down */
export function Reveal({
  children,
  className,
  delay = 0,
  rotate = -1,
  immediate = false,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  rotate?: number;
  immediate?: boolean;
  as?: "div" | "section" | "li" | "span";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const [fromAbove, setFromAbove] = useState(false);

  useEffect(() => {
    if (immediate) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          setInView(true);
        } else {
          setInView(false);
          setFromAbove(entry.boundingClientRect.top < 0);
        }
      },
      { threshold: 0.02, rootMargin: "0px 0px -20px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [immediate]);

  return createElement(
    Tag,
    {
      ref: immediate ? undefined : ref,
      className: cn(
        immediate ? "hero-enter" : "reveal",
        !immediate && inView && "is-in",
        className,
      ),
      style: immediate
        ? {
            animationDelay: `${Math.min(delay, 220)}ms`,
            ["--hero-y" as string]: "14px",
          }
        : {
            transitionDelay: inView ? `${Math.min(delay, 220)}ms` : "0ms",
            ["--reveal-rot" as string]: `${fromAbove ? -rotate : rotate}deg`,
            ["--reveal-y" as string]: fromAbove ? "-20px" : "24px",
          },
    },
    children,
  );
}

/* Cursor parallax — returns offsets in px for a given strength */
export function useCursorParallax(strength = 24) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      setPos({ x: x * strength, y: y * strength });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [strength]);
  return pos;
}

/* Apple-style masked word-by-word blur+slide reveal (bidirectional on scroll up/down) */
export function AppleText({
  text,
  className,
  staggerMs = 28,
  initialDelay = 0,
  immediate = false,
}: {
  text: string;
  className?: string;
  staggerMs?: number;
  initialDelay?: number;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [inView, setInView] = useState(false);
  const [fromAbove, setFromAbove] = useState(false);

  useEffect(() => {
    if (immediate) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          setInView(true);
        } else {
          setInView(false);
          setFromAbove(entry.boundingClientRect.top < 0);
        }
      },
      { threshold: 0.04, rootMargin: "0px 0px -16px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [immediate]);

  const words = text.trim() ? text.trim().split(/\s+/) : [];

  return (
    <span ref={immediate ? undefined : ref} className={cn("inline", className)}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} className="apple-word-mask">
          <span
            className={cn(
              immediate ? "apple-word-enter" : "apple-word",
              !immediate && inView && "is-in",
            )}
            style={
              immediate
                ? { animationDelay: `${initialDelay + Math.min(i * staggerMs, 220)}ms` }
                : {
                    transitionDelay: inView
                      ? `${initialDelay + Math.min(i * staggerMs, 220)}ms`
                      : "0ms",
                    ["--apple-y" as string]: fromAbove ? "-110%" : "110%",
                  }
            }
          >
            {word}
            {i < words.length - 1 ? "\u00A0" : ""}
          </span>
        </span>
      ))}
    </span>
  );
}

/* Apple-style scroll-scrubbed progressive word illumination */
export function AppleScrubText({ text, className }: { text: string; className?: string }) {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const words = text.trim() ? text.trim().split(/\s+/) : [];

  useEffect(() => {
    const el = containerRef.current;
    if (!el || words.length === 0) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      wordRefs.current.forEach((span) => {
        if (span) {
          span.style.opacity = "1";
          span.style.filter = "none";
        }
      });
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.92;
      const end = vh * 0.34;
      const progress = Math.min(1, Math.max(0, (start - rect.top) / Math.max(1, start - end)));
      const total = words.length;

      for (let i = 0; i < total; i++) {
        const span = wordRefs.current[i];
        if (!span) continue;
        const wordStart = (i / total) * 0.85;
        const wordSpan = 0.28;
        const local = Math.min(1, Math.max(0, (progress - wordStart) / wordSpan));
        span.style.opacity = (0.18 + local * 0.82).toFixed(3);
        span.style.filter = `blur(${((1 - local) * 1.4).toFixed(2)}px)`;
      }
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [words.length]);

  return (
    <span ref={containerRef} className={cn("inline", className)}>
      {words.map((word, i) => (
        <span
          key={`${word}-${i}`}
          ref={(node) => {
            wordRefs.current[i] = node;
          }}
          style={{ opacity: 0.18 }}
          className="apple-scrub-word"
        >
          {word}
          {i < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </span>
  );
}

/* Section shell with eyebrow label */
export function SectionHeader({
  index,
  label,
  title,
  ghost,
  note,
  invert,
}: {
  index: string;
  label: string;
  title: string;
  ghost?: string;
  note?: string;
  invert?: boolean;
}) {
  return (
    <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
      <div>
        <Reveal className="mb-4 inline-flex items-center gap-3" rotate={0}>
          <span className="bg-teal font-mono text-charcoal px-2 py-1 text-xs tracking-widest">
            {index}
          </span>
          <span
            className={cn(
              "font-mono text-xs tracking-[0.28em] uppercase",
              invert ? "text-paper/70" : "text-muted-foreground",
            )}
          >
            {label}
          </span>
        </Reveal>
        <h2
          data-ghost={ghost ?? title}
          className={cn("ghost-text text-5xl md:text-7xl", invert ? "text-paper" : "text-charcoal")}
        >
          <AppleText text={title} staggerMs={55} initialDelay={60} />
        </h2>
      </div>
      {note ? (
        <div className="max-w-sm">
          <p
            className={cn(
              "text-sm leading-relaxed",
              invert ? "text-paper/70" : "text-muted-foreground",
            )}
          >
            <AppleText text={note} staggerMs={16} initialDelay={120} />
          </p>
        </div>
      ) : null}
    </div>
  );
}

/* Doodles */
export function DoodleArrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 60" fill="none" className={className} aria-hidden>
      <path
        d="M4 44c26-30 62-40 108-30"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M96 4c8 4 14 8 16 10-6 3-11 8-14 14"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DoodleStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={cn("scroll-spin", className)} aria-hidden>
      <path
        d="M24 3c2 12 9 19 21 21-12 2-19 9-21 21-2-12-9-19-21-21 12-2 19-9 21-21Z"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DoodleSquiggle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 24" fill="none" className={className} aria-hidden>
      <path
        d="M2 14c12-14 24 10 36-2s24 12 36 0 24 10 36-2 24 8 48 0"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DoodleSpiral({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 60" fill="none" className={cn("scroll-spin", className)} aria-hidden>
      <path
        d="M30 30c0-6 8-6 8 1s-10 9-15 2-2-19 9-20 20 10 19 23c-1 15-15 24-30 21"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* Placeholder swatch used inside mockups (renders photo when image is set) */
export function PlaceholderBlock({
  label,
  className,
  tall,
  image,
  alt,
  imageClassName,
  eager = false,
}: {
  label: string;
  className?: string | undefined;
  tall?: boolean | undefined;
  image?: string | undefined;
  alt?: string | undefined;
  imageClassName?: string | undefined;
  eager?: boolean | undefined;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(image) && failedSrc !== image;

  if (showImage && image) {
    return (
      <div
        className={cn(
          "bg-paper-dim border-charcoal/20 overflow-hidden border",
          tall ? "h-56" : "h-36",
          className,
        )}
      >
        <img
          src={image}
          alt={alt ?? label}
          loading={eager ? "eager" : "lazy"}
          decoding={eager ? "sync" : "async"}
          onError={() => setFailedSrc(image)}
          className={cn("h-full w-full object-cover", imageClassName)}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid-lines bg-paper-dim border-charcoal/20 flex items-center justify-center border",
        tall ? "h-56" : "h-36",
        className,
      )}
    >
      <span className="font-mono text-charcoal/45 text-[10px] tracking-[0.24em] uppercase">
        {label}
      </span>
    </div>
  );
}
