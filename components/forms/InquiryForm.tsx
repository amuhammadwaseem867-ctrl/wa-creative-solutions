"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, HelpCircle, Loader2, MessageCircle, Send, X } from "lucide-react";
import { budgetOptions, normalizeInquiry, timelineOptions, validateInquiry, type InquiryData, type InquiryErrors } from "@/lib/inquiry";
import { serviceOptions, services } from "@/lib/services";
import { serviceIcons } from "@/components/services/serviceIcons";
import { API_BASE, STATIC_SITE } from "@/lib/hosting";
import { contact, site } from "@/lib/site";

export type InquiryPrefill = {
  service?: string;
  budget?: string;
  context?: string;
  /** Change to re-apply the prefill to an already-mounted form. */
  nonce?: number;
};

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string; fallback: boolean };

type Choice = "service" | "budget" | "timeline";
type Step = Choice | "contact";
const STEPS: Step[] = ["service", "budget", "timeline", "contact"];

const QUESTIONS: Record<Step, { title: string; hint: string }> = {
  service: { title: "What do you need?", hint: "Tap one. Not sure? Pick the last option." },
  budget: { title: "Roughly what budget?", hint: "A range is fine. It helps us suggest the right scope." },
  timeline: { title: "When would you like it?", hint: "We'll plan the work around this." },
  contact: { title: "Where should we reply?", hint: "Just your name and email. Everything else is optional." },
};

const label = (opts: ReadonlyArray<{ value: string; label: string }>, v: string) => opts.find((o) => o.value === v)?.label ?? v;
const iconFor = (inquiryValue: string) => {
  const s = services.find((x) => x.inquiryValue === inquiryValue);
  return (s && serviceIcons[s.id]) || HelpCircle;
};

