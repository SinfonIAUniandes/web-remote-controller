"use client";

import { alpha, darken, f2, lighten, reduceMotionCss, rng, TAU } from "./decor-utils";
import type { FigureDef, FigureProps } from "./decor-types";

/**
 * ChristmasHolly: a sprig of spiky, two-tone folded leaves with veins and a cluster of glossy berries.
 * Optional frost on the leaf edges and a gold or red ribbon tied at the stem.
 */

export type HollyOptions = {
  leaves: number;
  /** Total fan of the leaves, in degrees. */
  spread: number;
  leafLength: number;
  leafWidth: number;
  leafColor: string;
  leafColor2: string;
  /** Curl of the leaves, 0 … 1. */
  bend: number;
  berries: number;
  berrySize: number;
  berryColor: string;
  frost: number;
  ribbon: boolean;
  ribbonColor: string;
  sway: number;
  seed: number;
};

export const HOLLY_DEFAULTS: HollyOptions = {
  leaves: 5,
  spread: 210,
  leafLength: 1,
  leafWidth: 1,
  leafColor: "#1f7a45",
  leafColor2: "#0f4f2c",
  bend: 0.35,
  berries: 3,
  berrySize: 1,
  berryColor: "#d0192f",
  frost: 0,
  ribbon: false,
  ribbonColor: "#c8102e",
  sway: 0,
  seed: 5,
};

const CX = 50;
const CY = 56;
const H = 88;

type Pt = [number, number];

function leafGeometry(L: number, W: number, bend: number, phase: number) {
  const axis = (t: number): Pt => [t * L, bend * L * 0.55 * t * t];
  const norm = (t: number): Pt => {
    const sl = 2 * bend * 0.55 * t;
    const n = Math.hypot(sl, 1);
    return [-sl / n, 1 / n];
  };
  const env = (t: number) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(Math.max(0.0001, t), 0.7)) * 0.999), 0.75);
  const m = 4;
  const step = 1 / (m + 1.1);
  const side = (sgn: 1 | -1, off: number) => {
    const pts: Pt[] = [];
    const push = (t: number, k: number) => {
      const tt = Math.max(0.0, Math.min(1, t));
      const a = axis(tt);
      const nn = norm(tt);
      const hw = (W / 2) * env(tt) * k * sgn;
      pts.push([a[0] + nn[0] * hw, a[1] + nn[1] * hw]);
    };
    push(0.02, 0.4);
    for (let i = 0; i < m; i++) {
      const tip = (i + 1) * step + off * step * 0.4;
      push(tip - step * 0.52, 0.58);
      push(tip, 1.32);
    }
    push(1 - step * 0.2, 0.5);
    return pts;
  };
  const left = side(-1, 0);
  const right = side(1, 0.5);
  const ax: Pt[] = [];
  for (let i = 0; i <= 16; i++) ax.push(axis(i / 16));
  const tip = axis(1);
  return { left, right, ax, tip, axis, norm, phase };
}

const P = (pts: Pt[]) => pts.map((p) => `${f2(p[0])},${f2(p[1])}`).join(" ");

