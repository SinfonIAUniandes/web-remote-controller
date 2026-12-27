/* ────────────────────────────────────────────────────────────────────────────
 * LED pattern engine. Pure TypeScript, no DOM: given an LED (where it is on the rope, what time it is)
 * it answers "what color are you right now?".
 *
 * A pattern is a stack of LAYERS. Each layer is a generator (gradient, wave, chase, sparkle…) with a
 * palette, a speed and a blend mode, painted onto what the layers below it made. For anything the
 * layers can't say, a pattern can also carry a `shader` function that sees the LED and the color so far.
 * ──────────────────────────────────────────────────────────────────────────── */

export type RGB = [number, number, number]; // 0..1, sRGB

/** A palette: one hex color, a list of colors (evenly spaced), or explicit stops [position 0..1, color]. */
export type Palette = string | string[] | { stops: [number, string][]; loop?: boolean };

export type Blend = "replace" | "add" | "screen" | "multiply" | "max" | "modulate";
/** Which coordinate a layer runs along. "rope" = distance along the rope; "angle" = around the box center. */
export type Axis = "rope" | "x" | "y" | "radial" | "angle";

export type LayerKind =
  | "solid" //    one color (or the palette cycling over time with `speed`)
  | "gradient" // palette stretched along the axis, scrolling with `speed`
  | "wave" //     soft sine bands
  | "chase" //    symmetric packets of light travelling along the axis
  | "comet" //    packets with a bright head and a fading tail
  | "segments" // blocks of palette colors, one after another (candy cane)
  | "pulse" //    brightness over time (heartbeat, breathe, strobe), optionally lagging along the axis
  | "sparkle" //  random LEDs flash on their own, each in a random palette color
  | "noise" //    smooth drifting noise (flames, water, aurora)
  | "flash"; //   lightning: random bursts over a stretch of the rope

export type PulseCurve = "sine" | "breathe" | "heartbeat" | "flash" | "strobe";

export type Layer = {
  kind: LayerKind;
  /** Colors. Default white. */
  palette?: Palette;
  /** Default "rope". */
  axis?: Axis;
  /** Length in px of one repeat along the axis. 0 = exactly once around the rope. Default 60. */
  period?: number;
  /** Cycles per second. Negative runs the other way. Default 0 (static). */
  speed?: number;
  /** 0..1. Meaning depends on the kind: packet/duty width, comet tail length, contrast, flash coverage. Default 0.5. */
  width?: number;
  /** 0..1. Edge softness for packets, segments and sparkle falloff. Default 0.5. */
  softness?: number;
  /** pulse only. */
  curve?: PulseCurve;
  /** pulse only: px of the axis per beat, so the pulse travels. 0 = all LEDs beat together. */
  spread?: number;
  /** pulse only: 0..1 brightness between beats. */
  floor?: number;
  /** sparkle: chance an LED fires per cycle (0..1). flash: events per second. */
  density?: number;
  /** Should the layer only cover the LEDs it lights (its value is its opacity)? Default: yes for a single
   *  color, no for a multi-color palette (the palette already maps the value to a color). */
  fade?: boolean;
  /** How the layer lands on the layers below. Default "replace". */
  blend?: Blend;
  /** 0..1. Default 1. */
  opacity?: number;
  /** Changes which random choices this layer makes. */
  seed?: number;
};

/** What a shader / the engine knows about one LED. */
export type LedCtx = {
  /** LED index 0..n-1, and how many there are. */
  i: number;
  n: number;
  /** 0..1 along the rope, and the same in px. */
  u: number;
  arc: number;
  /** Rope length in px. */
  length: number;
  /** Position in the box, px, and the box size / center. */
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  /** 0 top, 1 right, 2 bottom, 3 left. */
  side: number;
  /** Is this stretch of rope in front of the border (true) or behind it? */
  front: boolean;
  /** Seconds. */
  t: number;
  /** The pattern's seed. */
  seed: number;
};

export type LedPattern = {
  /** Used by `pattern` / `initialPattern` and shown in the button's tooltip. Keep names unique. */
  name: string;
  layers: Layer[];
  /** 0..1 master brightness for this pattern. Default 1. */
  brightness?: number;
  /** Escape hatch: runs after the layers. `color` is what they made. Return a hex color, an RGB triple
   *  (0..1), or nothing to keep `color`. */
  shader?: (led: LedCtx, color: RGB) => RGB | string | void;
  /** Color of the controller's little indicator light. Default: the first color of the first layer. */
  accent?: string;
  seed?: number;
};