/** The brief written out from the visitor's taps, so nobody has to type a description. */
function describe(d: Pick<InquiryData, "service" | "budget" | "timeline" | "context">, note: string) {
  return [
    `Quick enquiry for ${label(serviceOptions, d.service)}.`,
    `Budget: ${label(budgetOptions, d.budget)}. Timeline: ${label(timelineOptions, d.timeline)}.`,
    d.context && `Context: ${d.context}`,
    note.trim() && `Note: ${note.trim()}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function mailtoBrief(d: InquiryData) {
  const lines = [`Name: ${d.name}`, `Email: ${d.email}`, d.phone && `Phone / WhatsApp: ${d.phone}`, "", d.description].filter(
    (l): l is string => typeof l === "string",
  );
  return `mailto:${contact.email}?subject=${encodeURIComponent(`Project enquiry from ${d.name}`)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

const empty: InquiryData = {
  name: "",
  company: "",
  email: "",
  phone: "",
  service: "",
  budget: "",
  timeline: "",
  description: "",
  links: "",
  consent: false,
  context: "",
};

const ease = [0.16, 1, 0.3, 1] as const;

/** Side effects kept out of the component body. */
const openMail = (href: string) => window.location.assign(href);
const since = (start: number) => Date.now() - start;

/**
 * A tap-through enquiry: three questions answered with one tap each, then a name and email.
 * Each answer slides the next question in. Visitors can also skip typing entirely and send
 * the same brief on WhatsApp.
 */
export function InquiryForm({ prefill, submitLabel = "Send enquiry" }: { prefill?: InquiryPrefill; submitLabel?: string }) {
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const reduce = useReducedMotion();
  const [data, setData] = useState<InquiryData>(() => ({
    ...empty,
    service: prefill?.service ?? "",
    budget: prefill?.budget ?? "",
    context: prefill?.context ?? "",
  }));
  const [note, setNote] = useState("");
  const firstOpen = (d: InquiryData) => STEPS.findIndex((s) => s === "contact" || !d[s as Choice]);
  const [step, setStep] = useState(() => firstOpen({ ...empty, service: prefill?.service ?? "", budget: prefill?.budget ?? "" }));
  const [dir, setDir] = useState(1);
  const [errors, setErrors] = useState<InquiryErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const startedAt = useRef(0);
  const statusRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  // Move focus to each new question (not on first render), so keyboard and screen reader users follow along.
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
  }, [step]);

  // Re-apply prefill when the parent hands over new context (e.g. from the estimator).
  const [appliedNonce, setAppliedNonce] = useState(prefill?.nonce);
  if (prefill?.nonce !== appliedNonce) {
    setAppliedNonce(prefill?.nonce);
    const next = { ...data, service: prefill?.service ?? data.service, budget: prefill?.budget ?? data.budget, context: prefill?.context ?? data.context };
    setData(next);
    setStep(firstOpen(next));
  }

  const go = (to: number) => {
    moved.current = true;
    setDir(to > step ? 1 : -1);
    setStep(Math.max(0, Math.min(STEPS.length - 1, to)));
  };

  const pick = (k: Choice, v: string) => {
    const next = { ...data, [k]: v };
    setData(next);
    // Short pause so the tap registers visually before the next question slides in.
    window.setTimeout(() => go(firstOpen(next) > step ? firstOpen(next) : step + 1), reduce ? 0 : 260);
  };

  const final = (): InquiryData =>
    normalizeInquiry({ ...data, description: describe(data, note), consent: true } as unknown as Record<string, unknown>);

  const whatsappHref = contact.whatsapp
    ? `${contact.whatsapp}?text=${encodeURIComponent(`Hello ${site.name},\n\n${describe(data, note)}${data.name ? `\n\nName: ${data.name}` : ""}`)}`
    : null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status.kind === "submitting") return;
    const form = e.currentTarget;
    const clean = final();
    const v = validateInquiry(clean);
    setErrors(v);
    if (v.service || v.budget || v.timeline) {
      go(STEPS.indexOf(v.service ? "service" : v.budget ? "budget" : "timeline"));
      return;
    }
    if (v.name || v.email || v.phone) {
      (form.querySelector(`[name="${v.name ? "name" : v.email ? "email" : "phone"}"]`) as HTMLElement | null)?.focus();
      return;
    }

    if (STATIC_SITE && !API_BASE) {
      openMail(mailtoBrief(clean));
      setStatus({ kind: "success", message: `Your email app should now open with the enquiry ready. Press send to deliver it. If nothing opened, email ${contact.email}.` });
      requestAnimationFrame(() => statusRef.current?.focus());
      return;
    }

    setStatus({ kind: "submitting" });
    try {
      const res = await fetch(`${API_BASE}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...clean,
          website: (form.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "",
          elapsedMs: since(startedAt.current),
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; errors?: InquiryErrors };
      if (res.ok && body.ok) {
        setStatus({ kind: "success", message: body.message ?? "Your enquiry has been delivered." });
        setData({ ...empty });
        setNote("");
        setStep(0);
      } else {
        if (body.errors) setErrors(body.errors);
        setStatus({ kind: "error", message: body.message ?? "Something went wrong while sending.", fallback: res.status >= 500 || res.status === 429 });
      }
    } catch {
      setStatus({ kind: "error", message: "We couldn't reach the server. Check your connection and try again.", fallback: true });
    }
    requestAnimationFrame(() => statusRef.current?.focus());
  }

  if (status.kind === "success") {
    return (
      <div ref={statusRef} tabIndex={-1} role="status" className="glass rounded-[28px] p-8 outline-none sm:p-12">
        <CheckCircle2 className="text-red" size={36} aria-hidden />
        <h3 className="mt-6 font-display text-3xl font-semibold tracking-[-0.03em]">{STATIC_SITE && !API_BASE ? "Almost there." : "Enquiry received."}</h3>
        <p className="mt-3 max-w-lg text-mute">{status.message}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" className="btn btn-ghost" onClick={() => setStatus({ kind: "idle" })}>
            Send another
          </button>
          <Link href="/work" className="btn btn-ghost">
            <span>Browse our work</span>
            <ArrowUpRight size={16} aria-hidden />
          </Link>
        </div>
      </div>
    );
  }

  const current = STEPS[step];
  const options: { value: string; label: string }[] =
    current === "service" ? serviceOptions : current === "budget" ? budgetOptions : current === "timeline" ? timelineOptions : [];
  const answered = (["service", "budget", "timeline"] as Choice[]).filter((k) => data[k]);
  const listFor: Record<Choice, { value: string; label: string }[]> = { service: serviceOptions, budget: budgetOptions, timeline: timelineOptions };

  return (
    <form noValidate onSubmit={onSubmit} className="glass relative overflow-hidden rounded-[28px] p-6 sm:p-9">
      {/* Progress */}
      <div className="flex items-center gap-4">
        <div className="flex flex-1 gap-1.5" aria-hidden>
          {STEPS.map((s, i) => (
            <span key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
              <span className={`block h-full rounded-full bg-[linear-gradient(90deg,#ff202d,#ff8a5c)] transition-[width] duration-500 ${i <= step ? "w-full" : "w-0"}`} />
            </span>
          ))}
        </div>
        <span className="font-display text-xs font-semibold text-white/50 tabular-nums">
          {step + 1} / {STEPS.length}
        </span>
      </div>

      {/* Answers so far: tap one to change it */}
      {answered.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Your answers">
          {answered.map((k) => (
            <li key={k}>
              <button
                type="button"
                onClick={() => go(STEPS.indexOf(k))}
                className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs text-white/75 transition-colors hover:border-white/30 hover:text-paper"
                aria-label={`Change ${k}: ${label(listFor[k], data[k])}`}
              >
                {label(listFor[k], data[k])}
              </button>
            </li>
          ))}
        </ul>
      )}

      {data.context && (
        <div className="mt-4 flex items-start justify-between gap-4 rounded-[16px] border border-white/10 bg-white/[0.03] p-3.5 text-sm">
          <p className="text-white/70">{data.context}</p>
          <button type="button" onClick={() => setData({ ...data, context: "" })} className="shrink-0 text-mute hover:text-paper" aria-label="Remove attached details">
            <X size={16} aria-hidden />
          </button>
        </div>
      )}

      {status.kind === "error" && (
        <div ref={statusRef} tabIndex={-1} role="alert" className="mt-5 flex gap-3 rounded-[16px] border border-red/60 bg-red/10 p-4 outline-none">
          <AlertTriangle size={20} className="mt-0.5 shrink-0 text-red" aria-hidden />
          <div className="text-sm">
            <p className="font-medium text-paper">{status.message}</p>
            {status.fallback && (
              <p className="mt-1 text-paper/75">
                Please try again, or email{" "}
                <a className="underline underline-offset-2" href={`mailto:${contact.email}`}>
                  {contact.email}
                </a>
                {whatsappHref && " or use WhatsApp below"}.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="relative mt-7 min-h-[22rem]">
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={current}
            custom={dir}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 48, filter: "blur(6px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -48, filter: "blur(6px)" }}
            transition={{ duration: reduce ? 0.12 : 0.42, ease }}
          >
            <h3 ref={headingRef} tabIndex={-1} className="font-display text-[clamp(1.6rem,3vw,2.3rem)] leading-[1.1] font-semibold text-paper outline-none">
              {QUESTIONS[current].title}
            </h3>
            <p className="mt-2 text-sm text-white/50">{QUESTIONS[current].hint}</p>

            {current !== "contact" ? (
              <div role="radiogroup" aria-label={QUESTIONS[current].title} className={`mt-7 grid gap-2.5 ${current === "service" ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
                {options.map((o, i) => {
                  const on = data[current] === o.value;
                  const Icon = current === "service" ? iconFor(o.value) : null;
                  return (
                    <motion.button
                      key={o.value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => pick(current, o.value)}
                      initial={reduce ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: reduce ? 0 : 0.05 + i * 0.035, duration: 0.4, ease }}
                      className="group flex min-h-[3.75rem] items-center gap-3.5 rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-[0.95rem] text-white/80 transition-[background-color,border-color,color,transform] duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.06] hover:text-paper aria-checked:border-[#ff6b4a]/70 aria-checked:bg-[#ff202d]/15 aria-checked:text-paper"
                    >
                      {Icon && (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#ff6b4a] transition-colors group-hover:bg-[#ff202d] group-hover:text-paper">
                          <Icon size={16} aria-hidden />
                        </span>
                      )}
                      <span className="flex-1">{o.label}</span>
                      <span
                        aria-hidden
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${on ? "border-[#ff6b4a] bg-[#ff202d]" : "border-white/20"}`}
                      >
                        {on && <span className="h-1.5 w-1.5 rounded-full bg-paper" />}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-7 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={id("name")} className="field-label">
                      Your name
                    </label>
                    <input
                      id={id("name")}
                      name="name"
                      className="field"
                      autoComplete="name"
                      maxLength={100}
                      value={data.name}
                      aria-invalid={errors.name ? true : undefined}
                      onChange={(e) => setData({ ...data, name: e.target.value })}
                    />
                    {errors.name && <p className="field-error">{errors.name}</p>}
                  </div>
                  <div>
                    <label htmlFor={id("email")} className="field-label">
                      Email
                    </label>
                    <input
                      id={id("email")}
                      name="email"
                      type="email"
                      inputMode="email"
                      className="field"
                      autoComplete="email"
                      maxLength={160}
                      value={data.email}
                      aria-invalid={errors.email ? true : undefined}
                      onChange={(e) => setData({ ...data, email: e.target.value })}
                    />
                    {errors.email && <p className="field-error">{errors.email}</p>}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={id("phone")} className="field-label">
                      WhatsApp <span className="text-white/40">(optional)</span>
                    </label>
                    <input
                      id={id("phone")}
                      name="phone"
                      type="tel"
                      className="field"
                      autoComplete="tel"
                      maxLength={40}
                      value={data.phone}
                      aria-invalid={errors.phone ? true : undefined}
                      onChange={(e) => setData({ ...data, phone: e.target.value })}
                    />
                    {errors.phone && <p className="field-error">{errors.phone}</p>}
                  </div>
                  <div>
                    <label htmlFor={id("note")} className="field-label">
                      One line about it <span className="text-white/40">(optional)</span>
                    </label>
                    <input id={id("note")} className="field" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. a website for my restaurant" />
                  </div>
                </div>

                {/* Honeypot for bots */}
                <div className="sr-only" aria-hidden>
                  <label htmlFor={id("website")}>Leave this field empty</label>
                  <input id={id("website")} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
                </div>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <button type="submit" className="btn btn-primary" disabled={status.kind === "submitting"} aria-busy={status.kind === "submitting"}>
                    {status.kind === "submitting" ? (
                      <>
                        <Loader2 size={16} className="animate-spin" aria-hidden /> Sending
                      </>
                    ) : (
                      <>
                        <Send size={16} aria-hidden /> {submitLabel}
                      </>
                    )}
                  </button>
                  {whatsappHref && (
                    <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                      <MessageCircle size={16} aria-hidden /> Send on WhatsApp instead
                    </a>
                  )}
                </div>
                <p className="text-xs text-white/40">
                  By sending, you agree to our{" "}
                  <Link href="/privacy" className="underline underline-offset-2 hover:text-paper">
                    privacy policy
                  </Link>
                  . We reply {contact.responseTime}.
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {step > 0 && (
        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
          <button type="button" onClick={() => go(step - 1)} className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-paper">
            <ArrowLeft size={15} aria-hidden /> Back
          </button>
          {current !== "contact" && data[current as Choice] && (
            <button type="button" onClick={() => go(step + 1)} className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-paper">
              Next <ArrowRight size={15} aria-hidden />
            </button>
          )}
        </div>
      )}
    </form>
  );
}
