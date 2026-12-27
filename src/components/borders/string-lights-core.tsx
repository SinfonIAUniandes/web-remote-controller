"use client";

import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";

/* ────────────────────────────────────────────────────────────────────────────
 * Shared core for the string-light borders (Christmas, Halloween, …).
 * Everything that is the same between themes lives here: the rounded-rectangle walker, the
 * wave that weaves the wire in front of / behind the border, the braided cable, the hanging
 * controller, and the pattern engine. A theme ("skin") only decides what hangs from the wire.
 * ──────────────────────────────────────────────────────────────────────────── */

/** A light pattern is plain data. The controller button cycles through a list of these. */
export type Pattern = {
  /** Used by `initialPattern` / `pattern`, and shown in the button's tooltip. Keep names unique. */
  name: string;
  /** Seconds for one full cycle. Default 2. */
  duration?: number;
  /** Brightness over one cycle as [percent of the cycle 0–100, brightness 0–1] pairs. */
  keyframes?: [number, number][];
  /** "smooth" glides between keyframes; "steps" holds each value until the next keyframe. Default "smooth". */
  easing?: "smooth" | "steps";
  /** How the cycle is offset from bulb to bulb. Default "sync".
   *  sync: all together · random: each bulb on its own · alternate: odd/even bulbs take turns ·
   *  color: each bulb color takes a turn · chase: lit packets travel around the string. */
  phase?: "sync" | "random" | "alternate" | "color" | "chase";
  /** chase only: how many lit packets travel around the string at once. Default 3. */
  packets?: number;
};

/** Options shared by every theme. Each theme adds its own on top. */
export type BaseOptions = {
  /** Average length of one full wave of wire, in px. LOWER = tighter wrapping. */
  waveLength: number;
  /** 0..~0.8. How unevenly the wire is wrapped (0 = perfectly regular spacing). */
  waveJitter: number;
  /** Average swing of the wire to each side of the border, in px. */
  amp: number;
  /** 0..~1. How much the swing varies along the string (0 = constant). */
  ampJitter: number;
  /** Average distance between lights along the string, in px. Independent of waveLength. */
  bulbSpacing: number;
  /** 0..~0.9. How far lights wander from an even spacing (0 = evenly spaced). */
  bulbJitter: number;
  /** Change this number to get a different (but stable) arrangement. */
  seed: number;
  /** true = the cable is several strands twisted together; false = a single wire. */
  braided: boolean;
  /** Number of strands in the twist (2–4). */
  braidStrands: number;
  /** Length of one full twist, in px. LOWER = tighter twist. */
  braidPitch: number;
  /** Strand colors (6-digit hex), cycled across strands. */
  braidColors: string[];
  /** 0..1. How loosely the strands sit along the cable (0 = glued together, 1 = clearly apart). */
  braidLoose: number;
  /** 0..1. Chance that the strands fan out around a given bulb (one strand "serves" it, the rest continue). */
  braidBulbChance: number;
  /** ≥1. How much wider the braid gets at a bulb where it fans out (1 = no extra). */
  braidBulbSpread: number;
  /** Where the controller box hangs from: a corner or somewhere along the top or bottom side. It always
   *  hangs straight down, so from a top position it dangles in front of the box's content. */
  controllerPosition: "top-left" | "top" | "top-right" | "bottom-left" | "bottom" | "bottom-right";
  /** 0..1. Only for controllerPosition "top" or "bottom": how far along that side (0 = left end, 1 = right end). */
  controllerOffset: number;
  /** px. Cable from the main string down to the controller box. */
  pigtailLength: number;
  /** px. Cable from the controller box down to the plug. */
  plugCableLength: number;
  /** Scale of the controller box (and everything on it). 1 = 24 × 34 px. */
  controllerScale: number;
  /** Scale of the push button relative to the box. 1 = 13 px across. */
  buttonScale: number;
  /** Scale of the two-prong plug. 1 = 13 px wide. */
  plugScale: number;
  /** Color of the controller box (6-digit hex). Its edges, cable and shading are derived from it. */
  controllerColor: string;
  /** Color of the single wire (used when not braided, and for the pigtail). */
  wireColor: string;
  /** Border color: any CSS color, or "currentColor" to take it from `borderClassName` (a Tailwind text-* class). */
  borderColor: string;
  /** Border thickness in px. */
  borderWidth: number;
};

const WIRE_W = 1.5; // light-string wire thickness
const STEP = 1.5; // sampling step (px) along the wire; smaller = smoother
// Hanging controller (px). Box top-center is where the pigtail enters; everything hangs from there.
const CB_W = 24; // controller box width
const CB_H = 34; // controller box height
const PLUG_DROP = 23; // how far the plug's prongs reach below the point where its cable ends (unscaled)
const BTN_Y = 20; // push button center, measured down from the top of the box
/** How far (px) the hanging controller reaches down from the point where it leaves the string. */
const hangExtent = (o: BaseOptions) => o.pigtailLength + CB_H * o.controllerScale + o.plugCableLength + PLUG_DROP * o.plugScale;
/** Space (px) to leave under the component for whatever hangs below it (the controller when it hangs
 *  from the bottom, and the lights themselves for themes whose lights dangle). They overflow the box on
 *  purpose so the box size never changes. */
