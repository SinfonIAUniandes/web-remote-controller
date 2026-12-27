"use client";

/* ────────────────────────────────────────────────────────────────────────────
 * LED rope lights around a border.
 *
 * Needs next to it: ./string-lights-core.tsx (path + hanging controller), ./led-pattern.ts (the pattern
 * engine) and ./led-presets.ts (ready-made patterns).
 *
 * One component, many themes: what makes it Halloween or Valentine's is the PATTERN. A pattern is a stack
 * of layers (gradient, wave, chase, comet, segments, pulse, sparkle, noise, flash) with palettes, speeds
 * and blend modes, or a function of your own (see led-pattern.ts). The controller's push button cycles
 * through the list you pass as `patterns`, with a short crossfade.
 *
 * The rope is drawn on a canvas (one color per LED, every frame), so patterns can move along it.
 *  - mode "wrap":   the rope winds around the border, in front and behind it (the default);
 *  - mode "trace":  the rope runs along the outside of the border;
 *  - mode "border": the rope IS the border (no other border is drawn).
 * It hangs a controller below the frame: leave `hangSpace(options, patterns)` px under the element.
 * Give it a single pattern and the controller (box, button, plug) disappears: there is nothing to cycle.
 * ──────────────────────────────────────────────────────────────────────────── */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Controller,
  buildLights,
  hangSpaceFor,
  type BaseItem,
  type BaseOptions,
  type Lights,
  type Skin,
} from "../string-lights-core";
import { accentOf, evalPattern, parseColor, type LedCtx, type LedPattern, type RGB } from "./led-pattern";
export type { LedPattern, Layer, LedCtx, Palette, Blend, Axis, LayerKind } from "./led-pattern";

import { DEFAULT_PATTERNS}  from "./led-presets"

export type RopeOptions = Pick<
  BaseOptions,
  | "waveLength"
  | "waveJitter"
  | "amp"
  | "ampJitter"
  | "seed"
  | "controllerPosition"
  | "controllerOffset"
  | "pigtailLength"
  | "plugCableLength"
  | "controllerScale"
  | "buttonScale"
  | "plugScale"
  | "controllerColor"
  | "wireColor"
  | "borderColor"
  | "borderWidth"
> & {
  /** How the rope sits on the border. See the top of the file. */
  mode: "wrap" | "trace" | "border";
  /** Distance between LEDs along the rope, in px. Smaller = more LEDs = smoother. */
  ledSpacing: number;
  /** Thickness of the rope, in px. */
  tubeWidth: number;
  /** 0..1. 0 = distinct beads of light inside a clear tube; 1 = a continuous, smooth neon glow. */
  diffusion: number;
  /** 0..1.5. Strength of the light spilling around the rope. */
  glow: number;
  /** 0..1.5. Master brightness of every pattern. */
  brightness: number;
  /** Speed of everything, as a multiplier. 1 = as the pattern says. */
  speed: number;
  /** Color of the unlit tube (6-digit hex). */
  tubeColor: string;
  /** Crossfade between patterns when the button is pressed, in ms. */
  fadeMs: number;
};

export const DEFAULT_OPTIONS: RopeOptions = {
  mode: "wrap",
  ledSpacing: 6,
  tubeWidth: 6,
  diffusion: 0.55,
  glow: 0.6,
  brightness: 1,
  speed: 1,
  tubeColor: "#c9c6d8",
  fadeMs: 500,
  waveLength: 100,
  waveJitter: 0.25,
  amp: 7,
  ampJitter: 0.2,
  seed: 3,
  controllerPosition: "bottom-right",
  controllerOffset: 0.75,
  pigtailLength: 12,
  plugCableLength: 20,
  controllerScale: 1,
  buttonScale: 1,
  plugScale: 1,
  controllerColor: "#2f2f3a",
  wireColor: "#c9c6d8",
  borderColor: "#3b4157",
  borderWidth: 4,
};

