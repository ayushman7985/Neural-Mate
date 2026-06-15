import { useEffect, useRef, type RefObject } from "react";
import { motion, type Variants } from "framer-motion";
import { Play, Sparkles } from "lucide-react";

function HudBracket({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 40"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="hud-grad"
          x1="0"
          y1="0"
          x2="120"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#00E5FF" stopOpacity="0.12" />
          <stop offset="0.55" stopColor="#00E5FF" />
          <stop offset="1" stopColor="#B026FF" />
        </linearGradient>
      </defs>
      <path
        d="M2 20 H92"
        stroke="url(#hud-grad)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M83 9 L104 20 L83 31"
        stroke="url(#hud-grad)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2 12 H64"
        stroke="url(#hud-grad)"
        strokeWidth="1.5"
        strokeOpacity="0.55"
        strokeLinecap="round"
      />
      <path
        d="M2 28 H64"
        stroke="url(#hud-grad)"
        strokeWidth="1.5"
        strokeOpacity="0.55"
        strokeLinecap="round"
      />
    </svg>
  );
}

export interface HeroProps {
  /** Main logo text. */
  title?: string;
  /** Supporting tagline shown under the logo. */
  subtitle?: string;
  /** Optional call-to-action. When provided, a "Play Now" button is rendered. */
  onPlay?: () => void;
  /** Extra classes for the outer section. */
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  purple: boolean;
}

const CYAN = "0, 229, 255";
const PURPLE = "176, 38, 255";
const LINK_DISTANCE = 120;

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 120, damping: 16 },
  },
};

/**
 * Self-contained particle field scoped to the hero container. It sizes itself to
 * its parent element so the network of cyan/purple nodes only animates inside
 * the glass card.
 */
function useHeroParticles(canvasRef: RefObject<HTMLCanvasElement | null>) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles: Particle[] = [];
    let raf = 0;

    const seed = () => {
      const count = Math.min(70, Math.max(24, Math.floor((width * height) / 11000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 1.6 + 0.7,
        purple: Math.random() > 0.5,
      }));
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = parent.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        for (let j = i + 1; j < particles.length; j += 1) {
          const q = particles[j];
          const dist = Math.hypot(p.x - q.x, p.y - q.y);
          if (dist < LINK_DISTANCE) {
            const alpha = (1 - dist / LINK_DISTANCE) * 0.25;
            const color = p.purple || q.purple ? PURPLE : CYAN;
            ctx.strokeStyle = `rgba(${color}, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        const color = p.purple ? PURPLE : CYAN;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${color}, 0.9)`;
        ctx.shadowBlur = 6;
        ctx.shadowColor = `rgba(${color}, 0.9)`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      raf = requestAnimationFrame(draw);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(parent);
    resize();
    draw();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [canvasRef]);
}

export default function Hero({
  title = "Neural Mate",
  subtitle = "An AI chess engine forged in code. Outthink the machine.",
  onPlay,
  className = "",
}: HeroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useHeroParticles(canvasRef);

  return (
    <motion.section
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className={`relative isolate mx-auto max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-5 text-center shadow-[0_16px_48px_rgba(0,0,0,0.4)] backdrop-blur-2xl sm:px-8 sm:py-7 ${className}`}
    >
      {/* Animated particle field */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-70"
        aria-hidden="true"
      />

      {/* Neon lighting blobs */}
      <div
        className="pointer-events-none absolute -left-12 -top-14 -z-10 h-48 w-48 rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(0,229,255,0.35), transparent 70%)" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-16 -right-10 -z-10 h-52 w-52 rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(176,38,255,0.35), transparent 70%)" }}
        aria-hidden="true"
      />

      {/* Logo */}
      <motion.div
        variants={itemVariants}
        className="flex items-center justify-center gap-3 sm:gap-5"
      >
        <HudBracket className="hidden h-9 w-20 drop-shadow-[0_0_6px_rgba(0,229,255,0.6)] sm:block md:w-32" />
        <h1 className="logo-chrome text-3xl uppercase sm:text-5xl md:text-6xl">
          {title}
        </h1>
        <motion.img
          src="/assets/chip-crown.png"
          alt="Neural Mate chip"
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          className="h-12 w-12 shrink-0 object-contain drop-shadow-[0_0_16px_rgba(0,229,255,0.7)] sm:h-16 sm:w-16"
        />
        <HudBracket className="hidden h-9 w-20 -scale-x-100 drop-shadow-[0_0_6px_rgba(176,38,255,0.6)] sm:block md:w-32" />
      </motion.div>

      {/* Tagline */}
      <motion.p
        variants={itemVariants}
        className="mx-auto mt-3 max-w-lg text-sm leading-snug tracking-[0.18em] text-slate-300 sm:text-base sm:tracking-[0.22em]"
      >
        {subtitle}
      </motion.p>

      {/* Feature chips */}
      <motion.div
        variants={itemVariants}
        className="mt-3.5 flex flex-wrap items-center justify-center gap-2"
      >
        {["3 Difficulty Levels", "No Login", "Play Instantly"].map((chip) => (
          <span
            key={chip}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium uppercase tracking-widest text-slate-300 backdrop-blur"
          >
            <Sparkles className="h-3 w-3 text-neon-cyan" />
            {chip}
          </span>
        ))}
      </motion.div>

      {/* Optional CTA */}
      {onPlay && (
        <motion.div variants={itemVariants} className="mt-8 flex justify-center">
          <motion.button
            type="button"
            onClick={onPlay}
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.97 }}
            className="group relative flex items-center justify-center gap-3 overflow-hidden rounded-full border border-purple-400/60 px-8 py-3.5 text-base font-extrabold uppercase tracking-[0.2em] text-white"
            style={{
              background: "linear-gradient(120deg,#B026FF,#6d28d9 45%,#00E5FF)",
              backgroundSize: "200% 100%",
              boxShadow:
                "0 12px 40px rgba(176,38,255,0.5), 0 0 30px rgba(0,229,255,0.4)",
            }}
          >
            <span className="pointer-events-none absolute inset-0 -translate-x-full -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            <Play className="h-5 w-5 fill-current" />
            Play Now
          </motion.button>
        </motion.div>
      )}
    </motion.section>
  );
}
