"use client";

import { alpha, darken, f2, lighten, reduceMotionCss, rng } from "./decor-utils";
import type { FigureDef, FigureProps } from "./decor-types";

/**
 * ChristmasIcicles: a fringe that hangs along an edge. As glass icicles (tapered, curved, glinting, dripping,
 * with a frosted lip) or as strands of icicle lights with glowing bulbs. It spans the edge: size "edge".
 */

export type IciclesOptions = {
  style: "glass" | "lights";
  count: number;
  /** Longest icicle, as a percentage of the edge length. */
  length: number;
  /** 0 = all the same, 1 = very uneven. */
  variation: number;
  thickness: number;
  color: string;
  /** Frosted lip along the edge, 0 … 1. */
  frost: number;
  drip: boolean;
  glint: boolean;
  lightColors: string[];
  twinkle: boolean;
  wireColor: string;
  seed: number;
};

export const ICICLES_DEFAULTS: IciclesOptions = {
  style: "glass",
  count: 16,
  length: 15,
  variation: 0.55,
  thickness: 1,
  color: "#aee0ff",
  frost: 0.6,
  drip: true,
  glint: true,
  lightColors: ["#ffffff", "#bfe8ff", "#8fd0ff"],
  twinkle: true,
  wireColor: "#2b3a4f",
  seed: 4,
};

const MAX = 60;

function lipH(o: IciclesOptions) {
  return 0.9 + o.frost * 3.6;
}
function totalH(o: IciclesOptions) {
  return lipH(o) + o.length + (o.style === "lights" ? 2.5 : 0.5);
}
export function iciclesAspect(o: IciclesOptions) {
  return totalH(o) / 100;
}

