"use client";

import { alpha, darken, f2, reduceMotionCss } from "./decor-utils";
import type { FigureDef, FigureProps } from "./decor-types";

/**
 * ChristmasCandyCane: a striped cane with a cylindrical glassy shading that follows the hook. Stripes slant
 * along the tube, in 2–3 colors; add a ChristmasBow figure on top if you want a ribbon. Use `flip` in the placement to mirror the hook.
 */

export type CandyCaneOptions = {
  /** Length of the straight shaft, in cane units (the tube is `thickness` wide). */
  length: number;
  thickness: number;
  /** Radius of the hook's curve. */
  hook: number;
  /** Straight piece hanging down after the curve. */
  tail: number;
  stripeColors: string[];
  stripeLength: number;
  slant: number;
  shine: number;
  glint: boolean;
};

export const CANDY_DEFAULTS: CandyCaneOptions = {
  length: 70,
  thickness: 14,
  hook: 20,
  tail: 6,
  stripeColors: ["#ffffff", "#d3182f"],
  stripeLength: 8.5,
  slant: 1.1,
  shine: 0.85,
  glint: true,
};

function dimsOf(o: CandyCaneOptions) {
  const w = o.thickness;
  const r = o.hook;
  const pad = 3;
  const vbW = 2 * r + w + pad * 2;
  const cy = pad + w / 2 + r;
  const vbH = cy + o.length + w / 2 + pad;
  const x0 = vbW - pad - w / 2;
  return { w, r, vbW, vbH, cy, x0, pad, yb: cy + o.length };
}

export function caneAspect(o: CandyCaneOptions) {
  const d = dimsOf(o);
  return d.vbH / d.vbW;
}

type S = { x: number; y: number; nx: number; ny: number };

function sampler(o: CandyCaneOptions) {
  const d = dimsOf(o);
  const arc = Math.PI * d.r;
  const total = o.length + arc + o.tail;
  const at = (s: number): S => {
    s = Math.max(0, Math.min(total, s));
    if (s <= o.length) return { x: d.x0, y: d.yb - s, nx: -1, ny: 0 };
    if (s <= o.length + arc) {
      const th = (s - o.length) / d.r;
      const ccx = d.x0 - d.r;
      return { x: ccx + d.r * Math.cos(th), y: d.cy - d.r * Math.sin(th), nx: -Math.cos(th), ny: Math.sin(th) };
    }
    const t = s - o.length - arc;
    return { x: d.x0 - 2 * d.r, y: d.cy + t, nx: 1, ny: 0 };
  };
  return { at, total, d };
}

