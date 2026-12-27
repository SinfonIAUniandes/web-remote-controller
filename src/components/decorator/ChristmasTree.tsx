"use client";

import { alpha, darken, f2, lighten, reduceMotionCss, rng, shade } from "./decor-utils";
import type { FigureDef, FigureProps } from "./decor-types";
import { StarShape } from "./ChristmasStar";

/**
 * ChristmasTree: a layered fir with lit tiers, garland swags, ornaments, twinkling lights, snow, a topper
 * (star or bow) and a base (trunk, pot, presents or a snow mound).
 */

export type TreeOptions = {
  tiers: number;
  style: "layered" | "pine" | "round";
  /** Height of the foliage, in box units (the tree is 100 wide). */
  height: number;
  color: string;
  snow: number;
  garland: "none" | "beads" | "tinsel" | "ribbon";
  garlandColor: string;
  lights: boolean;
  lightColors: string[];
  twinkle: boolean;
  ornaments: number;
  ornamentSize: number;
  ornamentColors: string[];
  topper: "star" | "bow" | "none";
  topperColor: string;
  base: "trunk" | "pot" | "gifts" | "snow";
  potColor: string;
  trunkColor: string;
  seed: number;
};

export const TREE_DEFAULTS: TreeOptions = {
  tiers: 4,
  style: "layered",
  height: 118,
  color: "#1f7a4d",
  snow: 0.55,
  garland: "beads",
  garlandColor: "#f1c75b",
  lights: true,
  lightColors: ["#ff4d5e", "#ffd34d", "#5ec8ff", "#7dff8a"],
  twinkle: true,
  ornaments: 9,
  ornamentSize: 1,
  ornamentColors: ["#d62839", "#f1c75b", "#e8e8f2", "#3a6ee8"],
  topper: "star",
  topperColor: "#f7c83a",
  base: "pot",
  potColor: "#b3472f",
  trunkColor: "#6b4226",
  seed: 7,
};

const TRUNK_H = 11;
const MAX_ORN = 28;

function dims(o: TreeOptions) {
  const topH = o.topper === "none" ? 3 : 25;
  const bodyTop = topH;
  const bodyBottom = bodyTop + o.height;
  const below = o.base === "pot" ? 25 : o.base === "gifts" ? 16 : o.base === "snow" ? 9 : TRUNK_H + 2;
  return { topH, bodyTop, bodyBottom, below, H: bodyBottom + below };
}

export function treeAspect(o: TreeOptions) {
  return dims(o).H / 100;
}

function tierGeom(o: TreeOptions, i: number) {
  const n = o.tiers;
  const { bodyTop, bodyBottom } = dims(o);
  const step = o.height / (n - 1 + 1.6);
  const th = step * 1.6;
  const top = bodyTop + i * step;
  const bot = i === n - 1 ? bodyBottom : top + th;
  const t = n === 1 ? 1 : (i + 1) / n;
  const w = 13 + (50 - 13) * Math.pow(t, 0.92);
  return { top, bot: Math.min(bot, bodyBottom), th: bot - top, w };
}

