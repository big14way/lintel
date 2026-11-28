import { motion, useInView, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";

/** Framer spring the reference uses for its word reveals (≈500 ms, no overshoot). */
export const SPRING = { type: "spring", stiffness: 260, damping: 32, mass: 1 } as const;

export function Logo({ size = 28, word = true, light = false }: { size?: number; word?: boolean; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="8" fill={light ? "#C8F27A" : "#0D6B47"} />
        <rect x="7" y="9" width="18" height="4.5" rx="1.2" fill={light ? "#0B2A1E" : "#C8F27A"} />
        <rect x="8.5" y="15.5" width="4" height="8.5" rx="1" fill={light ? "#0B2A1E" : "#fff"} />
        <rect x="19.5" y="15.5" width="4" height="8.5" rx="1" fill={light ? "#0B2A1E" : "#fff"} />
      </svg>
      {word && <span className={`text-[20px] font-semibold tracking-[-0.03em] ${light ? "text-white" : "text-ink"}`}>Lintel</span>}
    </span>
  );
}

export function CTA({ to, children, dark = true, href }: { to?: string; href?: string; children: ReactNode; dark?: boolean }) {
  const cls = dark
    ? "group inline-flex h-11 items-center gap-3 rounded-full bg-green pl-5 pr-1 text-[14px] font-medium text-white transition-colors hover:bg-[#0a5a3b]"
    : "group inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-medium text-ink shadow-[var(--shadow-card)] ring-1 ring-line transition-colors hover:bg-canvas";
  const inner = (
    <>
      {children}
      {dark && (
        <span className="grid h-9 w-9 place-items-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5">
          <ArrowRight size={16} />
        </span>
      )}
    </>
  );
  if (href) return <a className={cls} href={href} target="_blank" rel="noreferrer">{inner}</a>;
  return <Link className={cls} to={to || "/app"}>{inner}</Link>;
}

export function Tag({ tone, children }: { tone: "good" | "warn" | "bad" | "neutral" | "dark"; children: ReactNode }) {
  const t = {
    good: "bg-green-tint text-green",
    warn: "bg-amber-tint text-amber",
    bad: "bg-red-tint text-red",
    neutral: "bg-canvas-2 text-muted",
    dark: "bg-green-ink text-lime",
  }[tone];
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[12px] font-medium ${t}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

/** Word-by-word reveal: 60 ms stagger, spring per word (measured on the reference). */
export function Words({ text, className, as = "h2", delay = 0, highlight }: { text: string; className?: string; as?: "h1" | "h2" | "h3" | "p"; delay?: number; highlight?: string }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = useReducedMotion();
  const Tag = as as any;
  const words = text.split(" ");
  return (
    <Tag ref={ref} className={className}>
      {words.map((w, i) => {
        const hl = highlight && w.replace(/[.,]/g, "") === highlight;
        return (
          <motion.span
            key={i}
            className={`inline-block whitespace-pre ${hl ? "relative" : ""}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0.001, y: 14, filter: "blur(6px)" }}
            animate={inView ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined}
            transition={{ ...SPRING, delay: delay + i * 0.06 }}
          >
            {hl ? (
              <span className="relative z-10">
                {w}
                <motion.span
                  aria-hidden
                  className="absolute inset-x-[-4px] bottom-[0.06em] -z-10 h-[0.42em] origin-left rounded-[4px] bg-lime"
                  initial={{ scaleX: 0 }}
                  animate={inView ? { scaleX: 1 } : undefined}
                  transition={{ duration: 0.9, ease: [0.7, 0, 0.2, 1], delay: delay + words.length * 0.06 + 0.1 }}
                />
              </span>
            ) : (
              w
            )}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        );
      })}
    </Tag>
  );
}

export function Reveal({ children, delay = 0, y = 24, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ ...SPRING, delay }}
    >
      {children}
    </motion.div>
  );
}

export const usd = (n: number, d = 0) => `$${n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
export const local = (n: number, cur: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: cur, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }).format(n);
export const ago = (t: number | string) => {
  const ms = typeof t === "number" ? t * 1000 : new Date(t).getTime();
  const s = Math.max(1, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} days ago`;
};
export const dateStr = (t: number) => new Date(t * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const daysLeft = (t: number) => Math.ceil((t * 1000 - Date.now()) / 86400000);