function CandyCane({ options: o, width, height, uid: u }: FigureProps<CandyCaneOptions>) {
  const { at, total, d } = sampler(o);
  const { w, r, vbW, vbH, cy, x0, yb } = d;
  const colors = o.stripeColors.length >= 2 ? o.stripeColors : ["#ffffff", "#d3182f"];
  const n = colors.length;
  const SL = o.stripeLength;
  const period = SL * n;
  const slantS = o.slant * w * 0.6;
  const sh = o.shine;

  const path = `M${f2(x0)} ${f2(yb)} L${f2(x0)} ${f2(cy)} A${r} ${r} 0 0 0 ${f2(x0 - 2 * r)} ${f2(cy)} L${f2(x0 - 2 * r)} ${f2(cy + o.tail)}`;

  // stripes: bands between the two edges of the tube, slanted by moving the right edge along the path
  const bands: React.ReactNode[] = [];
  const steps = 5;
  for (let k = -1; k * period < total + period; k++) {
    for (let j = 1; j < n; j++) {
      const a = k * period + j * SL - 0.25;
      const b = a + SL + 0.5;
      const L: [number, number][] = [];
      const R: [number, number][] = [];
      for (let i = 0; i <= steps; i++) {
        const sl = a + ((b - a) * i) / steps;
        const p = at(sl);
        L.push([p.x - p.nx * w * 0.75, p.y - p.ny * w * 0.75]);
        const q = at(sl + slantS);
        R.push([q.x + q.nx * w * 0.75, q.y + q.ny * w * 0.75]);
      }
      // nx points to the cane's "left" side, so `+n` is one edge and `-n` the other
      const pts = [...L, ...R.reverse()].map((p) => `${f2(p[0])},${f2(p[1])}`).join(" ");
      bands.push(<polygon key={`${k}_${j}`} points={pts} fill={colors[j]} />);
    }
  }

  // light from the upper left: the highlight slides across the tube as it turns
  const lx = -0.62;
  const ly = -0.78;
  const hl: string[] = [];
  const dk: string[] = [];
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const p = at((total * i) / N);
    const k = p.nx * lx + p.ny * ly;
    hl.push(`${f2(p.x - p.nx * k * w * 0.3)} ${f2(p.y - p.ny * k * w * 0.3)}`);
    dk.push(`${f2(p.x + p.nx * k * w * 0.36)} ${f2(p.y + p.ny * k * w * 0.36)}`);
  }
  // `nx` points away from the light on the shaft, so the sign above puts the highlight on the lit side
  const hlPath = "M" + hl.join("L");
  const dkPath = "M" + dk.join("L");

  const css = `
    .${u}g{animation:${u}t 2.8s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
    @keyframes ${u}t{0%,100%{opacity:.2;transform:scale(.6) rotate(0)}50%{opacity:1;transform:scale(1.1) rotate(20deg)}}
    ${reduceMotionCss(`.${u}g`)}`;

  const g1 = at(o.length + Math.PI * r * 0.18);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${f2(vbW)} ${f2(vbH)}`} style={{ overflow: "visible", display: "block" }}>
      <style>{css}</style>
      <defs>
        <mask id={`${u}m`} maskUnits="userSpaceOnUse" x={-10} y={-10} width={vbW + 20} height={vbH + 20}>
          <path d={path} fill="none" stroke="#fff" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
        </mask>
        <filter id={`${u}bl`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={w * 0.09} />
        </filter>
      </defs>
      {/* ground shadow */}
      <path d={path} fill="none" stroke={alpha("#000", 0.28)} strokeWidth={w + 1.6} strokeLinecap="round" strokeLinejoin="round" transform="translate(1.2 1.8)" filter={`url(#${u}bl)`} />
      {/* outline and base */}
      <path d={path} fill="none" stroke={darken(colors[0], 0.55)} strokeWidth={w + 1.3} strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} fill="none" stroke={colors[0]} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      <g mask={`url(#${u}m)`}>
        {bands}
        {/* shading rolls around the tube */}
        <path d={dkPath} fill="none" stroke={alpha("#1a0a20", 0.26)} strokeWidth={w * 0.5} strokeLinecap="round" strokeLinejoin="round" filter={`url(#${u}bl)`} />
        <path d={hlPath} fill="none" stroke="#fff" strokeOpacity={0.5 * sh} strokeWidth={w * 0.34} strokeLinecap="round" strokeLinejoin="round" filter={`url(#${u}bl)`} />
        <path d={hlPath} fill="none" stroke="#fff" strokeOpacity={0.9 * sh} strokeWidth={w * 0.1} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* rim light on the far edge */}
      {o.glint && (
        <g className={`${u}g`} transform={`translate(${f2(g1.x - 1)} ${f2(g1.y - w * 0.35)})`}>
          <path d="M0 -4 Q0 0 4 0 Q0 0 0 4 Q0 0 -4 0 Q0 0 0 -4 Z" fill="#fff" />
        </g>
      )}
    </svg>
  );
}

export const ChristmasCandyCaneDef: FigureDef<CandyCaneOptions> = {
  name: "candycane",
  label: "Candy cane",
  blurb: "A glossy striped cane.",
  Component: CandyCane,
  defaults: CANDY_DEFAULTS,
  defaultSize: 46,
  defaultMode: "hang",
  defaultEdge: "top",
  aspect: caneAspect,
  anchors: (o) => {
    const d = dimsOf(o);
    const hookTopX = (d.x0 - d.r) / d.vbW;
    return { top: [hookTopX, d.pad / d.vbH], bottom: [d.x0 / d.vbW, 1], center: [0.5, 0.5] };
  },
  controls: [
    { kind: "slider", key: "length", label: "Length", group: "Shape", min: 30, max: 130, step: 1 },
    { kind: "slider", key: "thickness", label: "Thickness", group: "Shape", min: 8, max: 24, step: 0.5 },
    { kind: "slider", key: "hook", label: "Hook radius", group: "Shape", min: 10, max: 36, step: 0.5 },
    { kind: "slider", key: "tail", label: "Hook tail", group: "Shape", min: 0, max: 20, step: 0.5 },
    { kind: "colors", key: "stripeColors", label: "Stripe colors", group: "Stripes", min: 2, max: 3 },
    { kind: "slider", key: "stripeLength", label: "Stripe length", group: "Stripes", min: 3, max: 20, step: 0.5 },
    { kind: "slider", key: "slant", label: "Slant", group: "Stripes", min: -2, max: 2, step: 0.05 },
    { kind: "slider", key: "shine", label: "Shine", group: "Look", min: 0, max: 1, step: 0.05 },
    { kind: "switch", key: "glint", label: "Glint", group: "Look" },
  ],
  presets: [
    { name: "Classic", options: {} },
    { name: "Green & red", options: { stripeColors: ["#ffffff", "#d3182f", "#1f7a45"], stripeLength: 6 } },
    { name: "Mint", options: { stripeColors: ["#ffffff", "#34b88a"], slant: 1.4 } },
    { name: "Fat & short", options: { length: 44, thickness: 20, hook: 24, stripeLength: 11 } },
    { name: "Blue ice", options: { stripeColors: ["#f4fbff", "#4aa8e8"], glint: true } },
    { name: "Skinny", options: { thickness: 9, hook: 14, length: 80, stripeLength: 6 } },
  ],
};

export default CandyCane;