/* ── layout constants: fixed (sized for the defaults) so the box never depends on the options ── */
const maxAmpDefault = Math.max(DEFAULT_OPTIONS.borderWidth / 2 + 1.5, DEFAULT_OPTIONS.amp * (1 + 1.5 * DEFAULT_OPTIONS.ampJitter));
export const INSET = maxAmpDefault + DEFAULT_OPTIONS.tubeWidth / 2 + 9;
const PAD = INSET + maxAmpDefault + DEFAULT_OPTIONS.tubeWidth / 2 + 6;

/** `noController` is set by the component itself: with a single pattern there is nothing to cycle, so no controller. */
type CoreOpts = BaseOptions & RopeOptions & { noController?: boolean };

/** The core is made for lights that hang from a wire; the rope only borrows its path and controller. */
const fillCore = (o: RopeOptions & { noController?: boolean }): CoreOpts => ({
  ...o,
  braided: false,
  braidStrands: 3,
  braidPitch: 10,
  braidColors: ["#888888"],
  braidLoose: 0,
  braidBulbChance: 0,
  braidBulbSpread: 1,
  bulbSpacing: 60,
  bulbJitter: 0,
});

const ropeSkin: Skin<CoreOpts, BaseItem> = {
  defaults: fillCore(DEFAULT_OPTIONS),
  patterns: [],
  initialPattern: "",
  inset: INSET,
  pad: { top: PAD, right: PAD, bottom: PAD, left: PAD },
  defaultBorderClass: "",
  palette: () => ["#ffffff"],
  place: ({ k }) => ({ item: { k, rand: 0, color: "#fff", ci: 0 }, dx: 0, dy: 1 }),
  hidden: () => true, // no lights hang from the rope; it is the light
  controller: (o) => !o.noController,
  Item: () => <g />,
  flat: (o) => (o.mode === "wrap" ? null : o.mode === "trace" ? o.borderWidth / 2 + o.tubeWidth / 2 + 1 : 0),
};

/**
 * Space (px) to leave under the component, for the controller that hangs below the frame.
 * Pass the same `patterns` you give the component: with exactly one pattern there is no controller, so this is 0.
 */
export const hangSpace = (o: Partial<RopeOptions> = {}, patterns?: readonly unknown[]) =>
  hangSpaceFor(fillCore({ ...DEFAULT_OPTIONS, ...o, noController: patterns?.length === 1 }), ropeSkin);
export const HANG_SPACE = hangSpace();

/* ── geometry of one rope ─────────────────────────────────────────────────── */
type Layout = {
  lights: Lights<BaseItem>;
  M: number; // number of draw samples
  px: Float32Array;
  py: Float32Array;
  nx: Float32Array; // unit normal of the rope at each sample
  ny: Float32Array;
  front: Uint8Array; // per sample: 1 if the rope is in front of the border there
  backPath: Path2D;
  frontPath: Path2D;
  length: number;
  leds: LedCtx[];
  nearIdx: Int32Array; // per sample: the 4 LEDs around it…
  nearW: Float32Array; // …and how much each one lights it
  sc: Float32Array; // per sample color (scratch, reused every frame)
};