export function hangSpaceFor<O extends BaseOptions, I extends BaseItem>(o: O, skin: Skin<O, I>) {
  const shown = skin.controller ? skin.controller(o) : true;
  const reach = Math.max(shown ? hangExtent(o) : 0, skin.reach ? skin.reach(o) : 0);
  return Math.max(0, Math.ceil(reach - skin.inset + maxAmp(o) + 8));
}
const STRAND_W = 1.1; // width of one strand when braided
const BRAID_AMP = 1.0; // base swing of each strand around the cable's axis (before looseness/bulb spread)
const BULB_FAN_R = 20; // px of cable on each side of a bulb over which the strands fan out
const BULB_LEAN = 2; // extra px the strand that serves a bulb leans toward it

/** Scale the brightness of a 6-digit hex color by f (f<1 darkens, f>1 lightens). Other formats pass through. */
export function shade(hex: string, f: number) {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.min(255, Math.round(v * f)));
  return `rgb(${c.join(",")})`;
}

const minAmp = (o: BaseOptions) => o.borderWidth / 2 + 1.5; // the wire must always be able to clear the border
const maxAmp = (o: BaseOptions) => Math.max(minAmp(o), o.amp * (1 + 1.5 * o.ampJitter));
/* ────────────────────────────────────────────────────────────────────────────
 * Geometry (pure functions, no React)
 * ──────────────────────────────────────────────────────────────────────────── */
export type Frame = { x: number; y: number; nx: number; ny: number };

/** Walk a rounded rectangle clockwise from the start of the top straight.
 *  Returns a function mapping arc length -> point + outward unit normal. */
function roundedRectWalker(x0: number, y0: number, w: number, h: number, r: number) {
  const sw = Math.max(0, w - 2 * r);
  const sh = Math.max(0, h - 2 * r);
  const arc = (Math.PI * r) / 2;
  const total = 2 * sw + 2 * sh + 4 * arc;

  const at = (sIn: number): Frame => {
    let s = ((sIn % total) + total) % total;
    const corner = (cx: number, cy: number, a0: number): Frame => {
      const a = a0 + s / r;
      return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) };
    };
    if (s < sw) return { x: x0 + r + s, y: y0, nx: 0, ny: -1 }; // top
    s -= sw;
    if (s < arc) return corner(x0 + w - r, y0 + r, -Math.PI / 2); // top-right
    s -= arc;
    if (s < sh) return { x: x0 + w, y: y0 + r + s, nx: 1, ny: 0 }; // right
    s -= sh;
    if (s < arc) return corner(x0 + w - r, y0 + h - r, 0); // bottom-right
    s -= arc;
    if (s < sw) return { x: x0 + w - r - s, y: y0 + h, nx: 0, ny: 1 }; // bottom
    s -= sw;
    if (s < arc) return corner(x0 + r, y0 + h - r, Math.PI / 2); // bottom-left
    s -= arc;
    if (s < sh) return { x: x0, y: y0 + h - r - s, nx: -1, ny: 0 }; // left
    s -= sh;
    return corner(x0 + r, y0 + r, Math.PI); // top-left
  };

  return { at, total };
}

/** Small deterministic PRNG so the arrangement is stable for a given seed. */
export function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth, periodic, ~unit-variance noise over the perimeter P (so the seam closes).
 *  Built from a handful of harmonics whose wavelengths lie in [scaleMin, scaleMax] px. */
function makeNoise(P: number, scaleMin: number, scaleMax: number, rng: () => number) {
  const mMin = Math.max(1, Math.round(P / scaleMax));
  const mMax = Math.max(mMin + 1, Math.round(P / scaleMin));
  const terms: { m: number; c: number; th: number }[] = [];
  let sumSq = 0;
  for (let m = mMin; m <= mMax; m++) {
    const c = 0.4 + 0.6 * rng();
    terms.push({ m, c, th: rng() * 2 * Math.PI });
    sumSq += c * c;
  }
  const norm = Math.sqrt(sumSq / 2);
  return (s: number) => {
    let a = 0;
    for (const t of terms) a += t.c * Math.cos((2 * Math.PI * t.m * s) / P + t.th);
    return a / norm;
  };
}

/** Whatever a theme hangs from the wire. The core only needs these fields. */
export type BaseItem = {
  k: number; // index around the loop (drives color, chase order, parity)
  rand: number; // 0..1 random per light (drives twinkle phase)
  color: string; // this light's color
  ci: number; // index into the palette (drives the "color" phase)
};

/** What the core tells a theme about one light slot. */
export type PlaceCtx<O> = {
  k: number;
  s: number; // arc length along the border
  x: number; // where the wire is at this slot
  y: number;
  nx: number; // outward unit normal of the border here
  ny: number;
  o: number; // signed distance of the wire from the border (+ = outside)
  front: boolean; // the wire is in front of the border here
  rng: () => number; // the shared PRNG: use it, and always draw the same number of values per slot
  opts: O;
  palette: string[];
};

export type Skin<O extends BaseOptions, I extends BaseItem> = {
  defaults: O;
  patterns: Pattern[];
  initialPattern: string;
  /** distance from the container edge to the border centerline (fixed, so the box never depends on options) */
  inset: number;
  /** padding between the container edge and your content, per side */
  pad: { top: number; right: number; bottom: number; left: number };
  defaultBorderClass: string;
  palette: (o: O) => string[];
  /** Decide where light `k` goes. `dx,dy` is the direction from the wire toward the light (for the braid). */
  place: (c: PlaceCtx<O>) => { item: I; dx: number; dy: number };
  /** Is this light in the controller's drop line (from point A, reaching `ext` px down)? */
  hidden: (it: I, A: { x: number; y: number }, ext: number, o: O) => boolean;
  /** px the lights reach below the lowest wire point (for hangSpace). */
  reach?: (o: O) => number;
  Item: (p: { item: I; uid: string }) => ReactElement;
  /** Return a number to make the wire run parallel to the border at that offset (px, + is outward),
   *  all in front of it, instead of winding around it. Used by the LED rope. Default: winds around. */
  flat?: (o: O) => number | null;
  /** Return false to leave out the controller (box, button, plug). Default: always shown. */
  controller?: (o: O) => boolean;
  /** Extra CSS for this theme (for example an idle animation). Added next to the pattern CSS. */
  css?: string;
};

