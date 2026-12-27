"use client";

import { alpha, darken, f2, lighten, reduceMotionCss, rng } from "./decor-utils";
import type { FigureDef, FigureProps } from "./decor-types";
import { BALL_DEFAULTS, ballAspect, ChristmasBallDef, type BallOptions } from "./ChristmasBall";
import { BOW_DEFAULTS, bowAspect, ChristmasBowDef, type BowOptions } from "./ChristmasBow";

/**
 * ChristmasGarland: a swag of fir that spans an edge. Needles, pinecones, berries, ornaments (the real
 * ChristmasBall figure), bows (the real ChristmasBow figure) and lights.
 *
 * Where things go is up to you: give `items`, each one placed at `at` (0 = left end, 1 = right end, measured along
 * the garland). Leave `items` out and the garland lays out `cones`, `berries`, `ornaments`, `lights` and `bows`
 * evenly spaced instead; `autoItems(options)` returns exactly that layout as an editable list.
 */

export type GarlandItem =
  | { kind: "cone"; at: number; size?: number; rotate?: number; dy?: number }
  | { kind: "berries"; at: number; count?: number; size?: number; color?: string; dy?: number }
  | { kind: "ornament"; at: number; size?: number; color?: string; drop?: number; dy?: number; ball?: Partial<BallOptions> }
  | { kind: "bow"; at: number; size?: number; color?: string; dy?: number; rotate?: number; bow?: Partial<BowOptions> }
  | { kind: "light"; at: number; color?: string; size?: number }
  | { kind: "lights"; from: number; to: number; count: number; colors?: string[] };

export type GarlandOptions = {
  style: "fir" | "pine" | "tinsel";
  swags: number;
  /** How far each swag sags, as a percentage of the edge length. */
  sag: number;
  thickness: number;
  fullness: number;
  color: string;
  tipColor: string;
  snow: number;
  /** Explicit placement. When set (and not empty), the counts below are ignored. */
  items?: GarlandItem[];
  // even-spaced layout, used when `items` is not set
  cones: number;
  berries: number;
  berryColor: string;
  ornaments: number;
  ornamentColors: string[];
  lights: boolean;
  lightColors: string[];
  lightCount: number;
  twinkle: boolean;
  bows: boolean;
  bowColor: string;
  seed: number;
  /** Workbench helper: draws a marker around this item. Not for production use. */
  highlight?: number;
};

export const GARLAND_DEFAULTS: GarlandOptions = {
  style: "fir",
  swags: 3,
  sag: 7,
  thickness: 4.2,
  fullness: 1,
  color: "#1f6b43",
  tipColor: "#5cae6c",
  snow: 0.25,
  cones: 4,
  berries: 9,
  berryColor: "#d0192f",
  ornaments: 5,
  ornamentColors: ["#d62839", "#f1c75b"],
  lights: true,
  lightColors: ["#ffd34d", "#ff6b6b", "#7fd8ff", "#9dff9a"],
  lightCount: 14,
  twinkle: true,
  bows: true,
  bowColor: "#c8102e",
  seed: 11,
};

const MAX_SW = 8;
export const BOW_ITEM_SIZE = 13;
export const BALL_ITEM_SIZE = 1;
const BALL_UNITS = 7; // an ornament of size 1 is a ball box 7 units wide (the edge is 100)
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const nSwags = (o: GarlandOptions) => Math.max(1, Math.min(MAX_SW, Math.round(o.swags)));

