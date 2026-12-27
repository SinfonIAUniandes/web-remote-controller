import { useId } from "react";

/* Small helpers shared by the decoration figures: color math, seeded randomness, ids. */

export type RGB = [number, number, number];

export const TAU = Math.PI * 2;
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const f2 = (n: number) => Math.round(n * 100) / 100;

/** "#abc", "#aabbcc" (the # is optional) → [r, g, b]. Anything else is white. */
export function parse(c: string): RGB {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((c || "").trim());
  if (!m) return [255, 255, 255];
  const h = m[1].length === 3 ? m[1].split("").map((x) => x + x).join("") : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function toHex([r, g, b]: RGB): string {
  const x = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return "#" + x(r) + x(g) + x(b);
}

/** Blend a toward b by t (0 = a, 1 = b). */
export function mix(a: string, b: string, t: number): string {
  const A = parse(a);
  const B = parse(b);
  return toHex([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]);
}
export const lighten = (c: string, t: number) => mix(c, "#ffffff", t);
export const darken = (c: string, t: number) => mix(c, "#000000", t);
/** Positive k lightens, negative k darkens. */
export const shade = (c: string, k: number) => (k >= 0 ? lighten(c, k) : darken(c, -k));

export function alpha(c: string, a: number): string {
  const [r, g, b] = parse(c);
  return `rgba(${r},${g},${b},${f2(a)})`;
}

/** Relative luminance 0..1. */
export function luma(c: string): number {
  const [r, g, b] = parse(c).map((v) => v / 255) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Hue-rotate / saturation shift in HSL space, for making a family of related greens, reds, etc. */
export function hsl(c: string): [number, number, number] {
  const [r, g, b] = parse(c).map((v) => v / 255) as RGB;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  let h = 0;
  let s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}
export function fromHsl(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  s = clamp(s, 0, 1);
  l = clamp(l, 0, 1);
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return toHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}
export const tweak = (c: string, dh: number, ds = 0, dl = 0) => {
  const [h, s, l] = hsl(c);
  return fromHsl(h + dh, s + ds, l + dl);
};

/** mulberry32: a small seeded generator. Draw order is part of a figure's look, so keep it stable. */
export function rng(seed: number): () => number {
  let a = (Math.round(seed) * 2654435761 + 1013904223) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A DOM-safe unique id prefix for gradients, clip paths and keyframes. */
export function useUid(): string {
  return "d" + useId().replace(/[^a-zA-Z0-9]/g, "");
}

/** Point on a cubic bezier. */
export function bez(p0: [number, number], p1: [number, number], p2: [number, number], p3: [number, number], t: number): [number, number] {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}
/** Derivative of a cubic bezier (tangent, not normalized). */
export function bezD(p0: [number, number], p1: [number, number], p2: [number, number], p3: [number, number], t: number): [number, number] {
  const u = 1 - t;
  return [
    3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]),
    3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]),
  ];
}

/** "M x y L …" for a list of points. */
export const poly = (pts: [number, number][], close = true) => "M" + pts.map((p) => `${f2(p[0])} ${f2(p[1])}`).join("L") + (close ? "Z" : "");

/** Five-line reduced-motion-aware CSS wrapper: figures call this so animations stop for people who ask. */
export const reduceMotionCss = (sel: string) => `@media (prefers-reduced-motion: reduce){${sel}{animation:none!important}}`;
