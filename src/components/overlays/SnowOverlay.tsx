"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/**
 * SnowOverlay: falling snow on a canvas, drawn in three depths so it reads as snow and not as a sheet of dots.
 *
 * It fills its parent (position: absolute; inset: 0) and never takes clicks. The parent needs `position: relative`.
 *
 *   <div className="relative isolate rounded-2xl bg-slate-900"> … <SnowOverlay /> </div>
 *
 * With the light borders, hand it to the slots so it follows the card exactly:
 *
 *   <ChristmasBorder overlay={<SnowOverlay />}>…</ChristmasBorder>                          // over everything
 *   <ChristmasBorder underlay={<SnowOverlay options={{ placement: "behind" }} />}>…         // behind content and lights
 *
 * "behind" uses z-index: -1, so the parent must be a stacking context (the borders are; for your own div add `isolate`).
 *
 * To put the far flakes behind your content and the near ones in front, mount two and split them by depth:
 *
 *   <SnowOverlay options={{ placement: "behind", depthRange: [0, 0.4] }} />
 *   <SnowOverlay options={{ placement: "front", depthRange: [0.4, 1] }} />
 *
 * Flakes are placed from a seed and never reshuffle when you change an option. Frame-rate independent. Pauses while off
 * screen. With prefers-reduced-motion it draws one still frame.
 */

export type SnowShape = "soft" | "dot" | "crystal" | "mixed";

export type SnowOptions = {
  /** 1 ≈ 55 flakes per 100,000 px² (a 640×340 card gets about 120). */
  density: number;
  /** Flake size multiplier. */
  size: number;
  /** Speed multiplier: how fast everything moves. */
  speed: number;
  /** Steady sideways push: -1 (left) … 1 (right). */
  wind: number;
  /** How strongly the wind swells and drops in gusts: 0 … 1. */
  gustiness: number;
  /** How much flakes wobble from side to side: 0 … 2. */
  sway: number;
  /** How different near and far flakes are (size, speed, haze): 0 … 1. */
  depth: number;
  /** soft = blurry puffs, dot = crisp, crystal = six-armed flakes up close, mixed = all three by depth. */
  shape: SnowShape;
  color: string;
  /** Overall opacity: 0 … 1. */
  opacity: number;
  /** Same seed, same flakes. */
  seed: number;
  /** "front": over everything. "behind": under your content and the lights (needs a stacking-context parent). */
  placement: "front" | "behind";
  /**
   * Which flakes this canvas draws, by depth: [from, to) with 0 = the farthest flake and 1 = the nearest. Two canvases
   * with the same seed, density and the ranges [0, 0.4] and [0.4, 1] draw one snowfall between them: the far haze can
   * sit behind your content and the near flakes in front of it. The default draws them all.
   */
  depthRange: [number, number];
};

export const DEFAULT_SNOW: SnowOptions = {
  density: 1,
  size: 1,
  speed: 1,
  wind: 0.15,
  gustiness: 0.4,
  sway: 1,
  depth: 0.7,
  shape: "mixed",
  color: "#ffffff",
  opacity: 0.9,
  seed: 7,
  placement: "front",
  depthRange: [0, 1],
};

export type SnowOverlayProps = {
  options?: Partial<SnowOptions>;
  /** Corner radius (px) to clip the snow to, when the card has rounded corners. */
  radius?: number;
  className?: string;
  style?: CSSProperties;
};

/* ── deterministic randomness ─────────────────────────────────────────────── */
function hash(n: number): number {
  n = (n ^ 61) ^ (n >>> 16);
  n = (n + (n << 3)) | 0;
  n ^= n >>> 4;
  n = Math.imul(n, 0x27d4eb2d);
  n ^= n >>> 15;
  return (n >>> 0) / 4294967296;
}
const rnd = (i: number, k: number, seed: number) => hash(Math.imul(i + 1, 73856093) ^ Math.imul(k + 1, 19349663) ^ Math.imul(seed + 7, 83492791));

type Flake = {
  x: number; // px, before sway
  y: number;
  z: number; // 0 far … 1 near
  rs: number; // size randomness
  rv: number; // speed randomness
  phase: number;
  freq: number;
  ra: number; // sway randomness
  spin: number;
};

