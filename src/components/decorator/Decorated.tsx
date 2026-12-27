"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { useUid } from "./decor-utils";
import { baseRotFor, corners, place, type Edge, type FigureSpec, type Placed } from "./decor-types";

export type { FigureSpec } from "./decor-types";
export { overhang, registerFigure, getFigure, listFigures } from "./decor-types";

/**
 * Decorated: paints figures on top of (or behind) any card.
 *
 *   <Decorated figures={[
 *     { figure: "ball", x: 0.8, y: 0, edge: "top", mode: "hang", size: 56, options: { color: "#c8102e" } },
 *     { figure: "garland", edge: "top", y: 0, mode: "hang", size: "edge" },
 *   ]}>
 *     <MyCard />
 *   </Decorated>
 *
 * It wraps your card in a `position: relative` box and never changes the card's own layout. Figures can overhang
 * the card, so leave room around it (see `overhang(figures, { w, h })`). Figures need to be registered first:
 * `import "./christmas"` registers the Christmas set, or pass a figure definition directly as `figure`.
 */

export type DecorEditor = {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onChange: (id: string, patch: Partial<FigureSpec>) => void;
  /** Snap to card edges and corners while dragging (hold Alt to bypass). Default true. */
  snap?: boolean;
  /** Snap distance in px. Default 10. */
  snapPx?: number;
};

export type DecoratedProps = {
  children?: ReactNode;
  figures: FigureSpec[];
  className?: string;
  style?: CSSProperties;
  /** Turns on drag / rotate / resize handles (used by the workbench). */
  editor?: DecorEditor;
};

const ROT_HANDLE = 30; // px above the box
const deg = (r: number) => (r * 180) / Math.PI;

export default function Decorated({ children, figures, className = "", style, editor }: DecoratedProps) {
  const root = useRef<HTMLDivElement>(null);
  const [card, setCard] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => setCard((c) => (c && Math.abs(c.w - el.offsetWidth) < 0.5 && Math.abs(c.h - el.offsetHeight) < 0.5 ? c : { w: el.offsetWidth, h: el.offsetHeight }));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={root}
      className={`relative ${className}`}
      style={{ position: "relative", isolation: "isolate", ...style }}
      onPointerDown={(e) => {
        if (editor && !(e.target as HTMLElement).closest("[data-fig]")) editor.onSelect(null);
      }}
    >
      {children}
      {card &&
        figures.map((spec, i) => {
          if (spec.hidden) return null;
          const p = place(spec, card);
          if (!p) {
            if (typeof spec.figure === "string" && typeof console !== "undefined") console.warn(`Decorated: no figure registered as "${spec.figure}"`);
            return null;
          }
          const id = spec.id ?? String(i);
          return <FigureLayer key={id} id={id} z={i} spec={spec} placed={p} card={card} root={root} editor={editor} />;
        })}
    </div>
  );
}