/* ── small math ───────────────────────────────────────────────────────────── */
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const frac = (x: number) => x - Math.floor(x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  if (b === a) return x < a ? 0 : 1;
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Deterministic hash → [0,1). */
export function hash(a: number, b = 0, c = 0): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Smooth 2D value noise in [0,1]. */
function vnoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
const fbm = (x: number, y: number, seed: number) => (vnoise(x, y, seed) * 0.65 + vnoise(x * 2.1 + 5.2, y * 2.1 + 1.3, seed + 7) * 0.35);

/* ── colors & palettes ────────────────────────────────────────────────────── */
const parsed = new Map<string, RGB>();
export function parseColor(c: string): RGB {
  const hit = parsed.get(c);
  if (hit) return hit;
  let out: RGB = [1, 1, 1];
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (m) {
    let h = m[1];
    if (h.length === 3) h = h.split("").map((x) => x + x).join("");
    const n = parseInt(h, 16);
    out = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  } else {
    const r = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/i.exec(c.trim());
    if (r) out = [+r[1] / 255, +r[2] / 255, +r[3] / 255];
  }
  parsed.set(c, out);
  return out;
}
export const toHex = (c: RGB) =>
  "#" + c.map((v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, "0")).join("");

type Compiled = { pos: number[]; col: RGB[]; loop: boolean };
const compiled = new WeakMap<object, [Compiled | undefined, Compiled | undefined]>();
const strCompiled = new Map<string, Compiled>();
const WHITE: Palette = ["#ffffff"];

function compile(p: Palette | undefined, loopDefault: boolean): Compiled {
  const src: Palette = p ?? WHITE;
  if (typeof src === "string") {
    const k = src + (loopDefault ? "|l" : "");
    let hit = strCompiled.get(k);
    if (!hit) {
      hit = { pos: [0], col: [parseColor(src)], loop: loopDefault };
      strCompiled.set(k, hit);
    }
    return hit;
  }
  const slot = compiled.get(src as object) ?? [undefined, undefined];
  const cached = slot[loopDefault ? 1 : 0];
  if (cached) return cached;
  let out: Compiled;
  if (Array.isArray(src)) {
    const n = Math.max(1, src.length);
    // a looping palette spreads its colors over a full turn, so the last one blends back into the first
    out = { pos: src.map((_, i) => (n === 1 ? 0 : loopDefault ? i / n : i / (n - 1))), col: src.map(parseColor), loop: loopDefault };
  } else {
    const st = [...src.stops].sort((a, b) => a[0] - b[0]);
    out = { pos: st.map((s) => s[0]), col: st.map((s) => parseColor(s[1])), loop: src.loop ?? loopDefault };
  }
  if (!out.col.length) out = { pos: [0], col: [[1, 1, 1]], loop: loopDefault };
  slot[loopDefault ? 1 : 0] = out;
  compiled.set(src as object, slot);
  return out;
}

/** Sample a palette at x in 0..1 (wraps around when the palette loops). */
function sample(cp: Compiled, x: number, out: RGB) {
  const n = cp.col.length;
  if (n === 1) {
    out[0] = cp.col[0][0];
    out[1] = cp.col[0][1];
    out[2] = cp.col[0][2];
    return;
  }
  let p = cp.loop ? frac(x) : clamp01(x);
  // evenly spaced arrays loop by treating the first color as the one after the last
  const pos = cp.pos;
  const last = n - 1;
  if (cp.loop) {
    // segment between the last stop and the first stop (wrapping) is [pos[last], 1 + pos[0]]
    if (p < pos[0]) p += 1;
    if (p >= pos[last]) {
      const t = (p - pos[last]) / Math.max(1e-6, 1 + pos[0] - pos[last]);
      for (let k = 0; k < 3; k++) out[k] = lerp(cp.col[last][k], cp.col[0][k], t);
      return;
    }
  }
  if (p <= pos[0]) {
    out[0] = cp.col[0][0];
    out[1] = cp.col[0][1];
    out[2] = cp.col[0][2];
    return;
  }
  if (p >= pos[last]) {
    const e = cp.col[last];
    out[0] = e[0];
    out[1] = e[1];
    out[2] = e[2];
    return;
  }
  let a = 0;
  while (a < last - 1 && p >= pos[a + 1]) a++;
  const t = (p - pos[a]) / Math.max(1e-6, pos[a + 1] - pos[a]);
  const ca = cp.col[a];
  const cb = cp.col[a + 1];
  for (let k = 0; k < 3; k++) out[k] = lerp(ca[k], cb[k], t);
}

/** A color picked at random (h in 0..1): one of the palette's colors, or a point on its gradient. */
function pick(cp: Compiled, h: number, out: RGB) {
  const n = cp.col.length;
  const c = cp.col[Math.min(n - 1, Math.floor(h * n))];
  out[0] = c[0];
  out[1] = c[1];
  out[2] = c[2];
}

/* ── generators ───────────────────────────────────────────────────────────── */
function coordOf(axis: Axis, c: LedCtx): number {
  switch (axis) {
    case "x":
      return c.x;
    case "y":
      return c.y;
    case "radial":
      return Math.hypot(c.x - c.cx, c.y - c.cy);
    case "angle":
      return (Math.atan2(c.y - c.cy, c.x - c.cx) / (2 * Math.PI) + 0.5) * c.length;
    default:
      return c.arc;
  }
}

/** Period in px, snapped so a whole number of repeats fits around the loop (so nothing jumps at the seam). */
function periodOf(l: Layer, axis: Axis, c: LedCtx): number {
  const wanted = l.period ?? 60;
  if (axis === "rope" || axis === "angle") {
    if (!(wanted > 0)) return c.length;
    return c.length / Math.max(1, Math.round(c.length / wanted));
  }
  return wanted > 0 ? wanted : axis === "y" ? c.h : c.w;
}

const packet = (p: number, width: number, soft: number) => {
  // p in 0..1, centered on 0.5
  const d = Math.abs(p - 0.5) * 2;
  return 1 - smooth(width * (1 - soft), width, d);
};

function pulseCurve(kind: PulseCurve, p: number, width: number): number {
  switch (kind) {
    case "heartbeat": {
      const a = Math.exp(-(((p - 0.08) / 0.05) ** 2));
      const b = 0.8 * Math.exp(-(((p - 0.27) / 0.06) ** 2));
      return Math.max(a, b);
    }
    case "flash":
      return Math.exp(-p * 7);
    case "strobe":
      return p < width ? 1 : 0;
    case "breathe":
      return (0.5 - 0.5 * Math.cos(2 * Math.PI * p)) ** 1.6;
    default:
      return 0.5 - 0.5 * Math.cos(2 * Math.PI * p);
  }
}

/** Lightning: bursts at random times, each flickering twice, covering a random stretch of the axis. */
function flashValue(l: Layer, c: LedCtx, coord: number, total: number): number {
  const rate = Math.min(1, l.density ?? 0.4);
  const seed = (l.seed ?? 0) * 977 + c.seed * 31;
  const cover = l.width ?? 0.4;
  const soft = l.softness ?? 0.5;
  let best = 0;
  const T = c.t;
  const sec = Math.floor(T);
  for (let s = sec - 1; s <= sec; s++) {
    if (hash(s, seed, 1) >= rate) continue;
    const start = s + hash(s, seed, 2) * 0.6;
    const tau = T - start;
    if (tau < 0 || tau > 0.6) continue;
    const env = Math.max(Math.exp(-tau * 20), tau > 0.15 ? 0.75 * Math.exp(-(tau - 0.15) * 14) : 0);
    // where along the axis
    let w = 1;
    if (cover < 0.999) {
      const center = hash(s, seed, 3) * total;
      let d = Math.abs(coord - center);
      d = Math.min(d, total - d);
      w = 1 - smooth((cover / 2) * (1 - soft) * total, (cover / 2) * total + 1e-6, d);
    }
    best = Math.max(best, env * w);
  }
  return best;
}

/** Run one layer for one LED. Writes color into `col`, returns [alpha, value]. */
function runLayer(l: Layer, c: LedCtx, col: RGB, res: [number, number]) {
  const axis = l.axis ?? "rope";
  const coord = coordOf(axis, c);
  const period = periodOf(l, axis, c);
  const speed = l.speed ?? 0;
  const width = l.width ?? 0.5;
  const soft = l.softness ?? 0.5;
  const loopDefault = l.kind === "gradient" || l.kind === "solid";
  const cp = compile(l.palette, loopDefault);
  const multi = cp.col.length > 1;
  const fade = l.fade ?? (l.kind === "sparkle" ? true : !multi);
  const seed = (l.seed ?? 0) * 131 + c.seed;
  const phase = coord / period - speed * c.t; // features move toward larger coord when speed > 0
  let v = 1;

  switch (l.kind) {
    case "solid": {
      if (multi && speed !== 0) sample(cp, frac(speed * c.t), col);
      else sample(cp, 0, col);
      res[0] = 1;
      res[1] = 1;
      return;
    }
    case "gradient": {
      sample(cp, phase, col);
      res[0] = 1;
      res[1] = 1;
      return;
    }
    case "segments": {
      const k = Math.floor(phase);
      const p = frac(phase);
      const idx = ((k % cp.col.length) + cp.col.length) % cp.col.length;
      const cc = cp.col[idx];
      col[0] = cc[0];
      col[1] = cc[1];
      col[2] = cc[2];
      // edges of each block, so a gap (width < 1) can be left between blocks
      v = width >= 0.999 ? 1 : smooth(width, width - Math.max(0.001, 0.25 * soft), p) * smooth(0, 0.05 * soft + 0.001, p);
      res[0] = v;
      res[1] = v;
      return;
    }
    case "wave": {
      const raw = 0.5 + 0.5 * Math.cos(2 * Math.PI * phase);
      v = raw ** (0.3 + 4 * (1 - width));
      break;
    }
    case "chase": {
      v = packet(frac(phase), width, soft);
      break;
    }
    case "comet": {
      const q = frac(-phase); // 0 at the head, growing behind it
      const tail = Math.max(0.02, width);
      v = q < tail ? (1 - q / tail) ** (1 + 2.5 * soft) : 0;
      break;
    }
    case "pulse": {
      const spread = l.spread ?? 0;
      const p = frac(speed * c.t - (spread > 0 ? coord / spread : 0));
      const flo = l.floor ?? 0;
      v = flo + (1 - flo) * pulseCurve(l.curve ?? "sine", p, width);
      break;
    }
    case "sparkle": {
      const rnd = hash(c.i, seed, 1);
      const x = Math.abs(speed || 1) * c.t + rnd;
      const cyc = Math.floor(x);
      const p = frac(x);
      const fire = hash(c.i, cyc, seed + 2) < (l.density ?? 0.3);
      const span = Math.max(0.05, width);
      v = fire && p < span ? (1 - p / span) ** (1 + 2 * soft) : 0;
      if (multi) pick(cp, hash(c.i, cyc, seed + 3), col);
      else sample(cp, 0, col);
      res[0] = fade ? v : 1;
      res[1] = v;
      return;
    }
    case "noise": {
      const raw = fbm(coord / period, c.t * speed, seed);
      // value noise sits near the middle; stretch it so the full palette gets used
      v = clamp01((raw - 0.5) * 1.9 + 0.5) ** (0.5 + (1 - width) * 2);
      break;
    }
    case "flash": {
      const total = axis === "rope" || axis === "angle" ? c.length : axis === "y" ? c.h : c.w;
      v = flashValue(l, c, coord, total);
      break;
    }
  }
  if (multi) sample(cp, v, col);
  else sample(cp, 0, col);
  res[0] = fade ? v : 1;
  res[1] = v;
}

const layerCol: RGB = [0, 0, 0];
const layerRes: [number, number] = [0, 0];

/** Evaluate a pattern for one LED. Writes into `out` and returns it. */
export function evalPattern(p: LedPattern, c: LedCtx, out: RGB): RGB {
  let r = 0;
  let g = 0;
  let b = 0;
  for (const l of p.layers) {
    runLayer(l, c, layerCol, layerRes);
    const a = clamp01(layerRes[0] * (l.opacity ?? 1));
    const v = layerRes[1];
    const o = l.opacity ?? 1;
    const lr = layerCol[0];
    const lg = layerCol[1];
    const lb = layerCol[2];
    switch (l.blend ?? "replace") {
      case "add":
        r += lr * a;
        g += lg * a;
        b += lb * a;
        break;
      case "screen":
        r = 1 - (1 - r) * (1 - lr * a);
        g = 1 - (1 - g) * (1 - lg * a);
        b = 1 - (1 - b) * (1 - lb * a);
        break;
      case "multiply":
        r = lerp(r, r * lr, a);
        g = lerp(g, g * lg, a);
        b = lerp(b, b * lb, a);
        break;
      case "max":
        r = Math.max(r, lr * a);
        g = Math.max(g, lg * a);
        b = Math.max(b, lb * a);
        break;
      case "modulate": {
        const f = 1 - o + o * v;
        r *= f;
        g *= f;
        b *= f;
        break;
      }
      default:
        r = lerp(r, lr, a);
        g = lerp(g, lg, a);
        b = lerp(b, lb, a);
    }
  }
  const k = p.brightness ?? 1;
  out[0] = r * k;
  out[1] = g * k;
  out[2] = b * k;
  if (p.shader) {
    const res = p.shader(c, out);
    if (typeof res === "string") {
      const q = parseColor(res);
      out[0] = q[0];
      out[1] = q[1];
      out[2] = q[2];
    } else if (res) {
      out[0] = res[0];
      out[1] = res[1];
      out[2] = res[2];
    }
  }
  out[0] = clamp01(out[0]);
  out[1] = clamp01(out[1]);
  out[2] = clamp01(out[2]);
  return out;
}

/** The first color a pattern shows, for the controller's indicator light. */
export function accentOf(p: LedPattern): string {
  if (p.accent) return p.accent;
  for (const l of p.layers) {
    const pal = l.palette ?? "#ffffff";
    const first = typeof pal === "string" ? pal : Array.isArray(pal) ? pal[0] : pal.stops[0]?.[1];
    if (first && l.kind !== "flash") return first;
  }
  return "#ffffff";
}

