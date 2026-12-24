"use client";

import { useEffect, useRef } from "react";

const MAX_RIPPLES = 10;

const VERT = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

/*
 * Water light: layered, warping sine fields make the bright net of caustics you see on the floor
 * of a pool. Pointer ripples are rings that bend the surface (shifting the caustics) and catch the
 * light at their crest. Everything is tinted ember and kept faint so text on top stays crisp.
 */
const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform vec4 uRip[${MAX_RIPPLES}];

float caustic(vec2 uv, float t) {
  vec2 p = mod(uv * 6.2831, 6.2831) - 250.0;
  vec2 i = p;
  float c = 1.0;
  const float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float tn = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tn - i.x) + sin(tn + i.y), sin(tn - i.y) + cos(tn + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tn) / inten), p.y / (cos(i.y + tn) / inten)));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 8.0);
}

void main() {
  vec2 px = gl_FragCoord.xy;
  float scale = max(uRes.x, uRes.y);
  vec2 uv = px / scale;

  vec2 bend = vec2(0.0);
  float crest = 0.0;
  for (int k = 0; k < ${MAX_RIPPLES}; k++) {
    vec4 r = uRip[k];
    float age = uTime - r.z;
    if (r.w <= 0.0 || age < 0.0 || age > 4.0) continue;
    vec2 d = px - r.xy;
    float dist = length(d);
    float front = age * 0.42 * scale;
    float ring = exp(-abs(dist - front) / (0.03 * scale));
    float fade = exp(-age * 1.25) * r.w;
    float w = sin((dist - front) / (0.012 * scale)) * ring * fade;
    bend += (dist > 0.5 ? d / dist : vec2(0.0)) * w * 0.018;
    crest += max(w, 0.0) * ring;
  }

  float t = uTime * 0.32;
  vec2 q = uv * 1.45 + vec2(uTime * 0.006, uTime * 0.004 + uScroll * 0.00012) + bend;
  float c = caustic(q, t) * 0.8 + caustic(q * 1.9 + 3.1, t * 1.25) * 0.3;

  // Deeper toward the bottom of the screen, brighter near the top, like light from above.
  float depth = mix(0.55, 1.0, uv.y * scale / uRes.y);
  // Premultiplied colour (rgb already scaled by alpha): every browser composites this the same way.
  float light = smoothstep(0.12, 0.75, c) * depth;
  float a = clamp(light * 0.42 + crest * 0.55, 0.0, 0.75);
  vec3 col = mix(vec3(1.0, 0.24, 0.16), vec3(1.0, 0.72, 0.6), clamp(light * 0.6 + crest, 0.0, 1.0));
  gl_FragColor = vec4(col * a, a);
}
`;

/**
 * Fixed, full-screen water light behind the page content. Rendered at reduced resolution,
 * paused while the tab is hidden, and a single still frame for visitors who prefer less motion.
 */
export function WaterBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uScroll = gl.getUniformLocation(prog, "uScroll");
    const uRip = gl.getUniformLocation(prog, "uRip");

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const quality = coarse ? 0.33 : 0.5;
    const ripples = new Float32Array(MAX_RIPPLES * 4);
    let next = 0;
    const start = performance.now();
    const now = () => (performance.now() - start) / 1000;

    const resize = () => {
      canvas.width = Math.max(1, Math.round(window.innerWidth * quality));
      canvas.height = Math.max(1, Math.round(window.innerHeight * quality));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const addRipple = (clientX: number, clientY: number, strength: number) => {
      ripples.set([clientX * quality, (window.innerHeight - clientY) * quality, now(), strength], next * 4);
      next = (next + 1) % MAX_RIPPLES;
    };

    let lastX = -1e4;
    let lastY = -1e4;
    let lastT = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const t = performance.now();
      if (t - lastT < 110 || Math.hypot(e.clientX - lastX, e.clientY - lastY) < 60) return;
      lastT = t;
      lastX = e.clientX;
      lastY = e.clientY;
      addRipple(e.clientX, e.clientY, 0.55);
    };
    const onDown = (e: PointerEvent) => addRipple(e.clientX, e.clientY, 1);

    const draw = () => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, still ? 12 : now());
      gl.uniform1f(uScroll, window.scrollY * quality);
      gl.uniform4fv(uRip, ripples);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let raf = 0;
    let last = 0;
    // While the page is being scrolled the browser is busy repainting content, so the water
    // holds its last frame and picks up again a moment after scrolling stops.
    let scrolledAt = 0;
    const onScroll = () => {
      scrolledAt = performance.now();
    };
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 1000 / 30) return; // 30 fps is plenty for slow water
      if (t - scrolledAt < 160) return;
      last = t;
      draw();
    };
    const onVisible = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !still) raf = requestAnimationFrame(loop);
    };

    window.addEventListener("resize", resize);
    if (still) {
      draw();
      const redraw = () => draw();
      window.addEventListener("resize", redraw);
      return () => {
        window.removeEventListener("resize", resize);
        window.removeEventListener("resize", redraw);
      };
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisible);
    raf = requestAnimationFrame(loop);
    canvas.dataset.ready = "1";

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-[1] h-full w-full opacity-75" />;
}
