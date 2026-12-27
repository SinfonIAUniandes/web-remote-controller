"use client";

/* ────────────────────────────────────────────────────────────────────────────
 * Christmas string lights around a border.
 * Needs ./string-lights-core.tsx next to it (shared with HalloweenBorder).
 * ──────────────────────────────────────────────────────────────────────────── */
import type { CSSProperties } from "react";
import {
  LightsBorder,
  LightsSvg as CoreLightsSvg,
  buildLights as coreBuildLights,
  hangSpaceFor,
  type BaseItem,
  type BaseOptions,
  type BorderProps,
  type Lights as CoreLights,
  type Pattern,
  type Skin,
} from "../string-lights-core";

export type { Pattern, Hang, Strand, PigStrand } from "../string-lights-core";

const DEFAULT_BULB_COLORS = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6"];

export const DEFAULT_PATTERNS: Pattern[] = [
  { name: "steady", keyframes: [[0, 1], [100, 1]] },
  { name: "twinkle", duration: 2.6, keyframes: [[0, 1], [40, 0.3], [55, 1], [75, 0.55], [100, 1]], easing: "smooth", phase: "random" },
  { name: "chase", duration: 1.6, keyframes: [[0, 1], [33, 0.2], [100, 0.2]], easing: "steps", phase: "chase", packets: 3 },
  { name: "alternate", duration: 1.4, keyframes: [[0, 1], [50, 0.2], [100, 1]], easing: "steps", phase: "alternate" },
  { name: "pulse", duration: 3.2, keyframes: [[0, 1], [50, 0.35], [100, 1]], easing: "smooth", phase: "sync" },
  { name: "sequence", duration: 2.4, keyframes: [[0, 1], [25, 0.15], [100, 0.15]], easing: "steps", phase: "color" },
];

export type LightsOptions = BaseOptions & {
  /** Max random tilt of each bulb, in degrees. */
  tilt: number;
  /** 0..1. Chance a bulb hangs on the *other* side from where its wire currently is. */
  flip: number;
  /** Bulb colors (any CSS color), repeated in order around the string. */
  bulbColors: string[];
};

export const DEFAULT_OPTIONS: LightsOptions = {
  waveLength: 20,
  waveJitter: 0.35,
  amp: 5.5,
  ampJitter: 0.3,
  bulbSpacing: 26,
  bulbJitter: 0.6,
  tilt: 18,
  flip: 0.3,
  seed: 7,
  braided: true,
  braidStrands: 3,
  braidPitch: 10,
  braidColors: ["#1f7a3d", "#34a853", "#15532b"],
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
  controllerColor: "#1f5230",
  wireColor: "#1f7a3d",
  bulbColors: DEFAULT_BULB_COLORS,
  borderColor: "#fef3c7",
  borderWidth: 4,
};

export type Bulb = BaseItem & {
  x: number;
  y: number;
  angle: number; // rotation (deg) so the bulb hangs away from the border
};
export type Lights = CoreLights<Bulb>;

const BULB_LEN = 14; // cap + glass length, used for layout margins
// Fixed (sized for the default swing) so the box size never depends on the light options.
const maxAmpDefault = Math.max(DEFAULT_OPTIONS.borderWidth / 2 + 1.5, DEFAULT_OPTIONS.amp * (1 + 1.5 * DEFAULT_OPTIONS.ampJitter));
export const INSET = maxAmpDefault + BULB_LEN + 3;
const CONTENT_PAD = INSET + maxAmpDefault + BULB_LEN + 10;

function BulbShape({ item: b }: { item: Bulb }) {
  return (
    <g transform={`translate(${b.x.toFixed(2)} ${b.y.toFixed(2)}) rotate(${b.angle.toFixed(1)})`}>
      <g
        className="cl-bulb"
        style={{ "--c": b.color, "--r": b.rand, "--k": b.k, "--p": b.k % 2, "--ci": b.ci } as CSSProperties}
      >
        <circle cy={8.5} r={8} className="cl-glass" opacity={0.25} />
        <rect x={-1.9} y={-0.5} width={3.8} height={3.6} rx={0.9} fill="#27272a" />
        <ellipse cy={8.2} rx={3.6} ry={5.3} className="cl-glass" />
        <ellipse cx={-1.2} cy={6.2} rx={0.9} ry={1.8} fill="#fff" opacity={0.55} />
      </g>
    </g>
  );
}

const palette = (o: LightsOptions) => (o.bulbColors.length ? o.bulbColors : DEFAULT_BULB_COLORS);

export const christmasSkin: Skin<LightsOptions, Bulb> = {
  defaults: DEFAULT_OPTIONS,
  patterns: DEFAULT_PATTERNS,
  initialPattern: "twinkle",
  inset: INSET,
  pad: { top: CONTENT_PAD, right: CONTENT_PAD, bottom: CONTENT_PAD, left: CONTENT_PAD },
  defaultBorderClass: "text-stone-300",
  palette,
  place({ k, x, y, nx, ny, o, rng, opts, palette }) {
    const preferred = o >= 0 ? 1 : -1; // hang on the side the wire is currently on…
    const side = rng() < opts.flip ? -preferred : preferred; // …unless it flops the other way
    const tilt = (rng() * 2 - 1) * opts.tilt;
    const rand = rng();
    const dx = nx * side;
    const dy = ny * side;
    return {
      item: { x, y, angle: (Math.atan2(-dx, dy) * 180) / Math.PI + tilt, k, rand, color: palette[k % palette.length], ci: k % palette.length },
      dx,
      dy,
    };
  },
  hidden: (b, A, ext) => Math.abs(b.x - A.x) < 14 && b.y > A.y - 12 && b.y < A.y + ext,
  Item: BulbShape,
};

/** Space (px) to leave under the component for the hanging controller (it overflows on purpose, so the
 *  box size never changes). Depends on the controller options. */
export const hangSpace = (o: LightsOptions = DEFAULT_OPTIONS) => hangSpaceFor(o, christmasSkin);
export const HANG_SPACE = hangSpace(DEFAULT_OPTIONS);

export const buildLights = (width: number, height: number, radius: number, opts: LightsOptions = DEFAULT_OPTIONS) =>
  coreBuildLights(width, height, radius, opts, christmasSkin);

export function LightsSvg(props: Omit<Parameters<typeof CoreLightsSvg<Bulb>>[0], "Item">) {
  return <CoreLightsSvg<Bulb> {...props} Item={BulbShape} />;
}

export type Props = BorderProps<LightsOptions>;

export default function ChristmasBorder(props: Props) {
  return <LightsBorder skin={christmasSkin} {...props} />;
}
