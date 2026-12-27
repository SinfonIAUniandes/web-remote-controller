"use client";

/* ────────────────────────────────────────────────────────────────────────────
 * Little ghost string lights around a border.
 * Needs ./string-lights-core.tsx next to it (shared with ChristmasBorder and HalloweenBorder).
 *
 * Like the pumpkins, the ghosts always hang straight down from a (very short) drop cord:
 *  - from the top side they dangle into the box, over your content;
 *  - from the bottom side they dangle below the frame (leave `hangSpace(options)` px under the element);
 *  - from the left/right sides they hang beside the wire.
 * They also bob gently on their cords (`bob`), which switches off for prefers-reduced-motion.
 * ──────────────────────────────────────────────────────────────────────────── */
import type { CSSProperties } from "react";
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

const DEFAULT_GHOST_COLORS = ["#ffe7b3", "#ffdca0", "#fff0c9"];

export const DEFAULT_PATTERNS: Pattern[] = [
  { name: "steady", keyframes: [[0, 1], [100, 1]] },
  { name: "glow", duration: 4.5, keyframes: [[0, 1], [50, 0.35], [100, 1]], easing: "smooth", phase: "sync" },
  { name: "flicker", duration: 2.4, keyframes: [[0, 1], [8, 0.78], [15, 0.97], [29, 0.6], [36, 0.93], [55, 0.7], [64, 1], [81, 0.65], [90, 0.92], [100, 1]], easing: "smooth", phase: "random" },
  { name: "float", duration: 3.6, keyframes: [[0, 0.22], [22, 1], [46, 0.22], [100, 0.22]], easing: "smooth", phase: "chase", packets: 1 },
  { name: "boo", duration: 4.2, keyframes: [[0, 0.22], [10, 0.22], [13, 1], [20, 0.3], [100, 0.22]], easing: "smooth", phase: "random" },
  { name: "twinkle", duration: 2.8, keyframes: [[0, 1], [40, 0.3], [55, 1], [75, 0.55], [100, 1]], easing: "smooth", phase: "random" },
];

export type GhostOptions = BaseOptions & {
  /** Ghost size. 1 ≈ 19 px wide. */
  ghostSize: number;
  /** Ghost glow colors (6-digit hex), repeated in order around the string. */
  ghostColors: string[];
  /** 0..1. Chance a ghost has a little "o" mouth. */
  mouthChance: number;
  /** 0..1. Chance a ghost has sleepy, closed eyes. */
  sleepyChance: number;
  /** "lace" = a subtle crocheted look, "none" = smooth fabric. */
  texture: "lace" | "none";
  /** Average length of the drop cord between the wire and the ghost, in px. */
  dropLength: number;
  /** 0..~0.9. How much the drop cords vary in length. */
  dropJitter: number;
  /** Max random tilt of each hanging ghost at rest, in degrees. */
  sway: number;
  /** Idle bob: how far each ghost swings on its cord, in degrees. 0 = no motion. */
  bob: number;
};

export const DEFAULT_OPTIONS: GhostOptions = {
  waveLength: 20,
  waveJitter: 0.35,
  amp: 5.5,
  ampJitter: 0.3,
  bulbSpacing: 54,
  bulbJitter: 0.5,
  seed: 5,
  braided: true,
  braidStrands: 3,
  braidPitch: 10,
  braidColors: ["#e5e7eb", "#94a3b8", "#cbd5e1"],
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
  controllerColor: "#a1a1aa",
  wireColor: "#cbd5e1",
  ghostSize: 1,
  ghostColors: DEFAULT_GHOST_COLORS,
  mouthChance: 0.2,
  sleepyChance: 0.12,
  texture: "lace",
  dropLength: 5,
  dropJitter: 0.5,
  sway: 5,
  bob: 3,
  borderColor: "#a5b4fc",
  borderWidth: 4,
};

export type Ghost = BaseItem & {
  x: number; // where the drop cord leaves the wire
  y: number;
  sx: number; // where the ghost hangs from (end of the cord)
  sy: number;
  angle: number; // resting tilt, in degrees
  cord: string; // path of the drop cord
  cordColor: string;
  body: string; // path of the ghost's silhouette
  dots: string; // lace holes (empty when texture is "none")
  sleepy: boolean;
  mouth: boolean;
  size: number;
  height: number; // body height in px at size 1, for layout
  halfW: number;
  bobDeg: number;
  bobSec: number; // one full there-and-back, in seconds
};
export type Lights = CoreLights<Ghost>;

const BASE = 1.2; // the drawing below is made at 19 px wide; this is the size of a ghost at ghostSize 1
const GH_W = 19 * BASE; // body width at size 1
const GH_H = 26 * BASE; // socket → bottom of the hem at size 1
// Fixed (sized for the default options) so the box size never depends on the light options.
const maxAmpDefault = Math.max(DEFAULT_OPTIONS.borderWidth / 2 + 1.5, DEFAULT_OPTIONS.amp * (1 + 1.5 * DEFAULT_OPTIONS.ampJitter));
const LATERAL = GH_W * 0.5 + 2.5; // how far a ghost hangs to the side of a vertical stretch of wire
export const INSET = maxAmpDefault + LATERAL + GH_W / 2 + 2;
const DROP_MAX = DEFAULT_OPTIONS.dropLength * (1 + DEFAULT_OPTIONS.dropJitter);
const PAD_TOP = INSET + maxAmpDefault + DROP_MAX + GH_H + 8;
const PAD_SIDE = INSET + maxAmpDefault + LATERAL + GH_W / 2 + 8;
const PAD_BOTTOM = INSET + maxAmpDefault + 10;

