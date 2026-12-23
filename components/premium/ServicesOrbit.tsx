import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { services } from "@/lib/services";
import { serviceIcons } from "@/components/services/serviceIcons";
import { Monogram } from "@/components/brand/Logo";
import { EmberLight } from "@/components/ui/Atmosphere";
import { GlassShapes } from "./GlassShapes";

/** Short orbit labels, keyed by service id. */
const SHORT: Record<string, string> = {
  "brand-identity": "Brand",
  web: "Web",
  ai: "AI",
  "3d-motion": "3D & Motion",
  marketing: "Marketing",
  graphic: "Graphic",
};

/**
 * The six services orbiting the WA monogram. The ring turns slowly and pauses under the pointer
 * or keyboard focus; every node is a real link to its service, so nothing depends on the motion.
 */
export function ServicesOrbit() {
  return (
    <section className="section-y relative isolate overflow-hidden" aria-labelledby="orbit-title">
      <EmberLight x="70%" soft className="h-[90%]" />
      <GlassShapes />
      <div className="container-site grid items-center gap-16 lg:grid-cols-12">
        <div className="lg:col-span-5" data-reveal>
          <p className="label-bracket">One studio</p>
          <h2 id="orbit-title" className="font-display text-paper mt-6 text-[clamp(2.2rem,4.4vw,4rem)] leading-[1.02] font-semibold uppercase">
            Every discipline <span className="text-chrome">in one orbit</span>
          </h2>
          <p className="mt-6 max-w-md text-white/60">
            Brand, web, AI, 3D, marketing and graphic design, run by one team on one timeline. Your logo, website and campaigns are designed together,
            so they look and sound like the same company.
          </p>
          <Link href="/services" className="btn btn-primary mt-9">
            Explore services <ArrowUpRight size={16} aria-hidden />
          </Link>
        </div>

        <div className="orbit relative mx-auto aspect-square w-[min(66vw,560px)] sm:w-[min(80vw,560px)] lg:col-span-7" data-reveal>
          {/* Rings and a light that circles the outer ring */}
          <span aria-hidden className="absolute inset-[3%] rounded-full border border-dashed border-white/12" />
          <span aria-hidden className="absolute inset-[18%] rounded-full border border-white/8" />
          <span aria-hidden className="absolute inset-[31%] rounded-full bg-[radial-gradient(closest-side,rgb(255_70_45/0.28),transparent)]" />
          <span aria-hidden className="orbit-comet absolute inset-[3%] rounded-full">
            <span className="absolute top-0 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff6b4a] shadow-[0_0_18px_6px_rgb(255_80_50/0.55)]" />
          </span>

          {/* The monogram at the centre */}
          <div className="glass absolute inset-[34%] flex items-center justify-center rounded-full">
            <Monogram className="h-[46%] w-auto" />
          </div>

          <ul className="orbit-ring absolute inset-[3%] rounded-full">
            {services.map((s, i) => {
              const Icon = serviceIcons[s.id];
              const angle = (i / services.length) * Math.PI * 2 - Math.PI / 2;
              const x = 50 + 50 * Math.cos(angle);
              const y = 50 + 50 * Math.sin(angle);
              return (
                <li key={s.id} className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
                  <Link
                    href={`/services#${s.id}`}
                    className="glass group/n text-paper -mt-[22px] -ml-[54px] flex h-[44px] w-[108px] items-center justify-center gap-1.5 rounded-full text-[0.74rem] font-medium transition-[background-color,border-color] duration-300 hover:border-[#ff6b4a]/60 hover:bg-[#ff202d]/15 sm:-mt-[26px] sm:-ml-[70px] sm:h-[52px] sm:w-[140px] sm:gap-2 sm:text-sm"
                    aria-label={s.title}
                  >
                    {Icon && <Icon size={16} className="text-[#ff6b4a]" aria-hidden />}
                    {SHORT[s.id] ?? s.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
