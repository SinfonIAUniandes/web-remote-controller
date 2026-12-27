"use client";

/* ────────────────────────────────────────────────────────────────────────────
 * Halloween pumpkin string lights around a border.
 * Needs ./string-lights-core.tsx next to it (shared with ChristmasBorder).
 *
 * Pumpkins always hang straight down (gravity), each from a short drop cord off the wire:
 *  - from the top side they dangle into the box, over your content;
 *  - from the bottom side they dangle below the frame (leave `hangSpace(options)` px under the element);
 *  - from the left/right sides they hang beside the wire.
 * ──────────────────────────────────────────────────────────────────────────── */
import type { CSSProperties } from "react";
import {
  LightsBorder,
  hangSpaceFor,
  shade,
  type BaseItem,
  type BaseOptions,
  type BorderProps,
  type Lights as CoreLights,
  type Pattern,
  type Skin,
} from "../string-lights-core";

export type { Pattern, Hang, Strand, PigStrand } from "../string-lights-core";

export type Face = "classic" | "happy" | "scared" | "grin";
const ALL_FACES: Face[] = ["classic", "happy", "scared", "grin"];

const DEFAULT_PUMPKIN_COLORS = ["#ff7a1a", "#ff9a2e", "#ff6a00", "#ff8a1f", "#a855f7"];

export const DEFAULT_PATTERNS: Pattern[] = [
  { name: "steady", keyframes: [[0, 1], [100, 1]] },
  { name: "flicker", duration: 2.2, keyframes: [[0, 1], [7, 0.72], [13, 0.96], [26, 0.55], [32, 0.92], [51, 0.66], [60, 1], [77, 0.6], [86, 0.9], [100, 1]], easing: "smooth", phase: "random" },
  { name: "breathe", duration: 4, keyframes: [[0, 1], [50, 0.22], [100, 1]], easing: "smooth", phase: "sync" },
  { name: "heartbeat", duration: 1.7, keyframes: [[0, 0.25], [9, 1], [20, 0.35], [29, 1], [48, 0.25], [100, 0.25]], easing: "smooth", phase: "sync" },
  { name: "creep", duration: 2.6, keyframes: [[0, 1], [30, 0.15], [100, 0.15]], easing: "steps", phase: "chase", packets: 2 },
  { name: "witching", duration: 1.8, keyframes: [[0, 1], [50, 0.12], [100, 1]], easing: "steps", phase: "alternate" },
  { name: "lightning", duration: 5, keyframes: [[0, 0.18], [8, 0.18], [9, 1], [11, 0.3], [13, 1], [17, 0.18], [100, 0.18]], easing: "steps", phase: "sync" },
];

export type HalloweenOptions = BaseOptions & {
  /** Pumpkin size. 1 ≈ 20 px wide. */
  pumpkinSize: number;
  /** Pumpkin colors (6-digit hex), repeated in order around the string. */
  pumpkinColors: string[];
  /** 0..1. Chance a pumpkin has a carved face (otherwise it's plain). */
  faceChance: number;
  /** Which carved faces may appear. */
  faces: Face[];
  /** 0..1. Chance a pumpkin has a leaf and a curly vine. */
  leafChance: number;
  /** Average length of the drop cord between the wire and the pumpkin, in px. */
  dropLength: number;
  /** 0..~0.9. How much the drop cords vary in length. */
  dropJitter: number;
  /** Max random tilt of each hanging pumpkin, in degrees. */
  sway: number;
};

export const DEFAULT_OPTIONS: HalloweenOptions = {
  waveLength: 20,
  waveJitter: 0.35,
  amp: 5.5,
  ampJitter: 0.3,
  bulbSpacing: 44,
  bulbJitter: 0.55,
  seed: 11,
  braided: true,
  braidStrands: 3,
  braidPitch: 10,
  braidColors: ["#4a4a55", "#c2410c", "#6d28d9"],
  braidLoose: 0.4,
  braidBulbChance: 0.75,
  braidBulbSpread: 1.7,
  controllerPosition: "top",
  controllerOffset: 0.75,
  pigtailLength: 12,
  plugCableLength: 20,
  controllerScale: 1,
  buttonScale: 1,
  plugScale: 1,
  controllerColor: "#2e2e38",
  wireColor: "#4a4a55",
  pumpkinSize: 1,
  pumpkinColors: DEFAULT_PUMPKIN_COLORS,
  faceChance: 0.7,
  faces: ALL_FACES,
  leafChance: 0.35,
  dropLength: 9,
  dropJitter: 0.5,
  sway: 10,
  borderColor: "#7c3aed",
  borderWidth: 4,
};

export type Pumpkin = BaseItem & {
  x: number; // where the drop cord leaves the wire
  y: number;
  sx: number; // where the pumpkin hangs from (end of the cord)
  sy: number;
  angle: number; // sway, in degrees
  cord: string; // path of the drop cord
  cordColor: string;
  face: Face | null;
  leaf: boolean;
  size: number;
};
export type Lights = CoreLights<Pumpkin>;