export type Strand = {
  color: string;
  /** halves of this strand that pass behind / in front of the cable's axis, for each border layer */
  backLayer: { back: string; front: string }; // cable stretch that is behind the border
  frontLayer: { back: string; front: string }; // cable stretch that is in front of the border
};

export type PigStrand = { color: string; back: string; front: string };

export type ControllerColors = { wire: string; body: string; edge: string; dark: string; cable: string };

export type Hang = {
  /** false when the skin leaves the controller out */
  show: boolean;
  colors: ControllerColors;
  /** resolved controller dimensions (px / scale factors) used by <Controller> */
  dims: { cs: number; bs: number; ps: number; plugLen: number };
  pigtailD: string; // single-wire pigtail path (world coords)
  pigtail: PigStrand[] | null; // twisted-pair pigtail when braided
  box: { x: number; y: number; tilt: number }; // top-center of the controller + how far it swings (deg)
  plugCableD: string; // plug cable path, local to the box
  plugX: number; // local x where the plug hangs
  button: { x: number; y: number; size: number }; // world position + diameter of the push button (for the click target)
};

export type Lights<I extends BaseItem = BaseItem> = {
  rect: { x: number; y: number; w: number; h: number; r: number };
  front: string; // wire passing in front of the border
  back: string; // wire passing behind the border
  bulbsBack: I[]; // lights hanging from a "behind" stretch of wire
  bulbsFront: I[]; // lights hanging from an "in front" stretch of wire
  wire: string; // single-wire color
  strands: Strand[] | null; // present when braided
  total: number; // number of bulb slots around the loop
  hang: Hang;
  border: { width: number; color: string };
  /** The wire's centerline, densely sampled (one closed loop). seg: even = in front of the border, odd =
   *  behind. side: which side of the box the point belongs to (0 top, 1 right, 2 bottom, 3 left). */
  path: { x: Float64Array; y: Float64Array; seg: Int32Array; side: Uint8Array; n: number };
};

/** Wrap `S` strands around a polyline (a twisted cable). Back halves and front halves come out as
 *  separate paths so they can be drawn in the right order. */
function twist(pts: { x: number; y: number }[], S: number, amp: number, pitch: number, colors: string[], fallback: string): PigStrand[] {
  const n = pts.length;
  const len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const out: PigStrand[] = [];
  for (let j = 0; j < S; j++) {
    let front = "";
    let back = "";
    let cur = "";
    let curKey = 0;
    const flush = () => {
      if (!cur) return;
      if (curKey === 0) front += cur;
      else back += cur;
    };
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(n - 1, i + 1)];
      const tx = b.x - a.x;
      const ty = b.y - a.y;
      const L = Math.hypot(tx, ty) || 1;
      const th = (2 * Math.PI * len[i]) / pitch + (2 * Math.PI * j) / S;
      const o = amp * Math.sin(th);
      const p = `${(pts[i].x - (ty / L) * o).toFixed(2)} ${(pts[i].y + (tx / L) * o).toFixed(2)}`;
      const key = Math.cos(th) > 0 ? 0 : 1;
      if (i === 0) {
        curKey = key;
        cur = `M${p}`;
      } else if (key !== curKey) {
        cur += `L${p}`;
        flush();
        curKey = key;
        cur = `M${p}`;
      } else {
        cur += `L${p}`;
      }
    }
    flush();
    out.push({ color: colors[j % colors.length] ?? fallback, front, back });
  }
  return out;
}

