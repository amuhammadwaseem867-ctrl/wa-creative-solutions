"use client";

import { useEffect, useRef, useState } from "react";
import type { ProjectImage } from "@/lib/projects";
import { asset } from "@/lib/hosting";

/**
 * A muted, looping motion piece (preloader or 3D reveal). The video file is only fetched once
 * it comes within about a screen of the viewport (the poster shows until then), it plays only
 * while on screen, and it stays on its poster for visitors who prefer reduced motion.
 */
export function MotionVideo({ image, className = "" }: { image: ProjectImage & { video: string }; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);

  // Attach the source when the video is getting close.
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  // Play while at least a quarter is visible.
  useEffect(() => {
    const v = ref.current;
    if (!v || !near) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [near]);

  return (
    <video
      ref={ref}
      src={near ? asset(image.video) : undefined}
      poster={asset(image.src)}
      muted
      loop
      playsInline
      preload={near ? "auto" : "none"}
      aria-label={image.alt}
      className={className}
    />
  );
}
