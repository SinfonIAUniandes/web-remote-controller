"use client";

/* ────────────────────────────────────────────────────────────────────────────
 * Plush heart string lights around a border (Valentine's).
 * Needs ./string-lights-core.tsx next to it (shared with the other themed borders).
 *
 * Every heart is a little stuffed fabric heart: gingham, polka dots, candy stripes, velvet, burlap
 * or plaid, sometimes with a running-stitch border. They hang straight down from a short drop cord,
 * by a loop at the cleft:
 *  - from the top side they dangle into the box, over your content;
 *  - from the bottom side they dangle below the frame (leave `hangSpace(options)` px under the element);
 *  - from the left/right sides they hang beside the wire.
 *
 * `backlit` (default true): each heart has an LED inside, glows through the fabric and plays the
 * light patterns. `backlit: false`: plain plush hearts, no glow, and no controller (nothing to control).
 * ──────────────────────────────────────────────────────────────────────────── */
import type { CSSProperties, ReactNode } from "react";
import {
  LightsBorder,
  hangSpaceFor,
  mulberry32,
  shade,
  type BaseItem,
  type BaseOptions,
  type BorderProps,
  type Lights as CoreLights,
  type Pattern,
  type Skin,
} from "../string-lights-core";

export type Texture = "gingham" | "polka" | "stripes" | "velvet" | "burlap" | "plaid";
export const ALL_TEXTURES: Texture[] = ["gingham", "polka", "stripes", "velvet", "burlap", "plaid"];

const DEFAULT_HEART_COLORS = ["#e11d48", "#fb7185", "#f472b6", "#be123c", "#fda4af", "#f43f5e"];

export const DEFAULT_PATTERNS: Pattern[] = [
  { name: "steady", keyframes: [[0, 1], [100, 1]] },
  { name: "heartbeat", duration: 1.6, keyframes: [[0, 0.35], [10, 1], [18, 0.5], [28, 1], [44, 0.35], [100, 0.35]], easing: "smooth", phase: "sync" },
  { name: "glow", duration: 4.5, keyframes: [[0, 1], [50, 0.3], [100, 1]], easing: "smooth", phase: "sync" },
  { name: "flutter", duration: 2.6, keyframes: [[0, 1], [35, 0.3], [55, 1], [78, 0.5], [100, 1]], easing: "smooth", phase: "random" },
  { name: "sweetheart", duration: 3.4, keyframes: [[0, 0.25], [20, 1], [44, 0.25], [100, 0.25]], easing: "smooth", phase: "chase", packets: 2 },
  { name: "kiss", duration: 2.4, keyframes: [[0, 1], [45, 1], [50, 0.2], [95, 0.2], [100, 1]], easing: "smooth", phase: "alternate" },
  { name: "rainbow", duration: 3.6, keyframes: [[0, 1], [22, 1], [28, 0.2], [100, 0.2]], easing: "smooth", phase: "color" },
];

export type ValentineOptions = BaseOptions & {
  /** true: an LED inside every heart (glow + patterns + controller). false: plain plush hearts. */
  backlit: boolean;
  /** Heart size. 1 ≈ 31 px wide. */
  heartSize: number;
  /** Heart colors (6-digit hex), repeated in order around the string. */
  heartColors: string[];
  /** Which fabrics may appear. Each heart picks one of these at random. */
  textures: Texture[];
  /** 0..1. Chance that a heart has a running-stitch border (burlap always does). */
  stitchChance: number;
  /** Average length of the drop cord between the wire and the heart, in px. */
  dropLength: number;
  /** 0..~0.9. How much the drop cords vary in length. */
  dropJitter: number;
  /** 0..1. Chance that a heart on the left or right side hangs right on the border (covering it)
   *  instead of beside it. 0 = always beside it. Top and bottom hearts are not affected. */
  sideHug: number;
  /** Max random tilt of each hanging heart at rest, in degrees. */
  sway: number;
  /** Idle bob: how far each heart swings on its cord, in degrees. 0 = no motion. */
  bob: number;
};

