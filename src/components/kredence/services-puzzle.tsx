import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import {
  ArrowUpRight,
  Briefcase,
  Camera,
  Clapperboard,
  Globe,
  Layers,
  Megaphone,
  MonitorSmartphone,
  Palette,
  PenTool,
  Play,
  Share2,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSiteContent } from "@/lib/content-store";
import { AppleText, DoodleSpiral, DoodleStar, Reveal, SectionHeader } from "./bits";

const ICONS: Record<string, LucideIcon> = {
  PenTool,
  Clapperboard,
  Share2,
  MonitorSmartphone,
  Megaphone,
  Sparkles,
  Play,
  Globe,
  Camera,
  Layers,
  Palette,
  Briefcase,
};

const INK = "#363636";
const TEAL = "#64becf";
const SPRING = "ease-[cubic-bezier(0.34,1.36,0.64,1)]";

/* ---------- Jigsaw geometry (3:2 landscape tiles in 150x100 SVG space) ---------- */

const TILE_W = 150;
const TILE_H = 100;
const HALF_SPAN = 20;
const TAB_DEPTH = 14.5;

type Dir = -1 | 0 | 1;
type Edges = [Dir, Dir, Dir, Dir]; // top, right, bottom, left

const V: Dir[][] = [
  [1, 1],
  [1, -1],
  [-1, 1],
];
const H: Dir[][] = [
  [1, -1, 1],
  [-1, 1, 1],
];
const flip = (d: Dir) => -d as Dir;

const edgesFor = (r: number, c: number): Edges => [
  r === 0 ? 0 : flip(H[r - 1]![c]!),
  c === 2 ? 0 : V[r]![c]!,
  r === 2 ? 0 : H[r]![c]!,
  c === 0 ? 0 : flip(V[r]![c - 1]!),
];

function segment(x0: number, y0: number, x1: number, y1: number, dir: Dir) {
  if (!dir) return `L ${x1} ${y1}`;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = uy * dir;
  const ny = -ux * dir;
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;

  const p = (u: number, v: number) =>
    `${(mx + ux * (u * HALF_SPAN) + nx * (v * TAB_DEPTH)).toFixed(2)} ${(my + uy * (u * HALF_SPAN) + ny * (v * TAB_DEPTH)).toFixed(2)}`;

  return `L ${p(-1, 0)} C ${p(-0.62, 0)} ${p(-0.52, 0.25)} ${p(-0.68, 0.42)} C ${p(-0.92, 0.72)} ${p(-0.54, 1)} ${p(0, 1)} C ${p(0.54, 1)} ${p(0.92, 0.72)} ${p(0.68, 0.42)} C ${p(0.52, 0.25)} ${p(0.62, 0)} ${p(1, 0)} L ${x1} ${y1}`;
}

const tilePath = (r: number, c: number) => {
  const [t, rt, b, l] = edgesFor(r, c);
  return `M 0 0 ${segment(0, 0, TILE_W, 0, t)} ${segment(TILE_W, 0, TILE_W, TILE_H, rt)} ${segment(TILE_W, TILE_H, 0, TILE_H, b)} ${segment(0, TILE_H, 0, 0, l)} Z`;
};

function seam(x0: number, y: number, x1: number, dir: Dir) {
  if (!dir) return `L ${x1} ${y}`;
  const sign = x1 > x0 ? 1 : -1;
  const n = Math.min(28, Math.abs(x1 - x0) * 0.14);
  const p = (x: number, f: number) =>
    `${((x0 + x1) / 2 + sign * x * n).toFixed(2)} ${(y - sign * dir * 18 * f).toFixed(2)}`;
  return `L ${p(-1.15, 0)} C ${p(-0.72, 0)} ${p(-0.6, 0.25)} ${p(-0.75, 0.42)} C ${p(-1, 0.72)} ${p(-0.62, 1)} ${p(0, 1)} C ${p(0.62, 1)} ${p(1, 0.72)} ${p(0.75, 0.42)} C ${p(0.6, 0.25)} ${p(0.72, 0)} ${p(1.15, 0)} L ${x1} ${y}`;
}

/* ---------- Building blocks ---------- */