export function buildLights<O extends BaseOptions, I extends BaseItem>(
  width: number,
  height: number,
  radius: number,
  opts: O,
  skin: Skin<O, I>,
): Lights<I> | null {
  const inset = skin.inset;
  const w = width - 2 * inset;
  const h = height - 2 * inset;
  if (w < 24 || h < 24) return null;

  const rng = mulberry32(opts.seed);
  const palette = skin.palette(opts);
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  const { at, total: P } = roundedRectWalker(inset, inset, w, h, r);

  // ── Wave phase φ(s): monotonic, wavelength wobbles, but ends at exactly 2π·n so the seam closes.
  //    offset(s) = amp(s)·cos φ(s):  φ = 0 → outer peak, φ = π → inner peak, etc.
  const n = Math.max(2, Math.round(P / opts.waveLength));
  const stepPx = opts.braided ? Math.min(STEP, opts.braidPitch / 10) : STEP;
  const N = Math.max(8, Math.ceil(P / stepPx));
  const speedNoise = makeNoise(P, 60, 250, rng);
  const ampNoise = makeNoise(P, 40, 160, rng);
  const cum = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) {
    const wgt = Math.max(0.4, 1 + opts.waveJitter * speedNoise((i * P) / N));
    cum[i + 1] = cum[i] + wgt;
  }
  const phi = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) phi[i] = (2 * Math.PI * n * cum[i]) / cum[N];
  const phiAt = (s: number) => {
    const t = (((s % P) + P) % P) / P * N;
    const i = Math.min(N - 1, Math.floor(t));
    return phi[i] + (phi[i + 1] - phi[i]) * (t - i);
  };
  const ampAt = (s: number) => {
    const a = opts.amp * (1 + opts.ampJitter * ampNoise(s));
    return Math.min(maxAmp(opts), Math.max(minAmp(opts), a));
  };
  const segOf = (ph: number) => Math.floor(ph / Math.PI + 1e-9); // even = in front, odd = behind

  // ── Wire: sample the centerline densely (a braid is wrapped around it afterwards).
  const xs = new Float64Array(N + 1);
  const ys = new Float64Array(N + 1);
  const segs = new Int32Array(N + 1);
  const sides = new Uint8Array(N + 1);
  const flat = skin.flat ? skin.flat(opts) : null;
  for (let i = 0; i <= N; i++) {
    const s = (i * P) / N;
    const f = at(s);
    const o = flat !== null ? flat : ampAt(s) * Math.cos(phi[i]);
    xs[i] = f.x + f.nx * o;
    ys[i] = f.y + f.ny * o;
    segs[i] = flat !== null ? 0 : i === N ? segs[i - 1] : segOf(phi[i]);
    sides[i] = Math.abs(f.nx) > Math.abs(f.ny) ? (f.nx > 0 ? 1 : 3) : f.ny > 0 ? 2 : 0;
  }

  /** Cut a polyline into subpaths wherever key(i) changes. Returns key -> path data. */
  const cut = (key: (i: number) => number, px: (i: number) => number, py: (i: number) => number) => {
    const out: Record<number, string> = {};
    let cur = "";
    let curKey = 0;
    const flush = () => {
      if (cur) out[curKey] = (out[curKey] ?? "") + cur;
    };
    for (let i = 0; i <= N; i++) {
      const k = i === N ? curKey : key(i);
      const p = `${px(i).toFixed(2)} ${py(i).toFixed(2)}`;
      if (i === 0) {
        curKey = k;
        cur = `M${p}`;
      } else if (k !== curKey) {
        cur += `L${p}`; // close the previous stretch on the shared point
        flush();
        curKey = k;
        cur = `M${p}`;
      } else {
        cur += `L${p}`;
      }
    }
    flush();
    return out;
  };

  // Single-wire version: split at every peak (even = in front of the border, odd = behind).
  const center = cut((i) => segs[i] % 2, (i) => xs[i], (i) => ys[i]);
  const front = center[0] ?? "";
  const back = center[1] ?? "";

  // ── Controller: hangs from the lowest point of the cable near the chosen spot, straight down.
  const swS = Math.max(0, w - 2 * r);
  const shS = Math.max(0, h - 2 * r);
  const arcLen = (Math.PI * r) / 2;
  const bottomStart = swS + arcLen + shS + arcLen; // arc length at the right end of the bottom straight
  const Q = Math.SQRT1_2;
  let target: number;
  let ex: number; // "outward" direction used to pick the extreme (outermost) point of the cable
  let ey: number;
  const along = Math.min(1, Math.max(0, opts.controllerOffset));
  if (opts.controllerPosition === "top") {
    target = along * swS; // the top straight is walked left → right
    ex = 0;
    ey = -1;
  } else if (opts.controllerPosition === "top-right") {
    target = swS + arcLen * 0.3; // hang from the start of the curve so the box clears the side border
    ex = 0;
    ey = -1;
  } else if (opts.controllerPosition === "top-left") {
    target = P - arcLen * 0.3; // the top-left corner closes the loop
    ex = 0;
    ey = -1;
  } else if (opts.controllerPosition === "bottom-right") {
    target = swS + arcLen + shS + arcLen / 2;
    ex = Q;
    ey = Q;
  } else if (opts.controllerPosition === "bottom-left") {
    target = bottomStart + swS + arcLen / 2;
    ex = -Q;
    ey = Q;
  } else {
    target = bottomStart + (1 - along) * swS;
    ex = 0;
    ey = 1;
  }
  const dsH = P / N;
  const c0 = Math.round(target / dsH);
  const Rw = Math.ceil(12 / dsH);
  let bi = ((c0 % N) + N) % N;
  let best = -Infinity;
  for (let d = -Rw; d <= Rw; d++) {
    const i = (((c0 + d) % N) + N) % N;
    const v = xs[i] * ex + ys[i] * ey;
    if (v > best) {
      best = v;
      bi = i;
    }
  }
  const A = { x: xs[bi], y: ys[bi] }; // where the pigtail leaves the main cable

  const hr = mulberry32(opts.seed * 53 + 9); // own PRNG: moving the controller never reshuffles the lights
  const sway1 = (hr() - 0.5) * 5;
  const sway2 = (hr() - 0.5) * 6;
  const swing = (hr() - 0.5) * 8; // degrees
  const pigLen = Math.max(2, opts.pigtailLength);
  const plugLen = Math.max(2, opts.plugCableLength);
  const cs = Math.max(0.3, opts.controllerScale);
  const bs = Math.max(0.3, opts.buttonScale);
  const ps = Math.max(0.3, opts.plugScale);
  const boxH = CB_H * cs;
  const T = { x: A.x + sway1, y: A.y + pigLen };
  const pig: { x: number; y: number }[] = [];
  const PM = 24;
  for (let i = 0; i <= PM; i++) {
    const t = i / PM;
    const u = 1 - t;
    const c1y = A.y + pigLen * 0.4;
    const c2y = T.y - pigLen * 0.4;
    pig.push({
      x: (u * u * u + 3 * u * u * t) * A.x + (3 * u * t * t + t * t * t) * T.x,
      y: u * u * u * A.y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * T.y,
    });
  }
  const pigtailD = pig.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join("");
  const pigtail = opts.braided ? twist(pig, 2, 0.9, 7, opts.braidColors, opts.wireColor) : null;
  const rad = (swing * Math.PI) / 180;
  const body = opts.controllerColor;
  const show = skin.controller ? skin.controller(opts) : true;
  const hang: Hang = {
    show,
    colors: { wire: opts.wireColor, body, edge: shade(body, 0.55), dark: shade(body, 0.75), cable: shade(body, 1.12) },
    dims: { cs, bs, ps, plugLen },
    pigtailD,
    pigtail,
    box: { x: T.x, y: T.y, tilt: swing },
    plugCableD: `M0 ${boxH.toFixed(2)}C0 ${(boxH + plugLen * 0.35).toFixed(2)} ${sway2.toFixed(2)} ${(boxH + plugLen * 0.65).toFixed(2)} ${sway2.toFixed(2)} ${(boxH + plugLen).toFixed(2)}`,
    plugX: sway2,
    button: { x: T.x - Math.sin(rad) * BTN_Y * cs, y: T.y + Math.cos(rad) * BTN_Y * cs, size: Math.max(14, 13.2 * cs * bs + 4) },
  };

  // ── Bulbs: independent spacing + jitter, attached wherever the wire happens to be.
  const nb = Math.max(4, 2 * Math.round(P / (2 * opts.bulbSpacing)));
  const cell = P / nb;
  const jit = Math.min(0.9, opts.bulbJitter);
  const bulbsBack: I[] = [];
  const bulbsFront: I[] = [];
  const placed: { s: number; dx: number; dy: number; k: number; hidden: boolean }[] = []; // every bulb slot, for the braid
  for (let k = 0; k < nb; k++) {
    const s = (k + 0.5 + (rng() - 0.5) * jit) * cell;
    const ph = phiAt(s);
    const f = at(s);
    const o = ampAt(s) * Math.cos(ph);
    const x = f.x + f.nx * o;
    const y = f.y + f.ny * o;
    const front = segOf(ph) % 2 === 0;
    const { item, dx, dy } = skin.place({ k, s, x, y, nx: f.nx, ny: f.ny, o, front, rng, opts, palette });
    // A light sitting in the controller's drop line is left out (its random draws are still consumed).
    const hidden = show && skin.hidden(item, A, pigLen + boxH + plugLen + PLUG_DROP * ps, opts);
    placed.push({ s, dx, dy, k, hidden });
    if (hidden) continue;
    (front ? bulbsFront : bulbsBack).push(item);
  }

  // ── Braided cable: S strands twisting around the centerline. Strand j sits at a sideways
  // offset of spread·sin θ_j with depth cos θ_j. Two strands that cross on screen always have
  // opposite depth, so "back halves first, front halves second" is exactly right.
  // `spread` varies along the cable: a baseline looseness, plus a fan-out around some bulbs
  // where the strand serving the bulb also leans toward it while the others carry on.
  let strands: Strand[] | null = null;
  if (opts.braided) {
    const S = Math.max(2, Math.min(4, Math.round(opts.braidStrands)));
    const ds = P / N;

    const bnx = new Float64Array(N + 1);
    const bny = new Float64Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const prev = (i - 1 + N) % N;
      const next = (i + 1) % N;
      const tx = xs[next] - xs[prev];
      const ty = ys[next] - ys[prev];
      const len = Math.hypot(tx, ty) || 1;
      bnx[i] = -ty / len;
      bny[i] = tx / len;
    }

    // Separate PRNGs so tweaking the braid never reshuffles the wave/bulb arrangement.
    const looseNoise = makeNoise(P, 25, 90, mulberry32(opts.seed * 31 + 5));
    const gate = mulberry32(opts.seed * 7919 + 13);

    const spread = new Float64Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const u = Math.min(1, Math.max(0, 0.5 + 0.3 * looseNoise((i * P) / N)));
      spread[i] = 1 + opts.braidLoose * (0.4 + 1.2 * u);
    }

    const fan = new Float64Array(N + 1); // 0..1 envelope: how much we're fanned out for a bulb
    const lean: Float64Array[] = Array.from({ length: S }, () => new Float64Array(N + 1));
    const Rn = Math.max(1, Math.ceil(BULB_FAN_R / ds));
    for (const b of placed) {
      const g = gate(); // always drawn, so moving the controller never reshuffles the fan-out
      if (b.hidden || g >= opts.braidBulbChance) continue;
      const c = Math.round(b.s / ds) % N;
      const sgn = Math.sign(b.dx * bnx[c] + b.dy * bny[c]) || 1; // which side of the cable the bulb is on
      const feeder = b.k % S; // the strand that serves this bulb
      for (let d = -Rn; d <= Rn; d++) {
        const i = (((c + d) % N) + N) % N;
        const e = 0.5 * (1 + Math.cos((Math.PI * d) / Rn)); // smooth bump, 1 at the bulb, 0 at ±Rn
        if (e > fan[i]) fan[i] = e;
        lean[feeder][i] += sgn * BULB_LEAN * e;
      }
    }
    fan[N] = fan[0];
    for (const l of lean) l[N] = l[0];
    for (let i = 0; i <= N; i++) spread[i] *= 1 + (opts.braidBulbSpread - 1) * fan[i];

    // Twist phase: where the strands spread apart the twist stretches out (a looser, longer pitch),
    // like real cable. Normalised to a whole number of twists so the loop closes seamlessly.
    const cumT = new Float64Array(N + 1);
    for (let i = 0; i < N; i++) cumT[i + 1] = cumT[i] + 1 / (1 + 0.6 * (spread[i] - 1));
    const nTwists = Math.max(1, Math.round((P / opts.braidPitch) * (cumT[N] / N)));
    const theta = new Float64Array(N + 1);
    for (let i = 0; i <= N; i++) theta[i] = (2 * Math.PI * nTwists * cumT[i]) / cumT[N];

    strands = [];
    for (let j = 0; j < S; j++) {
      const th = (i: number) => theta[i] + (2 * Math.PI * j) / S;
      const off = (i: number) => BRAID_AMP * spread[i] * Math.sin(th(i)) + lean[j][i];
      // key: 0 front-layer/front-half, 1 front-layer/back-half, 2 back-layer/front-half, 3 back-layer/back-half
      const c = cut(
        (i) => (segs[i] % 2) * 2 + (Math.cos(th(i)) > 0 ? 0 : 1),
        (i) => xs[i] + bnx[i] * off(i),
        (i) => ys[i] + bny[i] * off(i),
      );
      strands.push({
        color: opts.braidColors[j % opts.braidColors.length] ?? opts.wireColor,
        frontLayer: { front: c[0] ?? "", back: c[1] ?? "" },
        backLayer: { front: c[2] ?? "", back: c[3] ?? "" },
      });
    }
  }

  return { rect: { x: inset, y: inset, w, h, r }, front, back, bulbsBack, bulbsFront, wire: opts.wireColor, strands, total: nb, hang, border: { width: opts.borderWidth, color: opts.borderColor }, path: { x: xs, y: ys, seg: segs, side: sides, n: N } };
}

