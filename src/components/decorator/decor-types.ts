import type { ComponentType } from "react";

/* ── what a figure is ─────────────────────────────────────────────────────────────────────────
 * A figure is a React component that draws itself into a box of a given width × height, plus a
 * descriptor that tells the wrapper (and the workbench) everything else: defaults, aspect ratio,
 * where it attaches, which controls it has, and ready-made presets.
 */

export type Edge = "top" | "right" | "bottom" | "left" | "none";
export type Mode = "hang" | "sit" | "over";
export type Pt = [number, number];

export type Control = {
  key: string;
  label?: string;
  hint?: string;
  /** Group heading in the workbench. */
  group?: string;
  /** Show this control only while this returns true. */
  when?: (o: any) => boolean;
} & (
  | { kind: "slider"; min: number; max: number; step: number; unit?: string; digits?: number }
  | { kind: "color" }
  | { kind: "colors"; min?: number; max?: number }
  | { kind: "choice"; options: readonly (readonly [string, string])[] }
  | { kind: "switch" }
  | { kind: "seed" }
);

export type FigureProps<O> = {
  options: O;
  /** The box the figure draws into, in px. Height is width × aspect(options). */
  width: number;
  height: number;
  /** Size of the card it decorates, in px (a garland uses this to span the card). */
  card: { w: number; h: number };
  /** DOM-safe prefix for ids and keyframes, unique per figure instance. */
  uid: string;
};

export type Anchors = { top: Pt; bottom: Pt; center: Pt };

export type FigureDef<O = any> = {
  /** Registry name: what you write in `figure: "ball"`. */
  name: string;
  label: string;
  blurb: string;
  Component: ComponentType<FigureProps<O>>;
  defaults: O;
  /** Width in px when you don't say. */
  defaultSize: number;
  /** "hang": its top attaches to the point. "sit": its base does. "over": its center does. */
  defaultMode: Mode;
  /** Edge to snap to when first added in the workbench. */
  defaultEdge?: Edge;
  /** Height ÷ width, which can depend on the options. */
  aspect: (o: O) => number;
  /** Attachment points as fractions of the box: where the string ties, where the base is, the middle. */
  anchors: (o: O) => Anchors;
  /** True for figures that stretch along an edge (garland, icicles): `size: "edge"` fits them to the card. */
  spans?: boolean;
  controls: Control[];
  presets?: { name: string; options: Partial<O> }[];
};

export type FigureSpec = {
  /** Identity inside the editor; optional otherwise. */
  id?: string;
  /** A registered name ("ball") or the definition itself. */
  figure: string | FigureDef;
  /** Where the attachment point sits, as a fraction of the card (0..1, can go outside to overhang). */
  x?: number;
  y?: number;
  /** Extra px offset on top of x / y. */
  dx?: number;
  dy?: number;
  /** The edge it is attached to. It turns the figure so its top points away from that edge. "none": free. */
  edge?: Edge;
  mode?: Mode;
  /** Width in px, or "edge" to fit the length of its edge (for garlands and icicles). */
  size?: number | "edge";
  /** Extra rotation in degrees. */
  rotate?: number;
  flip?: boolean;
  opacity?: number;
  /** "front": over the card. "behind": under the whole card, peeking out from behind it. */
  layer?: "front" | "behind";
  hidden?: boolean;
  options?: Record<string, any>;
};

/* ── registry ───────────────────────────────────────────────────────────────────────────────── */

const registry = new Map<string, FigureDef>();

export function registerFigure(def: FigureDef<any>): FigureDef<any> {
  registry.set(def.name, def);
  return def;
}
export function getFigure(name: string): FigureDef | undefined {
  return registry.get(name);
}
export function listFigures(): FigureDef[] {
  return [...registry.values()];
}

/* ── placement math (shared by the wrapper, the workbench and the overhang helper) ──────────── */

export const EDGE_ROT: Record<Edge, number> = { top: 0, right: 90, bottom: 180, left: 270, none: 0 };

/** Base rotation for an edge and an attach mode (see `place`). */
export function baseRotFor(edge: Edge, mode: Mode): number {
  return mode === "over" ? 0 : (EDGE_ROT[edge] + (mode === "sit" ? 180 : 0)) % 360;
}

export type Placed = {
  def: FigureDef;
  options: any;
  width: number;
  height: number;
  /** Pivot position on the card, px. */
  px: number;
  py: number;
  /** Pivot inside the box, as fractions. */
  ax: number;
  ay: number;
  /** Total rotation, degrees. */
  rot: number;
  baseRot: number;
  flip: boolean;
};

export function resolveDef(f: FigureSpec["figure"]): FigureDef | undefined {
  return typeof f === "string" ? getFigure(f) : f;
}

export function place(spec: FigureSpec, card: { w: number; h: number }): Placed | null {
  const def = resolveDef(spec.figure);
  if (!def) return null;
  const options = { ...def.defaults, ...(spec.options ?? {}) };
  const edge = spec.edge ?? def.defaultEdge ?? "none";
  const mode = spec.mode ?? def.defaultMode;
  const size = spec.size ?? def.defaultSize;
  const width = size === "edge" ? (edge === "left" || edge === "right" ? card.h : card.w) : size;
  const height = width * def.aspect(options);
  const an = def.anchors(options);
  const [ax, ay] = mode === "hang" ? an.top : mode === "sit" ? an.bottom : an.center;
  // The edge is where the figure attaches: "hang" ties its top to it, "sit" stands its base on it (so it flips 180°).
  // "over" figures stay upright unless you rotate them.
  const baseRot = baseRotFor(edge, mode);
  const defX = edge === "left" ? 0 : edge === "right" ? 1 : 0.5;
  const defY = edge === "top" ? 0 : edge === "bottom" ? 1 : 0.5;
  return {
    def,
    options,
    width,
    height,
    px: (spec.x ?? defX) * card.w + (spec.dx ?? 0),
    py: (spec.y ?? defY) * card.h + (spec.dy ?? 0),
    ax,
    ay,
    rot: baseRot + (spec.rotate ?? 0),
    baseRot,
    flip: !!spec.flip,
  };
}

/** The four corners of the placed box, in card px. */
export function corners(p: Placed): Pt[] {
  const r = (p.rot * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return ([[0, 0], [1, 0], [1, 1], [0, 1]] as Pt[]).map(([u, v]) => {
    let lx = (u - p.ax) * p.width;
    const ly = (v - p.ay) * p.height;
    if (p.flip) lx = -lx;
    return [p.px + lx * c - ly * s, p.py + lx * s + ly * c] as Pt;
  });
}

/**
 * How far the figures stick out past each side of the card, in px. Leave this much room around the card
 * (margin or padding) or the overhanging parts will be clipped by whatever contains it.
 */
export function overhang(figures: FigureSpec[], card: { w: number; h: number }): { top: number; right: number; bottom: number; left: number } {
  const out = { top: 0, right: 0, bottom: 0, left: 0 };
  for (const f of figures) {
    if (f.hidden) continue;
    const p = place(f, card);
    if (!p) continue;
    for (const [x, y] of corners(p)) {
      out.left = Math.max(out.left, -x);
      out.right = Math.max(out.right, x - card.w);
      out.top = Math.max(out.top, -y);
      out.bottom = Math.max(out.bottom, y - card.h);
    }
  }
  return { top: Math.ceil(out.top), right: Math.ceil(out.right), bottom: Math.ceil(out.bottom), left: Math.ceil(out.left) };
}