function Icicles({ options: o, width, height, uid: u }: FigureProps<IciclesOptions>) {
  const rand = rng(o.seed);
  const slots = Array.from({ length: MAX }, () => ({ jx: rand() - 0.5, len: rand(), bend: rand() - 0.5, delay: rand() * 5, drop: rand(), w: rand(), col: rand(), lip: rand() }));
  const n = Math.max(2, Math.min(MAX, Math.round(o.count)));
  const H = totalH(o);
  const lh = lipH(o);
  const step = 100 / n;
  const css = `
    .${u}d{animation:${u}dr 4.2s cubic-bezier(.5,0,1,.7) infinite}
    @keyframes ${u}dr{0%,62%{opacity:0;transform:translateY(0)}68%{opacity:1}100%{opacity:0;transform:translateY(${f2(o.length * 0.7 + 4)}px)}}
    .${u}t{animation:${u}tw 2.1s ease-in-out infinite}
    @keyframes ${u}tw{0%,100%{opacity:.4}50%{opacity:1}}
    .${u}g{animation:${u}gl 3.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
    @keyframes ${u}gl{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}
    ${reduceMotionCss(`.${u}d,.${u}t,.${u}g`)}`;

  const els: React.ReactNode[] = [];

  if (o.style === "glass") {
    const ice = o.color;
    for (let i = 0; i < n; i++) {
      const s = slots[i];
      const x = step * (i + 0.5) + s.jx * step * 0.5 * o.variation;
      // alternate long and short, plus randomness
      const base = i % 2 ? 0.62 : 1;
      const L = o.length * (1 - o.variation * 0.8 + o.variation * 0.8 * (base * 0.55 + s.len * 0.45)) * (0.55 + 0.45 * Math.min(1, (base + s.len) / 1.4));
      const len = Math.max(o.length * 0.18, Math.min(o.length, L));
      const hw = step * 0.42 * o.thickness * (0.75 + s.w * 0.5);
      const bend = s.bend * 0.18 * len;
      const yT = lh - 0.8;
      const N = 12;
      const left: [number, number][] = [];
      const right: [number, number][] = [];
      for (let k = 0; k <= N; k++) {
        const t = k / N;
        const cx = x + bend * t * t;
        const half = hw * Math.pow(1 - t, 1.45) * (1 + 0.12 * Math.sin(t * 6 + s.w * 6));
        left.push([cx - half, yT + t * len]);
        right.push([cx + half, yT + t * len]);
      }
      const pts = [...left, ...right.slice().reverse()].map((p) => `${f2(p[0])},${f2(p[1])}`).join(" ");
      const gid = `${u}i${i}`;
      const tip = left[N];
      els.push(
        <g key={i}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity={0.95} />
              <stop offset="0.35" stopColor={lighten(ice, 0.55)} stopOpacity={0.82} />
              <stop offset="1" stopColor={ice} stopOpacity={0.5} />
            </linearGradient>
          </defs>
          <polygon points={pts} fill={alpha("#0b2a4a", 0.25)} transform="translate(0.5 0.7)" />
          <polygon points={pts} fill={`url(#${gid})`} stroke={alpha(darken(ice, 0.35), 0.65)} strokeWidth={0.22} strokeLinejoin="round" />
          {/* darker core and a bright refraction line down the left */}
          <polyline points={left.slice(1, 9).map((p, k) => `${f2((p[0] + right[k + 1][0]) / 2 + hw * 0.25)},${f2(p[1])}`).join(" ")} fill="none" stroke={alpha(darken(ice, 0.2), 0.3)} strokeWidth={hw * 0.4} strokeLinecap="round" />
          <polyline points={left.slice(1, 10).map((p) => `${f2(p[0] + hw * 0.32 * (1 - (p[1] - yT) / len))},${f2(p[1] + 0.2)}`).join(" ")} fill="none" stroke="#fff" strokeOpacity={0.85} strokeWidth={Math.max(0.28, hw * 0.2)} strokeLinecap="round" />
          {o.glint && s.drop > 0.62 && (
            <g className={`${u}g`} style={{ animationDelay: `${f2(-s.delay)}s` }} transform={`translate(${f2(x + bend * 0.3)} ${f2(yT + len * 0.45)})`}>
              <path d="M0 -1.9 Q0 0 1.9 0 Q0 0 0 1.9 Q0 0 -1.9 0 Q0 0 0 -1.9 Z" fill="#fff" />
            </g>
          )}
          {o.drip && s.drop > 0.5 && (
            <g className={`${u}d`} style={{ animationDelay: `${f2(-s.delay)}s` }}>
              <ellipse cx={f2(tip[0] + bend * 0 + (right[N][0] - left[N][0]) / 2)} cy={f2(yT + len + 0.6)} rx={0.5} ry={0.75} fill={lighten(ice, 0.6)} stroke={alpha(darken(ice, 0.3), 0.5)} strokeWidth={0.1} />
            </g>
          )}
        </g>,
      );
    }
    // frosted lip
    if (o.frost > 0) {
      const bumps: [number, number][] = [];
      const m = Math.round(n * 1.6);
      for (let k = 0; k <= m; k++) {
        const s = slots[k % MAX];
        bumps.push([(100 * k) / m, lh * (0.62 + s.lip * 0.55)]);
      }
      let d = `M-0.5 -1 L100.5 -1 L100.5 ${f2(bumps[m][1])}`;
      for (let k = m; k > 0; k--) {
        const a = bumps[k];
        const b = bumps[k - 1];
        d += ` Q${f2((a[0] + b[0]) / 2)} ${f2(Math.max(a[1], b[1]) + lh * 0.35)} ${f2(b[0])} ${f2(b[1])}`;
      }
      d += " Z";
      els.push(
        <g key="lip">
          <defs>
            <linearGradient id={`${u}lp`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#d8e8f8" />
            </linearGradient>
          </defs>
          <path d={d} fill={alpha("#0b2a4a", 0.25)} transform="translate(0 0.6)" />
          <path d={d} fill={`url(#${u}lp)`} />
          <path d={d} fill="none" stroke={alpha("#8aa8c8", 0.5)} strokeWidth={0.18} />
        </g>,
      );
    } else {
      els.push(<rect key="lip" x={-0.5} y={-0.4} width={101} height={lh} fill={alpha(lighten(ice, 0.7), 0.9)} />);
    }
  } else {
    // icicle lights: a wire along the edge with strands of varied length
    const wire = o.wireColor;
    els.push(<path key="w" d={`M-0.5 1 Q50 ${f2(lh + 1.4)} 100.5 1`} fill="none" stroke={wire} strokeWidth={0.7} />);
    for (let i = 0; i < n; i++) {
      const s = slots[i];
      const x = step * (i + 0.5) + s.jx * step * 0.3;
      const wy = 1 + (lh + 0.4) * 4 * ((x / 100) * (1 - x / 100)); // follows the sag of the wire
      const base = i % 3 === 0 ? 1 : i % 3 === 1 ? 0.55 : 0.78;
      const len = Math.max(o.length * 0.22, o.length * (1 - o.variation * 0.7 + o.variation * 0.7 * (base * 0.6 + s.len * 0.4)));
      const col = o.lightColors[Math.floor(s.col * o.lightColors.length) % Math.max(1, o.lightColors.length)] ?? "#fff";
      const y1 = wy + len;
      const bw = 0.95 * o.thickness;
      const gid = `${u}b${i}`;
      els.push(
        <g key={i}>
          <defs>
            <radialGradient id={gid}>
              <stop offset="0" stopColor="#fff" stopOpacity={1} />
              <stop offset="0.22" stopColor={lighten(col, 0.5)} stopOpacity={0.95} />
              <stop offset="0.55" stopColor={col} stopOpacity={0.4} />
              <stop offset="1" stopColor={col} stopOpacity={0} />
            </radialGradient>
          </defs>
          <line x1={f2(x)} y1={f2(wy)} x2={f2(x)} y2={f2(y1 - bw)} stroke={wire} strokeWidth={0.28} />
          <g className={o.twinkle ? `${u}t` : undefined} style={{ animationDelay: `${f2(-s.delay)}s` }}>
            <circle cx={f2(x)} cy={f2(y1)} r={f2(bw * 3.4)} fill={`url(#${gid})`} />
            <path d={`M${f2(x - bw * 0.7)} ${f2(y1 - bw * 1.7)} L${f2(x + bw * 0.7)} ${f2(y1 - bw * 1.7)} L${f2(x + bw * 0.55)} ${f2(y1 - bw * 0.5)} L${f2(x - bw * 0.55)} ${f2(y1 - bw * 0.5)} Z`} fill={darken(wire, 0.1)} />
            <path d={`M${f2(x - bw * 0.7)} ${f2(y1 - bw * 0.5)} Q${f2(x)} ${f2(y1 + bw * 3.6)} ${f2(x + bw * 0.7)} ${f2(y1 - bw * 0.5)} Z`} fill={lighten(col, 0.55)} stroke={alpha(col, 0.7)} strokeWidth={0.1} />
          </g>
        </g>,
      );
    }
  }

  return (
    <svg width={width} height={height} viewBox={`0 0 100 ${f2(H)}`} preserveAspectRatio="none" style={{ overflow: "visible", display: "block" }}>
      <style>{css}</style>
      {els}
    </svg>
  );
}

export const ChristmasIciclesDef: FigureDef<IciclesOptions> = {
  name: "icicles",
  label: "Icicles",
  blurb: "A fringe along an edge: glass icicles or icicle lights.",
  Component: Icicles,
  defaults: ICICLES_DEFAULTS,
  defaultSize: 320,
  defaultMode: "hang",
  defaultEdge: "top",
  spans: true,
  aspect: iciclesAspect,
  anchors: () => ({ top: [0.5, 0], bottom: [0.5, 1], center: [0.5, 0.5] }),
  controls: [
    { kind: "choice", key: "style", label: "Style", group: "Icicles", options: [["glass", "Glass"], ["lights", "Light strands"]] },
    { kind: "slider", key: "count", label: "Count", group: "Icicles", min: 4, max: 60, step: 1 },
    { kind: "slider", key: "length", label: "Length (% of edge)", group: "Icicles", min: 5, max: 40, step: 0.5 },
    { kind: "slider", key: "variation", label: "Uneven", group: "Icicles", min: 0, max: 1, step: 0.05 },
    { kind: "slider", key: "thickness", label: "Thickness", group: "Icicles", min: 0.5, max: 1.6, step: 0.05 },
    { kind: "color", key: "color", label: "Ice color", group: "Glass", when: (o) => o.style === "glass" },
    { kind: "slider", key: "frost", label: "Frosted lip", group: "Glass", min: 0, max: 1, step: 0.05, when: (o) => o.style === "glass" },
    { kind: "switch", key: "glint", label: "Glints", group: "Glass", when: (o) => o.style === "glass" },
    { kind: "switch", key: "drip", label: "Drips", group: "Glass", when: (o) => o.style === "glass" },
    { kind: "colors", key: "lightColors", label: "Bulb colors", group: "Lights", min: 1, max: 8, when: (o) => o.style === "lights" },
    { kind: "color", key: "wireColor", label: "Wire color", group: "Lights", when: (o) => o.style === "lights" },
    { kind: "switch", key: "twinkle", label: "Twinkle", group: "Lights", when: (o) => o.style === "lights" },
    { kind: "seed", key: "seed", group: "Icicles", label: "Shuffle" },
  ],
  presets: [
    { name: "Glass", options: {} },
    { name: "Heavy frost", options: { frost: 1, count: 12, length: 20, thickness: 1.2 } },
    { name: "Fine & dense", options: { count: 34, length: 11, thickness: 0.8, frost: 0.3 } },
    { name: "Warm lights", options: { style: "lights", lightColors: ["#fff1c2", "#ffd36b"], count: 18 } },
    { name: "Colorful lights", options: { style: "lights", lightColors: ["#ff4d5e", "#ffd34d", "#5ec8ff", "#7dff8a"], count: 16, length: 13 } },
    { name: "Blue ice", options: { color: "#6fb8f0", frost: 0.8, length: 18 } },
  ],
};

export default Icicles;
