"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

const LINES = [
  { text: "Your brand", style: "text-paper", from: "-12%", to: "6%" },
  { text: "deserves", style: "text-outline", from: "14%", to: "-10%" },
  { text: "to be", style: "text-paper", from: "-6%", to: "12%" },
  { text: "remembered", style: "text-[#ff202d]", from: "10%", to: "-8%" },
];

/** Oversized words that slide against each other as the section scrolls past. One sentence for assistive tech. */
export function KineticWords() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });

  return (
    <section ref={ref} className="relative overflow-hidden py-[clamp(4rem,9vw,8rem)]" aria-label="Your brand deserves to be remembered">
      <div aria-hidden className="select-none">
        {LINES.map((l, i) => (
          <Line key={l.text} line={l} index={i} progress={scrollYProgress} still={!!reduce} />
        ))}
      </div>
    </section>
  );
}

function Line({
  line,
  index,
  progress,
  still,
}: {
  line: (typeof LINES)[number];
  index: number;
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  still: boolean;
}) {
  const x = useTransform(progress, [0, 1], [line.from, line.to]);
  return (
    <motion.p
      style={{ x: still ? 0 : x }}
      className={`font-display text-[clamp(3.4rem,13vw,12.5rem)] leading-[0.92] font-bold tracking-[-0.03em] whitespace-nowrap uppercase ${line.style} ${
        index % 2 ? "text-right" : "text-left"
      }`}
    >
      {line.text}
    </motion.p>
  );
}