function PieceShape({
  path,
  fill,
  stroke = "rgba(54, 54, 54, 0.36)",
  strokeWidth = 1.4,
  dashed,
}: {
  path: string;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  dashed?: boolean;
}) {
  return (
    <svg
      viewBox="-20 -20 190 140"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{
        left: "-13.3333%",
        top: "-20%",
        width: "126.6667%",
        height: "140%",
      }}
      className="pointer-events-none absolute overflow-visible"
    >
      <path
        d={path}
        strokeWidth={strokeWidth}
        strokeDasharray={dashed ? "5 4" : undefined}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        style={{ fill, stroke }}
        className="transition-[fill,stroke] duration-500"
      />
    </svg>
  );
}

// Tilts toward the pointer. Mouse only, so touch scrolling is unaffected.
const tilt = (e: PointerEvent<HTMLDivElement>) => {
  if (e.pointerType !== "mouse") return;
  const b = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--ry", `${((e.clientX - b.left) / b.width - 0.5) * 9}deg`);
  e.currentTarget.style.setProperty("--rx", `${(0.5 - (e.clientY - b.top) / b.height) * 9}deg`);
};
const untilt = (e: PointerEvent<HTMLDivElement>) => {
  e.currentTarget.style.setProperty("--rx", "0deg");
  e.currentTarget.style.setProperty("--ry", "0deg");
};

/** Outer layer handles the staggered entrance, inner layer handles hover, so hover never lags. */
function Tile({
  row,
  col,
  inView,
  active,
  dimmed,
  children,
}: {
  row: number;
  col: number;
  inView: boolean;
  active?: boolean;
  dimmed?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      onPointerMove={tilt}
      onPointerLeave={untilt}
      style={{
        transform: inView
          ? "none"
          : `translate3d(${(col - 1) * 48}px, ${(row - 1) * 42 + 16}px, 0) rotate(${(col - row) * 4.5 || 2.5}deg) scale(.92)`,
        opacity: inView ? 1 : 0,
        transitionDelay: inView ? `${(row + col) * 90}ms` : "0ms",
      }}
      className={cn(
        "relative aspect-[3/2] w-full transition-[transform,opacity] duration-1000 motion-reduce:transition-none",
        SPRING,
        active ? "z-30" : "z-10 hover:z-20 focus-within:z-20",
      )}
    >
      <div
        style={{
          transform: `perspective(800px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) translateY(${active ? -8 : 0}px) scale(${active ? 1.04 : 1})`,
        }}
        className={cn(
          "absolute inset-0 transition-[transform,opacity,filter] duration-300 ease-out motion-reduce:!transform-none",
          dimmed && "opacity-55",
          active
            ? "drop-shadow-[0_18px_22px_rgba(54,54,54,0.25)]"
            : "drop-shadow-[0_5px_8px_rgba(54,54,54,0.10)]",
        )}
      >
        {children}
      </div>
    </div>
  );
}