const PUMP_W = 20; // body width at size 1
const PUMP_H = 20; // socket → bottom of the body at size 1
// Fixed (sized for the default options) so the box size never depends on the light options.
const maxAmpDefault = Math.max(DEFAULT_OPTIONS.borderWidth / 2 + 1.5, DEFAULT_OPTIONS.amp * (1 + 1.5 * DEFAULT_OPTIONS.ampJitter));
const LATERAL = PUMP_W * 0.45 + 2; // how far a pumpkin hangs to the side of a vertical stretch of wire
export const INSET = maxAmpDefault + LATERAL + PUMP_W / 2 + 2;
const DROP_MAX = DEFAULT_OPTIONS.dropLength * (1 + DEFAULT_OPTIONS.dropJitter);
const PAD_TOP = INSET + maxAmpDefault + DROP_MAX + PUMP_H + 8;
const PAD_SIDE = INSET + maxAmpDefault + LATERAL + PUMP_W / 2 + 8;
const PAD_BOTTOM = INSET + maxAmpDefault + 10;

/* Carved faces, drawn around the middle of the pumpkin body. */
const ell = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const FACES: Record<Face, string[]> = {
  classic: [
    "M-5.4 -0.8L-1.7 -0.8L-3.6 -4.8Z",
    "M1.7 -0.8L5.4 -0.8L3.6 -4.8Z",
    "M0 0.5L-1.3 2.3L1.3 2.3Z",
    "M-5.8 3.4L-3.7 5.9L-1.9 4L0 6.2L1.9 4L3.7 5.9L5.8 3.4L4.6 7.6L-4.6 7.6Z",
  ],
  happy: [ell(-3.3, -2.6, 1.7, 2.1), ell(3.3, -2.6, 1.7, 2.1), "M-5.4 2.4Q0 9.8 5.4 2.4Q0 5.8 -5.4 2.4Z"],
  scared: [ell(-3.2, -2.6, 2, 2.3), ell(3.2, -2.6, 2, 2.3), ell(0, 4.6, 2.5, 3.2)],
  grin: [
    "M-5.2 -4.8H-1.8V-1.4H-5.2Z",
    "M1.8 -4.8H5.2V-1.4H1.8Z",
    "M-6 3H6V7.2H3.6V5.2H1.8V7.2H-1.8V5.2H-3.6V7.2H-6Z",
  ],
};

