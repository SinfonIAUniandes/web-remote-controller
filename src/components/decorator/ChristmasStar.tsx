"use client";

import { alpha, darken, f2, lighten, mix, reduceMotionCss, shade, TAU } from "./decor-utils";
import type { FigureDef, FigureProps } from "./decor-types";

/**
 * ChristmasStar: a star with real depth. Faceted (each point has a lit and a shaded face), flat, soft gradient or
 * outline-only; with an optional glow, light rays, twinkle and a hanging thread. `StarShape` is exported so the
 * tree can reuse it as a topper.
 */

export type StarOptions = {
  points: number;
  /** Valley radius relative to the tip radius (0.3 spiky … 0.8 chubby). */
  innerRatio: number;
  style: "faceted" | "flat" | "gradient" | "outline";
  color: string;
  /** 0 … 1: how rounded the tips are. */
  rounding: number;
  glow: number;
  glowColor: string;
  rays: boolean;
  twinkle: boolean;
  hanger: boolean;
  stringColor: string;
  stringLength: number;
  swing: number;
  /** Rotation of the star itself, in degrees. */
  spin: number;
};

export const STAR_DEFAULTS: StarOptions = {
  points: 5,
  innerRatio: 0.46,
  style: "faceted",
  color: "#f7c83a",
  rounding: 0.25,
  glow: 0.7,
  glowColor: "#ffe28a",
  rays: false,
  twinkle: true,
  hanger: false,
  stringColor: "#d9b25a",
  stringLength: 22,
  swing: 3,
  spin: 0,
};

const R = 40;

type ShapeProps = {
  cx: number;
  cy: number;
  r: number;
  points: number;
  inner: number;
  style: StarOptions["style"];
  color: string;
  rounding: number;
  spin?: number;
  uid: string;
};

function ring(cx: number, cy: number, r: number, n: number, inner: number, spin: number) {
  const tips: [number, number, number][] = [];
  const valleys: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * TAU) / n + (spin * Math.PI) / 180;
    tips.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, a]);
    const b = a + Math.PI / n;
    valleys.push([cx + Math.cos(b) * r * inner, cy + Math.sin(b) * r * inner, b]);
  }
  return { tips, valleys };
}

/** The star itself, with no glow. Draws into `cx, cy` with tip radius `r`. */
export function StarShape({ cx, cy, r, points, inner, style, color, rounding, spin = 0, uid }: ShapeProps) {
  // Rounded tips: the outline is drawn as a stroke with round joins and the polygon is pulled in by half its width.
  const sw = rounding * r * 0.16;
  const rr = r - sw * 1.5;
  const { tips, valleys } = ring(cx, cy, rr, points, inner, spin);
  const outline: string[] = [];
  for (let i = 0; i < points; i++) {
    outline.push(`${f2(tips[i][0])},${f2(tips[i][1])}`);
    outline.push(`${f2(valleys[i][0])},${f2(valleys[i][1])}`);
  }
  const full = outline.join(" ");
  const dark = darken(color, 0.38);
  const light = lighten(color, 0.55);

  if (style === "outline") {
    return (
      <g>
        <polygon points={full} fill={alpha(color, 0.12)} stroke={color} strokeWidth={Math.max(2.2, sw + 2.2)} strokeLinejoin="round" />
        <polygon points={full} fill="none" stroke={lighten(color, 0.7)} strokeWidth={0.9} strokeLinejoin="round" opacity={0.9} />
      </g>
    );
  }
  if (style === "flat") {
    return (
      <g>
        <polygon points={full} fill={color} stroke={color} strokeWidth={sw * 2} strokeLinejoin="round" />
        <polygon points={full} fill="none" stroke={darken(color, 0.22)} strokeWidth={0.8} strokeLinejoin="round" transform={`translate(${cx} ${cy}) scale(1.02) translate(${-cx} ${-cy})`} opacity={0.55} />
      </g>
    );
  }
  if (style === "gradient") {
    const gid = `${uid}sg`;
    return (
      <g>
        <defs>
          <radialGradient id={gid} cx="0.4" cy="0.34" r="0.78">
            <stop offset="0" stopColor={lighten(color, 0.75)} />
            <stop offset="0.32" stopColor={light} />
            <stop offset="0.62" stopColor={color} />
            <stop offset="1" stopColor={dark} />
          </radialGradient>
        </defs>
        <polygon points={full} fill={`url(#${gid})`} stroke={`url(#${gid})`} strokeWidth={sw * 2} strokeLinejoin="round" />
        <polygon points={full} fill="none" stroke={alpha(darken(color, 0.55), 0.4)} strokeWidth={0.7} strokeLinejoin="round" />
      </g>
    );
  }

  // faceted: each point has a left and a right face; light comes from the upper left
  const lightAngle = (-135 * Math.PI) / 180;
  const faces: React.ReactNode[] = [];
  const highlights: React.ReactNode[] = [];
  for (let i = 0; i < points; i++) {
    const [tx, ty, ta] = tips[i];
    const vl = valleys[(i - 1 + points) % points];
    const vr = valleys[i];
    const mk = (fa: number, pts: string, key: string) => {
      const k = Math.cos(fa - lightAngle);
      const fill = shade(color, k * 0.36 - 0.02);
      faces.push(<polygon key={key} points={pts} fill={fill} stroke={fill} strokeWidth={0.5 + sw * 2} strokeLinejoin="round" />);
    };
    const half = Math.PI / points;
    mk(ta - half * 0.55, `${f2(cx)},${f2(cy)} ${f2(vl[0])},${f2(vl[1])} ${f2(tx)},${f2(ty)}`, `l${i}`);
    mk(ta + half * 0.55, `${f2(cx)},${f2(cy)} ${f2(tx)},${f2(ty)} ${f2(vr[0])},${f2(vr[1])}`, `r${i}`);
    // a thin bright ridge along the center line of each point
    highlights.push(<line key={`h${i}`} x1={f2(cx)} y1={f2(cy)} x2={f2(tx)} y2={f2(ty)} stroke={alpha("#fff", 0.28)} strokeWidth={0.7} />);
  }
  const gid = `${uid}sf`;
  return (
    <g>
      <defs>
        <radialGradient id={gid} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity={0.55} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </radialGradient>
      </defs>
      {faces}
      {highlights}
      <circle cx={cx} cy={cy} r={rr * 0.4} fill={`url(#${gid})`} />
      <polygon points={full} fill="none" stroke={alpha(darken(color, 0.6), 0.45)} strokeWidth={0.7} strokeLinejoin="round" />
    </g>
  );
}