function MobilePiece({
  top,
  bottom,
  fill,
  stroke = "rgba(54, 54, 54, 0.36)",
  children,
}: {
  top: Dir;
  bottom: Dir;
  fill: string;
  stroke?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [{ w, h }, setSize] = useState({ w: 340, h: 210 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // offset sizes ignore transforms
    const ro = new ResizeObserver(
      () => el.offsetWidth && setSize({ w: el.offsetWidth, h: el.offsetHeight }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const d = `M 0 0 ${seam(0, 0, w, top)} L ${w} ${h} ${seam(w, h, 0, bottom)} Z`;

  return (
    <div ref={ref} className="relative w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        height={h}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-visible"
      >
        <path
          d={d}
          strokeWidth={1.5}
          style={{ fill, stroke }}
          className="transition-[fill,stroke] duration-500"
        />
      </svg>
      <div
        className={cn(
          "relative px-6 pb-6",
          top === -1 ? "pt-11" : "pt-6",
          bottom === -1 && "pb-11",
        )}
      >
        {children}
      </div>
    </div>
  );
}

const Tags = ({ items }: { items: string[] }) => (
  <span className="flex flex-wrap gap-1.5">
    {items.map((it, i) => (
      <span
        key={it}
        style={{ animationDelay: `${i * 45}ms` }}
        className="kx-in border-charcoal/20 bg-paper text-charcoal font-mono rounded-full border px-3 py-1 text-[10px] tracking-[0.14em] uppercase"
      >
        {it}
      </span>
    ))}
  </span>
);

/* ---------- Section ---------- */

const SLOTS: [number, number][] = [
  [0, 0],
  [0, 1],
  [0, 2],
  [1, 0],
  [1, 2],
];

export function Services() {
  const { content } = useSiteContent();
  const { services, nav } = content;
  const sectionRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [inView, setInView] = useState(false);
  const [popped, setPopped] = useState(true);
  const [hoveredId, setHovered] = useState<string | null>(null);
  const [selectedId, setSelected] = useState<string | null>(null);

  const focusedId = hoveredId ?? selectedId;
  const active = services.items.find((s) => s.id === focusedId);
  const href = services.ctaBoxButtonHref || "#contact";
  const cta = services.ctaBoxButtonText || "Start a project";
  const brand = nav.brandName || "KREDENCE";

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    // Assemble on entry; reset only once the section is fully off screen.
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e) return;
        if (e.intersectionRatio >= 0.12) setInView(true);
        else if (!e.isIntersecting) {
          setInView(false);
          setPopped(true);
        }
      },
      { threshold: [0, 0.12] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggle = (id: string) => setSelected((p) => (p === id ? null : id));

  const pick = (id: string | null) => {
    setSelected(id);
    if (id && window.innerWidth < 768) {
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      cardRefs.current[id]?.scrollIntoView({
        behavior: smooth ? "smooth" : "auto",
        block: "center",
      });
    }
  };

  const piece = (i: number) => {
    const s = services.items[i];
    if (!s) return null;
    const [row, col] = SLOTS[i] ?? [0, 0];
    const Icon = ICONS[s.iconName] || Sparkles;
    const on = focusedId === s.id;
    return (
      <Tile
        key={s.id || i}
        row={row}
        col={col}
        inView={inView}
        active={on}
        dimmed={!!focusedId && !on}
      >
        <button
          type="button"
          aria-pressed={selectedId === s.id}
          onMouseEnter={() => setHovered(s.id)}
          onMouseLeave={() => setHovered(null)}
          onFocus={() => setHovered(s.id)}
          onBlur={() => setHovered(null)}
          onClick={() => toggle(s.id)}
          data-cursor={`Inspect ${s.title}`}
          className="focus-visible:outline-charcoal group absolute inset-0 flex cursor-pointer flex-col justify-between px-[13%] py-[15.5%] text-left focus-visible:outline-2"
        >
          <PieceShape
            path={tilePath(row, col)}
            fill={on ? TEAL : "#ffffff"}
            stroke={on ? INK : "rgba(54, 54, 54, 0.34)"}
            strokeWidth={on ? 1.8 : 1.4}
          />
          <span className="relative flex w-full items-center justify-between gap-2">
            <span
              className={cn(
                "grid size-7 place-items-center rounded-full transition-all duration-500 lg:size-10",
                SPRING,
                on
                  ? "bg-charcoal text-paper -rotate-12 scale-110"
                  : "bg-teal/20 text-charcoal group-hover:bg-teal",
              )}
            >
              <Icon className="size-3.5 lg:size-5" />
            </span>
            <span
              className={cn(
                "font-mono rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-[0.18em] uppercase",
                on ? "bg-charcoal text-paper" : "bg-paper-dim text-charcoal/65",
              )}
            >
              0{i + 1}
            </span>
          </span>

          <span className="relative my-auto block py-1">
            <span className="font-display text-charcoal block text-lg leading-[0.95] lg:text-2xl xl:text-[1.75rem]">
              <AppleText text={s.title} staggerMs={35} />
            </span>
            <span
              className={cn(
                "mt-1.5 line-clamp-1 text-[11px] leading-snug lg:line-clamp-2 lg:text-xs xl:text-sm",
                on ? "text-charcoal/85" : "text-muted-foreground",
              )}
            >
              {s.blurb}
            </span>
          </span>

          <span className="relative hidden flex-wrap gap-1.5 xl:flex">
            {s.items.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className={cn(
                  "font-mono rounded-full border px-2.5 py-0.5 text-[9px] tracking-[0.14em] uppercase",
                  on
                    ? "border-charcoal/35 bg-paper/90 text-charcoal font-bold"
                    : "border-charcoal/15 bg-paper text-charcoal/70",
                )}
              >
                {tag}
              </span>
            ))}
            {s.items.length > 2 && (
              <span className="font-mono text-charcoal/55 px-1 py-0.5 text-[9px] tracking-wider uppercase">
                +{s.items.length - 2}
              </span>
            )}
          </span>
        </button>
      </Tile>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="services"
      className="paper-grain grid-lines-light relative overflow-hidden px-6 py-24"
    >
      <style>{`
        @keyframes kx-in { from { opacity: 0; transform: translateY(8px); } }
        @keyframes kx-float { 50% { translate: 0 -7px; } }
        .kx-in { animation: kx-in .45s cubic-bezier(.22,1,.36,1) both; }
        .kx-float { animation: kx-float 2.4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .kx-in, .kx-float { animation: none; } }
      `}</style>
      <DoodleStar className="text-teal/35 pointer-events-none absolute top-16 right-10 hidden size-16 rotate-12 lg:block" />
      <DoodleSpiral className="text-charcoal/10 pointer-events-none absolute bottom-16 left-8 hidden size-24 lg:block" />

      <div className="relative z-10 mx-auto max-w-7xl">
        <SectionHeader {...services.header} />

        {/* Desktop and tablet: full-width 3x3 board matching max-w-7xl */}
        <div className="hidden md:block">
          <div className="grid w-full grid-cols-3">
            {[0, 1, 2, 3].map(piece)}

            <Tile row={1} col={1} inView={inView} active={popped}>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-[14%] py-[18%] text-center">
                <PieceShape
                  path={tilePath(1, 1)}
                  fill="#eae6dc"
                  stroke="rgba(54,54,54,.35)"
                  dashed
                />
                <span className="font-mono text-charcoal/50 relative text-[10px] font-bold tracking-[0.22em] uppercase">
                  Missing Piece
                </span>
                <span className="font-display text-charcoal/45 relative mt-1 text-xl uppercase lg:text-2xl">
                  We Are
                </span>
              </div>
              <button
                type="button"
                aria-pressed={popped}
                aria-label={
                  popped ? "Snap the center piece into place" : "Pop the center piece out"
                }
                onClick={() => {
                  setPopped((p) => !p);
                  setSelected(null);
                }}
                data-cursor={popped ? "Click to fit piece" : "Pop piece out"}
                style={{ transform: popped ? "translateY(-10px) scale(1.05)" : "none" }}
                className={cn(
                  "focus-visible:outline-teal absolute inset-0 cursor-pointer transition-transform duration-700 focus-visible:outline-2 motion-reduce:transition-none",
                  SPRING,
                )}
              >
                <span
                  className={cn(
                    "absolute inset-0 flex flex-col items-center justify-center px-[14%] py-[14%] text-center",
                    popped && "kx-float",
                  )}
                >
                  <PieceShape path={tilePath(1, 1)} fill={INK} stroke={TEAL} strokeWidth={1.8} />
                  <img
                    src="/logo_white.png"
                    alt={brand}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    className="relative h-auto w-[78%] max-w-[16rem] object-contain select-none"
                  />
                </span>
              </button>
            </Tile>

            {piece(4)}

            <Tile row={2} col={0} inView={inView}>
              <div className="absolute inset-0 flex flex-col justify-between px-[13%] py-[15.5%]">
                <PieceShape path={tilePath(2, 0)} fill="#faf9f6" />
                <span className="bg-charcoal text-paper font-mono relative w-fit rounded-full px-2.5 py-0.5 text-[9px] font-bold tracking-[0.2em] uppercase">
                  All In-House
                </span>
                <div className="relative my-auto py-1">
                  <h3 className="font-display text-charcoal text-lg leading-[0.95] lg:text-2xl xl:text-[1.75rem]">
                    One Crew. Zero Handoffs.
                  </h3>
                  <p className="text-muted-foreground mt-1.5 line-clamp-1 text-[11px] leading-snug lg:line-clamp-2 lg:text-xs xl:text-sm">
                    Strategy, branding, shoots, edits, web and growth built together under one roof.
                  </p>
                </div>
                <span className="font-mono text-charcoal/55 relative hidden text-[9px] tracking-[0.18em] uppercase xl:block">
                  5 Core Disciplines
                </span>
              </div>
            </Tile>

            <Tile row={2} col={1} inView={inView}>
              <div className="absolute inset-0 flex flex-col justify-between px-[13%] py-[15.5%]">
                <PieceShape path={tilePath(2, 1)} fill="#ffffff" />
                <span className="font-mono text-teal relative text-[9px] font-bold tracking-[0.2em] uppercase">
                  Full Stack
                </span>
                <p className="font-display text-charcoal relative my-auto line-clamp-3 text-base leading-[0.96] lg:line-clamp-4 lg:text-2xl xl:text-[1.75rem]">
                  <AppleText
                    text={services.ctaBoxTitle || "Need all of it at once? That's the usual ask."}
                    staggerMs={30}
                  />
                </p>
                <span className="font-mono text-charcoal/55 relative hidden text-[9px] tracking-[0.18em] uppercase xl:block">
                  Let&apos;s put the pieces together
                </span>
              </div>
            </Tile>

            <Tile row={2} col={2} inView={inView}>
              <a
                href={href}
                data-cursor="Let's build"
                className="group absolute inset-0 flex flex-col items-center justify-center px-[13%] py-[15.5%] text-center"
              >
                <PieceShape path={tilePath(2, 2)} fill={TEAL} stroke={INK} strokeWidth={1.6} />
                <span
                  className={cn(
                    "bg-charcoal text-paper relative grid size-9 place-items-center rounded-full transition-transform duration-500 group-hover:scale-110 group-hover:rotate-45 lg:size-12",
                    SPRING,
                  )}
                >
                  <ArrowUpRight className="size-4 lg:size-5" />
                </span>
                <span className="font-display text-charcoal relative mt-2.5 text-xl leading-none lg:mt-3 lg:text-3xl">
                  {cta}
                </span>
                <span className="font-mono text-charcoal/75 relative mt-1.5 hidden text-[9px] font-bold tracking-[0.2em] uppercase lg:block">
                  Complete the puzzle
                </span>
              </a>
            </Tile>
          </div>

          {services.items.length > 5 && (
            <div className="mt-10 grid w-full grid-cols-3 gap-6">
              {services.items.slice(5).map((_, i) => piece(5 + i))}
            </div>
          )}
        </div>

        {/* Mobile: vertical interlocking stack */}
        <div className="md:hidden">
          <div className="relative z-20">
            <button
              type="button"
              aria-pressed={popped}
              aria-label={popped ? "Snap the center piece into place" : "Pop the center piece out"}
              onClick={() => {
                setPopped((p) => !p);
                setSelected(null);
              }}
              style={{
                transform: popped ? "translateY(-8px) scale(1.03)" : "none",
              }}
              className={cn(
                "block w-full cursor-pointer text-left transition-[transform,filter] duration-500 focus:outline-none motion-reduce:transition-none",
                popped && "drop-shadow-[0_16px_22px_rgba(54,54,54,0.28)]",
                SPRING,
              )}
            >
              <MobilePiece top={0} bottom={1} fill={INK} stroke={TEAL}>
                <img
                  src="/logo_white.png"
                  alt={brand}
                  draggable={false}
                  loading="lazy"
                  decoding="async"
                  className="mx-auto h-auto w-56 max-w-[78%] object-contain select-none"
                />
                <p className="font-mono text-teal mt-2.5 text-center text-[10px] font-bold tracking-[0.2em] uppercase">
                  {popped ? "Tap to fit piece" : "Let's put the pieces together"}
                </p>
              </MobilePiece>
            </button>
          </div>
          {services.items.map((s, i) => {
            const Icon = ICONS[s.iconName] || Sparkles;
            const isPicked = selectedId === s.id;
            return (
              <div
                key={s.id || i}
                ref={(el) => {
                  cardRefs.current[s.id] = el;
                }}
                className="relative scroll-mt-28"
                style={{ zIndex: 19 - Math.min(i, 18) }}
              >
                <Reveal delay={60} rotate={0}>
                  <MobilePiece
                    top={-1}
                    bottom={i === services.items.length - 1 ? 0 : 1}
                    fill={isPicked ? TEAL : "#ffffff"}
                  >
                    <button
                      type="button"
                      aria-pressed={isPicked}
                      onClick={() => toggle(s.id)}
                      className="block w-full text-left transition-transform duration-200 active:scale-[0.98]"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="bg-teal/20 inline-grid size-10 place-items-center rounded-full">
                          <Icon className="text-charcoal size-5" />
                        </span>
                        <span className="bg-paper-dim font-mono text-charcoal/65 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-[0.2em]">
                          0{i + 1}
                        </span>
                      </span>
                      <span className="font-display text-charcoal mt-3 block text-3xl">
                        {s.title}
                      </span>
                      <span
                        className={cn(
                          "mt-2 mb-4 block text-sm leading-relaxed",
                          isPicked ? "text-charcoal/85" : "text-muted-foreground",
                        )}
                      >
                        {s.blurb}
                      </span>
                      <Tags items={s.items} />
                    </button>
                  </MobilePiece>
                </Reveal>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