function buildLayout(width: number, height: number, radius: number, o: RopeOptions & { noController?: boolean }): Layout | null {
  const core = fillCore(o);
  const lights = buildLights(width, height, radius, core, ropeSkin);
  if (!lights) return null;
  const { x, y, seg, side, n: N } = lights.path;
  const stride = 2;
  const idx: number[] = [];
  for (let i = 0; i < N; i += stride) idx.push(i);
  idx.push(N);
  const M = idx.length;
  const px = new Float32Array(M);
  const py = new Float32Array(M);
  const arc = new Float32Array(M);
  const front = new Uint8Array(M);
  const sd = new Uint8Array(M);
  for (let j = 0; j < M; j++) {
    const i = idx[j];
    px[j] = x[i];
    py[j] = y[i];
    front[j] = seg[Math.min(i, N - 1)] % 2 === 0 ? 1 : 0;
    sd[j] = side[Math.min(i, N - 1)];
    if (j) arc[j] = arc[j - 1] + Math.hypot(px[j] - px[j - 1], py[j] - py[j - 1]);
  }
  const length = arc[M - 1];
  const nx = new Float32Array(M);
  const ny = new Float32Array(M);
  for (let j = 0; j < M; j++) {
    const a = Math.max(0, j - 1);
    const b = Math.min(M - 1, j + 1);
    const tx = px[b] - px[a];
    const ty = py[b] - py[a];
    const l = Math.hypot(tx, ty) || 1;
    nx[j] = -ty / l;
    ny[j] = tx / l;
  }

  // two paths: the stretches in front of the border and the ones behind it
  const backPath = new Path2D();
  const frontPath = new Path2D();
  let last = -1;
  for (let j = 0; j < M - 1; j++) {
    const p = front[j] ? frontPath : backPath;
    if (last !== front[j]) p.moveTo(px[j], py[j]);
    p.lineTo(px[j + 1], py[j + 1]);
    last = front[j];
  }

  // the LEDs, evenly spaced along the rope
  const n = Math.max(8, Math.round(length / Math.max(2, o.ledSpacing)));
  const pitch = length / n;
  const leds: LedCtx[] = [];
  const cx = lights.rect.x + lights.rect.w / 2;
  const cy = lights.rect.y + lights.rect.h / 2;
  let j = 0;
  for (let k = 0; k < n; k++) {
    const a = (k + 0.5) * pitch;
    while (j < M - 2 && arc[j + 1] < a) j++;
    const f = arc[j + 1] > arc[j] ? Math.min(1, Math.max(0, (a - arc[j]) / (arc[j + 1] - arc[j]))) : 0;
    leds.push({
      i: k,
      n,
      u: a / length,
      arc: a,
      length,
      x: px[j] + (px[j + 1] - px[j]) * f,
      y: py[j] + (py[j + 1] - py[j]) * f,
      w: lights.rect.w,
      h: lights.rect.h,
      cx,
      cy,
      side: sd[j],
      front: front[j] === 1,
      t: 0,
      seed: 0,
    });
  }

  // how much each LED lights each draw sample: gaussians whose width is the diffusion
  const d = Math.min(1, Math.max(0, o.diffusion));
  const sigma = pitch * (0.2 + 0.6 * d);
  const nearIdx = new Int32Array(M * 4);
  const nearW = new Float32Array(M * 4);
  for (let s = 0; s < M; s++) {
    const q = arc[s] / pitch - 0.5;
    const k0 = Math.floor(q);
    let sum = 0;
    for (let m = 0; m < 4; m++) {
      const k = k0 - 1 + m;
      const dist = (q - k) * pitch;
      const w = Math.exp(-((dist / sigma) ** 2));
      nearIdx[s * 4 + m] = ((k % n) + n) % n;
      nearW[s * 4 + m] = w;
      sum += w;
    }
    // at full diffusion the weights add up to 1 (a smooth blend); with none they are plain beads
    const norm = 1 + (1 / Math.max(sum, 1e-6) - 1) * d ** 1.5;
    for (let m = 0; m < 4; m++) nearW[s * 4 + m] *= norm;
  }

  return { lights, M, px, py, nx, ny, front, backPath, frontPath, length, leds, nearIdx, nearW, sc: new Float32Array(M * 3) };
}

/* ── painting ─────────────────────────────────────────────────────────────── */
const rgb = (r: number, g: number, b: number) => `rgb(${(r * 255) | 0},${(g * 255) | 0},${(b * 255) | 0})`;
const rgba = (r: number, g: number, b: number, a: number) => `rgba(${(r * 255) | 0},${(g * 255) | 0},${(b * 255) | 0},${a.toFixed(3)})`;

