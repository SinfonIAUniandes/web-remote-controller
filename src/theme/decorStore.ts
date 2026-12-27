// src/theme/decorStore.ts
import { useSyncExternalStore } from 'react';
import type { FigureSpec } from '../components/decorator/decor-types';
import { DECOR_LABELS, SAVED_DECOR, type DecorId, type DecorTarget, type PaletteDecor } from './decorations';

/*
 * Estado de la decoración: lo guardado de cada paleta y, mientras se edita (solo con `npm run dev`), el borrador con su historial.
 * Vive fuera de React, igual que el tema (useTheme), porque lo comparten las tarjetas, el menú, los controles que se apagan
 * mientras se edita y el panel del editor.
 */
export type DecorEdit = {
    palette: string;
    draft: PaletteDecor;
    past: PaletteDecor[];
    future: PaletteDecor[];
    // Lo seleccionado: una tarjeta y, dentro de ella, una figura (por su `id`)
    card: DecorId | null;
    figure: string | null;
};
type DecorState = { saved: Record<string, PaletteDecor>; edit: DecorEdit | null };

const MAX_HISTORY = 100;
// Cambios seguidos de lo mismo (arrastrar, mover un slider) cuentan como uno solo para deshacer
const COALESCE_MS = 700;

let state: DecorState = { saved: SAVED_DECOR, edit: null };
let lastChange = { key: '', at: 0 };
let nextId = 1;
const listeners = new Set<() => void>();

