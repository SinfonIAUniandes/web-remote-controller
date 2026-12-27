"use client";

import { alpha, bez, bezD, darken, f2, lighten, reduceMotionCss } from "./decor-utils";
import type { FigureDef, FigureProps } from "./decor-types";

/**
 * ChristmasBow: a gift / garland bow. The loops are real ribbon bands (you can see through the middle), gathered
 * at the knot with fine creases, with a satin sheen; the tails curve and twist and end in a notch. `classic` has one
 * pair of loops, `double` two, `full` three; `flat` is a simple solid print. Pattern, wire edge and sway are optional.
 */

export type BowOptions = {
  style: "classic" | "double" | "full" | "flat";
  color: string;
  /** Pattern color (also the center-line color). */
  color2: string;
  pattern: "none" | "stripes" | "dots" | "plaid" | "center";
  loopSize: number;
  /** Width of the ribbon band; the rest of each loop is the opening. 0.4 thin … 1 wide. */
  band: number;
  tailLength: number;
  shine: number;
  wire: boolean;
  wireColor: string;
  sway: number;
};

export const BOW_DEFAULTS: BowOptions = {
  style: "classic",
  color: "#c8102e",
  color2: "#f6ead0",
  pattern: "none",
  loopSize: 1,
  band: 0.7,
  tailLength: 34,
  shine: 0.8,
  wire: false,
  wireColor: "#e0b85a",
  sway: 0,
};

const CY = 40;
type Pt = [number, number];

export function bowAspect(o: BowOptions) {
  return (CY + o.tailLength + 8) / 100;
}

/** Outer edge of the left loop, pointing left from the knot at (50, CY). */
function outerLoop(s: number) {
  const X = (dx: number) => f2(50 + dx * s);
  const Y = (dy: number) => f2(CY + dy * s);
  return `M50 ${CY} C${X(-7)} ${Y(-38)} ${X(-48)} ${Y(-36)} ${X(-47)} ${Y(-3)} C${X(-46)} ${Y(25)} ${X(-12)} ${Y(15)} 50 ${CY} Z`;
}
/** The opening inside a loop. `k` 0.4 … 0.8 is how much of the loop is open. */
function openLoop(s: number, k: number) {
  // scale the opening around a point inside the loop, a bit toward the knot
  const px = -25;
  const py = -5;
  const pts: [number, number, number, number, number, number][] = [
    [-9, -27, -37, -25, -38, -5],
    [-38, 9, -14, 7, -6, -1],
  ];
  const T = (x: number, y: number) => [f2(50 + (px + (x - px) * k) * s), f2(CY + (py + (y - py) * k) * s)];
  const a = T(-5, -2);
  const c1 = T(pts[0][0], pts[0][1]);
  const c2 = T(pts[0][2], pts[0][3]);
  const m = T(pts[0][4], pts[0][5]);
  const c3 = T(pts[1][0], pts[1][1]);
  const c4 = T(pts[1][2], pts[1][3]);
  const e = T(pts[1][4], pts[1][5]);
  return `M${a[0]} ${a[1]} C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${m[0]} ${m[1]} C${c3[0]} ${c3[1]} ${c4[0]} ${c4[1]} ${e[0]} ${e[1]} Z`;
}
/** Centerline of the band, for the sheen. */
function midLoop(s: number, k: number) {
  const X = (dx: number) => f2(50 + dx * s);
  const Y = (dy: number) => f2(CY + dy * s);
  const j = (1 - k) * 0.5;
  return `M${X(-8)} ${Y(-6)} C${X(-14 - j * 4)} ${Y(-31)} ${X(-41)} ${Y(-29)} ${X(-42)} ${Y(-5)}`;
}

type TailGeo = { poly: string; axis: Pt[]; center: (t: number) => Pt };
function tail(side: -1 | 1, len: number): TailGeo {
  const sx = side;
  const P0: Pt = [50 + sx * 2.5, CY + 5];
  const P1: Pt = [50 + sx * 5, CY + len * 0.34];
  const P2: Pt = [50 + sx * (11 + len * 0.3), CY + len * 0.56];
  const P3: Pt = [50 + sx * (13 + len * 0.22), CY + len];
  const N = 16;
  const left: Pt[] = [];
  const right: Pt[] = [];
  const axis: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const c = bez(P0, P1, P2, P3, t);
    const d = bezD(P0, P1, P2, P3, t);
    const n = Math.hypot(d[0], d[1]) || 1;
    const nx = -d[1] / n;
    const ny = d[0] / n;
    const w = (8.5 + 6.5 * t) / 2;
    left.push([c[0] + nx * w, c[1] + ny * w]);
    right.push([c[0] - nx * w, c[1] - ny * w]);
    axis.push(c);
  }
  // swallow-tail notch at the end
  const dEnd = bezD(P0, P1, P2, P3, 1);
  const nEnd = Math.hypot(dEnd[0], dEnd[1]) || 1;
  const endC = axis[N];
  const notch: Pt = [endC[0] - (dEnd[0] / nEnd) * 6.5, endC[1] - (dEnd[1] / nEnd) * 6.5];
  const pts = [...left, notch, ...right.reverse()];
  return { poly: "M" + pts.map((p) => `${f2(p[0])} ${f2(p[1])}`).join("L") + "Z", axis, center: (t) => bez(P0, P1, P2, P3, t) };
}