type Paint = {
  back: CanvasRenderingContext2D;
  front: CanvasRenderingContext2D;
  glow: CanvasRenderingContext2D;
  dpr: number;
  glowScale: number;
  w: number;
  h: number;
  /** The unlit tube, drawn once and reused every frame. See tubeOf(). */
  tube?: Tube;
};

/* The tube never changes between frames, and stroking its long, wavy outlines is the most expensive part of a
 * twisted rope. So it is drawn once into images: `under` goes below the light, `over` on top of it. */
type TubePart = { under: HTMLCanvasElement; over: HTMLCanvasElement } | null; // null: nothing on this side
type Tube = { key: string; back: TubePart; front: TubePart };

function drawTube(P: Paint, path: Path2D, o: RopeOptions, isFront: boolean, stale: () => void): TubePart {
  const W = o.tubeWidth;
  const layer = () => {
    const c = document.createElement("canvas");
    c.width = P.back.canvas.width;
    c.height = P.back.canvas.height;
    c.addEventListener("contextrestored", stale); // the browser dropped the image: draw it again
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.setTransform(P.dpr, 0, 0, P.dpr, 0, 0);
      ctx.lineJoin = "round";
      // Flat ends, so where the rope hands over between the "behind" and "in front" canvases the two halves
      // meet without a bump.
      ctx.lineCap = "butt";
    }
    return ctx;
  };
  const under = layer();
  const over = layer();
  if (!under || !over) return null;

  // the tube: a dark rim, then the frosted body
  const tube = parseColor(o.tubeColor);
  under.strokeStyle = "rgba(0,0,0,.5)";
  under.lineWidth = W + 2.4;
  under.stroke(path);
  under.strokeStyle = rgba(tube[0], tube[1], tube[2], 0.34);
  under.lineWidth = W;
  under.stroke(path);

  // a thin highlight along the top-left of the tube, and the stretch behind the border a little darker
  over.save();
  over.translate(-W * 0.16, -W * 0.2);
  over.strokeStyle = "rgba(255,255,255,.2)";
  over.lineWidth = Math.max(0.8, W * 0.2);
  over.stroke(path);
  over.restore();
  if (!isFront) {
    over.strokeStyle = "rgba(0,0,0,.28)";
    over.lineWidth = W + 1;
    over.stroke(path);
  }
  return { under: under.canvas, over: over.canvas };
}

/** The tube images, redrawn only when its color or thickness changes (a new shape or size makes a new Paint). */
function tubeOf(P: Paint, L: Layout, o: RopeOptions): Tube {
  const key = `${o.tubeColor}|${o.tubeWidth}`;
  if (P.tube?.key === key) return P.tube;
  const stale = () => {
    P.tube = undefined;
  };
  P.tube = {
    key,
    back: L.front.includes(0) ? drawTube(P, L.backPath, o, false, stale) : null,
    front: L.front.includes(1) ? drawTube(P, L.frontPath, o, true, stale) : null,
  };
  return P.tube;
}