function tierPath(style: TreeOptions["style"], cx: number, top: number, bot: number, w: number) {
  const th = bot - top;
  if (style === "round") {
    return `M${cx} ${f2(top)} C${f2(cx + w * 0.3)} ${f2(top + th * 0.02)} ${f2(cx + w * 1.02)} ${f2(bot - th * 0.38)} ${f2(cx + w)} ${f2(bot - 5)} C${f2(cx + w)} ${f2(bot + 3)} ${f2(cx - w)} ${f2(bot + 3)} ${f2(cx - w)} ${f2(bot - 5)} C${f2(cx - w * 1.02)} ${f2(bot - th * 0.38)} ${f2(cx - w * 0.3)} ${f2(top + th * 0.02)} ${cx} ${f2(top)} Z`;
  }
  if (style === "pine") {
    const pts: [number, number][] = [[cx, top]];
    const m = 5;
    for (let j = 1; j <= m; j++) {
      const f = j / m;
      pts.push([cx + w * f * 0.78, top + th * (f - 0.07)]);
      pts.push([cx + w * f * 0.93, top + th * (f - 0.01)]);
      if (j < m) pts.push([cx + w * f * 0.8, top + th * (f + 0.03)]);
    }
    // jagged bottom edge back to the left
    const k = Math.max(4, Math.round(w / 5.5));
    for (let j = 1; j <= k * 2; j++) {
      const x = cx + w - ((w * 2) * j) / (k * 2);
      pts.push([x, bot - (j % 2 ? 0 : 6)]);
    }
    for (let j = m; j >= 1; j--) {
      const f = j / m;
      if (j < m) pts.push([cx - w * f * 0.8, top + th * (f + 0.03)]);
      pts.push([cx - w * f * 0.93, top + th * (f - 0.01)]);
      pts.push([cx - w * f * 0.78, top + th * (f - 0.07)]);
    }
    return "M" + pts.map((p) => `${f2(p[0])} ${f2(p[1])}`).join("L") + "Z";
  }
  // layered, with a scalloped skirt
  const k = Math.max(3, Math.round(w / 9));
  const yb = bot - 3;
  let d = `M${cx} ${f2(top)} C${f2(cx + w * 0.2)} ${f2(top + th * 0.3)} ${f2(cx + w * 0.78)} ${f2(top + th * 0.74)} ${f2(cx + w)} ${f2(yb)}`;
  for (let j = 0; j < k; j++) {
    const xa = cx + w - ((w * 2) * j) / k;
    const xb = cx + w - ((w * 2) * (j + 1)) / k;
    d += ` Q${f2((xa + xb) / 2)} ${f2(yb + 9)} ${f2(xb)} ${f2(yb)}`;
  }
  d += ` C${f2(cx - w * 0.78)} ${f2(top + th * 0.74)} ${f2(cx - w * 0.2)} ${f2(top + th * 0.3)} ${cx} ${f2(top)} Z`;
  return d;
}

function Ornament({ x, y, r, color, id }: { x: number; y: number; r: number; color: string; id: string }) {
  return (
    <g>
      <defs>
        <radialGradient id={id} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={lighten(color, 0.7)} />
          <stop offset="0.35" stopColor={color} />
          <stop offset="1" stopColor={darken(color, 0.5)} />
        </radialGradient>
      </defs>
      <rect x={f2(x - r * 0.28)} y={f2(y - r * 1.28)} width={f2(r * 0.56)} height={f2(r * 0.4)} fill="#d9b25a" />
      <circle cx={f2(x)} cy={f2(y)} r={f2(r)} fill={`url(#${id})`} stroke={alpha("#000", 0.2)} strokeWidth={0.3} />
      <circle cx={f2(x - r * 0.38)} cy={f2(y - r * 0.4)} r={f2(r * 0.22)} fill="#fff" opacity={0.9} />
    </g>
  );
}