function makeFlake(i: number, seed: number, w: number, h: number): Flake {
  const u = rnd(i, 0, seed);
  return {
    x: rnd(i, 1, seed) * w,
    y: rnd(i, 2, seed) * h,
    z: Math.pow(u, 1.5),
    rs: 0.8 + 0.4 * rnd(i, 3, seed),
    rv: 0.85 + 0.3 * rnd(i, 4, seed),
    phase: rnd(i, 5, seed) * Math.PI * 2,
    freq: 0.5 + 0.9 * rnd(i, 6, seed),
    ra: 0.6 + 0.8 * rnd(i, 7, seed),
    spin: (rnd(i, 8, seed) - 0.5) * 1.1,
  };
}

/* ── sprites: drawn once per color, scaled when painted ───────────────────── */
type Sprites = { soft: HTMLCanvasElement; dot: HTMLCanvasElement; crystal: HTMLCanvasElement };

function sprite(draw: (g: CanvasRenderingContext2D, s: number) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (g) draw(g, 64);
  return c;
}

function makeSprites(color: string): Sprites {
  return {
    soft: sprite((g, s) => {
      const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      gr.addColorStop(0, color);
      gr.addColorStop(0.35, color + "99");
      gr.addColorStop(1, color + "00");
      g.fillStyle = gr;
      g.fillRect(0, 0, s, s);
    }),
    dot: sprite((g, s) => {
      const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      gr.addColorStop(0, color);
      gr.addColorStop(0.78, color);
      gr.addColorStop(1, color + "00");
      g.fillStyle = gr;
      g.fillRect(0, 0, s, s);
    }),
    crystal: sprite((g, s) => {
      g.translate(s / 2, s / 2);
      g.strokeStyle = color;
      g.fillStyle = color;
      g.lineCap = "round";
      const R = s * 0.44;
      for (let a = 0; a < 6; a++) {
        g.save();
        g.rotate((a * Math.PI) / 3);
        g.lineWidth = 3.4;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -R);
        g.stroke();
        g.lineWidth = 2.4;
        for (const f of [0.52, 0.76]) {
          const len = R * (f === 0.52 ? 0.36 : 0.22);
          g.beginPath();
          g.moveTo(0, -R * f);
          g.lineTo(-len * 0.8, -R * f - len * 0.6);
          g.moveTo(0, -R * f);
          g.lineTo(len * 0.8, -R * f - len * 0.6);
          g.stroke();
        }
        g.restore();
      }
      g.beginPath();
      g.arc(0, 0, 3.2, 0, Math.PI * 2);
      g.fill();
    }),
  };
}

const six = (c: string) => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return "#ffffff";
  const h = m[1].length === 3 ? m[1].split("").map((ch) => ch + ch).join("") : m[1];
  return "#" + h.toLowerCase();
};