/** The silhouette: rounded head, flared body, scalloped hem. `lean` shears it sideways toward the hem. */
function ghostPath(hw: number, H: number, n: number, lean: number, depth: number[]) {
  const P = (x: number, y: number) => `${(x + lean * (y / H)).toFixed(2)} ${y.toFixed(2)}`;
  const hemY = H - 2;
  let p = `M${P(0, 1.5)}C${P(4.4, 1.5)} ${P(6.2, 4.8)} ${P(6.8, 8.6)}C${P(7.4, 12.4)} ${P(hw, 15.5)} ${P(hw, H - 3)}`;
  for (let i = 0; i < n; i++) {
    const x0 = hw - (2 * hw * i) / n;
    const x1 = hw - (2 * hw * (i + 1)) / n;
    p += `Q${P((x0 + x1) / 2, hemY + depth[i])} ${P(x1, i === n - 1 ? H - 3 : hemY)}`;
  }
  p += `C${P(-hw, 15.5)} ${P(-7.4, 12.4)} ${P(-6.8, 8.6)}C${P(-6.2, 4.8)} ${P(-4.4, 1.5)} ${P(0, 1.5)}Z`;
  return p;
}

/** Little holes in a staggered grid, inside the silhouette and clear of the face. One path of dots. */
function lacePath(hw: number, H: number, lean: number) {
  const half = (y: number) => (y <= 8.6 ? 3.6 + (y - 1.5) * 0.45 : 6.8 + (hw - 6.8) * Math.min(1, (y - 8.6) / (H - 11.6)));
  let d = "";
  let row = 0;
  for (let y = 5.2; y < H - 3.4; y += 2.7, row++) {
    const w = half(y) - 1.6;
    const step = 2.9;
    const off = row % 2 ? step / 2 : 0;
    for (let x = -w + off; x <= w; x += step) {
      if (y > 6.2 && y < 11.4 && Math.abs(Math.abs(x) - 3) < 2.2) continue; // eyes
      if (y > 11.6 && y < 15 && Math.abs(x) < 2) continue; // mouth
      d += `M${(x + lean * (y / H)).toFixed(1)} ${y.toFixed(1)}h0.01`;
    }
  }
  return d;
}

