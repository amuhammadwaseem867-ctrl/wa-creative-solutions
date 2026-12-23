"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Mail, MessageCircle, Phone, Plus } from "lucide-react";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { contact, socials } from "@/lib/site";
import { OPEN_BRIEF } from "./BriefDialog";

const ease = [0.16, 1, 0.3, 1] as const;

/** Floating "Get connected" pill. Opens a glass panel of every real way to reach the studio. */
export function ConnectBar() {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const reduce = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);

  // Appear once the visitor has scrolled past the first screen.
  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const rows = [
    ...(contact.whatsapp
      ? [{ href: contact.whatsapp, label: "WhatsApp", sub: "Chat with us", icon: <MessageCircle size={17} aria-hidden />, external: true }]
      : []),
    {
      href: `mailto:${contact.email}`,
      label: "Email",
      sub: "Replies " + contact.responseTime,
      icon: <Mail size={17} aria-hidden />,
      external: false,
    },
    ...contact.phones.map((p) => ({
      href: p.href,
      label: p.display,
      sub: p.label ?? "Pakistan",
      icon: <Phone size={17} aria-hidden />,
      external: false,
    })),
  ];

  return (
    <div
      ref={wrap}
      className={`fixed right-4 bottom-4 z-[45] transition-[opacity,translate] duration-500 sm:right-6 sm:bottom-6 ${
        shown || open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            id="connect-panel"
            role="region"
            aria-label="Contact options"
            className="glass absolute right-0 bottom-[calc(100%+12px)] w-[min(88vw,340px)] rounded-[24px] bg-[#0c0a0a]/70 p-3"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.35, ease }}
            style={{ transformOrigin: "bottom right" }}
          >
            <ul>
              {rows.map((r) => (
                <li key={r.href}>
                  <a
                    href={r.href}
                    {...(r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="flex items-center gap-3.5 rounded-2xl px-3 py-3 transition-colors hover:bg-white/[0.06]"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#ff6b4a]">
                      {r.icon}
                    </span>
                    <span className="min-w-0">
                      <span className="text-paper block truncate text-sm font-medium">{r.label}</span>
                      <span className="block truncate text-xs text-white/45">{r.sub}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-white/10 px-3 pt-3 pb-1">
              <div className="flex gap-1.5">
                {socials.map((s) => (
                  <a
                    key={s.href}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="hover:text-paper flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/70 transition-colors hover:border-white/30"
                  >
                    <SocialIcon label={s.label} size={15} />
                  </a>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  window.dispatchEvent(new Event(OPEN_BRIEF));
                }}
                className="text-paper inline-flex items-center gap-1.5 text-sm font-medium hover:text-[#ff6b4a]"
              >
                Start a project <ArrowUpRight size={15} aria-hidden />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        aria-expanded={open}
        aria-controls="connect-panel"
        onClick={() => setOpen((o) => !o)}
        className="glass text-paper flex h-12 items-center gap-3 rounded-full bg-[#0c0a0a]/60 py-1.5 pr-1.5 pl-4 text-[0.72rem] font-semibold tracking-[0.18em] uppercase sm:pl-5"
      >
        <span className="pulse-dot inline-block h-1.5 w-1.5 rounded-full bg-[#3ddc84]" aria-hidden />
        <span className="hidden sm:inline">Get connected</span>
        <span className="sm:hidden">Contact</span>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-full bg-[#ff202d] transition-transform duration-300 ${open ? "rotate-45" : ""}`}
        >
          <Plus size={17} aria-hidden />
        </span>
      </button>
    </div>
  );
}