export const DEFAULT_OPTIONS: ValentineOptions = {
  waveLength: 20,
  waveJitter: 0.35,
  amp: 5.5,
  ampJitter: 0.3,
  bulbSpacing: 50,
  bulbJitter: 0.5,
  seed: 14,
  braided: true,
  braidStrands: 3,
  braidPitch: 10,
  braidColors: ["#f9a8b8", "#e11d48", "#fecdd3"],
  braidLoose: 0.3,
  braidBulbChance: 0.75,
  braidBulbSpread: 1.6,
  controllerPosition: "top",
  controllerOffset: 0.75,
  pigtailLength: 12,
  plugCableLength: 20,
  controllerScale: 1,
  buttonScale: 1,
  plugScale: 1,
  controllerColor: "#9f1239",
  wireColor: "#f9a8b8",
  backlit: true,
  heartSize: 1,
  heartColors: DEFAULT_HEART_COLORS,
  textures: ALL_TEXTURES,
  stitchChance: 0.4,
  dropLength: 6,
  dropJitter: 0.5,
  sideHug: 0.72,
  sway: 6,
  bob: 3,
  borderColor: "#fb7185",
  borderWidth: 4,
};

export type Heart = BaseItem & {
  x: number; // where the drop cord leaves the wire
  y: number;
  sx: number; // where the heart hangs from (the cleft, end of the cord)
  sy: number;
  angle: number; // resting tilt, in degrees
  cord: string; // path of the drop cord
  cordColor: string;
  body: string; // silhouette path (local coords, origin at the cleft)
  seam: string; // faint seam from cleft to tip
  texture: Texture;
  stitch: boolean;
  speckles: string; // velvet fuzz: tiny dots
  gx: number; // grid offsets so no two hearts have the same pattern phase
  gy: number;
  size: number;
  height: number; // body height in px at size 1, for layout
  halfW: number;
  tipY: number; // heart-local y of the tip
  bobDeg: number;
  bobSec: number;
  backlit: boolean;
};
export type Lights = CoreLights<Heart>;

const BASE = 1.4; // the drawing below is made 22 wide; this is the size of a heart at heartSize 1
const HE_W = 24 * BASE;
const HE_H = 22 * BASE;
// Fixed (sized for the default options) so the box size never depends on the light options.
const maxAmpDefault = Math.max(DEFAULT_OPTIONS.borderWidth / 2 + 1.5, DEFAULT_OPTIONS.amp * (1 + 1.5 * DEFAULT_OPTIONS.ampJitter));
const LATERAL = HE_W * 0.5 + 2.5;
export const INSET = maxAmpDefault + LATERAL + HE_W / 2 + 2;
const DROP_MAX = DEFAULT_OPTIONS.dropLength * (1 + DEFAULT_OPTIONS.dropJitter);
const PAD_TOP = INSET + maxAmpDefault + DROP_MAX + HE_H + 8;
const PAD_SIDE = INSET + maxAmpDefault + LATERAL + HE_W / 2 + 8;
const PAD_BOTTOM = INSET + maxAmpDefault + 10;

const f1 = (n: number) => n.toFixed(2);

/** Heart silhouette. Origin = the cleft; lobes rise a little above it, the tip is at (tipX, H). */
function heartPath(hwR: number, hwL: number, H: number, tipX: number, lean: number, top: number) {
  const P = (x: number, y: number) => `${f1(x + lean * (y / H))} ${f1(y)}`;
  const t = -top;
  return (
    `M${P(0, 0)}` +
    `C${P(hwR * 0.1, t * 0.85)} ${P(hwR * 0.3, t)} ${P(hwR * 0.52, t)}` +
    `C${P(hwR * 0.82, t)} ${P(hwR, t * 0.3)} ${P(hwR, hwR * 0.45)}` +
    `C${P(hwR, H * 0.58)} ${P(hwR * 0.42, H * 0.8)} ${P(tipX, H)}` +
    `C${P(-hwL * 0.42, H * 0.8)} ${P(-hwL, H * 0.58)} ${P(-hwL, hwL * 0.45)}` +
    `C${P(-hwL, t * 0.3)} ${P(-hwL * 0.82, t)} ${P(-hwL * 0.52, t)}` +
    `C${P(-hwL * 0.3, t)} ${P(-hwL * 0.1, t * 0.85)} ${P(0, 0)}Z`
  );
}

const range = (from: number, to: number, step: number) => {
  const a: number[] = [];
  for (let v = from; v <= to; v += step) a.push(v);
  return a;
};
const hLines = (ys: number[]) => ys.map((y) => `M-20 ${f1(y)}H20`).join("");
const vLines = (xs: number[]) => xs.map((x) => `M${f1(x)} -8V30`).join("");

const LIGHT = "#fff1f2";