const setState = (next: DecorState) => {
    state = next;
    listeners.forEach((listener) => listener());
};
const setEdit = (patch: Partial<DecorEdit>) => {
    if (state.edit) setState({ ...state, edit: { ...state.edit, ...patch } });
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

const mapFigures = (data: PaletteDecor, fn: (figure: FigureSpec) => FigureSpec): PaletteDecor =>
    Object.fromEntries(Object.entries(data).map(([card, lists]) => [
        card,
        Object.fromEntries(Object.entries(lists).map(([target, figures]) => [target, figures.map(fn)])),
    ]));

const newId = () => `f${nextId++}`;
const withIds = (data: PaletteDecor) => mapFigures(data, (figure) => ({ ...figure, id: newId() }));

// Como se guarda: sin los ids del editor, sin listas ni tarjetas vacías y con las tarjetas siempre en el mismo orden
export const cleanDecor = (data: PaletteDecor): PaletteDecor => {
    const out: PaletteDecor = {};
    (Object.keys(DECOR_LABELS) as DecorId[]).forEach((card) => {
        const lists = (['desk', 'mobile'] as const)
            .filter((target) => data[card]?.[target]?.length)
            .map((target) => [target, data[card]![target]!.map(({ id: _id, ...figure }) => figure)]);
        if (lists.length) out[card] = Object.fromEntries(lists);
    });
    return out;
};

// Si esa paleta tiene archivo de decoración
export const canDecorate = (palette?: string) => palette !== undefined && palette in state.saved;

// Si hay cambios sin guardar
export const isDirty = (edit: DecorEdit, saved: DecorState['saved']) =>
    JSON.stringify(cleanDecor(edit.draft)) !== JSON.stringify(cleanDecor(saved[edit.palette] ?? {}));

// Para quien no es un componente (los atajos de teclado que mueven el robot): si se está editando
export const isEditingDecor = () => state.edit !== null;

// ── Acciones del editor ──
export const startEditing = (palette: string) => {
    if (!canDecorate(palette)) return;
    lastChange = { key: '', at: 0 };
    setState({ ...state, edit: { palette, draft: withIds(state.saved[palette]), past: [], future: [], card: null, figure: null } });
};
export const stopEditing = () => setState({ ...state, edit: null });

export const select = (card: DecorId | null, figure: string | null = null) => setEdit({ card, figure });

// Cambia el borrador y lo apunta en el historial. `key`: qué se está cambiando, para juntar los cambios seguidos
const commit = (draft: PaletteDecor, key = '', extra: Partial<DecorEdit> = {}) => {
    const { edit } = state;
    if (!edit) return;
    const now = Date.now();
    const same = key !== '' && key === lastChange.key && now - lastChange.at < COALESCE_MS;
    lastChange = { key, at: now };
    setEdit({ draft, past: same ? edit.past : [...edit.past, edit.draft].slice(-MAX_HISTORY), future: [], ...extra });
};

const setFigures = (card: DecorId, target: DecorTarget, figures: FigureSpec[], key?: string, extra?: Partial<DecorEdit>) => {
    if (!state.edit) return;
    const { draft } = state.edit;
    commit({ ...draft, [card]: { ...draft[card], [target]: figures } }, key, extra);
};
const figuresOf = (card: DecorId, target: DecorTarget) => state.edit?.draft[card]?.[target] ?? [];

export const updateFigure = (card: DecorId, target: DecorTarget, id: string, patch: Partial<FigureSpec>, key = Object.keys(patch).join()) =>
    setFigures(card, target, figuresOf(card, target).map((figure) => (figure.id === id ? { ...figure, ...patch } : figure)), `${id}:${key}`);

export const addFigure = (card: DecorId, target: DecorTarget, spec: FigureSpec) => {
    const id = newId();
    setFigures(card, target, [...figuresOf(card, target), { ...spec, id }], '', { card, figure: id });
};

export const removeFigure = (card: DecorId, target: DecorTarget, id: string) =>
    setFigures(card, target, figuresOf(card, target).filter((figure) => figure.id !== id), '', { figure: null });

export const duplicateFigure = (card: DecorId, target: DecorTarget, id: string) => {
    const figures = figuresOf(card, target);
    const index = figures.findIndex((figure) => figure.id === id);
    if (index < 0) return;
    // Un poco corrida, para que se vea que son dos
    const copy = { ...figures[index], dx: (figures[index].dx ?? 0) + 14, dy: (figures[index].dy ?? 0) + 14, id: newId() };
    setFigures(card, target, figures.toSpliced(index + 1, 0, copy), '', { figure: copy.id });
};

// `by`: +1 hacia delante, -1 hacia atrás (la última de la lista es la que queda encima)
export const reorderFigure = (card: DecorId, target: DecorTarget, id: string, by: 1 | -1) => {
    const figures = [...figuresOf(card, target)];
    const from = figures.findIndex((figure) => figure.id === id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= figures.length) return;
    [figures[from], figures[to]] = [figures[to], figures[from]];
    setFigures(card, target, figures);
};

// Copia las figuras del otro tamaño de pantalla a este, en una tarjeta o (sin `card`) en todas
export const copyFromOtherTarget = (target: DecorTarget, card?: DecorId) => {
    if (!state.edit) return;
    const { draft } = state.edit;
    const other = target === 'desk' ? 'mobile' : 'desk';
    const cards = card ? [card] : (Object.keys(DECOR_LABELS) as DecorId[]);
    const next = { ...draft };
    cards.forEach((id) => {
        next[id] = { ...draft[id], [target]: (draft[id]?.[other] ?? []).map((figure) => ({ ...figure, id: newId() })) };
    });
    commit(next, '', { figure: null });
};

export const undo = () => {
    const { edit } = state;
    if (!edit?.past.length) return;
    lastChange = { key: '', at: 0 };
    setEdit({ draft: edit.past.at(-1)!, past: edit.past.slice(0, -1), future: [edit.draft, ...edit.future] });
};
export const redo = () => {
    const { edit } = state;
    if (!edit?.future.length) return;
    lastChange = { key: '', at: 0 };
    setEdit({ draft: edit.future[0], past: [...edit.past, edit.draft], future: edit.future.slice(1) });
};

// Vuelve a lo guardado (se puede deshacer)
export const discardChanges = () => {
    if (state.edit) commit(withIds(state.saved[state.edit.palette] ?? {}), '', { figure: null });
};

// Escribe el borrador en el archivo de la paleta (vite-plugin-decor.ts). Lanza un error con el motivo si no se pudo
export const saveDecor = async () => {
    const { edit } = state;
    if (!edit) return;
    const data = cleanDecor(edit.draft);
    const response = await fetch(`/__decor/${edit.palette}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!response.ok) {
        const { error } = await response.json().catch(() => ({ error: undefined })) as { error?: string };
        throw new Error(error ?? `El servidor respondió ${response.status}`);
    }
    setState({ ...state, saved: { ...state.saved, [edit.palette]: data } });
};

export const useDecorState = () => useSyncExternalStore(subscribe, () => state);
export const useIsEditingDecor = () => useSyncExternalStore(subscribe, isEditingDecor);
