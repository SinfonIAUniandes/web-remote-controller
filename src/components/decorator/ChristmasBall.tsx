"use client";

import { alpha, darken, f2, lighten, mix, reduceMotionCss, rng, TAU } from "./decor-utils";
import type { FigureDef, FigureProps } from "./decor-types";

/**
 * ChristmasBall: a hanging glass ornament. Round, oval or drop shaped; glossy, matte, mercury-mirror or glitter;
 * with a pattern wrapped around the sphere; hanging from a thread, ribbon or chain; swinging gently.
 */

export type BallOptions = {
  shape: "round" | "oval" | "drop";
  finish: "glossy" | "matte" | "mercury" | "glitter";
  color: string;
  /** Pattern color. */
  color2: string;
  pattern: "none" | "stripes" | "bands" | "dots" | "zigzag" | "snowflakes" | "stars" | "meridians" | "chevrons";
  /** 0 … 1: strength of the highlights. */
  shine: number;
  string: "thread" | "ribbon" | "chain";
  stringColor: string;
  /** Length of the string above the cap, in box units (the ball is 72 wide). */
  stringLength: number;
  capColor: string;
  /** Pendulum swing in degrees. 0 holds still. */
  swing: number;
  seed: number;
};

export const BALL_DEFAULTS: BallOptions = {
  shape: "round",
  finish: "glossy",
  color: "#c8102e",
  color2: "#f6ead0",
  pattern: "none",
  shine: 0.85,
  string: "thread",
  stringColor: "#d9b25a",
  stringLength: 26,
  capColor: "#d9b25a",
  swing: 4,
  seed: 3,
};

const CAP_H = 9;
const BODY_H = { round: 72, oval: 82, drop: 90 } as const;

function geometry(o: BallOptions) {
  const bodyH = BODY_H[o.shape];
  const sl = o.stringLength;
  const bodyTop = sl + CAP_H - 1.5;
  const H = bodyTop + bodyH + 3;
  const cx = 50;
  const cy = bodyTop + bodyH / 2;
  const rx = o.shape === "round" ? 36 : o.shape === "oval" ? 31 : 33;
  const ry = bodyH / 2;
  let d: string;
  if (o.shape === "drop") {
    const t = bodyTop;
    d = `M50 ${f2(t)} C ${50 + 12} ${f2(t)} ${50 + 33} ${f2(t + 14)} ${50 + 33} ${f2(t + 38)} C ${50 + 33} ${f2(t + 60)} ${50 + 13} ${f2(t + 74)} 50 ${f2(t + 90)} C ${50 - 13} ${f2(t + 74)} ${50 - 33} ${f2(t + 60)} ${50 - 33} ${f2(t + 38)} C ${50 - 33} ${f2(t + 14)} ${50 - 12} ${f2(t)} 50 ${f2(t)} Z`;
  } else {
    d = `M${f2(cx - rx)} ${f2(cy)} A ${rx} ${ry} 0 1 0 ${f2(cx + rx)} ${f2(cy)} A ${rx} ${ry} 0 1 0 ${f2(cx - rx)} ${f2(cy)} Z`;
  }
  return { bodyH, sl, bodyTop, H, cx, cy, rx, ry, d };
}

export function ballAspect(o: BallOptions) {
  return geometry(o).H / 100;
}

/** Spherical point: latitude / longitude (radians) → box coords + how face-on it is (0 = edge, 1 = facing us). */
function sph(g: ReturnType<typeof geometry>, lat: number, lon: number) {
  const face = Math.cos(lat) * Math.cos(lon);
  return { x: g.cx + g.rx * Math.cos(lat) * Math.sin(lon), y: g.cy + g.ry * Math.sin(lat), face };
}

