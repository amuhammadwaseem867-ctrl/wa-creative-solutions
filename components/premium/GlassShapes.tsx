/**
 * Frosted glass shapes drifting behind a section's content, catching the ember light.
 * Decorative: hidden from assistive tech and inert to the pointer.
 */
const SHAPES = [
  { className: "left-[4%] top-[12%] h-40 w-40 md:h-56 md:w-56", style: { "--dx": "22px", "--dy": "-30px", "--r0": "-12deg", "--r1": "6deg" } },
  { className: "right-[6%] top-[8%] h-28 w-28 rounded-full md:h-36 md:w-36", style: { "--dx": "-18px", "--dy": "24px", "--delay": "-4s" } },
  {
    className: "right-[18%] bottom-[6%] h-36 w-52 md:h-44 md:w-64",
    style: { "--dx": "16px", "--dy": "-18px", "--r0": "14deg", "--r1": "-4deg", "--delay": "-8s" },
  },
];

export function GlassShapes({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden md:block ${className}`}>
      {SHAPES.map((s, i) => (
        <span key={i} className={`glass glass-shape opacity-70 ${s.className}`} style={s.style as React.CSSProperties} />
      ))}
    </div>
  );
}