/** The default layout as an explicit list: counts spaced evenly, junction bows, a string of lights. */
export function autoItems(o: GarlandOptions): GarlandItem[] {
  const sw = nSwags(o);
  const nC = Math.max(0, Math.round(o.cones));
  const nO = Math.max(0, Math.round(o.ornaments));
  const nB = Math.max(0, Math.round(o.berries));
  const T = nC + nO;
  const items: GarlandItem[] = [];
  const kinds: ("cone" | "ornament")[] = [];
  let c = 0;
  let r = 0;
  for (let i = 0; i < T; i++) {
    const wantCone = nC > 0 && c < nC && (nO === 0 || r >= nO || (c + 0.5) / nC <= (r + 0.5) / nO);
    if (wantCone) {
      kinds.push("cone");
      c++;
    } else {
      kinds.push("ornament");
      r++;
    }
  }
  let oi = 0;
  const nearJunction = (a: number) => {
    const j = Math.round(a * sw) / sw;
    return Math.abs(a - j) < 0.04 ? j + 0.045 : a;
  };
  kinds.forEach((k, i) => {
    const at = r3(nearJunction((i + 0.5) / T));
    if (k === "cone") items.push({ kind: "cone", at, rotate: [-12, 14, 8, -9][i % 4] });
    else items.push({ kind: "ornament", at, color: o.ornamentColors.length ? o.ornamentColors[oi++ % o.ornamentColors.length] : undefined });
  });
  if (nB > 0) {
    const m = Math.ceil(nB / 3);
    const used = new Set<number>();
    for (let q = 0; q < m; q++) {
      let at: number;
      if (T >= 2) {
        let g = Math.max(1, Math.min(T - 1, Math.round(((q + 0.5) / m) * T)));
        while (used.has(g) && g < T - 1) g++;
        used.add(g);
        at = r3(nearJunction(g / T));
      } else at = r3((q + 0.5) / m);
      items.push({ kind: "berries", at, count: q === m - 1 ? nB - 3 * (m - 1) : 3 });
    }
  }
  if (o.lights) {
    const per = Math.max(1, Math.round(o.lightCount / sw));
    items.push({ kind: "lights", from: 0, to: 1, count: per * sw });
  }
  if (o.bows) {
    for (let i = 0; i <= sw; i++) items.push({ kind: "bow", at: i === 0 ? 0.024 : i === sw ? 0.976 : i / sw, size: i === 0 || i === sw ? 10 : BOW_ITEM_SIZE });
  }
  return items;
}

const itemsOf = (o: GarlandOptions): GarlandItem[] => (o.items && o.items.length ? o.items : autoItems(o));

function baseY(o: GarlandOptions) {
  return o.thickness / 2 + 1.5;
}
function bowOpts(o: GarlandOptions, it?: Extract<GarlandItem, { kind: "bow" }>): BowOptions {
  return { ...BOW_DEFAULTS, tailLength: 26, color: it?.color ?? o.bowColor, ...(it?.bow ?? {}) };
}
function ballOpts(it: Extract<GarlandItem, { kind: "ornament" }>, fallback: string, sizeUnits: number): BallOptions {
  const drop = it.drop ?? 2.2;
  const stringLength = Math.max(6, (drop * 100) / sizeUnits);
  return { ...BALL_DEFAULTS, color: it.color ?? fallback, stringLength, swing: 2.2, ...(it.ball ?? {}) };
}
function totalH(o: GarlandOptions) {
  let below = o.thickness / 2 + 2;
  for (const it of itemsOf(o)) {
    if (it.kind === "bow") below = Math.max(below, ((bowOpts(o, it).tailLength + 8) / 100) * (it.size ?? BOW_ITEM_SIZE) + 1);
    if (it.kind === "ornament") {
      const w = BALL_UNITS * (it.size ?? BALL_ITEM_SIZE);
      below = Math.max(below, w * ballAspect(ballOpts(it, "#d62839", w)) + 0.5);
    }
  }
  return baseY(o) + o.sag + below;
}
export function garlandAspect(o: GarlandOptions) {
  return totalH(o) / 100;
}