/* ────────────────────────────────────────────────────────────────────────────
 * Styles (animations can't be expressed as Tailwind utilities with per-bulb delays,
 * so they live here. Move to globals.css if you prefer.)
 * ──────────────────────────────────────────────────────────────────────────── */
const BASE_CSS =
  ".cl-glass{fill:var(--c)}.cl-bulb{transition:opacity .3s}" +
  "@media (prefers-reduced-motion: reduce){.cl .cl-bulb{animation:none !important;opacity:1}}";

/** Turn the pattern list into @keyframes + rules, scoped to one instance so several
 *  components with different patterns on the same page never collide. Pattern i is active
 *  while the wrapper has data-p="i". Per-bulb CSS variables: --r random, --k index, --n count,
 *  --p odd/even, --ci palette index. */
function patternCss(list: Pattern[], scope: string, nColors: number) {
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const flat: [number, number][] = [[0, 1], [100, 1]];
  let css = "";
  list.forEach((p, i) => {
    const sel = `.${scope}[data-p="${i}"] .cl-bulb`;
    const kfs = [...(p.keyframes ?? flat)].sort((a, b) => a[0] - b[0]);
    if (kfs.every(([, v]) => v === kfs[0][1])) {
      css += `${sel}{opacity:${clamp(kfs[0][1], 0, 1)}}`; // constant brightness: no animation needed
      return;
    }
    const T = Math.max(0.1, p.duration ?? 2);
    const frames = kfs.map(([t, v]) => `${clamp(t, 0, 100)}%{opacity:${clamp(v, 0, 1)}}`).join("");
    const timing = p.easing === "steps" ? "steps(1,end)" : "ease-in-out";
    let delay = "0s";
    switch (p.phase ?? "sync") {
      case "random":
        delay = `calc(var(--r) * ${-T}s)`;
        break;
      case "alternate":
        delay = `calc(var(--p) * ${-T / 2}s)`;
        break;
      case "color":
        delay = `calc(var(--ci) * ${-T / Math.max(1, nColors)}s)`;
        break;
      case "chase":
        delay = `calc((var(--n) - var(--k)) * ${-(Math.max(1, p.packets ?? 3) * T)}s / var(--n))`;
        break;
    }
    css += `@keyframes ${scope}-p${i}{${frames}}${sel}{animation:${scope}-p${i} ${T}s ${timing} infinite;animation-delay:${delay}}`;
  });
  return css;
}