function Star({ options: o, width, height, uid: u }: FigureProps<StarOptions>) {
  const off = o.hanger ? o.stringLength : 0;
  const H = 100 + off;
  const cx = 50;
  const cy = off + 50;
  const inner = Math.min(0.85, Math.max(0.2, o.innerRatio));
  const gc = o.glowColor;
  const g = o.glow;

  const css = `
    .${u}s{transform-box:view-box;transform-origin:50px 0px;animation:${u}k 4.1s ease-in-out infinite alternate}
    @keyframes ${u}k{from{transform:rotate(${-o.swing}deg)}to{transform:rotate(${o.swing}deg)}}
    .${u}g{animation:${u}p 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
    @keyframes ${u}p{0%,100%{opacity:.78;transform:scale(.97)}50%{opacity:1;transform:scale(1.05)}}
    .${u}f{animation:${u}f 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
    @keyframes ${u}f{0%,100%{opacity:.25;transform:scale(.7) rotate(0deg)}50%{opacity:1;transform:scale(1.1) rotate(18deg)}}
    ${reduceMotionCss(`.${u}s,.${u}g,.${u}f`)}`;

  const { tips } = ring(cx, cy, R, o.points, inner, o.spin);
  const spark = (x: number, y: number, s: number, key: string, d: number) => (
    <g key={key} className={o.twinkle ? `${u}f` : undefined} style={{ animationDelay: `${d}s` }}>
      <path d={`M${f2(x)} ${f2(y - s)} Q${f2(x)} ${f2(y)} ${f2(x + s)} ${f2(y)} Q${f2(x)} ${f2(y)} ${f2(x)} ${f2(y + s)} Q${f2(x)} ${f2(y)} ${f2(x - s)} ${f2(y)} Q${f2(x)} ${f2(y)} ${f2(x)} ${f2(y - s)} Z`} fill="#fff" opacity={0.95} />
    </g>
  );

  const inside = (
    <g>
      {g > 0 && (
        <g>
          <defs>
            <radialGradient id={`${u}gl`} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor={gc} stopOpacity={0.85 * g} />
              <stop offset="0.38" stopColor={gc} stopOpacity={0.4 * g} />
              <stop offset="1" stopColor={gc} stopOpacity={0} />
            </radialGradient>
          </defs>
          <circle className={o.twinkle ? `${u}g` : undefined} cx={cx} cy={cy} r={f2(R * (1.2 + g * 0.85))} fill={`url(#${u}gl)`} />
        </g>
      )}
      {o.rays && (
        <g className={o.twinkle ? `${u}g` : undefined}>
          <defs>
            <radialGradient id={`${u}ry`} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#fff" stopOpacity={0.95} />
              <stop offset="0.3" stopColor={gc} stopOpacity={0.7} />
              <stop offset="1" stopColor={gc} stopOpacity={0} />
            </radialGradient>
          </defs>
          {[0, 1, 2, 3].map((i) => {
            const len = i % 2 ? R * 1.25 : R * 1.6;
            const w = i % 2 ? 1.6 : 2.4;
            const rot = i * 90 + o.spin;
            return <path key={i} transform={`rotate(${rot} ${cx} ${cy})`} d={`M${f2(cx - len)} ${cy} Q${cx} ${f2(cy - w)} ${f2(cx + len)} ${cy} Q${cx} ${f2(cy + w)} ${f2(cx - len)} ${cy} Z`} fill={`url(#${u}ry)`} />;
          })}
        </g>
      )}
      <StarShape cx={cx} cy={cy} r={R} points={o.points} inner={inner} style={o.style} color={o.color} rounding={o.rounding} spin={o.spin} uid={u} />
      {o.twinkle && o.style !== "outline" && (
        <g>
          {spark(tips[0][0] - 2, tips[0][1] + 6, 5, "a", 0)}
          {spark(cx - R * 0.35, cy - R * 0.12, 3.2, "b", -1.1)}
        </g>
      )}
    </g>
  );

  return (
    <svg width={width} height={height} viewBox={`0 0 100 ${f2(H)}`} style={{ overflow: "visible", display: "block" }}>
      <style>{css}</style>
      <g className={o.hanger && o.swing > 0 ? `${u}s` : undefined}>
        {o.hanger && (
          <g>
            <line x1={50} y1={0} x2={50} y2={f2(off + 50 - R - 2.2)} stroke={darken(o.stringColor, 0.25)} strokeWidth={1.4} />
            <line x1={49.6} y1={0} x2={49.6} y2={f2(off + 50 - R - 2.2)} stroke={lighten(o.stringColor, 0.5)} strokeWidth={0.5} />
            <circle cx={50} cy={f2(off + 50 - R - 0.6)} r={2.2} fill="none" stroke={mix(o.stringColor, "#fff", 0.2)} strokeWidth={1.1} />
          </g>
        )}
        {inside}
      </g>
    </svg>
  );
}