function Garland({ options: o, width, height, uid: u, card }: FigureProps<GarlandOptions>) {
  const sw = nSwags(o);
  const y0 = baseY(o);
  const T = o.thickness;
  const H = totalH(o);
  const hr = (a: number, b: number, c: number) => rng(((o.seed * 7919 + a) * 1031 + b) * 1033 + c * 17 + 1)();
  const items = itemsOf(o);

  const css = `
    .${u}l{animation:${u}tw 1.9s ease-in-out infinite}
    @keyframes ${u}tw{0%,100%{opacity:.4}50%{opacity:1}}
    ${reduceMotionCss(`.${u}l`)}`;

  type Sw = { p0: [number, number]; p1: [number, number]; p2: [number, number] };
  const swags: Sw[] = [];
  for (let i = 0; i < sw; i++) {
    const x0 = (100 * i) / sw;
    const x1 = (100 * (i + 1)) / sw;
    swags.push({ p0: [x0, y0], p1: [(x0 + x1) / 2, y0 + o.sag * 2], p2: [x1, y0] });
  }
  const at = (s: Sw, t: number) => {
    const x = (1 - t) * (1 - t) * s.p0[0] + 2 * (1 - t) * t * s.p1[0] + t * t * s.p2[0];
    const y = (1 - t) * (1 - t) * s.p0[1] + 2 * (1 - t) * t * s.p1[1] + t * t * s.p2[1];
    const dx = 2 * (1 - t) * (s.p1[0] - s.p0[0]) + 2 * t * (s.p2[0] - s.p1[0]);
    const dy = 2 * (1 - t) * (s.p1[1] - s.p0[1]) + 2 * t * (s.p2[1] - s.p1[1]);
    const n = Math.hypot(dx, dy) || 1;
    return { x, y, tx: dx / n, ty: dy / n };
  };
  /** A point on the garland by its position across the edge: x runs linearly along each swag. */
  const onRope = (a: number) => {
    const p = clamp01(a);
    const si = Math.min(sw - 1, Math.floor(p * sw));
    return at(swags[si], clamp01(p * sw - si));
  };
  const arcLen = (s: Sw) => {
    let L = 0;
    let p = at(s, 0);
    for (let i = 1; i <= 24; i++) {
      const q = at(s, i / 24);
      L += Math.hypot(q.x - p.x, q.y - p.y);
      p = q;
    }
    return L;
  };

  const spread = o.style === "pine" ? 1.2 : o.style === "tinsel" ? 3.0 : 2.1;
  const nLen = (o.style === "pine" ? 3.6 : o.style === "tinsel" ? 1.8 : 2.7) * (0.6 + (0.4 * T) / 4);
  const dark = darken(o.color, 0.4);
  const mid = o.color;
  const light = o.tipColor;
  const tips = lighten(o.tipColor, o.style === "tinsel" ? 0.55 : 0.4);

  const back: React.ReactNode[] = [];
  const front: React.ReactNode[] = [];
  const ropes: React.ReactNode[] = [];

  swags.forEach((s, si) => {
    const L = arcLen(s);
    ropes.push(<path key={`r${si}`} d={`M${f2(s.p0[0])} ${f2(s.p0[1])} Q${f2(s.p1[0])} ${f2(s.p1[1])} ${f2(s.p2[0])} ${f2(s.p2[1])}`} fill="none" stroke={dark} strokeWidth={T * 0.95} strokeLinecap="round" />);
    const pts = Math.max(10, Math.round(L * 2.6 * o.fullness));
    for (let k = 0; k <= pts; k++) {
      const t = k / pts;
      const p = at(s, t);
      let nx = -p.ty;
      let ny = p.tx;
      if (ny < 0) {
        nx = -nx;
        ny = -ny;
      }
      const per = o.style === "tinsel" ? 5 : 6;
      for (let j = 0; j < per; j++) {
        const r1 = hr(si, k, j * 3);
        const r2 = hr(si, k, j * 3 + 1);
        const r3 = hr(si, k, j * 3 + 2);
        const ang = Math.atan2(ny, nx) + (r1 - 0.5) * spread * 1.6;
        const off = (r2 - 0.5) * T * 0.8;
        const sx = p.x + p.tx * (r3 - 0.5) * (L / pts) * 2 + nx * off * 0.2;
        const sy = p.y + p.ty * (r3 - 0.5) * (L / pts) * 2 + ny * off * 0.2;
        const len = nLen * (0.55 + r2 * 0.75) * (T / 4.2 + 0.4);
        const ex = sx + Math.cos(ang) * len;
        const ey = sy + Math.sin(ang) * len;
        const down = Math.sin(ang);
        const tone = r3 * 0.6 + (1 - down) * 0.25;
        const col = tone < 0.3 ? dark : tone < 0.62 ? mid : tone < 0.88 ? light : tips;
        const el = <line key={`n${si}_${k}_${j}`} x1={f2(sx)} y1={f2(sy)} x2={f2(ex)} y2={f2(ey)} stroke={col} strokeWidth={o.style === "tinsel" ? 0.42 : 0.5} strokeLinecap="round" />;
        (tone < 0.5 ? back : front).push(el);
        if (o.snow > 0 && down < 0.35 && r1 > 1 - o.snow * 0.45 && o.style !== "tinsel") front.push(<circle key={`sn${si}_${k}_${j}`} cx={f2(ex)} cy={f2(ey)} r={0.38 + r2 * 0.3} fill="#fff" opacity={0.85} />);
      }
    }
  });

  /* ── items ─────────────────────────────────────────────────────────────────────────────────── */
  const bulb = (x: number, y: number, col: string, size: number, key: string, delay: number) => {
    const id = `${u}lg${key}`;
    return (
      <g key={key} className={o.twinkle ? `${u}l` : undefined} style={{ animationDelay: `${f2(-delay)}s` }}>
        <defs>
          <radialGradient id={id}>
            <stop offset="0" stopColor="#fff" stopOpacity={1} />
            <stop offset="0.25" stopColor={lighten(col, 0.4)} stopOpacity={0.95} />
            <stop offset="0.6" stopColor={col} stopOpacity={0.4} />
            <stop offset="1" stopColor={col} stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={f2(x)} cy={f2(y + T * 0.2)} r={f2(3.4 * size)} fill={`url(#${id})`} />
        <circle cx={f2(x)} cy={f2(y + T * 0.2)} r={f2(0.8 * size)} fill={lighten(col, 0.7)} />
      </g>
    );
  };

  const deco: React.ReactNode[] = [];
  const lightLayer: React.ReactNode[] = [];
  const marks: React.ReactNode[] = [];
  let oi = 0;
  let li = 0;
  items.forEach((it, idx) => {
    const key = `i${idx}`;
    const hl = o.highlight === idx;
    if (it.kind === "lights") {
      const cols = it.colors && it.colors.length ? it.colors : o.lightColors;
      const n = Math.max(1, Math.round(it.count));
      for (let i = 0; i < n; i++) {
        const p = onRope(it.from + ((it.to - it.from) * (i + 0.5)) / n);
        lightLayer.push(bulb(p.x, p.y, cols[(li + i) % Math.max(1, cols.length)] ?? "#fff", 1, `${key}_${i}`, hr(400, idx * 64 + i, 0) * 2.2));
      }
      li += n;
      if (hl) {
        for (const a of [it.from, it.to]) {
          const p = onRope(a);
          marks.push(<line key={`m${key}${a}`} x1={f2(p.x)} y1={f2(p.y - 4)} x2={f2(p.x)} y2={f2(p.y + 5)} stroke="#4f8cff" strokeWidth={0.5} strokeDasharray="1 0.8" />);
        }
      }
      return;
    }
    const p = onRope(it.at);
    const dy = "dy" in it && it.dy ? it.dy : 0;
    const px = p.x;
    const py = p.y + dy;
    if (it.kind === "cone") {
      const sz = it.size ?? 1;
      const r = (2.6 + hr(100, idx, 4) * 0.5) * sz;
      const rot = it.rotate ?? (hr(100, idx, 5) - 0.5) * 30;
      const id = `${u}c${idx}`;
      const rows: React.ReactNode[] = [];
      for (let a = 0; a < 5; a++) for (let b = -1; b < 3; b++) rows.push(<path key={`${a}${b}`} d={`M${f2(-r * 0.62 + b * r * 0.62 + (a % 2) * 0.31)} ${f2(-r * 1.3 + a * r * 0.58)} q${f2(r * 0.31)} ${f2(r * 0.48)} ${f2(r * 0.62)} 0`} fill="none" stroke={a % 2 ? "#3d2414" : "#2b190d"} strokeWidth={0.4} strokeLinecap="round" />);
      deco.push(
        <g key={key} transform={`translate(${f2(px)} ${f2(py + 0.8 + r * 0.55)}) rotate(${f2(rot)})`}>
          <defs>
            <clipPath id={`${id}k`}>
              <ellipse cx={0} cy={0} rx={r * 0.9} ry={r * 1.4} />
            </clipPath>
            <radialGradient id={id} cx="0.35" cy="0.3" r="0.9">
              <stop offset="0" stopColor="#b98458" />
              <stop offset="0.5" stopColor="#7a4a28" />
              <stop offset="1" stopColor="#35200f" />
            </radialGradient>
          </defs>
          <ellipse cx={0} cy={0} rx={r * 0.9} ry={r * 1.4} fill={alpha("#000", 0.3)} transform="translate(0.4 0.6)" />
          <ellipse cx={0} cy={0} rx={r * 0.9} ry={r * 1.4} fill={`url(#${id})`} stroke="#2b190d" strokeWidth={0.3} />
          <g clipPath={`url(#${id}k)`}>{rows}</g>
          <ellipse cx={-r * 0.3} cy={-r * 0.6} rx={r * 0.25} ry={r * 0.5} fill="#fff" opacity={0.25} />
        </g>,
      );
      if (hl) marks.push(<circle key={`m${key}`} cx={f2(px)} cy={f2(py + r * 0.9)} r={f2(r * 1.9)} fill="none" stroke="#4f8cff" strokeWidth={0.5} strokeDasharray="1 0.8" />);
    } else if (it.kind === "berries") {
      const sz = it.size ?? 1;
      const col = it.color ?? o.berryColor;
      const n = Math.max(1, Math.min(6, Math.round(it.count ?? 3)));
      const spots: [number, number][] = [[0, 0.4], [1.9, 0.9], [-1.9, 0.8], [0.1, -1.2], [1, 2.1], [-1, 2]];
      const els: React.ReactNode[] = [];
      for (let i = 0; i < n; i++) {
        const r = (1.05 - i * 0.03) * sz;
        const x = px + spots[i][0] * sz;
        const y = py + spots[i][1] * sz;
        const id = `${u}bb${idx}_${i}`;
        els.push(
          <g key={i}>
            <defs>
              <radialGradient id={id} cx="0.35" cy="0.3" r="0.85">
                <stop offset="0" stopColor={lighten(col, 0.65)} />
                <stop offset="0.5" stopColor={col} />
                <stop offset="1" stopColor={darken(col, 0.55)} />
              </radialGradient>
            </defs>
            <circle cx={f2(x)} cy={f2(y)} r={f2(r)} fill={`url(#${id})`} stroke={alpha("#000", 0.3)} strokeWidth={0.15} />
            <circle cx={f2(x - r * 0.35)} cy={f2(y - r * 0.4)} r={f2(r * 0.22)} fill="#fff" opacity={0.85} />
          </g>,
        );
      }
      deco.push(<g key={key}>{els}</g>);
      if (hl) marks.push(<circle key={`m${key}`} cx={f2(px)} cy={f2(py + 0.6)} r={f2(4.2 * sz)} fill="none" stroke="#4f8cff" strokeWidth={0.5} strokeDasharray="1 0.8" />);
    } else if (it.kind === "ornament") {
      const sz = it.size ?? BALL_ITEM_SIZE;
      const w = BALL_UNITS * sz;
      const fallback = o.ornamentColors.length ? o.ornamentColors[oi++ % o.ornamentColors.length] : "#d62839";
      const bo = ballOpts(it, fallback, w);
      const hgt = w * ballAspect(bo);
      const Ball = ChristmasBallDef.Component;
      deco.push(
        <g key={key} transform={`translate(${f2(px - w / 2)} ${f2(py)})`}>
          <Ball options={bo} width={w} height={hgt} card={card} uid={`${u}ba${idx}`} />
        </g>,
      );
      if (hl) marks.push(<circle key={`m${key}`} cx={f2(px)} cy={f2(py + hgt * 0.55)} r={f2(w * 0.7)} fill="none" stroke="#4f8cff" strokeWidth={0.5} strokeDasharray="1 0.8" />);
    } else if (it.kind === "bow") {
      const sz = it.size ?? BOW_ITEM_SIZE;
      const bo = bowOpts(o, it);
      const hgt = sz * bowAspect(bo);
      const Bow = ChristmasBowDef.Component;
      const ky = (sz * 40) / 100;
      deco.push(
        <g key={key} transform={`translate(${f2(px - sz / 2)} ${f2(py - ky)}) rotate(${it.rotate ?? 0} ${f2(sz / 2)} ${f2(ky)})`}>
          <Bow options={bo} width={sz} height={hgt} card={card} uid={`${u}bo${idx}`} />
        </g>,
      );
      if (hl) marks.push(<circle key={`m${key}`} cx={f2(px)} cy={f2(py)} r={f2(sz * 0.6)} fill="none" stroke="#4f8cff" strokeWidth={0.5} strokeDasharray="1 0.8" />);
    } else if (it.kind === "light") {
      const cols = o.lightColors;
      const col = it.color ?? cols[li++ % Math.max(1, cols.length)] ?? "#fff";
      lightLayer.push(bulb(px, py, col, it.size ?? 1, key, hr(400, idx, 0) * 2.2));
      if (hl) marks.push(<circle key={`m${key}`} cx={f2(px)} cy={f2(py + T * 0.2)} r={4} fill="none" stroke="#4f8cff" strokeWidth={0.5} strokeDasharray="1 0.8" />);
    }
  });

  return (
    <svg width={width} height={height} viewBox={`0 0 100 ${f2(H)}`} preserveAspectRatio="none" style={{ overflow: "visible", display: "block" }}>
      <style>{css}</style>
      {ropes}
      {back}
      {front}
      {lightLayer}
      {deco}
      {marks}
    </svg>
  );
}