/* ────────────────────────────────────────────────────────────────────────────
 * SVG layer (exported so it can be tested/rendered on its own)
 * ──────────────────────────────────────────────────────────────────────────── */
function renderStrands(strands: Strand[], layer: "backLayer" | "frontLayer", shadow = false) {
  return (
    <>
      {shadow &&
        strands.map((st, j) => (
          <path
            key={`s${j}`}
            d={st[layer].back + st[layer].front}
            fill="none"
            stroke="rgba(0,0,0,.28)"
            strokeWidth={STRAND_W + 1.2}
            strokeLinecap="round"
          />
        ))}
      {strands.map((st, j) => (
        <path key={`b${j}`} d={st[layer].back} fill="none" stroke={shade(st.color, 0.65)} strokeWidth={STRAND_W} strokeLinecap="round" />
      ))}
      {strands.map((st, j) => (
        <path key={`f${j}`} d={st[layer].front} fill="none" stroke={st.color} strokeWidth={STRAND_W} strokeLinecap="round" />
      ))}
    </>
  );
}

const GOLD = { gold: "#d9b44a", goldEdge: "#a07f2d" };

/** The hanging controller: pigtail → green box with a push button → plug cable → two-prong plug. */
export function Controller({ hang, led }: { hang: Hang; led: string }) {
  const { pigtail, pigtailD, box, plugCableD, plugX, dims } = hang;
  const CB = { ...GOLD, ...hang.colors };
  const { cs, bs, ps, plugLen } = dims;
  const hw = CB_W / 2;
  const boxH = CB_H * cs;
  return (
    <g>
      {pigtail ? (
        <>
          {pigtail.map((st, j) => (
            <path key={`pb${j}`} d={st.back} fill="none" stroke={shade(st.color, 0.65)} strokeWidth={1.3} strokeLinecap="round" />
          ))}
          {pigtail.map((st, j) => (
            <path key={`pf${j}`} d={st.front} fill="none" stroke={st.color} strokeWidth={1.3} strokeLinecap="round" />
          ))}
        </>
      ) : (
        <path d={pigtailD} fill="none" stroke={CB.wire} strokeWidth={2.2} strokeLinecap="round" />
      )}

      <g transform={`translate(${box.x.toFixed(2)} ${box.y.toFixed(2)}) rotate(${box.tilt.toFixed(1)})`}>
        {/* cable down to the plug */}
        <path d={plugCableD} fill="none" stroke={CB.cable} strokeWidth={2.6} strokeLinecap="round" />

        {/* plug: prongs first so they emerge from under the body */}
        <g transform={`translate(${plugX.toFixed(2)} ${(boxH + plugLen).toFixed(2)}) scale(${ps})`}>
          <rect x={-4.5} y={13} width={2.2} height={10} rx={0.5} fill={CB.gold} stroke={CB.goldEdge} strokeWidth={0.5} />
          <rect x={2.3} y={13} width={2.2} height={10} rx={0.5} fill={CB.gold} stroke={CB.goldEdge} strokeWidth={0.5} />
          <path d="M-3 -1L3 -1L6 5L-6 5Z" fill={CB.dark} />
          <rect x={-6.5} y={4} width={13} height={11} rx={2.2} fill={CB.body} stroke={CB.edge} strokeWidth={0.8} />
          <path d="M-4 9H4" stroke="rgba(255,255,255,.14)" strokeWidth={0.8} strokeLinecap="round" />
        </g>

        {/* the box, drawn at its base size and scaled as one piece */}
        <g transform={`scale(${cs})`}>
          {/* strain reliefs where the cables enter and leave the box */}
          <path d="M-3 -3L3 -3L4.2 1.5L-4.2 1.5Z" fill={CB.dark} />
          <path d="M-2.2 -2.2H2.2M-2.6 -0.7H2.6" stroke="rgba(255,255,255,.14)" strokeWidth={0.6} />
          <path d={`M-4.2 ${CB_H - 1.5}L4.2 ${CB_H - 1.5}L3 ${CB_H + 3}L-3 ${CB_H + 3}Z`} fill={CB.dark} />

          {/* body */}
          <rect x={-hw} y={0} width={CB_W} height={CB_H} rx={4} fill={CB.body} stroke={CB.edge} strokeWidth={1} />
          <rect x={-hw + 2} y={2} width={CB_W - 4} height={CB_H - 4} rx={2.6} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth={0.8} />

          {/* LED shows the current pattern's color */}
          <circle cx={0} cy={8} r={3.6} fill={led} opacity={0.28} />
          <circle cx={0} cy={8} r={1.6} fill={led} />

          {/* push button */}
          <g transform={`translate(0 ${BTN_Y}) scale(${bs})`}>
            <circle cx={0} cy={0} r={6.6} fill={CB.dark} stroke={CB.edge} strokeWidth={0.8} />
            <circle cx={0} cy={0} r={5} fill="#0c0c0c" />
            <ellipse cx={-1.7} cy={-1.9} rx={1.8} ry={1} fill="#fff" opacity={0.22} />
          </g>

          {/* vents */}
          <rect x={-5} y={28.2} width={10} height={1.2} rx={0.6} fill="rgba(0,0,0,.35)" />
          <rect x={-5} y={30.6} width={10} height={1.2} rx={0.6} fill="rgba(0,0,0,.35)" />
        </g>
      </g>
    </g>
  );
}