/** The fabric of one heart (without light): base color + weave/print, clipped to the silhouette. */
function Fabric({ g, clip, children }: { g: Heart; clip: string; children?: ReactNode }) {
  const c = g.color;
  let base = c;
  let print: ReactNode = null;
  switch (g.texture) {
    case "gingham": {
      base = LIGHT;
      const P = 4.6;
      const xs = range(-14 + g.gx * P, 14, P);
      const ys = range(-6 + g.gy * P, 26, P);
      print = (
        <g stroke={c} strokeWidth={2.3} opacity={0.62}>
          <path d={hLines(ys)} />
          <path d={vLines(xs)} />
        </g>
      );
      break;
    }
    case "polka": {
      base = c;
      let d = "";
      const P = 4.6;
      range(-8, 28, P * 0.87).forEach((y, r) => {
        range(-16 + (r % 2 ? P / 2 : 0) + g.gx * P, 16, P).forEach((x) => (d += `M${f1(x)} ${f1(y + g.gy)}h0.01`));
      });
      print = <path d={d} stroke="#fff7f7" strokeWidth={2.3} strokeLinecap="round" opacity={0.92} />;
      break;
    }
    case "stripes": {
      base = LIGHT;
      const P = 5.4;
      const ys = range(-30 + g.gy * P, 36, P);
      print = (
        <g transform="rotate(-38)">
          <path d={hLines(ys)} stroke={c} strokeWidth={2.5} opacity={0.9} />
        </g>
      );
      break;
    }
    case "velvet": {
      base = shade(c, 0.8);
      print = (
        <>
          <ellipse cx={-3} cy={4} rx={9} ry={5} fill="#fff" opacity={0.2} transform="rotate(-35 -3 4)" />
          <ellipse cx={4} cy={13} rx={7} ry={3} fill="#000" opacity={0.18} transform="rotate(-35 4 13)" />
          <path d={g.speckles} stroke="#fff" strokeWidth={0.55} strokeLinecap="round" opacity={0.2} />
          <path d={g.speckles} stroke="#000" strokeWidth={0.55} strokeLinecap="round" opacity={0.16} transform="translate(0.7 0.9)" />
        </>
      );
      break;
    }
    case "burlap": {
      base = "#d6b58a";
      print = (
        <>
          <path d={hLines(range(-8 + g.gy, 30, 1.45))} stroke="#8b6a3d" strokeWidth={0.42} opacity={0.5} />
          <path d={vLines(range(-16 + g.gx, 16, 1.6))} stroke="#8b6a3d" strokeWidth={0.38} opacity={0.42} />
          <path d={hLines(range(-7.3 + g.gy, 30, 2.9))} stroke="#f1dcb8" strokeWidth={0.4} opacity={0.5} />
        </>
      );
      break;
    }
    case "plaid": {
      base = shade(c, 0.82);
      const P = 9.5;
      const ys = range(-4 + g.gy * P, 26, P);
      const xs = range(-14 + g.gx * P, 14, P);
      print = (
        <>
          <g stroke="#14060c" strokeWidth={3.4} opacity={0.3}>
            <path d={hLines(ys)} />
            <path d={vLines(xs)} />
          </g>
          <g stroke="#fff" strokeWidth={0.55} opacity={0.7}>
            <path d={hLines(ys.map((y) => y + 3.4))} />
            <path d={vLines(xs.map((x) => x + 3.4))} />
          </g>
          <g stroke={shade(c, 1.3)} strokeWidth={0.5} opacity={0.55}>
            <path d={hLines(ys.map((y) => y - 3))} />
            <path d={vLines(xs.map((x) => x - 3))} />
          </g>
        </>
      );
      break;
    }
  }
  const stitchColor = g.texture === "burlap" ? c : g.texture === "gingham" || g.texture === "stripes" ? shade(c, 0.82) : "#fff";
  const k = 0.8;
  const cy = g.tipY * 0.42;
  return (
    <g>
      <g clipPath={`url(#${clip})`}>
        <rect x={-20} y={-8} width={40} height={40} fill={base} />
        {print}
        {/* puffiness: darker toward the edge, a soft highlight on each lobe, a faint seam */}
        <path d={g.body} fill="none" stroke="#14060c" strokeWidth={4.2} opacity={0.2} />
        <path d={g.seam} fill="none" stroke="#14060c" strokeWidth={0.6} opacity={0.2} strokeLinecap="round" />
        <ellipse cx={-g.halfW / BASE * 0.5} cy={1.4} rx={3.6} ry={2.1} fill="#fff" opacity={0.2} transform={`rotate(-24 ${f1(-g.halfW / BASE * 0.5)} 1.4)`} />
        <ellipse cx={g.halfW / BASE * 0.5} cy={1.4} rx={2.6} ry={1.6} fill="#fff" opacity={0.14} transform={`rotate(24 ${f1(g.halfW / BASE * 0.5)} 1.4)`} />
        {g.stitch && (
          <path
            d={g.body}
            fill="none"
            stroke={stitchColor}
            strokeWidth={0.75}
            strokeDasharray="1.7 1.3"
            strokeLinecap="round"
            opacity={0.9}
            transform={`translate(${f1(g.tipY * 0 + 0)} ${f1(cy * (1 - k))}) scale(${k})`}
          />
        )}
      </g>
      {children}
    </g>
  );
}