function Pattern({ o, g }: { o: BallOptions; g: ReturnType<typeof geometry>; u: string }) {
  const pc = o.color2;
  const { cx, cy, rx, ry } = g;
  switch (o.pattern) {
    case "stripes": {
      const rects = [];
      for (let i = -8; i <= 8; i++) rects.push(<rect key={i} x={cx + i * 14 - 3.5} y={cy - ry - 30} width={7} height={ry * 2 + 60} fill={pc} />);
      return <g transform={`rotate(-32 ${cx} ${cy})`}>{rects}</g>;
    }
    case "bands": {
      const ys = [-0.5, 0, 0.5];
      return (
        <g fill="none">
          {ys.map((k, i) => {
            const y = cy + k * ry;
            const bend = 8 * Math.cos(k * 1.1);
            const bw = i === 1 ? 11 : 6;
            return (
              <g key={i}>
                <path d={`M${cx - rx - 4} ${f2(y)} Q${cx} ${f2(y + bend * 2)} ${cx + rx + 4} ${f2(y)}`} stroke={pc} strokeWidth={bw} />
                <path d={`M${cx - rx - 4} ${f2(y - bw / 2 - 1.6)} Q${cx} ${f2(y - bw / 2 - 1.6 + bend * 2)} ${cx + rx + 4} ${f2(y - bw / 2 - 1.6)}`} stroke={alpha(pc, 0.7)} strokeWidth={1.1} />
                <path d={`M${cx - rx - 4} ${f2(y + bw / 2 + 1.6)} Q${cx} ${f2(y + bw / 2 + 1.6 + bend * 2)} ${cx + rx + 4} ${f2(y + bw / 2 + 1.6)}`} stroke={alpha(pc, 0.7)} strokeWidth={1.1} />
              </g>
            );
          })}
        </g>
      );
    }
    case "dots":
    case "snowflakes":
    case "stars": {
      const items: React.ReactNode[] = [];
      const lats = [-1.0, -0.5, 0, 0.5, 1.0];
      let k = 0;
      lats.forEach((lat, ri) => {
        const n = Math.max(3, Math.round(7 * Math.cos(lat)));
        const off = ri % 2 ? Math.PI / n : 0;
        for (let j = 0; j < n * 2; j++) {
          const lon = off + (j / n) * Math.PI - Math.PI + 0.0;
          if (lon < -1.45 || lon > 1.45) continue;
          const s = sph(g, lat, lon);
          if (s.face < 0.12) continue;
          const sc = Math.pow(s.face, 0.6);
          const key = k++;
          if (o.pattern === "dots") items.push(<ellipse key={key} cx={f2(s.x)} cy={f2(s.y)} rx={f2(3.1 * Math.max(0.35, Math.cos(lon)))} ry={f2(3.1 * Math.max(0.5, Math.cos(lat)))} fill={pc} />);
          else if (o.pattern === "snowflakes") {
            const r = 4.6 * sc;
            const arms = [0, 1, 2].map((a) => {
              const t = (a * Math.PI) / 3;
              return <line key={a} x1={f2(-r * Math.cos(t))} y1={f2(-r * Math.sin(t))} x2={f2(r * Math.cos(t))} y2={f2(r * Math.sin(t))} />;
            });
            items.push(
              <g key={key} transform={`translate(${f2(s.x)} ${f2(s.y)}) scale(${f2(Math.max(0.45, Math.cos(lon)))} 1)`} stroke={pc} strokeWidth={1.1} strokeLinecap="round">
                {arms}
                <circle r={1} fill={pc} stroke="none" />
              </g>,
            );
          } else {
            const r = 4.4 * sc;
            const pts = [];
            for (let i = 0; i < 10; i++) {
              const rr = i % 2 ? r * 0.45 : r;
              const t = -Math.PI / 2 + (i * Math.PI) / 5;
              pts.push(`${f2(rr * Math.cos(t))},${f2(rr * Math.sin(t))}`);
            }
            items.push(<polygon key={key} transform={`translate(${f2(s.x)} ${f2(s.y)}) scale(${f2(Math.max(0.45, Math.cos(lon)))} 1)`} points={pts.join(" ")} fill={pc} />);
          }
        }
      });
      return <g>{items}</g>;
    }
    case "zigzag": {
      const rows = [-0.32, 0.18];
      return (
        <g fill="none" stroke={pc} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round">
          {rows.map((k, i) => {
            const y0 = cy + k * ry;
            const pts: string[] = [];
            const n = 12;
            for (let j = 0; j <= n; j++) {
              const x = cx - rx - 2 + ((rx * 2 + 4) * j) / n;
              const nx = (x - cx) / rx;
              const bend = 7 * (1 - nx * nx) * 1.1;
              pts.push(`${f2(x)} ${f2(y0 + bend + (j % 2 ? 3.2 : -3.2))}`);
            }
            return <path key={i} d={"M" + pts.join("L")} />;
          })}
        </g>
      );
    }
    case "meridians": {
      const els = [];
      for (let i = 0; i < 6; i++) {
        const lon = (i / 6) * Math.PI;
        const e = Math.abs(Math.sin(lon)) * rx;
        els.push(<ellipse key={i} cx={cx} cy={cy} rx={f2(Math.max(0.6, e))} ry={ry} fill="none" stroke={pc} strokeWidth={5.2} />);
      }
      return <g>{els}</g>;
    }
    case "chevrons": {
      const rows = [];
      for (let i = -4; i <= 4; i++) {
        const y = cy + i * 13;
        rows.push(<path key={i} d={`M${cx - rx - 4} ${f2(y - 9)} L${cx} ${f2(y + 5)} L${cx + rx + 4} ${f2(y - 9)}`} fill="none" stroke={pc} strokeWidth={5.5} strokeLinejoin="miter" />);
      }
      return <g>{rows}</g>;
    }
    default:
      return null;
  }
}