function PumpkinShape({ item: p }: { item: Pumpkin }) {
  const c = p.color;
  const lit = { outer: shade(c, 0.8), mid: shade(c, 0.92), core: c, rib: shade(c, 0.55) };
  const off = { outer: shade(c, 0.2), mid: shade(c, 0.26), core: shade(c, 0.32), rib: shade(c, 0.1) };
  const body = (f: typeof lit) => (
    <>
      <ellipse cx={-6.7} cy={11.7} rx={3.3} ry={6.6} fill={f.outer} stroke={f.rib} strokeWidth={0.5} />
      <ellipse cx={6.7} cy={11.7} rx={3.3} ry={6.6} fill={f.outer} stroke={f.rib} strokeWidth={0.5} />
      <ellipse cx={-3.8} cy={11.6} rx={4.4} ry={7.7} fill={f.mid} stroke={f.rib} strokeWidth={0.5} />
      <ellipse cx={3.8} cy={11.6} rx={4.4} ry={7.7} fill={f.mid} stroke={f.rib} strokeWidth={0.5} />
      <ellipse cx={0} cy={11.6} rx={4.3} ry={8.1} fill={f.core} stroke={f.rib} strokeWidth={0.5} />
    </>
  );
  const face = p.face ? FACES[p.face] : null;
  return (
    <g>
      {/* drop cord */}
      <path d={p.cord} fill="none" stroke={p.cordColor} strokeWidth={1.4} strokeLinecap="round" />
      <g transform={`translate(${p.sx.toFixed(2)} ${p.sy.toFixed(2)}) rotate(${p.angle.toFixed(1)}) scale(${p.size})`}>
        {/* unlit pumpkin: always visible, dark */}
        {body(off)}
        {face && (
          <g transform="translate(0 11.6)" fill="#0d0500">
            {face.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        )}
        {/* lit layer: the pattern animates this one */}
        <g
          className="cl-bulb"
          style={{ "--c": c, "--r": p.rand, "--k": p.k, "--p": p.k % 2, "--ci": p.ci } as CSSProperties}
        >
          <circle cx={0} cy={11.6} r={16} className="cl-glass" opacity={0.07} />
          <circle cx={0} cy={11.6} r={12.8} className="cl-glass" opacity={0.09} />
          <circle cx={0} cy={11.6} r={10.4} className="cl-glass" opacity={0.1} />
          {body(lit)}
          <ellipse cx={-3.6} cy={7.4} rx={1.5} ry={2.7} fill="#fff" opacity={0.2} transform="rotate(-18 -3.6 7.4)" />
          {face && (
            <g transform="translate(0 11.6)" fill="#fff0b3">
              {face.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
          )}
        </g>
        {/* stem (and leaf + vine) */}
        {p.leaf && (
          <>
            <path d="M-2 2.4C-6 -1 -10.5 1 -9.4 5.2C-5.8 5.8 -3 4.6 -2 2.4Z" fill="#4d7c0f" stroke="#365314" strokeWidth={0.4} />
            <path d="M2.4 1.4C6.4 -2.6 10.6 0 8.8 3.8C8 5.4 5.6 4.8 6.4 3" fill="none" stroke="#4d7c0f" strokeWidth={0.9} strokeLinecap="round" />
          </>
        )}
        <path d="M-1.6 0.3Q-1.8 -1 -0.6 -1.2L0.9 -1.2Q2.1 -1 1.8 0.5Q2.2 2.8 3.1 4.7L-3.1 4.7Q-2.1 2.6 -1.6 0.3Z" fill="#6b7a2f" stroke="#3f4a18" strokeWidth={0.5} />
      </g>
    </g>
  );
}

const palette = (o: HalloweenOptions) => (o.pumpkinColors.length ? o.pumpkinColors : DEFAULT_PUMPKIN_COLORS);

export const halloweenSkin: Skin<HalloweenOptions, Pumpkin> = {
  defaults: DEFAULT_OPTIONS,
  patterns: DEFAULT_PATTERNS,
  initialPattern: "flicker",
  inset: INSET,
  pad: { top: PAD_TOP, right: PAD_SIDE, bottom: PAD_BOTTOM, left: PAD_SIDE },
  defaultBorderClass: "text-violet-600",
  palette,
  place({ k, x, y, nx, o, rng, opts, palette }) {
    // Always draw the same values in the same order, so tweaking one option never reshuffles the rest.
    const flipRoll = rng();
    const lenRoll = rng();
    const swayRoll = rng();
    const driftRoll = rng();
    const faceRoll = rng();
    const kindRoll = rng();
    const leafRoll = rng();
    const rand = rng();

    const size = Math.max(0.3, opts.pumpkinSize);
    const side = (o >= 0 ? 1 : -1) * (flipRoll < 0.22 ? -1 : 1); // usually on the side the wire is on
    const len = Math.max(3, opts.dropLength * (1 + opts.dropJitter * (lenRoll * 2 - 1)));
    // On a vertical stretch of wire the pumpkin hangs to the side of it; on a horizontal one it hangs straight down.
    const lat = nx * side * (PUMP_W * size * 0.45 + 2) + (driftRoll - 0.5) * 3;
    const sx = x + lat;
    const sy = y + len;
    const S = Math.max(2, Math.min(4, Math.round(opts.braidStrands)));
    const cordColor = opts.braided ? opts.braidColors[k % S % opts.braidColors.length] ?? opts.wireColor : opts.wireColor;
    const faces = opts.faces.length ? opts.faces : ALL_FACES;
    const face = faceRoll < opts.faceChance ? faces[Math.floor(kindRoll * faces.length) % faces.length] : null;
    const cord = `M${x.toFixed(2)} ${y.toFixed(2)}C${(x + lat * 0.1).toFixed(2)} ${(y + len * 0.75).toFixed(2)} ${(sx - lat * 0.1).toFixed(2)} ${(sy - len * 0.5).toFixed(2)} ${sx.toFixed(2)} ${(sy - 0.4).toFixed(2)}`;
    const item: Pumpkin = {
      x, y, sx, sy, cord, cordColor, face, size,
      leaf: leafRoll < opts.leafChance,
      angle: (swayRoll * 2 - 1) * opts.sway,
      k, rand, color: palette[k % palette.length], ci: k % palette.length,
    };
    // direction from the wire toward the pumpkin (the braid fans out that way)
    return { item, dx: lat, dy: len };
  },
  hidden: (p, A, ext) => Math.abs(p.sx - A.x) < 14 + (PUMP_W / 2) * p.size && p.sy + PUMP_H * p.size > A.y - 12 && p.sy < A.y + ext,
  reach: (o) => o.dropLength * (1 + o.dropJitter) + (PUMP_H + 6) * o.pumpkinSize,
  Item: PumpkinShape,
};

/** Space (px) to leave under the component: the pumpkins and the controller dangle below the frame (they
 *  overflow on purpose, so the box size never changes). Depends on the size/drop/controller options. */
export const hangSpace = (o: HalloweenOptions = DEFAULT_OPTIONS) => hangSpaceFor(o, halloweenSkin);
export const HANG_SPACE = hangSpace(DEFAULT_OPTIONS);

export type Props = BorderProps<HalloweenOptions>;

export default function HalloweenBorder(props: Props) {
  return <LightsBorder skin={halloweenSkin} {...props} />;
}