function HeartShape({ item: g, uid }: { item: Heart; uid: string }) {
  const c = g.color;
  const clip = `${uid}-h${g.k}`;
  const lit = g.backlit;
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <path d={g.body} />
        </clipPath>
      </defs>
      {/* drop cord */}
      <path d={g.cord} fill="none" stroke={g.cordColor} strokeWidth={1.2} strokeLinecap="round" />
      <g transform={`translate(${f1(g.sx)} ${f1(g.sy)}) rotate(${g.angle.toFixed(1)}) scale(${g.size * BASE})`}>
        <g
          className={g.bobDeg > 0 ? "cl-bob" : undefined}
          style={{ "--ba": `${g.bobDeg}deg`, "--bd": `${g.bobSec.toFixed(2)}s`, "--r": g.rand } as CSSProperties}
        >
          {/* a little soft shadow so the heart reads as stuffed */}
          <path d={g.body} fill="#000" opacity={0.2} transform="translate(0.5 1.1)" />

          {/* the heart with its light off: always visible. Without a backlight this is simply the heart. */}
          <Fabric g={g} clip={clip}>
            {lit && <path d={g.body} fill="#14060c" opacity={0.52} />}
          </Fabric>

          {/* lit layer: the pattern animates this one */}
          {lit && (
            <g className="cl-bulb" style={{ "--c": c, "--r": g.rand, "--k": g.k, "--p": g.k % 2, "--ci": g.ci } as CSSProperties}>
              {[19, 16.4, 13.8, 11.4, 9].map((r) => (
                <circle key={r} cx={0} cy={g.tipY * 0.42} r={r} className="cl-glass" opacity={0.035} />
              ))}
              <Fabric g={g} clip={clip}>
                <g clipPath={`url(#${clip})`}>
                  <path d={g.body} fill={shade(c, 1.25)} opacity={0.3} />
                  <ellipse cx={0} cy={g.tipY * 0.42} rx={g.halfW / BASE * 0.78} ry={g.tipY * 0.34} fill="#fff" opacity={0.1} />
                  <ellipse cx={0} cy={g.tipY * 0.44} rx={g.halfW / BASE * 0.46} ry={g.tipY * 0.22} fill="#fff" opacity={0.16} />
                </g>
              </Fabric>
            </g>
          )}

          {/* the little loop the cord goes through */}
          <path d="M-1.4 0.8C-1.6 -2.8 1.6 -2.8 1.4 0.8" fill="none" stroke={g.cordColor} strokeWidth={0.9} strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}

const palette = (o: ValentineOptions) => (o.heartColors.length ? o.heartColors : DEFAULT_HEART_COLORS);

const CSS =
  ".cl-bob{animation:cl-bob var(--bd,4s) ease-in-out infinite alternate;animation-delay:calc(var(--r,0) * -9s);transform-origin:0 0}" +
  "@keyframes cl-bob{from{transform:rotate(calc(var(--ba,3deg) * -1))}to{transform:rotate(var(--ba,3deg))}}" +
  "@media (prefers-reduced-motion: reduce){.cl .cl-bob{animation:none}}";

