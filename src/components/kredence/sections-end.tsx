import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Mail,
  MessageCircle,
  Phone,
  Quote,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSiteContent } from "@/lib/content-store";
import { AppleScrubText, AppleText, Reveal, SectionHeader, DoodleSquiggle } from "./bits";

export function Process() {
  const { content } = useSiteContent();
  const { header, steps } = content.process;
  const [open, setOpen] = useState<number | null>(0);
  const ref = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let t: ReturnType<typeof setInterval> | null = null;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e) return;
        if (e.isIntersecting) {
          if (t) clearInterval(t);
          setCount(0);
          let i = 0;
          t = setInterval(() => {
            i += 1;
            setCount(i);
            if (i >= steps.length && t) {
              clearInterval(t);
              t = null;
            }
          }, 140);
        } else {
          if (t) {
            clearInterval(t);
            t = null;
          }
          setCount(0);
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => {
      if (t) clearInterval(t);
      io.disconnect();
    };
  }, [steps.length]);

  return (
    <section className="bg-paper-dim border-charcoal/15 border-y px-6 py-28">
      <div className="mx-auto max-w-7xl" ref={ref}>
        <SectionHeader
          index={header.index}
          label={header.label}
          title={header.title}
          ghost={header.ghost}
          note={header.note}
        />
        <div className="relative grid gap-4 lg:grid-cols-6">
          <div className="bg-teal/40 absolute top-10 right-0 left-0 hidden h-0.5 lg:block" />
          {steps.map((s, i) => (
            <Reveal key={s.n || `step-${i}`} delay={i * 80} rotate={i % 2 ? 1.5 : -1.5}>
              <div
                onMouseEnter={() => setOpen(i)}
                onFocus={() => setOpen(i)}
                tabIndex={0}
                data-cursor={`Phase ${s.n}`}
                className={cn(
                  "bg-card border-charcoal/20 relative h-full cursor-default border p-5 shadow-paper transition-all duration-400 hover:-translate-y-2 hover:rotate-0 hover:shadow-lift",
                  open === i && "border-teal",
                )}
              >
                <span
                  className={cn(
                    "font-display grid size-12 place-items-center text-2xl transition-colors duration-300",
                    count > i ? "bg-teal text-charcoal" : "bg-paper-dim text-charcoal/40",
                  )}
                >
                  {count > i ? s.n : "00"}
                </span>
                <h3 className="font-display text-charcoal mt-4 text-2xl">
                  <AppleText text={s.t} staggerMs={45} initialDelay={i * 40} />
                </h3>
                <div
                  className={cn(
                    "grid overflow-hidden transition-all duration-500",
                    open === i ? "mt-2 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                  )}
                >
                  <p className="text-muted-foreground min-h-0 overflow-hidden text-sm leading-relaxed">
                    {s.d}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Testimonials() {
  const { content } = useSiteContent();
  const { header, quotes } = content.testimonials;
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const total = quotes.length;
  const safeIdx = total > 0 ? ((activeIdx % total) + total) % total : 0;

  useEffect(() => {
    if (total <= 1 || isPaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % total);
    }, 5500);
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
    if (total <= 1) return 0;
    let diff = index - safeIdx;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  return (
    <section className="paper-grain overflow-hidden px-6 py-28">
      <div className="mx-auto max-w-6xl">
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
              No testimonials added yet.
            </p>
          </div>
        ) : (
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocus={() => setIsPaused(true)}
            onBlur={() => setIsPaused(false)}
          >
            {/* Centered 3-Card Depth Carousel */}
            <div className="marquee-fade relative mx-auto h-[25rem] max-w-5xl sm:h-[22rem]">
              {quotes.map((c, i) => {
                const offset = getRelativeOffset(i);
                const absOffset = Math.abs(offset);
                const isCenter = offset === 0;
                const isVisible = absOffset <= 1;

                const translatePercent = offset * 68;
                const scale = isCenter ? 1 : 0.88;
                const zIndex = isCenter ? 30 : 10;
                const opacity = !isVisible ? 0 : isCenter ? 1 : 0.48;

                return (
                  <article
                    key={c.id || `${c.n}-${i}`}
                    onClick={!isCenter ? () => setActiveIdx(i) : undefined}
                    data-cursor={!isCenter ? "Read review" : undefined}
                    style={{
                      transform: `translate3d(calc(-50% + ${translatePercent}%), -50%, 0) scale(${scale})`,
                      zIndex,
                      opacity,
                    }}
                    className={cn(
                      "absolute top-1/2 left-1/2 flex w-[calc(100%-2rem)] max-w-[38rem] flex-col justify-between rounded-xl border-2 p-6 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-8",
                      isCenter
                        ? "border-charcoal bg-card shadow-lift"
                        : "border-charcoal/20 bg-paper cursor-pointer shadow-paper hover:opacity-75",
                      !isVisible && "pointer-events-none",
                    )}
                  >
                    {/* Top row: Pill badge + 5 stars */}
                    <div className="flex items-center justify-between gap-4">
                      <span className="border-teal/50 bg-teal/15 text-charcoal font-mono inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-bold tracking-[0.18em] uppercase">
                        <Quote className="text-teal size-3.5" />
                        Client Voice
                      </span>
                      <div className="flex items-center gap-1" aria-label="5 out of 5 rating">
                        {Array.from({ length: 5 }).map((_, starIdx) => (
                          <Star key={starIdx} className="fill-teal text-teal size-3.5" />
                        ))}
                      </div>
                    </div>

                    {/* Quote body */}
                    <p className="text-charcoal my-6 text-lg leading-relaxed sm:text-xl">
                      {isCenter ? (
                        <AppleText key={`q-${i}-${safeIdx}`} text={`“${c.q}”`} staggerMs={16} />
                      ) : (
                        `“${c.q}”`
                      )}
                    </p>

                    {/* Footer: Author + Role + Slide Counter */}
                    <div className="border-charcoal/15 flex items-end justify-between gap-4 border-t pt-4">
                      <div>
                        <p className="font-display text-charcoal text-2xl leading-none">{c.n}</p>
                        {c.r && (
                          <p className="font-mono text-charcoal/60 mt-1 text-[10px] tracking-[0.2em] uppercase">
                            {c.r}
                          </p>
                        )}
                      </div>
                      <span className="font-mono text-charcoal/55 text-xs tracking-widest">
                        {i + 1} / {total}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Carousel Controls */}
            <div className="mt-6 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous testimonial"
                className="border-charcoal/30 bg-card text-charcoal hover:border-charcoal hover:bg-teal grid size-10 cursor-pointer place-items-center rounded-full border-2 transition-colors"
              >
                <ChevronLeft className="size-4" />
              </button>

              <div className="flex items-center gap-2">
                {quotes.map((c, i) => {
                  const isCurrent = i === safeIdx;
                  return (
                    <button
                      key={c.id || `quote-dot-${i}`}
                      type="button"
                      onClick={() => setActiveIdx(i)}
                      aria-label={`View testimonial ${i + 1} of ${total}`}
                      className={cn(
                        "h-2 cursor-pointer rounded-full transition-all duration-300",
                        isCurrent ? "bg-teal w-7" : "bg-charcoal/25 hover:bg-charcoal/50 w-2",
                      )}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next testimonial"
                className="border-charcoal/30 bg-card text-charcoal hover:border-charcoal hover:bg-teal grid size-10 cursor-pointer place-items-center rounded-full border-2 transition-colors"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const BRIEF_SCOPES = [
  "Branding & Logo",
  "Video Editing",
  "Social Media",
  "Web Design",
  "Campaigns",
];

export function FinalCTA() {
  const { content } = useSiteContent();
  const finalCta = content.finalCta;
  const contact = content.contact;
  const [selectedScopes, setSelectedScopes] = useState<string[]>(["Branding & Logo"]);
  const [senderName, setSenderName] = useState("");
  const [briefNote, setBriefNote] = useState("");
  const [copiedField, setCopiedField] = useState<"email" | "phone" | null>(null);

  const toggleScope = (scope: string) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((item) => item !== scope) : [...prev, scope],
    );
  };

  const copyValue = async (field: "email" | "phone", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((cur) => (cur === field ? null : cur));
      }, 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const scopeText = selectedScopes.length > 0 ? selectedScopes.join(", ") : "General Creative";
  const subject = `Project Inquiry · ${scopeText}`;
  const messageLines = [
    `Hi Kredence${senderName.trim() ? ` — I'm ${senderName.trim()}` : ""},`,
    "",
    `Looking for help with: ${scopeText}.`,
    briefNote.trim() ? `\nProject notes:\n${briefNote.trim()}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const mailtoHref = `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(messageLines)}`;
  const waDigits = contact.phone.replace(/\D/g, "");
  const whatsappHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(messageLines)}`
    : `tel:${contact.phone}`;

  return (
    <section id="contact" className="bg-teal relative overflow-hidden px-6 py-28">
      <DoodleSquiggle className="text-charcoal/25 pointer-events-none absolute top-10 left-1/4 w-48" />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12">
        {/* Left: Headline + Direct Contact Stickers */}
        <div className="lg:col-span-6">
          <Reveal rotate={0} className="mb-6 inline-flex items-center gap-3">
            <span className="bg-charcoal text-paper font-mono px-2.5 py-1 text-xs tracking-widest">
              11
            </span>
            <span className="font-mono text-charcoal/80 text-xs font-bold tracking-[0.26em] uppercase">
              {finalCta.eyebrow || "Contact · Let's Talk"}
            </span>
          </Reveal>

          <h2
            style={{ textShadow: "-0.08em 0.08em 0 rgba(250, 249, 246, 0.45)" }}
            className="font-display text-charcoal text-5xl leading-[0.88] sm:text-7xl xl:text-[5.5rem]"
          >
            <AppleText text={finalCta.headline} staggerMs={60} />
          </h2>

          <div className="mt-6 max-w-lg">
            <p className="text-charcoal/85 text-base leading-relaxed sm:text-lg">
              <AppleScrubText text={finalCta.description} />
            </p>
          </div>

          {/* Click-to-copy contact chips */}
          <Reveal delay={150} rotate={0} className="mt-8 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`mailto:${contact.email}`}
                data-cursor="Send email"
                className="sticker font-mono text-charcoal inline-flex items-center gap-2 px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase"
              >
                <Mail className="text-teal size-4" />
                <span>{contact.email}</span>
              </a>
              <button
                type="button"
                onClick={() => copyValue("email", contact.email)}
                aria-label="Copy email address"
                data-cursor="Copy email"
                className="border-charcoal bg-paper/90 text-charcoal hover:bg-charcoal hover:text-paper font-mono inline-flex cursor-pointer items-center gap-1.5 border-2 px-3 py-2.5 text-[10px] font-bold tracking-[0.18em] uppercase transition-colors"
              >
                {copiedField === "email" ? (
                  <>
                    <Check className="text-teal size-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" /> Copy
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`tel:${contact.phone}`}
                data-cursor="Call us"
                className="sticker font-mono text-charcoal inline-flex items-center gap-2 px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase"
              >
                <Phone className="text-teal size-4" />
                <span>{contact.phone}</span>
              </a>
              <button
                type="button"
                onClick={() => copyValue("phone", contact.phone)}
                aria-label="Copy phone number"
                data-cursor="Copy number"
                className="border-charcoal bg-paper/90 text-charcoal hover:bg-charcoal hover:text-paper font-mono inline-flex cursor-pointer items-center gap-1.5 border-2 px-3 py-2.5 text-[10px] font-bold tracking-[0.18em] uppercase transition-colors"
              >
                {copiedField === "phone" ? (
                  <>
                    <Check className="text-teal size-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" /> Copy
                  </>
                )}
              </button>
            </div>

            {(contact.instagram || contact.linkedin) && (
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {contact.instagram && (
                  <a
                    href={contact.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="Follow on IG"
                    className="border-charcoal/40 bg-paper/75 text-charcoal hover:border-charcoal hover:bg-paper font-mono inline-flex items-center gap-1.5 border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase transition-colors"
                  >
                    Instagram <ArrowUpRight className="size-3" />
                  </a>
                )}
                {contact.linkedin && (
                  <a
                    href={contact.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="Connect on LI"
                    className="border-charcoal/40 bg-paper/75 text-charcoal hover:border-charcoal hover:bg-paper font-mono inline-flex items-center gap-1.5 border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase transition-colors"
                  >
                    LinkedIn <ArrowUpRight className="size-3" />
                  </a>
                )}
              </div>
            )}
          </Reveal>
        </div>

        {/* Right: Quick Project Brief Card */}
        <Reveal delay={120} rotate={0.6} className="lg:col-span-6">
          <div className="tape border-charcoal bg-paper grid-lines-light border-2 p-6 shadow-lift sm:p-8">
            <div className="border-charcoal/15 mb-5 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <span className="font-mono text-charcoal text-xs font-bold tracking-[0.2em] uppercase">
                {finalCta.briefTitle || "Quick Brief · 30 Sec"}
              </span>
              <span className="bg-teal/25 text-charcoal font-mono px-2 py-0.5 text-[10px] font-bold tracking-[0.18em] uppercase">
                {finalCta.locationTag || "Est. Mumbai"}
              </span>
            </div>

            <div>
              <p className="font-mono text-charcoal/65 mb-2.5 text-[10px] font-bold tracking-[0.2em] uppercase">
                1. What are we building?
              </p>
              <div className="flex flex-wrap gap-2">
                {(finalCta.briefScopes && finalCta.briefScopes.length > 0
                  ? finalCta.briefScopes
                  : BRIEF_SCOPES
                ).map((scope) => {
                  const isPicked = selectedScopes.includes(scope);
                  return (
                    <button
                      key={scope}
                      type="button"
                      onClick={() => toggleScope(scope)}
                      data-cursor={isPicked ? "Remove scope" : "Add scope"}
                      className={cn(
                        "font-mono cursor-pointer border-2 px-3 py-1.5 text-[10px] font-bold tracking-[0.16em] uppercase transition-all",
                        isPicked
                          ? "border-charcoal bg-teal text-charcoal shadow-sticker"
                          : "border-charcoal/20 bg-card text-charcoal/70 hover:border-charcoal",
                      )}
                    >
                      {scope}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <div>
                <label
                  htmlFor="brief-name"
                  className="font-mono text-charcoal/65 mb-1.5 block text-[10px] font-bold tracking-[0.2em] uppercase"
                >
                  2. Name or Brand
                </label>
                <input
                  id="brief-name"
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Your name / company"
                  className="border-charcoal/25 bg-card text-charcoal placeholder:text-charcoal/40 focus:border-charcoal w-full border-2 px-3.5 py-2.5 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="brief-note"
                  className="font-mono text-charcoal/65 mb-1.5 block text-[10px] font-bold tracking-[0.2em] uppercase"
                >
                  3. Quick Note (Optional)
                </label>
                <textarea
                  id="brief-note"
                  rows={3}
                  value={briefNote}
                  onChange={(e) => setBriefNote(e.target.value)}
                  placeholder="Launch timeline, links, rough idea..."
                  className="border-charcoal/25 bg-card text-charcoal placeholder:text-charcoal/40 focus:border-charcoal w-full resize-none border-2 px-3.5 py-2.5 text-sm focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={mailtoHref}
                data-cursor="Draft email"
                className="bg-charcoal text-paper font-mono group inline-flex flex-1 items-center justify-center gap-2 border-2 border-charcoal px-5 py-3.5 text-[11px] font-bold tracking-[0.18em] uppercase transition-colors hover:bg-teal hover:text-charcoal"
              >
                <Mail className="size-4" />
                <span>{finalCta.buttonText || "Send via Email"}</span>
                <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
              </a>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="Chat live"
                className="bg-teal text-charcoal font-mono inline-flex flex-1 items-center justify-center gap-2 border-2 border-charcoal px-5 py-3.5 text-[11px] font-bold tracking-[0.18em] uppercase shadow-sticker transition-transform duration-200 hover:-translate-y-0.5"
              >
                <MessageCircle className="size-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Footer() {
  const { content } = useSiteContent();
  const footer = content.footer;
  const contact = content.contact;

  const resolveFooterHref = (label: string): { href: string; external?: boolean } => {
    const key = label.trim().toLowerCase();
    if (key === "websites") return { href: "#work" };
    if (key === "graphics") return { href: "#graphics" };
    if (key === "videos") return { href: "#videos" };
    if (key === "logos" || key === "clients" || key === "industries") return { href: "#work" };
    if (key === "branding" || key === "content" || key === "social" || key === "digital") {
      return { href: "#services" };
    }
    if (key === "studio" || key === "process") return { href: "#about" };
    if (key === "email") return { href: `mailto:${contact.email}` };
    if (key === "phone") return { href: `tel:${contact.phone}` };
    if (key === "instagram" && contact.instagram) {
      return { href: contact.instagram, external: true };
    }
    if (key === "linkedin" && contact.linkedin) {
      return { href: contact.linkedin, external: true };
    }
    return { href: "#contact" };
  };

  return (
    <footer className="bg-paper paper-grain border-charcoal relative overflow-hidden border-t-2 px-6 pt-16 pb-10">
      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand summary & quick actions */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-3">
              <div>
                <span className="font-display text-charcoal block text-2xl leading-none">
                  {footer.brandName || "KREDENCE"}
                </span>
                <span className="font-mono text-charcoal/55 text-[9px] tracking-[0.24em] uppercase">
                  {footer.locationNote || "Creative Studio · Mumbai"}
                </span>
              </div>
            </div>

            <p className="text-muted-foreground mt-5 max-w-xs text-sm leading-relaxed">
              {footer.summary}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              {contact.instagram && (
                <a
                  href={contact.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="Follow on IG"
                  className="border-charcoal/25 bg-card text-charcoal hover:border-charcoal hover:bg-teal font-mono inline-flex items-center gap-1 border px-2.5 py-1.5 text-[10px] font-bold tracking-[0.16em] uppercase transition-colors"
                >
                  Instagram <ArrowUpRight className="size-3" />
                </a>
              )}
              {contact.linkedin && (
                <a
                  href={contact.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="Connect on LI"
                  className="border-charcoal/25 bg-card text-charcoal hover:border-charcoal hover:bg-teal font-mono inline-flex items-center gap-1 border px-2.5 py-1.5 text-[10px] font-bold tracking-[0.16em] uppercase transition-colors"
                >
                  LinkedIn <ArrowUpRight className="size-3" />
                </a>
              )}
              <a
                href="#top"
                data-cursor="Back to top"
                className="border-charcoal/25 bg-paper-dim text-charcoal hover:border-charcoal hover:bg-charcoal hover:text-paper font-mono inline-flex items-center gap-1 border px-2.5 py-1.5 text-[10px] font-bold tracking-[0.16em] uppercase transition-colors"
              >
                Top <ArrowUp className="size-3" />
              </a>
            </div>
          </div>

          {/* Link directory */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            {footer.columns.map((c) => (
              <div key={c.h}>
                <p className="font-mono text-charcoal/55 border-charcoal/15 flex items-center gap-2 border-b pb-2 text-[10px] font-bold tracking-[0.24em] uppercase">
                  <span className="bg-teal size-1.5" />
                  {c.h}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {c.l.map((x) => {
                    const target = resolveFooterHref(x);
                    return (
                      <li key={x}>
                        <a
                          href={target.href}
                          target={target.external ? "_blank" : undefined}
                          rel={target.external ? "noopener noreferrer" : undefined}
                          data-cursor={
                            target.href.startsWith("mailto:")
                              ? "Send email"
                              : target.href.startsWith("tel:")
                                ? "ring ring"
                                : undefined
                          }
                          className="nav-link text-charcoal/85 hover:text-charcoal inline-block text-sm"
                        >
                          {x}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom sign-off bar */}
        <div className="border-charcoal/15 mt-14 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
          <p className="font-mono text-charcoal/55 text-[10px] tracking-[0.2em] uppercase">
            {footer.copyright}
          </p>
          <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] tracking-[0.2em] uppercase">
            <a
              href={`mailto:${contact.email}`}
              data-cursor="Send email"
              className="text-charcoal/70 hover:text-teal transition-colors"
            >
              {contact.email}
            </a>
            <span className="text-charcoal/30">·</span>
            <a
              href={`tel:${contact.phone}`}
              data-cursor="Call us"
              className="text-charcoal/70 hover:text-teal transition-colors"
            >
              {contact.phone}
            </a>
            <span className="text-charcoal/30">|</span>
            {/* <a 
              href="/admin"
              data-cursor="Open studio CMS"
              className="border-teal/50 bg-teal/10 text-teal hover:bg-teal hover:text-charcoal border px-2.5 py-1 transition-colors"
            >
              ⚙ Admin Manager
            </a> */}
          </div>
        </div>
      </div>
    </footer>
  );
}