export const ChristmasStarDef: FigureDef<StarOptions> = {
  name: "star",
  label: "Star",
  blurb: "A glowing star: faceted, flat, soft or outline.",
  Component: Star,
  defaults: STAR_DEFAULTS,
  defaultSize: 70,
  defaultMode: "over",
  defaultEdge: "none",
  aspect: (o) => (100 + (o.hanger ? o.stringLength : 0)) / 100,
  anchors: (o) => {
    const off = o.hanger ? o.stringLength : 0;
    const H = 100 + off;
    return { top: [0.5, o.hanger ? 0 : (off + 50 - R) / H], bottom: [0.5, (off + 50 + R * 0.82) / H], center: [0.5, (off + 50) / H] };
  },
  controls: [
    { kind: "choice", key: "style", label: "Style", group: "Star", options: [["faceted", "Faceted"], ["gradient", "Soft"], ["flat", "Flat"], ["outline", "Outline"]] },
    { kind: "slider", key: "points", label: "Points", group: "Star", min: 4, max: 8, step: 1 },
    { kind: "slider", key: "innerRatio", label: "Fatness", group: "Star", min: 0.25, max: 0.8, step: 0.01 },
    { kind: "slider", key: "rounding", label: "Rounded tips", group: "Star", min: 0, max: 1, step: 0.05 },
    { kind: "slider", key: "spin", label: "Spin", group: "Star", min: -45, max: 45, step: 1, unit: "°" },
    { kind: "color", key: "color", label: "Color", group: "Colors" },
    { kind: "color", key: "glowColor", label: "Glow color", group: "Colors", when: (o) => o.glow > 0 || o.rays },
    { kind: "slider", key: "glow", label: "Glow", group: "Light", min: 0, max: 1, step: 0.05 },
    { kind: "switch", key: "rays", label: "Light rays", group: "Light" },
    { kind: "switch", key: "twinkle", label: "Twinkle", group: "Light" },
    { kind: "switch", key: "hanger", label: "Hang on a thread", group: "Hanger" },
    { kind: "slider", key: "stringLength", label: "String length", group: "Hanger", min: 8, max: 80, step: 1, when: (o) => o.hanger },
    { kind: "color", key: "stringColor", label: "String color", group: "Hanger", when: (o) => o.hanger },
    { kind: "slider", key: "swing", label: "Swing", group: "Hanger", min: 0, max: 12, step: 0.5, unit: "°", when: (o) => o.hanger },
  ],
  presets: [
    { name: "Golden", options: { color: "#f7c83a", glowColor: "#ffe28a", style: "faceted", points: 5 } },
    { name: "Silver", options: { color: "#cfd6e4", glowColor: "#dbe8ff", style: "faceted", points: 5 } },
    { name: "Ice blue", options: { color: "#7cc8ff", glowColor: "#b5e4ff", style: "gradient", points: 6, innerRatio: 0.5 } },
    { name: "Spiky nova", options: { color: "#ff9a3c", glowColor: "#ffd08a", style: "faceted", points: 8, innerRatio: 0.34, rays: true, rounding: 0 } },
    { name: "Chubby", options: { color: "#e8434f", glowColor: "#ff9aa2", style: "gradient", innerRatio: 0.62, rounding: 0.9 } },
    { name: "Neon outline", options: { color: "#59f0c5", glowColor: "#59f0c5", style: "outline", glow: 0.9, rays: true } },
    { name: "Hanging", options: { hanger: true, color: "#f7c83a", style: "faceted", points: 5, rounding: 0.4, glow: 0.35 } },
  ],
};

export default Star;