function Ball({ options: o, width, height, uid: u }: FigureProps<BallOptions>) {
  const g = geometry(o);
  const { cx, cy, rx, ry, H } = g;
  const c = o.color;
  const sh = o.shine;
  const swing = o.swing;
  const rand = rng(o.seed);
  const delay = -(rand() * 4).toFixed(2);

  // glitter specks (positions drawn once, in a fixed order)
  const specks: { x: number; y: number; r: number; c: string; tw: boolean }[] = [];
  if (o.finish === "glitter") {
    const n = 150;
    for (let i = 0; i < n; i++) {
      const a = rand() * TAU;
      const rr = Math.sqrt(rand());
      const x = cx + Math.cos(a) * rr * rx * 0.97;
      const y = cy + Math.sin(a) * rr * ry * 0.97;
      const k = rand();
      specks.push({ x, y, r: 0.45 + rand() * 0.95, c: k < 0.45 ? "#ffffff" : k < 0.75 ? lighten(c, 0.7) : mix(o.capColor, "#ffffff", 0.35), tw: i % 6 === 0 });
    }
  }

  const css = `
    .${u}s{transform-box:view-box;transform-origin:50px 0px;animation:${u}k ${f2(3.6 + (o.seed % 5) * 0.31)}s ease-in-out ${delay}s infinite alternate}
    @keyframes ${u}k{from{transform:rotate(${-swing}deg)}to{transform:rotate(${swing}deg)}}
    .${u}t{animation:${u}tw 1.9s ease-in-out infinite}
    @keyframes ${u}tw{0%,100%{opacity:.25}50%{opacity:1}}
    ${reduceMotionCss(`.${u}s,.${u}t`)}`;

  // string
  const capTop = g.sl;
  let string = null as React.ReactNode;
  if (o.string === "thread") {
    string = (
      <g>
        <line x1={50} y1={0} x2={50} y2={capTop - 2} stroke={darken(o.stringColor, 0.25)} strokeWidth={1.5} />
        <line x1={49.6} y1={0} x2={49.6} y2={capTop - 2} stroke={lighten(o.stringColor, 0.5)} strokeWidth={0.6} />
      </g>
    );
  } else if (o.string === "ribbon") {
    string = (
      <g>
        <defs>
          <linearGradient id={`${u}rb`} x1="0" x2="1">
            <stop offset="0" stopColor={darken(o.stringColor, 0.3)} />
            <stop offset="0.35" stopColor={lighten(o.stringColor, 0.4)} />
            <stop offset="0.7" stopColor={o.stringColor} />
            <stop offset="1" stopColor={darken(o.stringColor, 0.35)} />
          </linearGradient>
        </defs>
        <rect x={46.2} y={0} width={7.6} height={capTop - 1} fill={`url(#${u}rb)`} />
        <rect x={46.2} y={0} width={7.6} height={capTop - 1} fill="none" stroke={alpha("#000", 0.12)} strokeWidth={0.5} />
        <rect x={51.4} y={0} width={0.7} height={capTop - 1} fill={alpha("#fff", 0.25)} />
        {/* the ribbon is tied around the ring: a small knot */}
        <rect x={45.2} y={capTop - 5.2} width={9.6} height={4.4} rx={1.4} fill={`url(#${u}rb)`} stroke={alpha("#000", 0.18)} strokeWidth={0.5} />
      </g>
    );
  } else {
    string = (
      <g fill="none" strokeLinecap="round">
        <line x1={50} y1={0} x2={50} y2={capTop - 2} stroke={darken(o.stringColor, 0.35)} strokeWidth={2.6} strokeDasharray="3.4 1.2" />
        <line x1={50} y1={0} x2={50} y2={capTop - 2} stroke={lighten(o.stringColor, 0.35)} strokeWidth={1.2} strokeDasharray="2 2.6" />
      </g>
    );
  }

  // cap
  const capG = `${u}cg`;
  const cap = (
    <g>
      <defs>
        <linearGradient id={capG} x1="0" x2="1">
          <stop offset="0" stopColor={darken(o.capColor, 0.4)} />
          <stop offset="0.28" stopColor={lighten(o.capColor, 0.6)} />
          <stop offset="0.55" stopColor={o.capColor} />
          <stop offset="1" stopColor={darken(o.capColor, 0.5)} />
        </linearGradient>
      </defs>
      <ellipse cx={50} cy={capTop - 1.2} rx={3.9} ry={3.1} fill="none" stroke={`url(#${capG})`} strokeWidth={1.5} />
      <path d={`M44.2 ${capTop + 1.5} Q44.2 ${capTop - 0.6} 46 ${capTop - 0.6} L54 ${capTop - 0.6} Q55.8 ${capTop - 0.6} 55.8 ${capTop + 1.5} L57 ${capTop + CAP_H} L43 ${capTop + CAP_H} Z`} fill={`url(#${capG})`} stroke={alpha("#000", 0.25)} strokeWidth={0.5} />
      <line x1={44.4} y1={capTop + 3.2} x2={55.6} y2={capTop + 3.2} stroke={alpha("#000", 0.3)} strokeWidth={0.6} />
      <line x1={44} y1={capTop + 5.8} x2={56} y2={capTop + 5.8} stroke={alpha("#000", 0.3)} strokeWidth={0.6} />
      <line x1={44.4} y1={capTop + 3.9} x2={55.6} y2={capTop + 3.9} stroke={alpha("#fff", 0.4)} strokeWidth={0.5} />
      <line x1={44} y1={capTop + 6.5} x2={56} y2={capTop + 6.5} stroke={alpha("#fff", 0.4)} strokeWidth={0.5} />
    </g>
  );

  const clip = `${u}clip`;
  const baseId = `${u}base`;
  const shadeId = `${u}shade`;
  const rimId = `${u}rim`;
  const glossId = `${u}gl`;
  const mercId = `${u}mc`;
  const blurId = `${u}bl`;

  const body = (
    <g>
      <defs>
        <clipPath id={clip}>
          <path d={g.d} />
        </clipPath>
        <linearGradient id={baseId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={lighten(c, 0.14)} />
          <stop offset="0.5" stopColor={c} />
          <stop offset="1" stopColor={darken(c, 0.2)} />
        </linearGradient>
        <radialGradient id={shadeId} cx="0.36" cy="0.3" r="0.82">
          <stop offset="0" stopColor="#fff" stopOpacity={0.16 * sh + 0.06} />
          <stop offset="0.42" stopColor="#fff" stopOpacity={0} />
          <stop offset="0.7" stopColor="#000" stopOpacity={o.finish === "matte" ? 0.14 : 0.2} />
          <stop offset="1" stopColor="#000" stopOpacity={o.finish === "matte" ? 0.4 : 0.52} />
        </radialGradient>
        <radialGradient id={rimId} cx="0.78" cy="0.86" r="0.42">
          <stop offset="0" stopColor={lighten(c, 0.7)} stopOpacity={0.42 * sh} />
          <stop offset="1" stopColor={lighten(c, 0.7)} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={glossId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={0.95 * sh} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={mercId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={lighten(c, 0.78)} />
          <stop offset="0.3" stopColor={lighten(c, 0.4)} />
          <stop offset="0.47" stopColor={mix(c, "#000", 0.55)} />
          <stop offset="0.5" stopColor={lighten(c, 0.62)} />
          <stop offset="0.6" stopColor={c} />
          <stop offset="1" stopColor={darken(c, 0.42)} />
        </linearGradient>
        <filter id={blurId} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>
      {/* soft contact shadow under the cap */}
      <g clipPath={`url(#${clip})`}>
        <path d={g.d} fill={o.finish === "mercury" ? `url(#${mercId})` : `url(#${baseId})`} />
        <g opacity={o.finish === "mercury" ? 0.55 : 1}>
          <Pattern o={o} g={g} u={u} />
        </g>
        {o.finish === "glitter" &&
          specks.map((s, i) => <circle key={i} className={s.tw ? `${u}t` : undefined} cx={f2(s.x)} cy={f2(s.y)} r={f2(s.r)} fill={s.c} style={s.tw ? { animationDelay: `${-(i % 7) * 0.27}s` } : { opacity: 0.8 }} />)}
        <path d={g.d} fill={`url(#${shadeId})`} />
        <path d={g.d} fill={`url(#${rimId})`} />
        {/* the cap casts a small shadow on the shoulder */}
        <ellipse cx={50} cy={g.bodyTop + 3.2} rx={9.5} ry={3.4} fill={alpha("#000", 0.32)} filter={`url(#${blurId})`} />
        {o.finish === "matte" && <ellipse cx={cx - rx * 0.32} cy={cy - ry * 0.4} rx={rx * 0.5} ry={ry * 0.32} fill={alpha("#fff", 0.3 * sh)} filter={`url(#${blurId})`} transform={`rotate(-28 ${cx - rx * 0.32} ${cy - ry * 0.4})`} />}
        {(o.finish === "glossy" || o.finish === "glitter") && (
          <g>
            <ellipse cx={cx - rx * 0.36} cy={cy - ry * 0.42} rx={rx * 0.42} ry={ry * 0.2} fill={`url(#${glossId})`} transform={`rotate(-34 ${cx - rx * 0.36} ${cy - ry * 0.42})`} />
            <circle cx={f2(cx - rx * 0.5)} cy={f2(cy - ry * 0.55)} r={1.7} fill={alpha("#fff", 0.95 * sh)} />
            <path d={`M${f2(cx + rx * 0.2)} ${f2(cy + ry * 0.86)} Q${f2(cx + rx * 0.62)} ${f2(cy + ry * 0.68)} ${f2(cx + rx * 0.82)} ${f2(cy + ry * 0.3)}`} fill="none" stroke={alpha("#fff", 0.22 * sh)} strokeWidth={1.8} strokeLinecap="round" />
          </g>
        )}
        {o.finish === "mercury" && (
          <g>
            {/* a window reflected in the mirror */}
            <g transform={`rotate(-22 ${cx - rx * 0.34} ${cy - ry * 0.4})`} opacity={0.9 * sh + 0.05}>
              <rect x={cx - rx * 0.62} y={cy - ry * 0.62} width={rx * 0.5} height={ry * 0.4} rx={2} fill={alpha("#fff", 0.92)} />
              <line x1={cx - rx * 0.37} y1={cy - ry * 0.62} x2={cx - rx * 0.37} y2={cy - ry * 0.22} stroke={alpha(darken(c, 0.2), 0.45)} strokeWidth={0.9} />
              <line x1={cx - rx * 0.62} y1={cy - ry * 0.42} x2={cx - rx * 0.12} y2={cy - ry * 0.42} stroke={alpha(darken(c, 0.2), 0.45)} strokeWidth={0.9} />
            </g>
            <ellipse cx={cx + rx * 0.35} cy={cy + ry * 0.62} rx={rx * 0.26} ry={ry * 0.07} fill={alpha("#fff", 0.35 * sh)} />
          </g>
        )}
      </g>
      <path d={g.d} fill="none" stroke={alpha(darken(c, 0.6), 0.55)} strokeWidth={0.8} />
    </g>
  );

  return (
    <svg width={width} height={height} viewBox={`0 0 100 ${f2(H)}`} style={{ overflow: "visible", display: "block" }}>
      <style>{css}</style>
      <g className={swing > 0 ? `${u}s` : undefined}>
        {string}
        {body}
        {cap}
      </g>
    </svg>
  );
}

export const ChristmasBallDef: FigureDef<BallOptions> = {
  name: "ball",
  label: "Ornament ball",
  blurb: "A glass ornament on a string. It swings.",
  Component: Ball,
  defaults: BALL_DEFAULTS,
  defaultSize: 60,
  defaultMode: "hang",
  defaultEdge: "top",
  aspect: ballAspect,
  anchors: (o) => {
    const g = geometry(o);
    return { top: [0.5, 0], bottom: [0.5, 1], center: [0.5, g.cy / g.H] };
  },
  controls: [
    { kind: "choice", key: "shape", label: "Shape", group: "Ball", options: [["round", "Round"], ["oval", "Oval"], ["drop", "Drop"]] },
    { kind: "choice", key: "finish", label: "Finish", group: "Ball", options: [["glossy", "Glossy"], ["matte", "Matte"], ["mercury", "Mercury"], ["glitter", "Glitter"]] },
    { kind: "color", key: "color", label: "Color", group: "Ball" },
    { kind: "slider", key: "shine", label: "Shine", group: "Ball", min: 0, max: 1, step: 0.05 },
    { kind: "choice", key: "pattern", label: "Pattern", group: "Pattern", options: [["none", "None"], ["stripes", "Stripes"], ["bands", "Bands"], ["dots", "Dots"], ["zigzag", "Zigzag"], ["snowflakes", "Flakes"], ["stars", "Stars"], ["meridians", "Segments"], ["chevrons", "Chevrons"]] },
    { kind: "color", key: "color2", label: "Pattern color", group: "Pattern", when: (o) => o.pattern !== "none" },
    { kind: "choice", key: "string", label: "String", group: "Hanger", options: [["thread", "Thread"], ["ribbon", "Ribbon"], ["chain", "Chain"]] },
    { kind: "color", key: "stringColor", label: "String color", group: "Hanger" },
    { kind: "slider", key: "stringLength", label: "String length", group: "Hanger", min: 6, max: 90, step: 1 },
    { kind: "color", key: "capColor", label: "Cap color", group: "Hanger" },
    { kind: "slider", key: "swing", label: "Swing", group: "Motion", min: 0, max: 14, step: 0.5, unit: "°", hint: "Pendulum angle. 0 holds it still." },
    { kind: "seed", key: "seed", group: "Motion", when: (o) => o.finish === "glitter" || true },
  ],
  presets: [
    { name: "Classic red", options: { color: "#c8102e", finish: "glossy", pattern: "none" } },
    { name: "Gold mercury", options: { color: "#d4a73a", finish: "mercury", pattern: "none", capColor: "#c9ccd1", stringColor: "#c9ccd1" } },
    { name: "Midnight flakes", options: { color: "#1c3d8f", finish: "glossy", pattern: "snowflakes", color2: "#ffffff", capColor: "#c9ccd1", stringColor: "#dfe3ea" } },
    { name: "Candy stripe", options: { color: "#c8102e", pattern: "stripes", color2: "#ffffff", finish: "glossy" } },
    { name: "Emerald glitter", options: { color: "#0f7a4a", finish: "glitter", pattern: "none", shape: "round" } },
    { name: "Rose matte dots", options: { color: "#e9a3b4", finish: "matte", pattern: "dots", color2: "#ffffff", shape: "oval", string: "ribbon", stringColor: "#b8324f" } },
    { name: "Pearl drop", options: { color: "#efe6d2", finish: "glossy", pattern: "bands", color2: "#d4a73a", shape: "drop", string: "chain", stringColor: "#d4a73a" } },
    { name: "Snowman zigzag", options: { color: "#0e6b8a", pattern: "zigzag", color2: "#f6ead0", finish: "glossy", shape: "oval" } },
  ],
};

export default Ball;
