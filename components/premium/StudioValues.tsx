"use client";

import { useEffect, useId, useState } from "react";
import { EmberLight } from "@/components/ui/Atmosphere";
import { contact, site } from "@/lib/site";
import { GlassShapes } from "./GlassShapes";

const VALUES = [
  {
    tab: "Your partner",
    body: "One team from the first call to launch and beyond. You talk to the people who design and build your project, and you always know what happens next.",
  },
  {
    tab: "Design that sells",
    body: "Every screen is designed around your customers and what you need them to do: call, book, buy or enquire. Beautiful is the start, not the goal.",
  },
  {
    tab: "Built to last",
    body: "Clean code, fast pages and clear documentation. You own everything at handover, and the next change stays quick and affordable.",
  },
];

const CITIES = [
  { city: "Rawalpindi", zone: "Asia/Karachi", label: "PKT" },
  { city: "Cape Town", zone: "Africa/Johannesburg", label: "SAST" },
];

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const t = window.setInterval(tick, 20_000);
    return () => window.clearInterval(t);
  }, []);
  return now;
}

/** Two glass cards: where and when the studio works (live local times), and what it values (tabs). */
export function StudioValues() {
  const now = useClock();
  const [active, setActive] = useState(0);
  const uid = useId();

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (active + (e.key === "ArrowRight" ? 1 : VALUES.length - 1)) % VALUES.length;
    setActive(next);
    document.getElementById(`${uid}-tab-${next}`)?.focus();
  };

  return (
    <section className="section-y relative isolate overflow-hidden" aria-labelledby={`${uid}-title`}>
      <EmberLight x="30%" soft className="h-[80%]" />
      <GlassShapes />
      <div className="container-site grid gap-6 lg:grid-cols-12">
        <div className="glass flex flex-col justify-between rounded-[28px] p-7 sm:p-9 lg:col-span-5" data-reveal>
          <p className="flex items-center gap-3 text-[0.7rem] font-medium tracking-[0.2em] text-white/55 uppercase">
            {"//"} {site.shortName}
            <span className="text-paper rounded-full border border-white/15 px-2.5 py-1 text-[0.62rem]">Remote studio</span>
          </p>
          <ul className="mt-10 space-y-6">
            {CITIES.map((c) => (
              <li key={c.city} className="flex items-end justify-between gap-6 border-b border-white/10 pb-5">
                <span>
                  <span className="block text-sm text-white/55">{c.city}</span>
                  <span className="mt-1 block text-[0.68rem] tracking-[0.18em] text-white/35 uppercase">{c.label}</span>
                </span>
                <span
                  className="font-display text-paper text-[clamp(2.2rem,4vw,3.2rem)] leading-none font-semibold tabular-nums"
                  suppressHydrationWarning
                >
                  {now ? now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: c.zone }) : "00:00"}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-8 flex items-center gap-2.5 text-sm text-white/60">
            <span className="pulse-dot inline-block h-1.5 w-1.5 rounded-full bg-[#3ddc84]" aria-hidden />
            {site.availability}. We reply {contact.responseTime}.
          </p>
        </div>

        <div className="glass rounded-[28px] p-7 sm:p-9 lg:col-span-7" data-reveal style={{ "--reveal-delay": "100ms" } as React.CSSProperties}>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <h2 id={`${uid}-title`} className="font-display text-paper flex items-center gap-3 text-2xl font-semibold tracking-[0.12em] uppercase">
              <span className="h-3 w-3 rounded-full bg-[radial-gradient(circle_at_35%_35%,#ffb08a,#ff202d_60%,#7a0a10)]" aria-hidden />
              Values
            </h2>
            <div
              role="tablist"
              aria-label="Our values"
              className="grid gap-1 rounded-2xl border border-white/10 bg-black/30 p-1 sm:flex sm:rounded-full"
              onKeyDown={onKey}
            >
              {VALUES.map((v, i) => (
                <button
                  key={v.tab}
                  id={`${uid}-tab-${i}`}
                  role="tab"
                  type="button"
                  aria-selected={active === i}
                  aria-controls={`${uid}-panel`}
                  tabIndex={active === i ? 0 : -1}
                  onClick={() => setActive(i)}
                  className="hover:text-paper aria-selected:bg-paper aria-selected:text-ink rounded-xl px-3.5 py-2.5 text-left text-[0.7rem] font-semibold tracking-[0.12em] text-white/55 uppercase transition-colors sm:rounded-full sm:py-2 sm:text-center"
                >
                  {v.tab}
                </button>
              ))}
            </div>
          </div>
          <p
            id={`${uid}-panel`}
            role="tabpanel"
            aria-labelledby={`${uid}-tab-${active}`}
            key={active}
            className="fade-up font-display text-paper mt-10 max-w-2xl text-[clamp(1.4rem,2.6vw,2.1rem)] leading-[1.3] font-medium"
          >
            {VALUES[active].body}
          </p>
          <div className="mt-10 flex gap-1.5" aria-hidden>
            {VALUES.map((v, i) => (
              <span
                key={v.tab}
                className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i === active ? "bg-[#ff202d]" : "bg-white/10"}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