function FigureLayer(props: { id: string; z: number; spec: FigureSpec; placed: Placed; card: { w: number; h: number }; root: React.RefObject<HTMLDivElement | null>; editor?: DecorEditor }) {
  const { id, spec, placed: p, card, root, editor } = props;
  const uid = useUid();
  const Comp = p.def.Component;
  const selected = !!editor && editor.selectedId === id;
  const drag = useRef<null | { kind: "move" | "rotate" | "size"; ox: number; oy: number; w0: number; d0: number }>(null);
  const latest = useRef({ p, spec, card });
  latest.current = { p, spec, card };

  const toCard = (e: { clientX: number; clientY: number }) => {
    const r = root.current!.getBoundingClientRect();
    // the wrapper is never scaled, so client px equal card px
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const begin = (kind: "move" | "rotate" | "size") => (e: RPointerEvent<HTMLElement>) => {
    if (!editor) return;
    e.stopPropagation();
    editor.onSelect(id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const m = toCard(e);
    const { p: pl } = latest.current;
    const d0 = kind === "size" ? Math.hypot((1 - pl.ax) * pl.width, (1 - pl.ay) * pl.height) : 1;
    drag.current = { kind, ox: pl.px - m.x, oy: pl.py - m.y, w0: pl.width, d0 };
  };

  const move = (e: RPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || !editor) return;
    const { p: pl, spec: sp, card: cd } = latest.current;
    const m = toCard(e);
    if (d.kind === "move") {
      let nx = m.x + d.ox;
      let ny = m.y + d.oy;
      const mode = sp.mode ?? pl.def.defaultMode;
      let edge: Edge = sp.edge ?? pl.def.defaultEdge ?? "none";
      // an edge that would turn the figure upside down only snaps the position; it stays upright
      const upright = (e: Edge): Edge => (e !== "none" && baseRotFor(e, mode) === 180 ? "none" : e);
      if (sp.size === "edge") {
        // a figure that spans its edge slides to whichever edge is nearest and stays centered on it
        const dist: [Edge, number][] = [["top", ny], ["bottom", cd.h - ny], ["left", nx], ["right", cd.w - nx]];
        dist.sort((a, b) => a[1] - b[1]);
        edge = dist[0][0];
        editor.onChange(id, { edge, x: edge === "left" ? 0 : edge === "right" ? 1 : 0.5, y: edge === "top" ? 0 : edge === "bottom" ? 1 : 0.5, dx: 0, dy: 0 });
        return;
      }
      if (editor.snap !== false && !e.altKey) {
        const t = editor.snapPx ?? 10;
        const nearL = Math.abs(nx) <= t;
        const nearR = Math.abs(nx - cd.w) <= t;
        const nearT = Math.abs(ny) <= t;
        const nearB = Math.abs(ny - cd.h) <= t;
        if ((nearL || nearR) && (nearT || nearB)) {
          nx = nearL ? 0 : cd.w;
          ny = nearT ? 0 : cd.h;
          edge = "none";
        } else if (nearT || nearB) {
          ny = nearT ? 0 : cd.h;
          edge = upright(nearT ? "top" : "bottom");
        } else if (nearL || nearR) {
          nx = nearL ? 0 : cd.w;
          edge = upright(nearL ? "left" : "right");
        } else edge = "none";
      }
      editor.onChange(id, { x: round3(nx / cd.w), y: round3(ny / cd.h), dx: 0, dy: 0, edge });
    } else if (d.kind === "rotate") {
      const phi = Math.atan2(m.y - pl.py, m.x - pl.px);
      const hx = (0.5 - pl.ax) * pl.width * (pl.flip ? -1 : 1);
      const hy = -ROT_HANDLE - pl.ay * pl.height;
      const psi = Math.atan2(hy, hx);
      const total = deg(phi - psi);
      let rotate = total - pl.baseRot;
      if (e.shiftKey) rotate = Math.round(rotate / 15) * 15;
      rotate = ((((rotate + 180) % 360) + 360) % 360) - 180;
      editor.onChange(id, { rotate: Math.round(rotate * 10) / 10 });
    } else {
      const dist = Math.hypot(m.x - pl.px, m.y - pl.py);
      editor.onChange(id, { size: Math.max(12, Math.round((d.w0 * dist) / d.d0)) });
    }
  };
  const end = (e: RPointerEvent<HTMLElement>) => {
    if (drag.current) {
      drag.current = null;
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
    }
  };

  const behind = spec.layer === "behind";

  return (
    <div
      data-fig={id}
      aria-hidden="true"
      onPointerDown={editor ? begin("move") : undefined}
      onPointerMove={editor ? move : undefined}
      onPointerUp={editor ? end : undefined}
      onPointerCancel={editor ? end : undefined}
      style={{
        position: "absolute",
        left: p.px,
        top: p.py,
        width: p.width,
        height: p.height,
        transformOrigin: `${p.ax * 100}% ${p.ay * 100}%`,
        transform: `translate(${-p.ax * 100}%, ${-p.ay * 100}%) rotate(${p.rot}deg)${p.flip ? " scaleX(-1)" : ""}`,
        opacity: spec.opacity ?? 1,
        zIndex: behind ? -1 : 10 + props.z,
        pointerEvents: editor ? "auto" : "none",
        cursor: editor ? "grab" : undefined,
        touchAction: editor ? "none" : undefined,
        userSelect: "none",
      }}
    >
      <Comp options={p.options} width={p.width} height={p.height} card={card} uid={uid} />
      {selected && (
        <>
          <div style={{ position: "absolute", inset: -2, border: "1.5px dashed #2f6df6", borderRadius: 4, pointerEvents: "none" }} />
          <div style={{ position: "absolute", left: "50%", top: -ROT_HANDLE, width: 0, height: ROT_HANDLE, borderLeft: "1.5px solid #2f6df6", pointerEvents: "none", transform: "translateX(-0.75px)" }} />
          <span
            data-handle="rotate"
            title="Rotate (hold Shift to snap to 15°)"
            onPointerDown={begin("rotate")}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            style={{ ...HANDLE, left: "50%", top: -ROT_HANDLE, cursor: "grab" }}
          />
          <span
            data-handle="size"
            title="Resize"
            onPointerDown={begin("size")}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            style={{ ...HANDLE, left: "100%", top: "100%", borderRadius: 3, cursor: "nwse-resize" }}
          />
          <span style={{ ...DOT, left: `${p.ax * 100}%`, top: `${p.ay * 100}%` }} title="Attachment point" />
        </>
      )}
    </div>
  );
}

const HANDLE: CSSProperties = {
  position: "absolute",
  width: 13,
  height: 13,
  marginLeft: -6.5,
  marginTop: -6.5,
  background: "#fff",
  border: "2px solid #2f6df6",
  borderRadius: "50%",
  boxShadow: "0 1px 4px rgba(0,0,0,.35)",
  touchAction: "none",
};
const DOT: CSSProperties = {
  position: "absolute",
  width: 7,
  height: 7,
  marginLeft: -3.5,
  marginTop: -3.5,
  background: "#2f6df6",
  borderRadius: "50%",
  pointerEvents: "none",
  boxShadow: "0 0 0 2px #fff",
};

const round3 = (n: number) => Math.round(n * 1000) / 1000;

export { corners };