function GhostShape({ item: g }: { item: Ghost }) {
  const c = g.color;
  const rim = shade(c, 0.78);
  const H = g.height / BASE; // body height in the units the drawing is made in
  const ink = "#0e0f16";
  const face = (
    <g fill={ink}>
      {g.sleepy ? (
        <>
          <path d="M-4.5 8.4Q-3 10.3 -1.5 8.4" fill="none" stroke={ink} strokeWidth={0.9} strokeLinecap="round" />
          <path d="M1.5 8.4Q3 10.3 4.5 8.4" fill="none" stroke={ink} strokeWidth={0.9} strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx={-3} cy={8.6} rx={1.3} ry={2.1} />
          <ellipse cx={3} cy={8.6} rx={1.3} ry={2.1} />
        </>
      )}
      {g.mouth && <ellipse cx={0} cy={13.2} rx={0.95} ry={1.35} />}
    </g>
  );
  return (
    <g>
      {/* drop cord */}
      <path d={g.cord} fill="none" stroke={g.cordColor} strokeWidth={1.2} strokeLinecap="round" />
      <g transform={`translate(${g.sx.toFixed(2)} ${g.sy.toFixed(2)}) rotate(${g.angle.toFixed(1)}) scale(${g.size * BASE})`}>
        <g
          className={g.bobDeg > 0 ? "cl-bob" : undefined}
          style={{ "--ba": `${g.bobDeg}deg`, "--bd": `${g.bobSec.toFixed(2)}s`, "--r": g.rand } as CSSProperties}
        >
          {/* unlit ghost: always visible, dim and bluish */}
          <path d={g.body} fill={shade(c, 0.34)} stroke={shade(c, 0.22)} strokeWidth={0.5} />
          {g.dots && <path d={g.dots} fill="none" stroke={shade(c, 0.16)} strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />}

          {/* lit layer: the pattern animates this one */}
          <g className="cl-bulb" style={{ "--c": c, "--r": g.rand, "--k": g.k, "--p": g.k % 2, "--ci": g.ci } as CSSProperties}>
            {[20, 17.4, 14.8, 12.2, 9.8].map((r) => (
              <circle key={r} cx={0} cy={15} r={r} className="cl-glass" opacity={0.035} />
            ))}
            <path d={g.body} fill={shade(c, 0.95)} stroke={rim} strokeWidth={0.5} />
            <ellipse cx={0} cy={H * 0.58} rx={8} ry={H * 0.34} fill="#fff" opacity={0.28} />
            <ellipse cx={0} cy={H * 0.64} rx={5.2} ry={H * 0.27} fill="#fff" opacity={0.5} />
            {g.dots && <path d={g.dots} fill="none" stroke={shade(c, 0.6)} strokeWidth={0.8} strokeLinecap="round" opacity={0.3} />}
          </g>

          {face}
          {/* the little loop the cord goes through */}
          <path d="M-1.4 2.2C-1.6 -1.4 1.6 -1.4 1.4 2.2" fill="none" stroke={g.cordColor} strokeWidth={0.9} strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}

const palette = (o: GhostOptions) => (o.ghostColors.length ? o.ghostColors : DEFAULT_GHOST_COLORS);

const CSS =
  ".cl-bob{animation:cl-bob var(--bd,4s) ease-in-out infinite alternate;animation-delay:calc(var(--r,0) * -9s);transform-origin:0 0}" +
  "@keyframes cl-bob{from{transform:rotate(calc(var(--ba,3deg) * -1))}to{transform:rotate(var(--ba,3deg))}}" +
  "@media (prefers-reduced-motion: reduce){.cl .cl-bob{animation:none}}";

export const ghostSkin: Skin<GhostOptions, Ghost> = {
  defaults: DEFAULT_OPTIONS,
  patterns: DEFAULT_PATTERNS,
  initialPattern: "glow",
  inset: INSET,
  pad: { top: PAD_TOP, right: PAD_SIDE, bottom: PAD_BOTTOM, left: PAD_SIDE },
  defaultBorderClass: "text-indigo-300",
  palette,
  css: CSS,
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
    const sleepRoll = rng();
    const mouthRoll = rng();
    const rand = rng();

    const size = Math.max(0.3, opts.ghostSize);
    const hw = (19 / 2) * (1.0 + 0.2 * shapeA);
    const H = 26 * (0.94 + 0.14 * shapeB);
    const lean = (shapeC - 0.5) * 3;
    const n = shapeD < 0.5 ? 4 : 3;
    const dr = mulberry32(Math.floor(shapeD * 1e9));
    const depth = [0, 1, 2, 3].map(() => 2.6 + dr() * 2);
    const side = (o >= 0 ? 1 : -1) * (flipRoll < 0.22 ? -1 : 1); // usually on the side the wire is on
    const len = Math.max(2, opts.dropLength * (1 + opts.dropJitter * (lenRoll * 2 - 1)));
    // On a vertical stretch of wire the ghost hangs to the side of it; on a horizontal one it hangs straight down.
    const lat = nx * side * (hw * BASE * size + 2.5) + (driftRoll - 0.5) * 3;
    const sx = x + lat;
    const sy = y + len;
    const S = Math.max(2, Math.min(4, Math.round(opts.braidStrands)));
    const cordColor = opts.braided ? opts.braidColors[k % S % opts.braidColors.length] ?? opts.wireColor : opts.wireColor;
    const cord = `M${x.toFixed(2)} ${y.toFixed(2)}C${(x + lat * 0.1).toFixed(2)} ${(y + len * 0.75).toFixed(2)} ${(sx - lat * 0.1).toFixed(2)} ${(sy - len * 0.5).toFixed(2)} ${sx.toFixed(2)} ${(sy - 0.4).toFixed(2)}`;
    const item: Ghost = {
      x, y, sx, sy, cord, cordColor, size,
      body: ghostPath(hw, H, n, lean, depth),
      dots: opts.texture === "lace" ? lacePath(hw, H, lean) : "",
      sleepy: sleepRoll < opts.sleepyChance,
      mouth: mouthRoll < opts.mouthChance,
      height: H * BASE,
      halfW: hw * BASE,
      angle: (swayRoll * 2 - 1) * opts.sway,
      bobDeg: Math.max(0, opts.bob) * (0.7 + 0.6 * shapeA),
      bobSec: 2.6 + 2.4 * shapeB,
      k, rand, color: palette[k % palette.length], ci: k % palette.length,
    };
    // direction from the wire toward the ghost (the braid fans out that way)
    return { item, dx: lat, dy: len };
  },
  hidden: (g, A, ext) => Math.abs(g.sx - A.x) < 14 + g.halfW * g.size && g.sy + g.height * g.size > A.y - 12 && g.sy < A.y + ext,
  reach: (o) => o.dropLength * (1 + o.dropJitter) + (GH_H + 6) * o.ghostSize,
  Item: GhostShape,
};

/** Space (px) to leave under the component: the ghosts and the controller dangle below the frame (they
 *  overflow on purpose, so the box size never changes). Depends on the size/drop/controller options. */
export const hangSpace = (o: GhostOptions = DEFAULT_OPTIONS) => hangSpaceFor(o, ghostSkin);
export const HANG_SPACE = hangSpace(DEFAULT_OPTIONS);

export type Props = BorderProps<GhostOptions>;

export default function GhostBorder(props: Props) {
  return <LightsBorder skin={ghostSkin} {...props} />;
}