export const valentineSkin: Skin<ValentineOptions, Heart> = {
  defaults: DEFAULT_OPTIONS,
  patterns: DEFAULT_PATTERNS,
  initialPattern: "heartbeat",
  inset: INSET,
  pad: { top: PAD_TOP, right: PAD_SIDE, bottom: PAD_BOTTOM, left: PAD_SIDE },
  defaultBorderClass: "text-rose-400",
  palette,
  css: CSS,
  controller: (o) => o.backlit,
  place({ k, x, y, nx, o, rng, opts, palette }) {
    // Always draw the same values in the same order, so tweaking one option never reshuffles the rest.
    const flipRoll = rng();
    const lenRoll = rng();
    const swayRoll = rng();
    const driftRoll = rng();
    const shapeA = rng();
    const shapeB = rng();
    const shapeC = rng();
    const shapeD = rng();
    const shapeE = rng();
    const texRoll = rng();
    const stitchRoll = rng();
    const gxRoll = rng();
    const gyRoll = rng();
    const rand = rng();
    const hugRoll = rng(); // drawn last, so adding it never reshuffles the rest

    const size = Math.max(0.3, opts.heartSize);
    const hwR = 11 * (0.9 + 0.22 * shapeA);
    const hwL = hwR * (0.94 + 0.12 * shapeC);
    const H = 19 * (0.92 + 0.16 * shapeB);
    const tipX = (shapeD - 0.5) * 1.6;
    const lean = (shapeE - 0.5) * 2.4;
    const top = 2.4 + shapeC * 0.8;
    const textures = opts.textures.length ? opts.textures : ALL_TEXTURES;
    const texture = textures[Math.min(textures.length - 1, Math.floor(texRoll * textures.length))];
    const sr = mulberry32(Math.floor(shapeE * 1e9) + k);
    let speckles = "";
    if (texture === "velvet") {
      for (let i = 0; i < 70; i++) speckles += `M${f1(-14 + sr() * 28)} ${f1(-4 + sr() * 26)}l${f1((sr() - 0.5) * 1.4)} ${f1((sr() - 0.5) * 1.4)}`;
    }
    const side = (o >= 0 ? 1 : -1) * (flipRoll < 0.22 ? -1 : 1);
    const len = Math.max(2, opts.dropLength * (1 + opts.dropJitter * (lenRoll * 2 - 1)));
    // On a vertical stretch a heart normally hangs beside the wire; a "hugging" one hangs right on it.
    const hug = hugRoll < opts.sideHug ? 0.1 : 1;
    const lat = nx * side * ((hwR + hwL) * 0.5 * BASE * size + 2.5) * hug + (driftRoll - 0.5) * 3;
    const sx = x + lat;
    const sy = y + len;
    const S = Math.max(2, Math.min(4, Math.round(opts.braidStrands)));
    const cordColor = opts.braided ? opts.braidColors[k % S % opts.braidColors.length] ?? opts.wireColor : opts.wireColor;
    const cord = `M${f1(x)} ${f1(y)}C${f1(x + lat * 0.1)} ${f1(y + len * 0.75)} ${f1(sx - lat * 0.1)} ${f1(sy - len * 0.5)} ${f1(sx)} ${f1(sy - 0.4)}`;
    const item: Heart = {
      x, y, sx, sy, cord, cordColor, size, texture,
      body: heartPath(hwR, hwL, H, tipX, lean, top),
      seam: `M0 0Q${f1(0.8 + lean * 0.2)} ${f1(H * 0.5)} ${f1(tipX + lean)} ${f1(H * 0.96)}`,
      stitch: texture === "burlap" || stitchRoll < opts.stitchChance,
      speckles,
      gx: gxRoll,
      gy: gyRoll,
      height: (H + top) * BASE,
      halfW: Math.max(hwR, hwL) * BASE,
      tipY: H,
      angle: (swayRoll * 2 - 1) * opts.sway,
      bobDeg: Math.max(0, opts.bob) * (0.7 + 0.6 * shapeA),
      bobSec: 2.6 + 2.4 * shapeB,
      backlit: opts.backlit,
      k, rand, color: palette[k % palette.length], ci: k % palette.length,
    };
    return { item, dx: lat, dy: len };
  },
  hidden: (g, A, ext) => Math.abs(g.sx - A.x) < 14 + g.halfW * g.size && g.sy + g.height * g.size > A.y - 12 && g.sy < A.y + ext,
  reach: (o) => o.dropLength * (1 + o.dropJitter) + (HE_H + 6) * o.heartSize,
  Item: HeartShape,
};

/** Space (px) to leave under the component: the hearts and the controller dangle below the frame (they
 *  overflow on purpose, so the box size never changes). Depends on the size/drop/controller options. */
export const hangSpace = (o: ValentineOptions = DEFAULT_OPTIONS) => hangSpaceFor(o, valentineSkin);
export const HANG_SPACE = hangSpace(DEFAULT_OPTIONS);

export type Props = BorderProps<ValentineOptions>;

export default function ValentineBorder(props: Props) {
  return <LightsBorder skin={valentineSkin} {...props} />;
}
