"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Bottom-left progress readout: which section of the page is in view, out of how many, and how
 * far down the page the visitor is. Purely visual, so it's hidden from assistive tech.
 */
export function ScrollHUD() {
  const pathname = usePathname();
  const [state, setState] = useState({ index: 1, total: 1, pct: 0 });

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const sections = Array.from(document.querySelectorAll<HTMLElement>("main section"));
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100))) : 0;
      const line = window.innerHeight * 0.45;
      let index = 1;
      sections.forEach((s, i) => {
        if (s.getBoundingClientRect().top <= line) index = i + 1;
      });
      setState((p) => (p.index === index && p.total === sections.length && p.pct === pct ? p : { index, total: Math.max(1, sections.length), pct }));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Sections can mount after first paint (client islands), so measure once more shortly after.
    const t = window.setTimeout(measure, 600);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.clearTimeout(t);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div aria-hidden className="pointer-events-none fixed bottom-6 left-6 z-[44] hidden items-center gap-4 lg:flex">
      <span className="glass font-display flex items-center gap-4 rounded-full px-4 py-2.5 text-[0.72rem] font-semibold tracking-[0.16em] text-white/60 tabular-nums">
        <span>
          <span className="text-paper">{pad(state.index)}</span> / {pad(state.total)}
        </span>
        <span className="relative h-[3px] w-28 overflow-hidden rounded-full bg-white/10">
          <span
            className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#ff202d,#ff8a5c)] transition-[width] duration-200"
            style={{ width: `${state.pct}%` }}
          />
        </span>
        <span className="text-paper w-9 text-right">{state.pct}%</span>
      </span>
    </div>
  );
}
