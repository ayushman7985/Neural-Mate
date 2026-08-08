import { useState } from "react";
import { motion } from "framer-motion";
import { Zap, Brain, Crown, Play, Sparkles, Swords } from "lucide-react";
import Hero from "./Hero.tsx";

const DIFFICULTIES = [
  {
    id: "easy",
    label: "Easy",
    blurb: "Casual opponent. Plays quick, offers occasional random moves.",
    img: "/assets/piece-easy.png",
    icon: Zap,
    glow: "rgba(150,210,255,0.85)",
    iconClass: "text-cyan-300",
  },
  {
    id: "medium",
    label: "Medium",
    blurb: "Thinks a couple of moves ahead. A solid, balanced challenge.",
    img: "/assets/piece-medium.png",
    icon: Brain,
    glow: "rgba(0,229,255,0.9)",
    iconClass: "text-neon-cyan",
  },
  {
    id: "hard",
    label: "Hard",
    blurb: "Searches deeper and punishes mistakes. Bring your A-game.",
    img: "/assets/piece-hard.png",
    icon: Crown,
    glow: "rgba(176,38,255,0.9)",
    iconClass: "text-neon-purple",
  },
];

const COLORS = [
  { id: "white", label: "White", hint: "You move first", img: "/assets/sphere-white.png" },
  { id: "black", label: "Black", hint: "AI moves first", img: "/assets/sphere-black.png" },
];

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.08 } },
};

const item = {
  hidden: { opacity: 0, y: 26 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 120, damping: 16 },
  },
};

function Corners({ active }) {
  const base =
    "pointer-events-none absolute h-3 w-3 border-neon-cyan transition-opacity duration-200";
  const vis = active ? "opacity-90" : "opacity-0 group-hover:opacity-90";
  return (
    <>
      <span className={`${base} ${vis} left-2 top-2 border-l-2 border-t-2`} />
      <span className={`${base} ${vis} right-2 top-2 border-r-2 border-t-2`} />
      <span className={`${base} ${vis} bottom-2 left-2 border-b-2 border-l-2`} />
      <span className={`${base} ${vis} bottom-2 right-2 border-b-2 border-r-2`} />
    </>
  );
}

export default function StartScreen({ onStart }) {
  const [difficulty, setDifficulty] = useState("medium");
  const [color, setColor] = useState("white");

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="relative z-10 mx-auto w-full max-w-5xl px-2 py-6"
    >
      {/* Hero */}
      <motion.div variants={item} className="mb-5">
        <Hero subtitle="Pick a difficulty, choose your side, and outthink the engine." />
      </motion.div>

      {/* Difficulty */}
      <motion.section
        variants={item}
        className="relative mb-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_10px_40px_rgba(0,0,0,0.4)] backdrop-blur-xl"
      >
        <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-neon-cyan">
          <Sparkles className="h-4 w-4" /> Difficulty
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {DIFFICULTIES.map((d) => {
            const selected = difficulty === d.id;
            const Icon = d.icon;
            return (
              <motion.button
                key={d.id}
                type="button"
                onClick={() => setDifficulty(d.id)}
                whileHover={{ y: -6, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`group relative flex flex-col items-center overflow-hidden rounded-xl border p-4 text-center backdrop-blur-md transition-colors ${
                  selected
                    ? "border-neon-cyan bg-neon-cyan/[0.06]"
                    : "border-white/10 bg-white/[0.03] hover:border-neon-cyan/50"
                }`}
                style={
                  selected
                    ? {
                        boxShadow:
                          "0 0 0 1.5px #00E5FF, 0 0 42px rgba(0,229,255,0.35), inset 0 0 32px rgba(0,229,255,0.12)",
                      }
                    : undefined
                }
              >
                <Corners active={selected} />
                <div className="relative flex h-28 w-full items-center justify-center">
                  <img
                    src={d.img}
                    alt={d.label}
                    className="max-h-[106px] max-w-[82%] object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:-translate-y-1"
                  />
                  <span
                    className="pointer-events-none absolute bottom-1 h-4 w-20 rounded-[50%] blur-md"
                    style={{
                      background: `radial-gradient(circle, ${d.glow}, transparent 70%)`,
                    }}
                  />
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Icon className={`h-4 w-4 ${d.iconClass}`} />
                  <span className="text-base font-bold uppercase tracking-wider text-white">
                    {d.label}
                  </span>
                </div>
                <p className="mt-1 text-[11px] uppercase leading-relaxed tracking-wide text-slate-400">
                  {d.blurb}
                </p>
              </motion.button>
            );
          })}
        </div>
      </motion.section>

      {/* Play as */}
      <motion.section
        variants={item}
        className="relative mb-7 rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_10px_40px_rgba(0,0,0,0.4)] backdrop-blur-xl"
      >
        <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-neon-cyan">
          <Swords className="h-4 w-4" /> Play as
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {COLORS.map((c) => {
            const selected = color === c.id;
            return (
              <motion.button
                key={c.id}
                type="button"
                onClick={() => setColor(c.id)}
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                className={`group relative flex flex-col items-center gap-2 overflow-hidden rounded-xl border p-3 text-center transition-colors sm:flex-row sm:gap-4 sm:text-left ${
                  selected
                    ? "border-neon-cyan bg-neon-cyan/[0.06]"
                    : "border-white/10 bg-white/[0.03] hover:border-neon-cyan/50"
                }`}
                style={
                  selected
                    ? { boxShadow: "0 0 0 1.5px #00E5FF, 0 0 28px rgba(0,229,255,0.3)" }
                    : undefined
                }
              >
                <img
                  src={c.img}
                  alt={`${c.label} sphere`}
                  className="h-14 w-14 shrink-0 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)] transition-transform duration-200 group-hover:scale-105 sm:h-16 sm:w-16"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-bold uppercase tracking-wider text-white sm:text-base">
                    {c.label}
                  </span>
                  <span className="text-[11px] uppercase leading-snug tracking-wide text-slate-400">
                    {c.hint}
                  </span>
                </span>
              </motion.button>
            );
          })}
        </div>
      </motion.section>

      {/* Start button */}
      <motion.div variants={item} className="flex justify-center">
        <motion.button
          type="button"
          onClick={() => onStart({ difficulty, color })}
          whileHover={{ scale: 1.03, y: -2 }}
          whileTap={{ scale: 0.97 }}
          className="group relative flex w-full max-w-md items-center justify-center gap-3 overflow-hidden rounded-full border border-purple-400/60 px-8 py-4 text-lg font-extrabold uppercase tracking-[0.2em] text-white animate-[gradient-pan_6s_ease_infinite]"
          style={{
            background:
              "linear-gradient(120deg,#B026FF,#6d28d9 45%,#00E5FF)",
            backgroundSize: "200% 100%",
            boxShadow:
              "0 12px 40px rgba(176,38,255,0.5), 0 0 30px rgba(0,229,255,0.4), inset 0 0 18px rgba(255,255,255,0.15)",
          }}
        >
          <span className="pointer-events-none absolute inset-0 -translate-x-full -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          <Play className="h-5 w-5 fill-current" />
          Start Game
        </motion.button>
      </motion.div>

      {/* HUD footer */}
      <motion.div
        variants={item}
        className="mt-5 flex items-center justify-between px-2 font-mono text-[11px] tracking-[0.2em] text-slate-500"
      >
        <span>AI ENGINE // v4.2</span>
        <span className="flex items-center gap-1">
          <Sparkles className="h-3 w-3" /> NEURAL · MATE
        </span>
      </motion.div>
    </motion.div>
  );
}