function Tree({ options: o, width, height, uid: u }: FigureProps<TreeOptions>) {
  const cx = 50;
  const d = dims(o);
  const { H, bodyBottom, topH } = d;
  const n = Math.max(2, Math.min(7, Math.round(o.tiers)));
  const oo = { ...o, tiers: n };
  const rand = rng(o.seed);

  // fixed draw order: ornament slots, then needle strokes, then light phases
  const orn = Array.from({ length: MAX_ORN }, () => ({ t: rand(), fy: 0.3 + rand() * 0.5, fx: rand() * 2 - 1, c: rand(), r: rand() }));
  const needles = Array.from({ length: 7 }, () => Array.from({ length: 46 }, () => ({ fx: rand() * 2 - 1, fy: rand(), len: 4 + rand() * 5, a: rand(), tone: rand() })));
  const phases = Array.from({ length: 60 }, () => rand() * 2.4);

  const css = `
    .${u}l{animation:${u}tw 1.8s ease-in-out infinite}
    @keyframes ${u}tw{0%,100%{opacity:.35}50%{opacity:1}}
    .${u}g{animation:${u}p 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
    @keyframes ${u}p{0%,100%{opacity:.75;transform:scale(.96)}50%{opacity:1;transform:scale(1.06)}}
    ${reduceMotionCss(`.${u}l,.${u}g`)}`;

  const tiers = [];
  const decor = [];
  let lightIdx = 0;

  for (let i = n - 1; i >= 0; i--) {
    const { top, bot, th, w } = tierGeom(oo, i);
    const c = shade(o.color, 0.1 - (0.18 * i) / Math.max(1, n - 1));
    const path = tierPath(o.style, cx, top, bot, w);
    const gid = `${u}t${i}`;
    const cid = `${u}c${i}`;
    const needleEls = needles[i].map((nd, k) => {
      const f = nd.fy;
      const wy = (o.style === "round" ? 0.9 : 0.88) * w * (0.15 + f * 0.85);
      const x = cx + nd.fx * wy;
      const y = top + f * th * 0.92 + 2;
      const dir = nd.fx >= 0 ? 1 : -1;
      const ang = (0.55 + nd.a * 0.7) * dir;
      const x2 = x + Math.sin(ang) * nd.len;
      const y2 = y + Math.cos(ang) * nd.len;
      const lit = nd.fx < 0.1;
      return <line key={k} x1={f2(x)} y1={f2(y)} x2={f2(x2)} y2={f2(y2)} stroke={lit ? lighten(c, 0.35) : darken(c, 0.4)} strokeOpacity={lit ? 0.22 + nd.tone * 0.2 : 0.25 + nd.tone * 0.25} strokeWidth={0.9} strokeLinecap="round" />;
    });
    tiers.push(
      <g key={`tier${i}`} filter={i > 0 || true ? `url(#${u}ds)` : undefined}>
        <defs>
          <linearGradient id={gid} x1="0" x2="1" y1="0" y2="0.2">
            <stop offset="0" stopColor={lighten(c, 0.26)} />
            <stop offset="0.42" stopColor={c} />
            <stop offset="1" stopColor={darken(c, 0.34)} />
          </linearGradient>
          <clipPath id={cid}>
            <path d={path} />
          </clipPath>
        </defs>
        <path d={path} fill={`url(#${gid})`} stroke={darken(c, 0.45)} strokeWidth={0.7} strokeLinejoin="round" />
        <g clipPath={`url(#${cid})`}>
          {needleEls}
          {/* shade under the skirt of the tier above is cast by the drop shadow; here, a soft dark base */}
          <rect x={0} y={f2(bot - th * 0.18)} width={100} height={f2(th * 0.25)} fill={alpha("#000", 0.16)} />
          {/* snow frosting along the skirt */}
          {o.snow > 0 && (
            <path d={path} fill="none" stroke="#fff" strokeOpacity={0.5 + 0.5 * o.snow} strokeWidth={o.style === "layered" ? 1.2 + o.snow * 4.2 : 0.8 + o.snow * 2.4} strokeLinejoin="round" strokeDasharray={o.style === "layered" ? `${f2(5 + o.snow * 9)} ${f2(2.6 - o.snow * 1.8)}` : undefined} transform={`translate(0 ${f2(-1.2)})`} style={{ mixBlendMode: "normal" }} />
          )}
          {o.snow > 0 && i === 0 && <path d={`M${cx} ${f2(top - 1)} L${f2(cx + w * 0.55)} ${f2(top + th * 0.5)} Q${cx} ${f2(top + th * 0.36)} ${f2(cx - w * 0.55)} ${f2(top + th * 0.5)} Z`} fill="#fff" opacity={0.55 + 0.4 * o.snow} />}
        </g>
      </g>,
    );

    // garland swag + lights for this tier
    const sy = top + th * (o.style === "pine" ? 0.58 : 0.55);
    const wy = w * (0.14 + 0.62 * 0.55 + 0.2) * 0.86;
    const sag = th * 0.2;
    const p0: [number, number] = [cx - wy, sy - th * 0.02];
    const p1: [number, number] = [cx, sy + sag * 2];
    const p2: [number, number] = [cx + wy, sy - th * 0.02];
    const q = (t: number): [number, number] => [(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]];
    const gd = `M${f2(p0[0])} ${f2(p0[1])} Q${f2(p1[0])} ${f2(p1[1])} ${f2(p2[0])} ${f2(p2[1])}`;
    const gs: React.ReactNode[] = [];
    if (o.garland === "ribbon") {
      gs.push(<path key="r0" d={gd} fill="none" stroke={darken(o.garlandColor, 0.4)} strokeWidth={4.2} strokeLinecap="round" />);
      gs.push(<path key="r1" d={gd} fill="none" stroke={o.garlandColor} strokeWidth={3.4} strokeLinecap="round" />);
      gs.push(<path key="r2" d={gd} fill="none" stroke={lighten(o.garlandColor, 0.5)} strokeWidth={0.9} strokeLinecap="round" transform="translate(0 -0.7)" />);
    } else if (o.garland === "tinsel") {
      gs.push(<path key="t0" d={gd} fill="none" stroke={darken(o.garlandColor, 0.35)} strokeWidth={3.8} strokeLinecap="round" strokeDasharray="1 1.1" />);
      gs.push(<path key="t1" d={gd} fill="none" stroke={lighten(o.garlandColor, 0.35)} strokeWidth={2.6} strokeLinecap="round" strokeDasharray="0.9 1.5" />);
      gs.push(<path key="t2" d={gd} fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={0.8} strokeLinecap="round" strokeDasharray="0.5 4" />);
    } else if (o.garland === "beads") {
      const m = Math.max(5, Math.round(wy / 3.2));
      gs.push(<path key="bw" d={gd} fill="none" stroke={darken(o.garlandColor, 0.5)} strokeWidth={0.5} />);
      for (let k = 0; k <= m; k++) {
        const [x, y] = q(k / m);
        gs.push(<circle key={`b${k}`} cx={f2(x)} cy={f2(y)} r={1.7} fill={o.garlandColor} stroke={darken(o.garlandColor, 0.45)} strokeWidth={0.35} />);
        gs.push(<circle key={`bh${k}`} cx={f2(x - 0.5)} cy={f2(y - 0.55)} r={0.5} fill="#fff" opacity={0.85} />);
      }
    }
    decor.push(<g key={`gar${i}`}>{gs}</g>);

    if (o.lights) {
      const m = Math.max(3, Math.round(wy / 6));
      const bulbs = [];
      for (let k = 0; k < m; k++) {
        const [x, y] = q((k + 0.5) / m);
        const col = o.lightColors[(lightIdx + k) % Math.max(1, o.lightColors.length)] ?? "#fff";
        const ph = phases[(lightIdx + k) % phases.length];
        const lid = `${u}b${i}_${k}`;
        const by = y + 2.4;
        bulbs.push(
          <g key={k} className={o.twinkle ? `${u}l` : undefined} style={{ animationDelay: `${f2(-ph)}s` }}>
            <defs>
              <radialGradient id={lid}>
                <stop offset="0" stopColor="#fff" stopOpacity={0.95} />
                <stop offset="0.2" stopColor={lighten(col, 0.4)} stopOpacity={0.9} />
                <stop offset="0.5" stopColor={col} stopOpacity={0.45} />
                <stop offset="1" stopColor={col} stopOpacity={0} />
              </radialGradient>
            </defs>
            <circle cx={f2(x)} cy={f2(by)} r={5.2} fill={`url(#${lid})`} />
            <ellipse cx={f2(x)} cy={f2(by)} rx={1.1} ry={1.6} fill={lighten(col, 0.65)} />
          </g>,
        );
      }
      lightIdx += m;
      decor.push(
        <g key={`lt${i}`}>
          <path d={gd} fill="none" stroke={alpha("#0b2a1c", 0.7)} strokeWidth={0.6} transform="translate(0 1.2)" opacity={o.garland === "none" ? 1 : 0} />
          {bulbs}
        </g>,
      );
    }
  }

  // ornaments: use the first `ornaments` slots
  const ornEls = orn.slice(0, Math.round(o.ornaments)).map((s, k) => {
    const ti = k % n;
    const { top, th, w } = tierGeom(oo, ti);
    const y = top + th * (0.25 + s.fy * 0.55) + 4;
    const wy = w * (0.15 + (0.25 + s.fy * 0.55) * 0.85) * 0.78;
    const sx = (((k * 0.618034 + s.fx * 0.12) % 1) + 1) % 1 * 2 - 1;
    const x = cx + sx * wy;
    const col = o.ornamentColors.length ? o.ornamentColors[Math.floor(s.c * o.ornamentColors.length) % o.ornamentColors.length] : "#d62839";
    return <Ornament key={k} x={x} y={y} r={(3 + s.r * 1.6) * o.ornamentSize} color={col} id={`${u}o${k}`} />;
  });

  // trunk (behind the tiers)
  const trunk = (
    <g>
      <defs>
        <linearGradient id={`${u}tr`} x1="0" x2="1">
          <stop offset="0" stopColor={lighten(o.trunkColor, 0.18)} />
          <stop offset="0.5" stopColor={o.trunkColor} />
          <stop offset="1" stopColor={darken(o.trunkColor, 0.4)} />
        </linearGradient>
        <filter id={`${u}ds`} x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="2.4" stdDeviation="1.6" floodColor="#02140c" floodOpacity="0.5" />
        </filter>
      </defs>
      <rect x={43.5} y={f2(bodyBottom - 6)} width={13} height={TRUNK_H + 6} fill={`url(#${u}tr)`} stroke={darken(o.trunkColor, 0.5)} strokeWidth={0.5} />
      <line x1={47} y1={f2(bodyBottom + 1)} x2={47} y2={f2(bodyBottom + TRUNK_H - 1)} stroke={alpha("#000", 0.25)} strokeWidth={0.5} />
      <line x1={52} y1={f2(bodyBottom + 2)} x2={52} y2={f2(bodyBottom + TRUNK_H)} stroke={alpha("#000", 0.2)} strokeWidth={0.5} />
    </g>
  );

  const by = bodyBottom;
  let base: React.ReactNode = null;
  if (o.base === "pot") {
    const pc = o.potColor;
    base = (
      <g>
        <defs>
          <linearGradient id={`${u}pt`} x1="0" x2="1">
            <stop offset="0" stopColor={lighten(pc, 0.3)} />
            <stop offset="0.45" stopColor={pc} />
            <stop offset="1" stopColor={darken(pc, 0.42)} />
          </linearGradient>
        </defs>
        <path d={`M33 ${f2(by + 5)} L67 ${f2(by + 5)} L63 ${f2(by + 23)} Q63 ${f2(by + 25)} 61 ${f2(by + 25)} L39 ${f2(by + 25)} Q37 ${f2(by + 25)} 37 ${f2(by + 23)} Z`} fill={`url(#${u}pt)`} stroke={darken(pc, 0.5)} strokeWidth={0.6} />
        <rect x={31} y={f2(by + 2)} width={38} height={6.5} rx={2} fill={`url(#${u}pt)`} stroke={darken(pc, 0.5)} strokeWidth={0.6} />
        <rect x={33} y={f2(by + 3)} width={20} height={1.3} rx={0.6} fill="#fff" opacity={0.35} />
        {o.snow > 0 && <path d={`M32 ${f2(by + 2.4)} Q40 ${f2(by - 3)} 50 ${f2(by - 1)} Q60 ${f2(by - 4)} 68 ${f2(by + 2.4)} Z`} fill="#fff" opacity={0.5 + 0.4 * o.snow} />}
      </g>
    );
  } else if (o.base === "gifts") {
    const gifts = [
      { x: 18, w: 28, h: 13, c: "#c0273a", r: "#f1c75b" },
      { x: 52, w: 24, h: 10, c: "#2f6fcb", r: "#f6ead0" },
      { x: 40, w: 17, h: 9, c: "#e8e2d0", r: "#c0273a" },
    ];
    base = (
      <g>
        {gifts.map((gf, k) => {
          const y = by + 14 - gf.h - (k === 2 ? 6 : 0);
          const gid = `${u}gf${k}`;
          return (
            <g key={k}>
              <defs>
                <linearGradient id={gid} x1="0" x2="1">
                  <stop offset="0" stopColor={lighten(gf.c, 0.25)} />
                  <stop offset="0.6" stopColor={gf.c} />
                  <stop offset="1" stopColor={darken(gf.c, 0.35)} />
                </linearGradient>
              </defs>
              <rect x={gf.x} y={f2(y)} width={gf.w} height={gf.h} rx={1} fill={`url(#${gid})`} stroke={darken(gf.c, 0.5)} strokeWidth={0.5} />
              <rect x={f2(gf.x + gf.w / 2 - 1.8)} y={f2(y)} width={3.6} height={gf.h} fill={gf.r} />
              <rect x={gf.x} y={f2(y + gf.h / 2 - 1.5)} width={gf.w} height={3} fill={gf.r} opacity={0.9} />
              <path d={`M${f2(gf.x + gf.w / 2)} ${f2(y)} q-6 -6 -4.5 -1.5 q1 3 4.5 1.5 q3.5 1.5 4.5 -1.5 q1.5 -4.5 -4.5 1.5 Z`} fill={gf.r} stroke={darken(gf.r, 0.35)} strokeWidth={0.4} />
            </g>
          );
        })}
      </g>
    );
  } else if (o.base === "snow") {
    base = (
      <g>
        <defs>
          <linearGradient id={`${u}sn`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#c9d8ee" />
          </linearGradient>
        </defs>
        <path d={`M10 ${f2(by + 9)} Q12 ${f2(by + 1)} 30 ${f2(by + 2)} Q50 ${f2(by - 2)} 70 ${f2(by + 2)} Q88 ${f2(by + 1)} 90 ${f2(by + 9)} Z`} fill={`url(#${u}sn)`} />
      </g>
    );
  }

  // topper
  let topper: React.ReactNode = null;
  if (o.topper === "star") {
    topper = (
      <g>
        <defs>
          <radialGradient id={`${u}tg`}>
            <stop offset="0" stopColor={lighten(o.topperColor, 0.5)} stopOpacity={0.85} />
            <stop offset="1" stopColor={o.topperColor} stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle className={o.twinkle ? `${u}g` : undefined} cx={cx} cy={f2(topH - 12.5)} r={22} fill={`url(#${u}tg)`} />
        <StarShape cx={cx} cy={f2(topH - 11.5)} r={13} points={5} inner={0.47} style="faceted" color={o.topperColor} rounding={0.3} uid={`${u}ts`} />
      </g>
    );
  } else if (o.topper === "bow") {
    const bc = o.topperColor;
    const y = topH - 3;
    topper = (
      <g>
        <defs>
          <linearGradient id={`${u}bw`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor={lighten(bc, 0.35)} />
            <stop offset="0.6" stopColor={bc} />
            <stop offset="1" stopColor={darken(bc, 0.4)} />
          </linearGradient>
        </defs>
        <path d={`M${cx} ${f2(y)} Q${cx - 4} ${f2(y + 11)} ${cx - 9} ${f2(y + 14)} L${cx - 3} ${f2(y + 11)} Z`} fill={darken(bc, 0.2)} />
        <path d={`M${cx} ${f2(y)} Q${cx + 4} ${f2(y + 11)} ${cx + 9} ${f2(y + 14)} L${cx + 3} ${f2(y + 11)} Z`} fill={darken(bc, 0.3)} />
        <path d={`M${cx} ${f2(y - 1)} C${cx - 8} ${f2(y - 14)} ${cx - 22} ${f2(y - 12)} ${cx - 19} ${f2(y - 2)} C${cx - 18} ${f2(y + 3)} ${cx - 8} ${f2(y + 2)} ${cx} ${f2(y - 1)} Z`} fill={`url(#${u}bw)`} stroke={darken(bc, 0.5)} strokeWidth={0.5} />
        <path d={`M${cx} ${f2(y - 1)} C${cx + 8} ${f2(y - 14)} ${cx + 22} ${f2(y - 12)} ${cx + 19} ${f2(y - 2)} C${cx + 18} ${f2(y + 3)} ${cx + 8} ${f2(y + 2)} ${cx} ${f2(y - 1)} Z`} fill={`url(#${u}bw)`} stroke={darken(bc, 0.5)} strokeWidth={0.5} />
        <ellipse cx={cx} cy={f2(y - 1)} rx={3.6} ry={4} fill={bc} stroke={darken(bc, 0.5)} strokeWidth={0.5} />
        <ellipse cx={cx - 1} cy={f2(y - 2.4)} rx={1.2} ry={1.4} fill="#fff" opacity={0.6} />
      </g>
    );
  }

  return (
    <svg width={width} height={height} viewBox={`0 0 100 ${f2(H)}`} style={{ overflow: "visible", display: "block" }}>
      <style>{css}</style>
      {trunk}
      {tiers}
      {decor}
      {ornEls}
      {base}
      {topper}
    </svg>
  );
}

export const ChristmasTreeDef: FigureDef<TreeOptions> = {
  name: "tree",
  label: "Christmas tree",
  blurb: "A tiered tree with garlands, lights, ornaments and a topper.",
  Component: Tree,
  defaults: TREE_DEFAULTS,
  defaultSize: 110,
  defaultMode: "sit",
  defaultEdge: "bottom",
  aspect: treeAspect,
  anchors: (o) => {
    const d = dims(o);
    return { top: [0.5, 0], bottom: [0.5, 1], center: [0.5, (d.bodyTop + d.bodyBottom) / 2 / d.H] };
  },
  controls: [
    { kind: "choice", key: "style", label: "Style", group: "Tree", options: [["layered", "Layered"], ["pine", "Pine"], ["round", "Round"]] },
    { kind: "slider", key: "tiers", label: "Tiers", group: "Tree", min: 2, max: 7, step: 1 },
    { kind: "slider", key: "height", label: "Height", group: "Tree", min: 70, max: 180, step: 1 },
    { kind: "color", key: "color", label: "Foliage", group: "Tree" },
    { kind: "slider", key: "snow", label: "Snow", group: "Tree", min: 0, max: 1, step: 0.05 },
    { kind: "choice", key: "garland", label: "Garland", group: "Garland", options: [["none", "None"], ["beads", "Beads"], ["tinsel", "Tinsel"], ["ribbon", "Ribbon"]] },
    { kind: "color", key: "garlandColor", label: "Garland color", group: "Garland", when: (o) => o.garland !== "none" },
    { kind: "switch", key: "lights", label: "Lights", group: "Lights" },
    { kind: "colors", key: "lightColors", label: "Light colors", group: "Lights", min: 1, max: 8, when: (o) => o.lights },
    { kind: "switch", key: "twinkle", label: "Twinkle", group: "Lights" },
    { kind: "slider", key: "ornaments", label: "Ornaments", group: "Ornaments", min: 0, max: MAX_ORN, step: 1 },
    { kind: "slider", key: "ornamentSize", label: "Ornament size", group: "Ornaments", min: 0.5, max: 1.8, step: 0.05, when: (o) => o.ornaments > 0 },
    { kind: "colors", key: "ornamentColors", label: "Ornament colors", group: "Ornaments", min: 1, max: 8, when: (o) => o.ornaments > 0 },
    { kind: "choice", key: "topper", label: "Topper", group: "Topper", options: [["star", "Star"], ["bow", "Bow"], ["none", "None"]] },
    { kind: "color", key: "topperColor", label: "Topper color", group: "Topper", when: (o) => o.topper !== "none" },
    { kind: "choice", key: "base", label: "Base", group: "Base", options: [["pot", "Pot"], ["gifts", "Presents"], ["snow", "Snow"], ["trunk", "Trunk"]] },
    { kind: "color", key: "potColor", label: "Pot color", group: "Base", when: (o) => o.base === "pot" },
    { kind: "color", key: "trunkColor", label: "Trunk color", group: "Base", when: (o) => o.base === "trunk" },
    { kind: "seed", key: "seed", group: "Ornaments", label: "Shuffle ornaments" },
  ],
  presets: [
    { name: "Classic", options: {} },
    { name: "Snowy pine", options: { style: "pine", snow: 1, tiers: 5, garland: "none", lights: false, ornaments: 0, color: "#2c6b55", topper: "star" } },
    { name: "Red & gold", options: { garland: "ribbon", garlandColor: "#c0273a", ornamentColors: ["#f1c75b", "#c0273a"], lights: false, ornaments: 14, base: "gifts", topper: "bow", topperColor: "#c0273a" } },
    { name: "Candy round", options: { style: "round", color: "#2e9e6b", garland: "tinsel", garlandColor: "#ff9ec0", ornamentColors: ["#ff9ec0", "#ffffff", "#7ad7ff"], lightColors: ["#ffffff"], snow: 0.25, tiers: 3 } },
    { name: "Frosted blue", options: { color: "#3b7fa8", snow: 0.9, garlandColor: "#e6f4ff", garland: "beads", lightColors: ["#a8dcff", "#ffffff"], ornamentColors: ["#e6f4ff", "#7aa8ff"], topperColor: "#cfe9ff", tiers: 5, base: "snow" } },
    { name: "Mini", options: { tiers: 3, height: 80, ornaments: 4, garland: "none", base: "trunk", snow: 0.3 } },
  ],
};

export default Tree;