export default function SnowOverlay({ options, radius = 0, className = "", style }: SnowOverlayProps) {
  const o: SnowOptions = { ...DEFAULT_SNOW, ...options };
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef(o);
  live.current = o;
  const redraw = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const cv = canvas;
    const ctx = g;

    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let flakes: Flake[] = [];
    let seedUsed = live.current.seed;
    let sprites = makeSprites(six(live.current.color));
    let colorUsed = six(live.current.color);
    let t = 0;
    let ordered: Flake[] = []; // the flakes this canvas draws, far to near; rebuilt only when the flake set or the depth range changes
    let orderedKey = "";
    let last = 0;
    let raf = 0;
    let visible = true;

    const target = () => Math.max(0, Math.min(1600, Math.round(live.current.density * 55 * ((w * h) / 100000))));

    const sync = () => {
      const want = target();
      if (live.current.seed !== seedUsed) {
        seedUsed = live.current.seed;
        flakes = [];
      }
      if (flakes.length > want) flakes.length = want;
      for (let i = flakes.length; i < want; i++) flakes.push(makeFlake(i, seedUsed, w, h));
      const [from, to] = live.current.depthRange;
      const key = `${flakes.length}|${from}|${to}|${seedUsed}`;
      if (key !== orderedKey) {
        orderedKey = key;
        ordered = flakes.filter((f) => f.z >= from && (f.z < to || to >= 1)).sort((a, b) => a.z - b.z); // far first, near on top
      }
      const col = six(live.current.color);
      if (col !== colorUsed) {
        colorUsed = col;
        sprites = makeSprites(col);
      }
    };

    const resize = () => {
      const r = cv.getBoundingClientRect();
      const nw = r.width;
      const nh = r.height;
      if (nw < 1 || nh < 1) return;
      const nd = Math.min(window.devicePixelRatio || 1, 2);
      if (Math.abs(nw - w) < 0.5 && Math.abs(nh - h) < 0.5 && nd === dpr) return;
      if (w > 0 && h > 0) {
        const sx = nw / w;
        const sy = nh / h;
        for (const f of flakes) {
          f.x *= sx;
          f.y *= sy;
        }
      }
      w = nw;
      h = nh;
      dpr = nd;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      sync();
      if (reduced) paint(8);
    };

    const gust = (time: number) => Math.sin(time * 0.37) * 0.6 + Math.sin(time * 0.91 + 1.3) * 0.4;

    const step = (dt: number) => {
      const p = live.current;
      const sdt = dt * p.speed;
      t += sdt;
      const windPx = (p.wind + gust(t) * p.gustiness * 0.8) * 70;
      const depth = p.depth;
      for (const f of ordered) {
        const zz = 1 - depth + depth * f.z; // how much "near" this flake behaves
        const vy = (22 + 62 * zz) * f.rv;
        f.y += vy * sdt;
        f.x += windPx * (0.35 + 0.65 * zz) * sdt;
        const m = 14;
        if (f.y > h + m) {
          f.y -= h + 2 * m;
        }
        if (f.x > w + m) f.x -= w + 2 * m;
        else if (f.x < -m) f.x += w + 2 * m;
      }
    };

    const paint = (time: number) => {
      const p = live.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const depth = p.depth;
      const shape = p.shape;
      for (const f of ordered) {
        const zz = 1 - depth + depth * f.z;
        const diameter = (1 + 5.2 * Math.pow(zz, 1.2)) * p.size * f.rs;
        const alpha = Math.max(0, Math.min(1, p.opacity * (0.35 + 0.65 * Math.pow(f.z, 0.7)) * (1 - depth * 0.45 * (1 - f.z)) + 0.0));
        if (alpha < 0.01) continue;
        const amp = p.sway * (5 + 14 * zz) * f.ra;
        const px = f.x + Math.sin(f.phase + time * f.freq) * amp;
        const py = f.y;
        if (px < -20 || px > w + 20 || py < -20 || py > h + 20) continue;
        let kind: keyof Sprites;
        if (shape === "soft") kind = "soft";
        else if (shape === "dot") kind = "dot";
        else if (shape === "crystal") kind = f.z > 0.6 ? "crystal" : "dot";
        else kind = f.z > 0.78 ? "crystal" : f.z > 0.4 ? "dot" : "soft";
        ctx.globalAlpha = alpha;
        if (kind === "crystal") {
          const d = diameter * 2.4;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(f.phase + time * f.spin);
          ctx.drawImage(sprites.crystal, -d / 2, -d / 2, d, d);
          ctx.restore();
        } else {
          const d = diameter * (kind === "soft" ? 2.2 : 1.35);
          ctx.drawImage(sprites[kind], px - d / 2, py - d / 2, d, d);
        }
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      step(dt);
      sync();
      paint(t);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (reduced || raf || !visible) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };

    redraw.current = () => {
      sync();
      if (reduced) paint(8);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    const io = new IntersectionObserver((e) => {
      visible = e[0]?.isIntersecting ?? true;
      if (visible) start();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(cv);
    resize();
    if (reduced) {
      // one still frame: let the flakes settle where the seed put them, advanced a little
      t = 8;
      paint(8);
    } else start();

    return () => {
      ro.disconnect();
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      redraw.current = null;
    };
  }, []);

  // options changed: reduced-motion users get a repaint; everyone else picks them up on the next frame
  const key = JSON.stringify(o);
  useEffect(() => {
    redraw.current?.();
  }, [key]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: o.placement === "behind" ? -1 : 40,
        borderRadius: radius,
        ...style,
      }}
    />
  );
}