export const ChristmasGarlandDef: FigureDef<GarlandOptions> = {
  name: "garland",
  label: "Garland",
  blurb: "A fir garland swag along an edge. Place cones, berries, ornaments, bows and lights exactly where you want them.",
  Component: Garland,
  defaults: GARLAND_DEFAULTS,
  defaultSize: 340,
  defaultMode: "hang",
  defaultEdge: "top",
  spans: true,
  aspect: garlandAspect,
  anchors: () => ({ top: [0.5, 0], bottom: [0.5, 1], center: [0.5, 0.5] }),
  controls: [
    { kind: "choice", key: "style", label: "Style", group: "Garland", options: [["fir", "Fir"], ["pine", "Long pine"], ["tinsel", "Tinsel"]] },
    { kind: "slider", key: "swags", label: "Swags", group: "Garland", min: 1, max: MAX_SW, step: 1 },
    { kind: "slider", key: "sag", label: "Sag (% of edge)", group: "Garland", min: 1, max: 20, step: 0.5 },
    { kind: "slider", key: "thickness", label: "Thickness", group: "Garland", min: 2, max: 9, step: 0.1 },
    { kind: "slider", key: "fullness", label: "Fullness", group: "Garland", min: 0.4, max: 1.6, step: 0.05 },
    { kind: "color", key: "color", label: "Foliage", group: "Colors" },
    { kind: "color", key: "tipColor", label: "Tips", group: "Colors" },
    { kind: "slider", key: "snow", label: "Snow", group: "Colors", min: 0, max: 1, step: 0.05, when: (o) => o.style !== "tinsel" },
    // even-spaced layout: only while the items are automatic
    { kind: "slider", key: "cones", label: "Pinecones", group: "Even layout", min: 0, max: 16, step: 1, when: (o) => !o.items?.length },
    { kind: "slider", key: "ornaments", label: "Ornaments", group: "Even layout", min: 0, max: 16, step: 1, when: (o) => !o.items?.length },
    { kind: "slider", key: "berries", label: "Berries", group: "Even layout", min: 0, max: 40, step: 1, when: (o) => !o.items?.length },
    { kind: "switch", key: "bows", label: "Bows at the swags", group: "Even layout", when: (o) => !o.items?.length },
    { kind: "switch", key: "lights", label: "String of lights", group: "Even layout", when: (o) => !o.items?.length },
    { kind: "slider", key: "lightCount", label: "Light count", group: "Even layout", min: 2, max: 48, step: 1, when: (o) => !o.items?.length && o.lights },
    // defaults used by new items
    { kind: "color", key: "berryColor", label: "Berry color", group: "Default colors" },
    { kind: "colors", key: "ornamentColors", label: "Ornament colors", group: "Default colors", min: 1, max: 6 },
    { kind: "color", key: "bowColor", label: "Bow color", group: "Default colors" },
    { kind: "colors", key: "lightColors", label: "Light colors", group: "Default colors", min: 1, max: 8 },
    { kind: "switch", key: "twinkle", label: "Twinkle lights", group: "Default colors" },
    { kind: "seed", key: "seed", group: "Garland", label: "Needle shuffle" },
  ],
  presets: [
    { name: "Classic", options: {} },
    { name: "Gold & red", options: { cones: 4, berries: 0, ornaments: 8, ornamentColors: ["#f1c75b", "#c8102e"], lights: false, bowColor: "#c8102e", snow: 0 } },
    { name: "Snowy", options: { snow: 1, color: "#2c6b55", tipColor: "#8fc4b0", lightColors: ["#ffffff", "#cfe9ff"], cones: 6, ornaments: 0, bowColor: "#3b6fb8" } },
    { name: "Long pine", options: { style: "pine", swags: 2, sag: 9, berries: 4, ornaments: 0, cones: 7 } },
    { name: "Tinsel", options: { style: "tinsel", color: "#b8860b", tipColor: "#ffe08a", cones: 0, berries: 0, ornaments: 6, ornamentColors: ["#c8102e", "#1f7a45"], lights: false, bowColor: "#1f7a45", thickness: 3.2 } },
    { name: "One big swag", options: { swags: 1, sag: 13, thickness: 5.5, bows: true, lightCount: 18 } },
  ],
};

export default Garland;
