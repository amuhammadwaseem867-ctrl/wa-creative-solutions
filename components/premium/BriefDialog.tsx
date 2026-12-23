"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, Mail, X } from "lucide-react";
import { services } from "@/lib/services";
import { budgetOptions, timelineOptions } from "@/lib/inquiry";
import { contact, site } from "@/lib/site";

/** Open the brief from anywhere: window.dispatchEvent(new Event(OPEN_BRIEF)). */
export const OPEN_BRIEF = "wa:open-brief";

function Chip({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className="hover:text-paper aria-pressed:text-paper rounded-full border border-white/12 bg-white/[0.03] px-3.5 py-2 text-[0.82rem] text-white/70 transition-[background-color,border-color,color] duration-200 hover:border-white/30 aria-pressed:border-[#ff6b4a]/70 aria-pressed:bg-[#ff202d]/15"
    >
      {children}
    </button>
  );
}

/**
 * A quick project brief in a native <dialog>: pick services, a budget and a timeline, add a line,
 * then send it by email (or WhatsApp once a business number is set in lib/site). Nothing is sent
 * from the page itself; the visitor's own mail or chat app opens with the brief written out.
 */
export function BriefDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const uid = useId();
  const [picked, setPicked] = useState<string[]>([]);
  const [budget, setBudget] = useState("");
  const [timeline, setTimeline] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    const open = () => {
      const d = ref.current;
      if (d && !d.open) d.showModal();
    };
    window.addEventListener(OPEN_BRIEF, open);
    return () => window.removeEventListener(OPEN_BRIEF, open);
  }, []);

  const close = () => ref.current?.close();
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const label = (opts: { value: string; label: string }[], v: string) => opts.find((o) => o.value === v)?.label;
  const body = [
    `Hello ${site.name},`,
    "",
    "I'd like to discuss a project.",
    `Services: ${picked.length ? picked.map((id) => services.find((s) => s.id === id)?.title).join(", ") : "Not sure yet"}`,
    `Budget: ${label(budgetOptions, budget) ?? "Not sure yet"}`,
    `Timeline: ${label(timelineOptions, timeline) ?? "Flexible"}`,
    "",
    note.trim() || "(A few words about the project)",
  ].join("\n");

  const mailto = `mailto:${contact.email}?subject=${encodeURIComponent("Project brief")}&body=${encodeURIComponent(body)}`;
  const whatsapp = contact.whatsapp ? `${contact.whatsapp}${contact.whatsapp.includes("?") ? "&" : "?"}text=${encodeURIComponent(body)}` : null;

  return (
    <dialog
      ref={ref}
      className="brief"
      aria-labelledby={`${uid}-title`}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself.
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="glass max-h-[min(92svh,920px)] overflow-y-auto rounded-[28px] bg-[#0c0a0a]/80 p-6 sm:p-10">
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="label-bracket">Project brief</p>
            <h2 id={`${uid}-title`} className="font-display text-paper mt-4 text-[clamp(1.8rem,3.4vw,2.6rem)] leading-[1.05] font-semibold">
              Tell us what you&apos;re building
            </h2>
            <p className="mt-3 max-w-lg text-sm text-white/55">Thirty seconds. Your email app opens with the brief written out, ready to send.</p>
          </div>
          <button
            type="button"
            onClick={close}
            className="glass text-paper flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
            aria-label="Close"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <fieldset className="mt-9">
          <legend className="text-[0.7rem] font-semibold tracking-[0.2em] text-white/45 uppercase">What do you need?</legend>
          <div className="mt-4 flex flex-wrap gap-2">
            {services.map((s) => (
              <Chip key={s.id} on={picked.includes(s.id)} onClick={() => toggle(s.id)}>
                {s.title}
              </Chip>
            ))}
          </div>
        </fieldset>

        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <fieldset>
            <legend className="text-[0.7rem] font-semibold tracking-[0.2em] text-white/45 uppercase">Budget</legend>
            <div className="mt-4 flex flex-wrap gap-2">
              {budgetOptions.map((o) => (
                <Chip key={o.value} on={budget === o.value} onClick={() => setBudget(budget === o.value ? "" : o.value)}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-[0.7rem] font-semibold tracking-[0.2em] text-white/45 uppercase">Timeline</legend>
            <div className="mt-4 flex flex-wrap gap-2">
              {timelineOptions.map((o) => (
                <Chip key={o.value} on={timeline === o.value} onClick={() => setTimeline(timeline === o.value ? "" : o.value)}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </fieldset>
        </div>

        <label htmlFor={`${uid}-note`} className="mt-8 block text-[0.7rem] font-semibold tracking-[0.2em] text-white/45 uppercase">
          A few words about it
        </label>
        <textarea
          id={`${uid}-note`}
          rows={3}
          maxLength={1200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What does your business do, and what should the project achieve?"
          className="field mt-3 resize-none"
        />

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <a href={mailto} className="btn btn-primary" onClick={close}>
            <Mail size={16} aria-hidden /> Send by email
          </a>
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-ghost" onClick={close}>
              Send on WhatsApp <ArrowUpRight size={16} aria-hidden />
            </a>
          )}
          <Link href="/contact" className="btn btn-ghost" onClick={close}>
            Use the full form <ArrowUpRight size={16} aria-hidden />
          </Link>
          <span className="text-xs text-white/40 sm:ml-auto">We reply {contact.responseTime}.</span>
        </div>
      </div>
    </dialog>
  );
}