function Holly({ options: o, width, height, uid: u }: FigureProps<HollyOptions>) {
  const rand = rng(o.seed);
  const jit = Array.from({ length: 8 }, () => ({ len: rand(), ang: rand() }));
  const bpos = Array.from({ length: 8 }, () => ({ a: rand() * TAU, r: rand() }));
  const n = Math.max(1, Math.min(8, Math.round(o.leaves)));
  const css = `
    .${u}w{transform-box:view-box;transform-origin:${CX}px ${CY + 8}px;animation:${u}k 4.6s ease-in-out infinite alternate}
    @keyframes ${u}k{from{transform:rotate(${-o.sway}deg)}to{transform:rotate(${o.sway}deg)}}
    ${reduceMotionCss(`.${u}w`)}`;

  const leafEls: React.ReactNode[] = [];
  // lower leaves first so the upper ones lie on top
  const order = Array.from({ length: n }, (_, i) => i);
  const angleOf = (i: number) => (n === 1 ? -90 : -90 + (i - (n - 1) / 2) * (o.spread / (n - 1)));
  order.sort((a, b) => Math.abs(angleOf(b) + 90) - Math.abs(angleOf(a) + 90));
  order.forEach((i) => {
    const ang = angleOf(i) + (jit[i].ang - 0.5) * 8;
    const side = ang > -90 ? 1 : -1;
    const L = 40 * o.leafLength * (0.88 + jit[i].len * 0.22) * (Math.abs(ang + 90) > 70 ? 0.92 : 1);
    const W = 21 * o.leafWidth;
    const g = leafGeometry(L, W, o.bend * side * (Math.abs(ang + 90) < 8 ? 0.4 : 1), i);
    const lp = P([...g.left, g.tip, ...[...g.right].reverse()]);
    const lhalf = P([...g.ax, ...[...g.left].reverse()].slice(0, 0).length ? [] : [...g.left, g.tip, ...[...g.ax].reverse()]);
    const rhalf = P([...g.right, g.tip, ...[...g.ax].reverse()]);
    const gid = `${u}lg${i}`;
    const cid = `${u}lc${i}`;
    const veins: React.ReactNode[] = [];
    [g.left, g.right].forEach((s, si) => {
      s.forEach((p, k) => {
        if (k % 2 === 0 || k === 0 || k === s.length - 1) return;
        const t = Math.max(0.06, Math.min(0.94, p[0] / L - 0.1));
        const a = g.axis(t);
        veins.push(<line key={`v${si}${k}`} x1={f2(a[0])} y1={f2(a[1])} x2={f2(a[0] + (p[0] - a[0]) * 0.82)} y2={f2(a[1] + (p[1] - a[1]) * 0.82)} stroke={lighten(o.leafColor, 0.45)} strokeOpacity={0.32} strokeWidth={0.55} />);
      });
    });
    leafEls.push(
      <g key={i} transform={`translate(${CX} ${CY}) rotate(${f2(ang)})`}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={darken(o.leafColor, 0.25)} />
            <stop offset="0.55" stopColor={o.leafColor} />
            <stop offset="1" stopColor={lighten(o.leafColor, 0.14)} />
          </linearGradient>
          <clipPath id={cid}>
            <polygon points={lp} />
          </clipPath>
        </defs>
        {/* soft shadow */}
        <polygon points={lp} fill={alpha("#000", 0.25)} transform="translate(0.8 1.6)" />
        <polygon points={lp} fill={`url(#${gid})`} />
        <g clipPath={`url(#${cid})`}>
          {/* the folded half in shadow */}
          <polygon points={side > 0 ? rhalf : lhalf} fill={o.leafColor2} opacity={0.55} />
          <polygon points={side > 0 ? lhalf : rhalf} fill={lighten(o.leafColor, 0.22)} opacity={0.3} />
          {veins}
          <polyline points={P(g.ax)} fill="none" stroke={lighten(o.leafColor, 0.55)} strokeOpacity={0.6} strokeWidth={1.1} strokeLinecap="round" />
          <polyline points={P(g.ax)} fill="none" stroke={darken(o.leafColor, 0.5)} strokeOpacity={0.35} strokeWidth={0.5} transform="translate(0 0.9)" />
        </g>
        <polygon points={lp} fill="none" stroke={darken(o.leafColor2, 0.35)} strokeWidth={0.8} strokeLinejoin="round" />
        {o.frost > 0 && <polygon points={lp} fill="none" stroke="#fff" strokeOpacity={0.45 + 0.5 * o.frost} strokeWidth={0.7 + 1.1 * o.frost} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${f2(0.2 + o.frost * 2.4)} ${f2(2.4 - o.frost * 1)}`} />}
        </g>,
    );
  });

  const nb = Math.round(o.berries);
  const br = 5.6 * o.berrySize;
  const berryEls = Array.from({ length: nb }, (_, k) => {
    // a tight cluster around the stem; the first sits in the middle
    const s = bpos[k % 8];
    const ring = nb === 1 ? 0 : k === 0 ? 0 : br * (1.45 + s.r * 0.3);
    const a = (k / Math.max(1, nb - 1)) * TAU * 0.9 + s.a * 0.25 - Math.PI / 2;
    const x = CX + Math.cos(a) * ring;
    const y = CY - 1 + Math.sin(a) * ring * 0.85;
    const id = `${u}b${k}`;
    return (
      <g key={k}>
        <defs>
          <radialGradient id={id} cx="0.35" cy="0.3" r="0.85">
            <stop offset="0" stopColor={lighten(o.berryColor, 0.65)} />
            <stop offset="0.3" stopColor={lighten(o.berryColor, 0.12)} />
            <stop offset="0.65" stopColor={o.berryColor} />
            <stop offset="1" stopColor={darken(o.berryColor, 0.55)} />
          </radialGradient>
        </defs>
        <ellipse cx={f2(x + 0.8)} cy={f2(y + br * 0.96)} rx={f2(br * 0.9)} ry={f2(br * 0.3)} fill={alpha("#000", 0.28)} />
        <circle cx={f2(x)} cy={f2(y)} r={f2(br)} fill={`url(#${id})`} stroke={alpha(darken(o.berryColor, 0.65), 0.7)} strokeWidth={0.5} />
        <ellipse cx={f2(x - br * 0.36)} cy={f2(y - br * 0.4)} rx={f2(br * 0.3)} ry={f2(br * 0.2)} fill="#fff" opacity={0.85} transform={`rotate(-30 ${f2(x - br * 0.36)} ${f2(y - br * 0.4)})`} />
        <circle cx={f2(x + br * 0.1)} cy={f2(y + br * 0.56)} r={f2(br * 0.14)} fill={darken(o.berryColor, 0.75)} />
      </g>
    );
  });

  const ribbon = o.ribbon && (
    <g>
      <defs>
        <linearGradient id={`${u}rb`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={lighten(o.ribbonColor, 0.3)} />
          <stop offset="0.6" stopColor={o.ribbonColor} />
          <stop offset="1" stopColor={darken(o.ribbonColor, 0.35)} />
        </linearGradient>
      </defs>
      <path d={`M${CX} ${CY + 7} C${CX - 8} ${CY + 14} ${CX - 16} ${CY + 24} ${CX - 14} ${CY + 29} L${CX - 9} ${CY + 25} L${CX - 4} ${CY + 29} Z`} fill={`url(#${u}rb)`} stroke={darken(o.ribbonColor, 0.5)} strokeWidth={0.4} />
      <path d={`M${CX} ${CY + 7} C${CX + 8} ${CY + 14} ${CX + 16} ${CY + 22} ${CX + 14} ${CY + 27} L${CX + 9} ${CY + 23} L${CX + 4} ${CY + 27} Z`} fill={darken(o.ribbonColor, 0.2)} stroke={darken(o.ribbonColor, 0.5)} strokeWidth={0.4} />
      <path d={`M${CX} ${CY + 6} C${CX - 7} ${CY - 2} ${CX - 15} ${CY + 1} ${CX - 11} ${CY + 8} C${CX - 8} ${CY + 11} ${CX - 3} ${CY + 9} ${CX} ${CY + 6} Z`} fill={`url(#${u}rb)`} stroke={darken(o.ribbonColor, 0.5)} strokeWidth={0.4} />
      <path d={`M${CX} ${CY + 6} C${CX + 7} ${CY - 2} ${CX + 15} ${CY + 1} ${CX + 11} ${CY + 8} C${CX + 8} ${CY + 11} ${CX + 3} ${CY + 9} ${CX} ${CY + 6} Z`} fill={`url(#${u}rb)`} stroke={darken(o.ribbonColor, 0.5)} strokeWidth={0.4} />
      <circle cx={CX} cy={CY + 6.5} r={2.8} fill={o.ribbonColor} stroke={darken(o.ribbonColor, 0.5)} strokeWidth={0.4} />
      <circle cx={CX - 0.8} cy={CY + 5.6} r={0.9} fill="#fff" opacity={0.6} />
    </g>
  );

  return (
    <svg width={width} height={height} viewBox={`0 0 100 ${H}`} style={{ overflow: "visible", display: "block" }}>
      <style>{css}</style>
      <g className={o.sway > 0 ? `${u}w` : undefined}>
        {leafEls}
        {berryEls}
        {ribbon}
      </g>
    </svg>
  );
}

export const ChristmasHollyDef: FigureDef<HollyOptions> = {
  name: "holly",
  label: "Holly",
  blurb: "A holly sprig with berries.",
  Component: Holly,
  defaults: HOLLY_DEFAULTS,
  defaultSize: 80,
  defaultMode: "over",
  defaultEdge: "none",
  aspect: () => H / 100,
  anchors: () => ({ top: [0.5, 0.1], bottom: [0.5, 0.92], center: [0.5, CY / H] }),
  controls: [
    { kind: "slider", key: "leaves", label: "Leaves", group: "Leaves", min: 1, max: 8, step: 1 },
    { kind: "slider", key: "spread", label: "Fan", group: "Leaves", min: 30, max: 300, step: 1, unit: "°" },
    { kind: "slider", key: "leafLength", label: "Length", group: "Leaves", min: 0.6, max: 1.3, step: 0.01 },
    { kind: "slider", key: "leafWidth", label: "Width", group: "Leaves", min: 0.6, max: 1.4, step: 0.01 },
    { kind: "slider", key: "bend", label: "Curl", group: "Leaves", min: 0, max: 1, step: 0.05 },
    { kind: "color", key: "leafColor", label: "Leaf color", group: "Leaves" },
    { kind: "color", key: "leafColor2", label: "Shadow side", group: "Leaves" },
    { kind: "slider", key: "frost", label: "Frost", group: "Leaves", min: 0, max: 1, step: 0.05 },
    { kind: "slider", key: "berries", label: "Berries", group: "Berries", min: 0, max: 7, step: 1 },
    { kind: "slider", key: "berrySize", label: "Berry size", group: "Berries", min: 0.6, max: 1.6, step: 0.05, when: (o) => o.berries > 0 },
    { kind: "color", key: "berryColor", label: "Berry color", group: "Berries", when: (o) => o.berries > 0 },
    { kind: "switch", key: "ribbon", label: "Ribbon", group: "Ribbon" },
    { kind: "color", key: "ribbonColor", label: "Ribbon color", group: "Ribbon", when: (o) => o.ribbon },
    { kind: "slider", key: "sway", label: "Sway", group: "Motion", min: 0, max: 8, step: 0.5, unit: "°" },
    { kind: "seed", key: "seed", group: "Motion", label: "Shuffle" },
  ],
  presets: [
    { name: "Classic", options: {} },
    { name: "Ribboned", options: { ribbon: true, berries: 4, leaves: 5 } },
    { name: "Frosted", options: { frost: 0.9, leafColor: "#2c7a6a", leafColor2: "#14483f", berries: 3 } },
    { name: "Winterberry", options: { leafColor: "#3f8a3a", berryColor: "#ff6a1a", berries: 6, berrySize: 0.85, leaves: 3, spread: 120 } },
    { name: "Pair", options: { leaves: 2, spread: 110, berries: 2 } },
    { name: "Wreath sprig", options: { leaves: 7, spread: 270, berries: 5, ribbon: true, ribbonColor: "#b8860b" } },
  ],
};

export default Holly;