function paint(P: Paint, L: Layout, colors: Float32Array, o: RopeOptions) {
  const { M, px, py, nx, ny, front, sc, nearIdx, nearW } = L;
  const W = o.tubeWidth;
  const gain = o.brightness;

  // color of every draw sample
  for (let s = 0; s < M; s++) {
    let r = 0;
    let g = 0;
    let b = 0;
    for (let m = 0; m < 4; m++) {
      const w = nearW[s * 4 + m];
      const c = nearIdx[s * 4 + m] * 3;
      r += w * colors[c];
      g += w * colors[c + 1];
      b += w * colors[c + 2];
    }
    sc[s * 3] = Math.min(1, r * gain);
    sc[s * 3 + 1] = Math.min(1, g * gain);
    sc[s * 3 + 2] = Math.min(1, b * gain);
  }

  const tube = tubeOf(P, L, o);
  const layers: [CanvasRenderingContext2D, TubePart, number][] = [
    [P.back, tube.back, 0],
    [P.front, tube.front, 1],
  ];
  for (const [ctx, part, which] of layers) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    if (!part) continue;
    ctx.drawImage(part.under, 0, 0);

    // the light: one short segment per stretch, added onto the body
    // Each stretch is a quad that shares its edges with its neighbours, so the sum is seamless.
    ctx.setTransform(P.dpr, 0, 0, P.dpr, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    const quad = (s: number, half: number) => {
      ctx.beginPath();
      ctx.moveTo(px[s] + nx[s] * half, py[s] + ny[s] * half);
      ctx.lineTo(px[s + 1] + nx[s + 1] * half, py[s + 1] + ny[s + 1] * half);
      ctx.lineTo(px[s + 1] - nx[s + 1] * half, py[s + 1] - ny[s + 1] * half);
      ctx.lineTo(px[s] - nx[s] * half, py[s] - ny[s] * half);
      ctx.closePath();
      ctx.fill();
    };
    for (let s = 0; s < M - 1; s++) {
      if (front[s] !== which) continue;
      const r = (sc[s * 3] + sc[s * 3 + 3]) / 2;
      const g = (sc[s * 3 + 1] + sc[s * 3 + 4]) / 2;
      const b = (sc[s * 3 + 2] + sc[s * 3 + 5]) / 2;
      if (r + g + b < 0.012) continue;
      ctx.fillStyle = rgb(r * 0.85, g * 0.85, b * 0.85);
      quad(s, W * 0.46);
      // a hotter, whiter core down the middle
      const hot = Math.max(r, g, b);
      ctx.fillStyle = rgb((r * 0.5 + 0.5 * hot) * 0.55, (g * 0.5 + 0.5 * hot) * 0.55, (b * 0.5 + 0.5 * hot) * 0.55);
      quad(s, W * 0.18);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(part.over, 0, 0);
  }

  // the glow: the same colors, wider, on a small canvas that CSS blurs
  const g = P.glow;
  g.setTransform(P.glowScale, 0, 0, P.glowScale, 0, 0);
  g.clearRect(0, 0, P.w, P.h);
  g.globalCompositeOperation = "lighter";
  g.lineCap = "round";
  g.lineWidth = W * 3.4;
  const k = Math.min(1.5, o.glow) * 0.3;
  if (k > 0) {
    for (let s = 0; s < M - 2; s += 2) {
      const r = sc[s * 3];
      const gg = sc[s * 3 + 1];
      const b = sc[s * 3 + 2];
      if (r + gg + b < 0.03) continue;
      g.beginPath();
      g.moveTo(px[s], py[s]);
      g.lineTo(px[s + 2], py[s + 2]);
      g.strokeStyle = rgba(r, gg, b, k);
      g.stroke();
    }
  }
  g.globalCompositeOperation = "source-over";
}

/* ── the component ────────────────────────────────────────────────────────── */
export type LedRopeProps = {
  children?: ReactNode;
  /** Corner radius of the border centerline, in px. */
  radius?: number;
  /** Classes for the outer wrapper (sizing, margin, background…). */
  className?: string;
  /** The patterns the controller button cycles through, in order. Default: the built-in presets. */
  patterns?: LedPattern[];
  /** Name of the pattern to start on. */
  initialPattern?: string;
  /** Control the active pattern yourself (by name). Pair with onPatternChange. */
  pattern?: string;
  /** Called with the new pattern's name when the controller button is pressed. */
  onPatternChange?: (name: string) => void;
  /** Padding (px) between the wrapper's edge and your content, on every side. Defaults to a value that clears the rope. */
  contentPadding?: number;
  /** Override any default option. */
  options?: Partial<RopeOptions>;
  /** A layer drawn behind your content and the lights, above the card background (e.g. <SnowOverlay placement="behind" />). */
  underlay?: ReactNode;
  /** A layer drawn over everything, content and lights included (e.g. <SnowOverlay />). Never blocks clicks if it sets pointer-events: none. */
  overlay?: ReactNode;
  /** Called after every painted frame with the color of every LED (r,g,b in 0..1, three numbers per LED).
   *  For building previews; you don't need it. */
  onFrame?: (colors: Float32Array, count: number) => void;
};

const GLOW_SCALE = 0.33;

export default function LedRopeBorder({
  children,
  underlay,
  overlay,
  radius = 32,
  className = "",
  patterns,
  initialPattern,
  pattern,
  onPatternChange,
  contentPadding,
  options,
  onFrame,
}: LedRopeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  const optKey = JSON.stringify(options ?? {});
  const opts = useMemo<RopeOptions>(() => ({ ...DEFAULT_OPTIONS, ...options }), [optKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = patterns && patterns.length ? patterns : DEFAULT_PATTERNS;
  const idxOf = (name?: string) => Math.max(0, list.findIndex((p) => p.name === name));
  const [idxState, setIdxState] = useState(() => idxOf(initialPattern));
  const idx = pattern !== undefined ? idxOf(pattern) : Math.min(idxState, list.length - 1);
  const current = list[idx];
  const next = () => {
    const n = (idx + 1) % list.length;
    if (pattern === undefined) setIdxState(n);
    onPatternChange?.(list[n].name);
  };

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize((s) => (s && Math.abs(s.w - width) < 0.5 && Math.abs(s.h - height) < 0.5 ? s : { w: width, h: height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Only the options that change the rope's shape rebuild it; brightness, glow, speed and colors apply live.
  const shapeKey = JSON.stringify([
    opts.mode, opts.ledSpacing, opts.tubeWidth, opts.diffusion, opts.waveLength, opts.waveJitter, opts.amp, opts.ampJitter, opts.seed,
    opts.controllerPosition, opts.controllerOffset, opts.pigtailLength, opts.plugCableLength, opts.controllerScale, opts.buttonScale,
    opts.plugScale, opts.controllerColor, opts.wireColor, opts.borderWidth, list.length === 1,
  ]);
  const layout = useMemo(() => (size ? buildLayout(size.w, size.h, radius, { ...opts, noController: list.length === 1 }) : null), [size, radius, shapeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // What the animation loop needs, kept in refs so a new pattern or option never restarts the loop.
  const live = useRef({ current, list, opts, prev: null as LedPattern | null, fadeFrom: 0, name: "", render: null as ((now: number) => void) | null, onFrame });
  live.current.list = list;
  live.current.onFrame = onFrame;
  live.current.opts = opts;
  useEffect(() => {
    const L = live.current;
    if (L.name && L.name !== current.name) {
      L.prev = L.current;
      L.fadeFrom = performance.now();
    }
    L.name = current.name;
    L.current = current;
  }, [current]);

  const clock = useRef(0);

  useEffect(() => {
    if (!layout || !size) return;
    const back = backRef.current;
    const front = frontRef.current;
    const glow = glowRef.current;
    if (!back || !front || !glow) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [back, front]) {
      c.width = Math.round(size.w * dpr);
      c.height = Math.round(size.h * dpr);
    }
    glow.width = Math.max(1, Math.round(size.w * GLOW_SCALE));
    glow.height = Math.max(1, Math.round(size.h * GLOW_SCALE));
    const ctxs = { back: back.getContext("2d"), front: front.getContext("2d"), glow: glow.getContext("2d") };
    if (!ctxs.back || !ctxs.front || !ctxs.glow) return;
    const P: Paint = { back: ctxs.back, front: ctxs.front, glow: ctxs.glow, dpr, glowScale: GLOW_SCALE, w: size.w, h: size.h };

    const n = layout.leds.length;
    const colors = new Float32Array(n * 3);
    const mix = new Float32Array(3);
    const a: RGB = [0, 0, 0];
    const b: RGB = [0, 0, 0];

    const render = (now: number) => {
      const { current: cur, prev, fadeFrom, opts: o } = live.current;
      const k = prev && o.fadeMs > 0 ? Math.min(1, (now - fadeFrom) / o.fadeMs) : 1;
      if (k >= 1 && prev) live.current.prev = null;
      const t = clock.current;
      for (let i = 0; i < n; i++) {
        const led = layout.leds[i];
        led.t = t;
        led.seed = cur.seed ?? o.seed;
        evalPattern(cur, led, a);
        if (k < 1 && prev) {
          led.seed = prev.seed ?? o.seed;
          evalPattern(prev, led, b);
          mix[0] = b[0] + (a[0] - b[0]) * k;
          mix[1] = b[1] + (a[1] - b[1]) * k;
          mix[2] = b[2] + (a[2] - b[2]) * k;
          colors[i * 3] = mix[0];
          colors[i * 3 + 1] = mix[1];
          colors[i * 3 + 2] = mix[2];
        } else {
          colors[i * 3] = a[0];
          colors[i * 3 + 1] = a[1];
          colors[i * 3 + 2] = a[2];
        }
      }
      paint(P, layout, colors, o);
      live.current.onFrame?.(colors, n);
    };

    live.current.render = render;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      clock.current = 3;
      live.current.prev = null;
      render(performance.now());
      return () => {
        live.current.render = null;
      };
    }

    let raf = 0;
    let visible = true;
    let lastNow = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;
      clock.current += dt * live.current.opts.speed;
      render(now);
      raf = visible ? requestAnimationFrame(loop) : 0;
    };
    raf = requestAnimationFrame(loop);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) {
        lastNow = performance.now();
        raf = requestAnimationFrame(loop);
      }
    });
    if (wrapRef.current) io.observe(wrapRef.current);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      live.current.render = null;
    };
  }, [layout, size]);

  // With reduced motion there is no loop: repaint once when the pattern changes.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) live.current.render?.(performance.now());
  }, [current]);

  const pad = contentPadding !== undefined ? `${contentPadding}px` : `${PAD}px`;
  const led = accentOf(current);
  const rect = layout?.lights.rect;
  const hang = layout?.lights.hang;
  const canvasStyle = size ? { position: "absolute" as const, left: 0, top: 0, width: size.w, height: size.h, pointerEvents: "none" as const } : undefined;

  return (
    <div ref={wrapRef} className={`relative ${className}`} style={{ isolation: "isolate" }}>
      {underlay}
      {size && layout && rect && hang && (
        <>
          <canvas ref={backRef} style={canvasStyle} aria-hidden="true" />
          {opts.mode !== "border" && (
            <svg className="pointer-events-none absolute inset-0 overflow-visible" width={size.w} height={size.h} aria-hidden="true">
              <rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx={rect.r} ry={rect.r} fill="none" stroke={opts.borderColor} strokeWidth={opts.borderWidth} />
            </svg>
          )}
          <canvas ref={frontRef} style={canvasStyle} aria-hidden="true" />
          <canvas
            ref={glowRef}
            style={{ ...canvasStyle, mixBlendMode: "screen", filter: `blur(${Math.max(3, opts.tubeWidth * 1.15).toFixed(1)}px)`, opacity: 0.95 }}
            aria-hidden="true"
          />
          <svg className="pointer-events-none absolute inset-0 overflow-visible" width={size.w} height={size.h} aria-hidden="true">
            {hang.show && <Controller hang={hang} led={led} />}
          </svg>
        </>
      )}

      {/* Keep content clear of the rope */}
      <div style={{ padding: pad, position: "relative" }}>{children}</div>

      {overlay}

      {layout && hang?.show && (
        <button
          type="button"
          onClick={next}
          aria-label={`Light pattern: ${current.name}. Press to change.`}
          title={`Pattern: ${current.name}`}
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform hover:ring-2 hover:ring-white/40 active:scale-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          style={{ left: hang.button.x, top: hang.button.y, width: hang.button.size, height: hang.button.size }}
        />
      )}
    </div>
  );
}