export function LightsSvg<I extends BaseItem>({
  lights,
  width,
  height,
  className = "",
  led = "#22c55e",
  uid = "cl",
  Item,
}: {
  lights: Lights<I>;
  width: number;
  height: number;
  className?: string;
  led?: string;
  /** Unique per component instance: use it to make SVG ids (clip paths…) that can't collide. */
  uid?: string;
  /** the theme's light component */
  Item: (p: { item: I; uid: string }) => ReactElement;
}) {
  const { rect, front, back, bulbsBack, bulbsFront, strands, total } = lights;
  const svgStyle = { "--n": total } as CSSProperties;

  return (
    <svg
      className={`pointer-events-none absolute inset-0 overflow-visible ${className}`}
      width={width}
      height={height}
      style={svgStyle}
      aria-hidden="true"
    >
      {/* Draw order is the whole trick: behind → border → in front. */}
      {strands ? (
        <g opacity={0.85}>{renderStrands(strands, "backLayer")}</g>
      ) : (
        <path d={back} fill="none" stroke={lights.wire} strokeWidth={WIRE_W} strokeLinecap="round" opacity={0.85} />
      )}
      {bulbsBack.map((b) => (
        <Item key={b.k} item={b} uid={uid} />
      ))}

      <rect
        x={rect.x}
        y={rect.y}
        width={rect.w}
        height={rect.h}
        rx={rect.r}
        ry={rect.r}
        fill="none"
        stroke={lights.border.color}
        strokeWidth={lights.border.width}
      />

      {/* soft dark shadow under the front cable so it reads as "over" the border */}
      {strands ? (
        renderStrands(strands, "frontLayer", true)
      ) : (
        <>
          <path d={front} fill="none" stroke="rgba(0,0,0,.45)" strokeWidth={WIRE_W + 2} strokeLinecap="butt" />
          <path d={front} fill="none" stroke={lights.wire} strokeWidth={WIRE_W} strokeLinecap="round" />
        </>
      )}
      {bulbsFront.map((b) => (
        <Item key={b.k} item={b} uid={uid} />
      ))}

      {lights.hang.show && <Controller hang={lights.hang} led={led} />}
    </svg>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * Component
 * ──────────────────────────────────────────────────────────────────────────── */
export type BorderProps<O> = {
  children?: ReactNode;
  /** Corner radius of the border centerline, in px. Keep ≥ ~24 so the lights don't crowd the corners. */
  radius?: number;
  /** Tailwind text color utility. Only used when `options.borderColor` is "currentColor". */
  borderClassName?: string;
  /** Classes for the outer wrapper (sizing, margin, background…). */
  className?: string;
  /** Name of the pattern to start on. */
  initialPattern?: string;
  /** Control the active pattern yourself (by name). Pair with onPatternChange. */
  pattern?: string;
  /** Called with the new pattern's name when the controller button is pressed. */
  onPatternChange?: (name: string) => void;
  /** The patterns the controller button cycles through, in order. Defaults to the theme's own list. */
  patterns?: Pattern[];
  /** Padding (px) between the wrapper's edge and your content, on every side. Defaults to a fixed
   *  per-side value that clears the lights. */
  contentPadding?: number;
  /** Override any of the theme's default options. */
  options?: Partial<O>;
  /** A layer drawn behind your content and the lights, above the card background (e.g. <SnowOverlay placement="behind" />). */
  underlay?: ReactNode;
  /** A layer drawn over everything, content and lights included (e.g. <SnowOverlay />). Never blocks clicks if it sets pointer-events: none. */
  overlay?: ReactNode;
};

/** The whole component, parameterised by a theme. The themed files wrap this. */
export function LightsBorder<O extends BaseOptions, I extends BaseItem>({
  skin,
  children,
  underlay,
  overlay,
  radius = 28,
  borderClassName,
  className = "",
  initialPattern,
  pattern,
  onPatternChange,
  patterns,
  contentPadding,
  options,
}: BorderProps<O> & { skin: Skin<O, I> }) {
  const ref = useRef<HTMLDivElement>(null);
  const scope = "cl" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  const optKey = JSON.stringify(options ?? {});
  const opts = useMemo<O>(() => ({ ...skin.defaults, ...options }), [optKey, skin]); // eslint-disable-line react-hooks/exhaustive-deps
  const palette = skin.palette(opts);

  const patKey = JSON.stringify(patterns ?? null);
  const list = useMemo(() => (patterns && patterns.length ? patterns : skin.patterns), [patKey, skin]); // eslint-disable-line react-hooks/exhaustive-deps
  const idxOf = (name?: string) => Math.max(0, list.findIndex((p) => p.name === name));
  const [idxState, setIdxState] = useState(() => idxOf(initialPattern ?? skin.initialPattern));
  const idx = pattern !== undefined ? idxOf(pattern) : Math.min(idxState, list.length - 1);
  const current = list[idx];
  const css = useMemo(() => patternCss(list, scope, palette.length), [list, scope, palette.length]);

  const next = () => {
    const n = (idx + 1) % list.length;
    if (pattern === undefined) setIdxState(n);
    onPatternChange?.(list[n].name);
  };

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize((s) => (s && Math.abs(s.w - width) < 0.5 && Math.abs(s.h - height) < 0.5 ? s : { w: width, h: height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const lights = useMemo(() => (size ? buildLights(size.w, size.h, radius, opts, skin) : null), [size, radius, opts, skin]);
  const led = palette[idx % palette.length];
  const pad = contentPadding !== undefined ? `${contentPadding}px` : `${skin.pad.top}px ${skin.pad.right}px ${skin.pad.bottom}px ${skin.pad.left}px`;

  return (
    <div ref={ref} className={`cl ${scope} relative ${className}`} data-p={idx} style={{ isolation: "isolate" }}>
      <style>{BASE_CSS + (skin.css ?? "") + css}</style>
      {underlay}

      {size && lights && (
        <LightsSvg lights={lights} width={size.w} height={size.h} className={borderClassName ?? skin.defaultBorderClass} led={led} uid={scope} Item={skin.Item} />
      )}

      {/* Keep content clear of the border and the lights */}
      <div style={{ padding: pad }}>{children}</div>

      {overlay}

      {/* Invisible click target over the drawn push button */}
      {lights && lights.hang.show && (
        <button
          type="button"
          onClick={next}
          aria-label={`Light pattern: ${current.name}. Press to change.`}
          title={`Pattern: ${current.name}`}
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform hover:ring-2 hover:ring-white/40 active:scale-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          style={{ left: lights.hang.button.x, top: lights.hang.button.y, width: lights.hang.button.size, height: lights.hang.button.size }}
        />
      )}
    </div>
  );
}