function Bow({ options: o, width, height, uid: u }: FigureProps<BowOptions>) {
  const c = o.color;
  const H = CY + o.tailLength + 8;
  const s = o.loopSize;
  const sh = o.shine;
  const flat = o.style === "flat";
  const tl = o.tailLength;
  const k = 0.82 - 0.42 * Math.max(0, Math.min(1, (o.band - 0.4) / 0.6)); // wider band, smaller opening
  const stroke = o.wire ? o.wireColor : darken(c, 0.55);
  const sw = o.wire ? 1.3 : 0.55;
  const mirror = "translate(100 0) scale(-1 1)";

  const css = `
    .${u}w{transform-box:view-box;transform-origin:50px ${CY}px;animation:${u}k 5s ease-in-out infinite alternate}
    @keyframes ${u}k{from{transform:rotate(${-o.sway}deg)}to{transform:rotate(${o.sway}deg)}}
    ${reduceMotionCss(`.${u}w`)}`;

  // [scale, rotation, darkening] drawn from the back to the front
  const sets: [number, number, number][] = [];
  if (o.style === "full") sets.push([0.64, 74, 0.34]);
  if (o.style === "double" || o.style === "full") sets.push([o.style === "full" ? 0.8 : 0.84, 38, 0.2]);
  sets.push([1, 0, 0]);

  const tL = tail(-1, tl);
  const tR = tail(1, tl - 5);

  const defs = (
    <defs>
      <linearGradient id={`${u}lL`} x1="0" y1="0" x2="1" y2="0.9">
        <stop offset="0" stopColor={lighten(c, 0.34)} />
        <stop offset="0.5" stopColor={c} />
        <stop offset="1" stopColor={darken(c, 0.34)} />
      </linearGradient>
      <linearGradient id={`${u}lR`} x1="0" y1="0" x2="1" y2="0.9">
        <stop offset="0" stopColor={lighten(c, 0.12)} />
        <stop offset="0.5" stopColor={darken(c, 0.12)} />
        <stop offset="1" stopColor={darken(c, 0.44)} />
      </linearGradient>
      <linearGradient id={`${u}tl`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={lighten(c, 0.06)} />
        <stop offset="0.5" stopColor={darken(c, 0.14)} />
        <stop offset="1" stopColor={darken(c, 0.4)} />
      </linearGradient>
      <linearGradient id={`${u}kn`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={lighten(c, 0.42)} />
        <stop offset="0.5" stopColor={c} />
        <stop offset="1" stopColor={darken(c, 0.42)} />
      </linearGradient>
      <radialGradient id={`${u}gt`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#000" stopOpacity={0.5} />
        <stop offset="1" stopColor="#000" stopOpacity={0} />
      </radialGradient>
      <clipPath id={`${u}clip`}>
        {sets.flatMap(([sc, rot], i) => {
          const d = flat ? outerLoop(sc * s) : `${outerLoop(sc * s)} ${openLoop(sc * s, k)}`;
          return [
            <path key={`a${i}`} d={d} clipRule="evenodd" transform={`rotate(${rot} 50 ${CY})`} />,
            <path key={`b${i}`} d={d} clipRule="evenodd" transform={`${mirror} rotate(${rot} 50 ${CY})`} />,
          ];
        })}
        <path d={tL.poly} />
        <path d={tR.poly} />
        <rect x={43} y={CY - 7.5} width={14} height={15} rx={4} />
      </clipPath>
    </defs>
  );

  const pat = () => {
    const pc = o.color2;
    if (o.pattern === "none") return null;
    const els: React.ReactNode[] = [];
    if (o.pattern === "stripes" || o.pattern === "plaid") for (let i = -12; i < 16; i++) els.push(<rect key={`s${i}`} x={i * 9 - 20} y={-20} width={3.2} height={160} fill={pc} opacity={0.9} transform={`rotate(32 50 ${CY})`} />);
    if (o.pattern === "plaid") for (let i = -12; i < 16; i++) els.push(<rect key={`p${i}`} x={-20} y={i * 9 + 4} width={160} height={3.2} fill={alpha(pc, 0.8)} transform={`rotate(32 50 ${CY})`} />);
    if (o.pattern === "dots") for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) els.push(<circle key={`d${i}_${j}`} cx={i * 9 - 4 + (j % 2) * 4.5} cy={j * 9 - 2} r={1.7} fill={pc} />);
    if (o.pattern === "center") {
      return (
        <g fill="none" stroke={pc} strokeWidth={2.2} strokeLinecap="round" opacity={0.95}>
          {sets.map(([sc, rot], i) => (
            <g key={i}>
              <path d={midLoop(sc * s, k)} transform={`rotate(${rot} 50 ${CY})`} />
              <path d={midLoop(sc * s, k)} transform={`${mirror} rotate(${rot} 50 ${CY})`} />
            </g>
          ))}
          <polyline points={tL.axis.map((p) => `${f2(p[0])},${f2(p[1])}`).join(" ")} />
          <polyline points={tR.axis.map((p) => `${f2(p[0])},${f2(p[1])}`).join(" ")} />
        </g>
      );
    }
    return <g>{els}</g>;
  };

  const loop = (side: "L" | "R", sc: number, rot: number, dim: number, key: string) => {
    const so = sc * s;
    const d = flat ? outerLoop(so) : `${outerLoop(so)} ${openLoop(so, k)}`;
    const tr = `${side === "R" ? mirror : ""} rotate(${rot} 50 ${CY})`;
    return (
      <g key={key} transform={tr}>
        <path d={d} fillRule="evenodd" fill={`url(#${u}l${side})`} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
        {dim > 0 && <path d={d} fillRule="evenodd" fill={alpha("#000", dim)} />}
        {!flat && (
          <g>
            {/* thickness of the ribbon along the far edge of the opening */}
            <path d={openLoop(so, k)} fill="none" stroke={alpha(darken(c, 0.6), 0.55)} strokeWidth={0.9} strokeLinejoin="round" />
            <path d={openLoop(so, k)} fill="none" stroke={alpha(lighten(c, 0.5), 0.3)} strokeWidth={0.5} transform="translate(0.7 0.8)" />
            {/* gathers: the band bunches up where it meets the knot */}
            {[-0.06, 0.02, 0.1].map((o2, i) => (
              <path key={i} d={`M${f2(50 - 4 * so)} ${f2(CY + (o2 * 60 - 2) * so)} q${f2(-7 * so)} ${f2(-4 * so + o2 * 20 * so)} ${f2(-12 * so)} ${f2(-3 * so + o2 * 40 * so)}`} fill="none" stroke={alpha("#000", 0.32)} strokeWidth={0.55} strokeLinecap="round" />
            ))}
          </g>
        )}
        <path d={midLoop(so, k)} fill="none" stroke="#fff" strokeOpacity={0.42 * sh} strokeWidth={flat ? 3 : 2.6} strokeLinecap="round" />
        <path d={midLoop(so, k)} fill="none" stroke="#fff" strokeOpacity={0.7 * sh} strokeWidth={0.8} strokeLinecap="round" transform="translate(1.2 -0.8)" />
      </g>
    );
  };

  const tailEl = (g: TailGeo, key: string, a: number) => (
    <g key={key}>
      <path d={g.poly} fill={`url(#${u}tl)`} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      {/* the ribbon twists over once: a darker band across the tail */}
      <path d={`M${f2(g.center(0.42)[0] - 9)} ${f2(g.center(0.42)[1])} L${f2(g.center(0.42)[0] + 9)} ${f2(g.center(0.42)[1] + 3)} L${f2(g.center(0.56)[0] + 9)} ${f2(g.center(0.56)[1] + 3)} L${f2(g.center(0.56)[0] - 9)} ${f2(g.center(0.56)[1])} Z`} fill={alpha("#000", 0.2)} clipPath={`url(#${u}tc${key})`} />
      <polyline points={g.axis.slice(1, 14).map((p) => `${f2(p[0] - (g === tL ? 1.4 : 1.2))},${f2(p[1])}`).join(" ")} fill="none" stroke="#fff" strokeOpacity={a * sh} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );

  return (
    <svg width={width} height={height} viewBox={`0 0 100 ${f2(H)}`} style={{ overflow: "visible", display: "block" }}>
      <style>{css}</style>
      {defs}
      <defs>
        <clipPath id={`${u}tcL`}>
          <path d={tL.poly} />
        </clipPath>
        <clipPath id={`${u}tcR`}>
          <path d={tR.poly} />
        </clipPath>
      </defs>
      <g className={o.sway > 0 ? `${u}w` : undefined}>
        {/* contact shadow */}
        <ellipse cx={50} cy={f2(CY + 8)} rx={32 * s} ry={9} fill={`url(#${u}gt)`} />
        {tailEl(tL, "L", 0.3)}
        {tailEl(tR, "R", 0.15)}
        {sets.map(([sc, rot, dim], i) => (
          <g key={i}>
            {loop("L", sc, rot, dim, `a${i}`)}
            {loop("R", sc, rot, dim + 0.1, `b${i}`)}
          </g>
        ))}
        <g clipPath={`url(#${u}clip)`}>
          <g opacity={0.95}>{pat()}</g>
        </g>
        {/* knot: a small wrap with vertical creases */}
        <g>
          <rect x={43.5} y={CY - 8} width={13} height={16} rx={4.4} fill={`url(#${u}kn)`} stroke={stroke} strokeWidth={sw} />
          {[46.6, 50, 53.4].map((x, i) => (
            <path key={i} d={`M${x} ${CY - 6.4} Q${x + (i - 1) * 0.5} ${CY} ${x} ${CY + 6.4}`} fill="none" stroke={alpha("#000", 0.2)} strokeWidth={0.5} />
          ))}
          <path d={`M45.4 ${CY - 3.2} Q50 ${CY - 6} 54.6 ${CY - 3.2}`} fill="none" stroke="#fff" strokeOpacity={0.5 * sh} strokeWidth={1.3} strokeLinecap="round" />
          <path d={`M45.8 ${CY + 4.4} Q50 ${CY + 6.4} 54.2 ${CY + 4.4}`} fill="none" stroke="#000" strokeOpacity={0.28} strokeWidth={1} strokeLinecap="round" />
          {o.pattern === "center" && <rect x={43.5} y={CY - 1.4} width={13} height={2.8} fill={o.color2} opacity={0.9} />}
        </g>
      </g>
    </svg>
  );
}

export const ChristmasBowDef: FigureDef<BowOptions> = {
  name: "bow",
  label: "Bow",
  blurb: "A satin ribbon bow with real ribbon loops and curved tails.",
  Component: Bow,
  defaults: BOW_DEFAULTS,
  defaultSize: 80,
  defaultMode: "over",
  defaultEdge: "none",
  aspect: bowAspect,
  anchors: (o) => {
    const H = CY + o.tailLength + 8;
    return { top: [0.5, (CY - 30) / H], bottom: [0.5, 1], center: [0.5, CY / H] };
  },
  controls: [
    { kind: "choice", key: "style", label: "Style", group: "Bow", options: [["classic", "Classic"], ["double", "Double"], ["full", "Full"], ["flat", "Flat"]] },
    { kind: "color", key: "color", label: "Ribbon color", group: "Bow" },
    { kind: "slider", key: "loopSize", label: "Loop size", group: "Bow", min: 0.6, max: 1.15, step: 0.01 },
    { kind: "slider", key: "band", label: "Ribbon width", group: "Bow", min: 0.4, max: 1, step: 0.02, when: (o) => o.style !== "flat" },
    { kind: "slider", key: "tailLength", label: "Tail length", group: "Bow", min: 14, max: 70, step: 1 },
    { kind: "slider", key: "shine", label: "Satin sheen", group: "Bow", min: 0, max: 1, step: 0.05 },
    { kind: "choice", key: "pattern", label: "Pattern", group: "Pattern", options: [["none", "None"], ["stripes", "Stripes"], ["dots", "Dots"], ["plaid", "Plaid"], ["center", "Center line"]] },
    { kind: "color", key: "color2", label: "Pattern color", group: "Pattern", when: (o) => o.pattern !== "none" },
    { kind: "switch", key: "wire", label: "Gold wire edge", group: "Edge" },
    { kind: "color", key: "wireColor", label: "Wire color", group: "Edge", when: (o) => o.wire },
    { kind: "slider", key: "sway", label: "Sway", group: "Motion", min: 0, max: 8, step: 0.5, unit: "°" },
  ],
  presets: [
    { name: "Classic red", options: {} },
    { name: "Double red wire", options: { style: "double", wire: true, color: "#b30f2b" } },
    { name: "Full velvet", options: { style: "full", color: "#7d0f2b", band: 0.85, shine: 0.5 } },
    { name: "Forest plaid", options: { color: "#17603f", pattern: "plaid", color2: "#f1d27a", style: "classic" } },
    { name: "Candy stripe", options: { color: "#c8102e", pattern: "stripes", color2: "#ffffff" } },
    { name: "Gold satin", options: { color: "#d4a73a", style: "double", pattern: "center", color2: "#fff0b8", shine: 1 } },
    { name: "Navy dots", options: { color: "#1c3d8f", pattern: "dots", color2: "#ffffff", style: "flat" } },
  ],
};

export default Bow;
