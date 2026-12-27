import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp, Copy, Eye, EyeOff, GripHorizontal, MoveDown, MoveUp, Plus, Redo2, Trash2, Undo2, X } from 'lucide-react';
import { COLORS, themePaletteOptions } from '../../theme';
import { useTheme } from '../../theme/useTheme';
import { DECOR_LABELS } from '../../theme/decorations';
import {
    addFigure, copyFromOtherTarget, discardChanges, duplicateFigure, isDirty, redo, removeFigure, reorderFigure, saveDecor, select,
    stopEditing, undo, updateFigure, useDecorState,
} from '../../theme/decorStore';
import { useIsDesk } from '../../hooks/useIsDesk';
import { listFigures, resolveDef, type FigureDef, type FigureSpec } from '../decorator/decor-types';
import { CHIP, CHIP_OFF } from './controls';
import FigureForm, { FigureThumb } from './FigureForm';
import { es } from './labels';

const PANEL_WIDTH = 348;
const MARGIN = 12;

const ICON_BUTTON = 'flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border-none bg-transparent p-0 text-[var(--celeste)] hover:bg-[var(--celeste)]/15 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent';
const PRIMARY = 'h-8 flex-1 cursor-pointer rounded-[90px] border-none bg-[var(--celeste)] text-xs font-bold text-[var(--azul)] font-[Nunito] disabled:cursor-default disabled:opacity-40';
const SECONDARY = 'h-8 flex-1 cursor-pointer rounded-[90px] border-2 border-solid border-[var(--celeste)]/50 bg-transparent text-xs font-bold text-[var(--celeste)] font-[Nunito] hover:border-[var(--celeste)] disabled:cursor-default disabled:opacity-40';

// Cómo entra una figura recién agregada: atada a su borde de siempre o, si va libre, en el centro de la tarjeta. Los carámbanos
// cuelgan del borde de abajo y en un tramo corto, porque su largo crece con su ancho y a todo lo ancho taparían la tarjeta
const newFigure = (def: FigureDef): FigureSpec => {
    const base = { figure: def.name, edge: def.defaultEdge ?? 'none', mode: def.defaultMode } as const;
    if (def.name === 'icicles') return { ...base, edge: 'none', x: 0.5, y: 1, size: 240, options: { count: 10, length: 8, frost: 0.2 } };
    if (def.spans) return { ...base, size: 'edge' };
    return { ...base, size: def.defaultSize, ...(base.edge === 'none' ? { x: 0.5, y: 0.5 } : {}) };
};

type Status = { kind: 'idle' | 'saving' | 'saved' } | { kind: 'error'; message: string };

const isTyping = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || (target instanceof HTMLInputElement && target.type !== 'range' && target.type !== 'color'));

// Dentro de la ventana, dejando siempre a la vista la cabecera (que es por donde se arrastra)
const clampPosition = (x: number, y: number) => ({
    x: Math.min(Math.max(MARGIN, x), Math.max(MARGIN, window.innerWidth - PANEL_WIDTH - MARGIN)),
    y: Math.min(Math.max(MARGIN, y), Math.max(MARGIN, window.innerHeight - 60)),
});

// Panel flotante para decorar las tarjetas de la paleta actual: se elige una tarjeta pulsándola y se le agregan figuras, que se
// arrastran, giran y agrandan sobre ella (eso lo hace Decorated) o se ajustan aquí. Solo existe con `npm run dev` (ver App.tsx), y
// "Guardar" escribe el JSON de la paleta. Esc no cierra nada: es el atajo del botón de pánico.
const DecorEditor = () => {
    const { saved, edit } = useDecorState();
    const { theme } = useTheme();
    const target = useIsDesk() ? 'desk' : 'mobile';
    const [position, setPosition] = useState(() => clampPosition(window.innerWidth, MARGIN));
    const [collapsed, setCollapsed] = useState(false);
    const [galleryOpen, setGalleryOpen] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const [status, setStatus] = useState<Status>({ kind: 'idle' });
    const dragRef = useRef<{ dx: number; dy: number } | null>(null);

    const card = edit?.card ?? null;
    const figures = (card && edit?.draft[card]?.[target]) || [];
    const spec = figures.find((figure) => figure.id === edit?.figure);
    const def = spec && resolveDef(spec.figure);
    const dirty = edit !== null && isDirty(edit, saved);
    const figureId = spec?.id;

    // Al achicar la ventana, el panel no puede quedar fuera
    useEffect(() => {
        const onResize = () => setPosition(({ x, y }) => clampPosition(x, y));
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    // Cerrar o recargar la página con cambios sin guardar: el navegador pregunta antes
    useEffect(() => {
        if (!dirty) return;
        const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, [dirty]);

    // Atajos: deshacer / rehacer, borrar y mover de a poco la figura seleccionada (sin interferir al escribir en una casilla)
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (isTyping(event.target)) return;
            const key = event.key.toLowerCase();
            if (event.ctrlKey || event.metaKey) {
                if (key !== 'z' && key !== 'y') return;
                event.preventDefault();
                if (key === 'y' || event.shiftKey) redo();
                else undo();
                return;
            }
            if (!card || !figureId) return;
            if (key === 'delete') return removeFigure(card, target, figureId);
            // En una barra del panel, las flechas mueven la barra
            if (event.target instanceof HTMLInputElement) return;
            const step = event.shiftKey ? 10 : 1;
            const move = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] }[key];
            if (!move) return;
            event.preventDefault();
            updateFigure(card, target, figureId, { dx: (spec?.dx ?? 0) + move[0], dy: (spec?.dy ?? 0) + move[1] });
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [card, target, figureId, spec?.dx, spec?.dy]);

    if (!edit) return null;

    const save = async () => {
        setStatus({ kind: 'saving' });
        try {
            await saveDecor();
            setStatus({ kind: 'saved' });
            setLeaving(false);
            return true;
        } catch (error) {
            setStatus({ kind: 'error', message: error instanceof Error ? error.message : 'Error desconocido' });
            return false;
        }
    };

    const startDrag = (event: ReactPointerEvent<HTMLElement>) => {
        if ((event.target as HTMLElement).closest('button')) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = { dx: event.clientX - position.x, dy: event.clientY - position.y };
    };
    const drag = (event: ReactPointerEvent<HTMLElement>) => {
        if (dragRef.current) setPosition(clampPosition(event.clientX - dragRef.current.dx, event.clientY - dragRef.current.dy));
    };
    const endDrag = () => { dragRef.current = null; };

    const paletteLabel = themePaletteOptions(theme).find((option) => option.id === edit.palette)?.label ?? edit.palette;
    const otherTarget = target === 'desk' ? 'móvil' : 'escritorio';
    const statusText = dirty ? 'Cambios sin guardar' : status.kind === 'saved' ? 'Guardado' : 'Sin cambios';

    return createPortal(
        <section
            aria-label="Editor de decoración"
            className="fixed z-[900] flex flex-col overflow-hidden rounded-[18px] border-2 border-solid border-[var(--celeste)]/35 bg-[var(--azul)] font-[Nunito] text-[var(--celeste)] shadow-[0_12px_40px_rgba(0,0,0,0.5)]"
            style={{
                left: position.x, top: position.y, width: PANEL_WIDTH, maxWidth: `calc(100vw - ${MARGIN * 2}px)`,
                // En móvil deja ver la tarjeta que se decora
                maxHeight: `min(calc(100dvh - ${position.y + MARGIN}px), ${target === 'desk' ? '100dvh' : '62dvh'})`,
                '--azul': COLORS.AZUL_PRINCIPAL, '--celeste': COLORS.CELESTE_PRINCIPAL, '--lila': COLORS.AZUL_SECUNDARIO,
            } as React.CSSProperties}
        >
            {/* ── Cabecera: arrastra el panel ── */}
            <header
                onPointerDown={startDrag} onPointerMove={drag} onPointerUp={endDrag} onPointerCancel={endDrag}
                className="flex shrink-0 cursor-grab touch-none select-none items-center gap-2 bg-[var(--celeste)]/12 px-3 py-2 active:cursor-grabbing"
            >
                <GripHorizontal aria-hidden="true" size={16} className="shrink-0 opacity-60" />
                <div className="min-w-0 flex-1">
                    <h2 className="m-0 truncate text-sm font-extrabold leading-tight">Decoración · {paletteLabel}</h2>
                    <p className="m-0 text-[11px] font-semibold leading-tight opacity-75">Vista de {target === 'desk' ? 'escritorio' : 'móvil'} · {statusText}</p>
                </div>
                <button type="button" title={collapsed ? 'Desplegar' : 'Plegar'} aria-label={collapsed ? 'Desplegar panel' : 'Plegar panel'} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)} className={ICON_BUTTON}>{collapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}</button>
                <button type="button" title="Salir" aria-label="Salir del editor" onClick={() => (dirty ? setLeaving(true) : stopEditing())} className={ICON_BUTTON}><X size={18} /></button>
            </header>

            {/* ── Salir con cambios sin guardar ── */}
            {leaving && dirty && (
                <div role="alertdialog" aria-label="Cambios sin guardar" className="flex shrink-0 flex-col gap-2 px-3 py-3" style={{ backgroundColor: COLORS.ROJO, color: COLORS.TEXTO_SOBRE_ROJO }}>
                    <p className="m-0 text-xs font-bold">Tienes cambios sin guardar. ¿Qué quieres hacer?</p>
                    <div className="flex flex-wrap gap-1.5">
                        <button type="button" onClick={async () => { if (await save()) stopEditing(); }} className={`${CHIP} border-current text-current bg-black/20`}>Guardar y salir</button>
                        <button type="button" onClick={stopEditing} className={`${CHIP} border-current text-current bg-transparent`}>Salir sin guardar</button>
                        <button type="button" onClick={() => setLeaving(false)} className={`${CHIP} border-current text-current bg-transparent`}>Seguir editando</button>
                    </div>
                </div>
            )}

            {!collapsed && (
                <>
                    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3 py-3 [scrollbar-color:var(--lila)_transparent] [scrollbar-width:thin]">
                        {!card ? (
                            <p className="m-0 text-sm font-semibold leading-snug">Pulsa una tarjeta o el menú para decorarlo. Puedes cambiar de pestaña desde el menú. Mientras editas, los controles del robot están apagados; el botón de pánico sigue activo.</p>
                        ) : (
                            <>
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="m-0 truncate text-base font-extrabold">{DECOR_LABELS[card]}</h3>
                                    <button type="button" aria-expanded={galleryOpen} onClick={() => setGalleryOpen(!galleryOpen)} className={`${CHIP} inline-flex items-center gap-1 border-[var(--lila)] bg-[var(--lila)] text-[var(--azul)]`}><Plus size={13} strokeWidth={3} /> Agregar figura</button>
                                </div>

                                {galleryOpen && (
                                    <div className="grid grid-cols-4 gap-1.5">
                                        {listFigures().map((figure) => (
                                            <button
                                                key={figure.name} type="button"
                                                onClick={() => {
                                                    addFigure(card, target, newFigure(figure));
                                                    setGalleryOpen(false);
                                                }}
                                                className="flex cursor-pointer flex-col items-center gap-1 rounded-[10px] border-2 border-solid border-[var(--celeste)]/25 bg-[var(--celeste)]/10 px-1 py-1.5 text-[10px] font-bold text-[var(--celeste)] font-[Nunito] hover:border-[var(--lila)]"
                                            >
                                                <FigureThumb def={figure} size={44} />
                                                {es(figure.label)}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {/* Figuras de la tarjeta: la primera de la lista es la que queda encima */}
                                {figures.length === 0 ? (
                                    <p className="m-0 text-xs font-semibold opacity-75">Esta tarjeta no tiene figuras en {target === 'desk' ? 'escritorio' : 'móvil'}.</p>
                                ) : (
                                    <ul className="m-0 flex list-none flex-col gap-1 p-0">
                                        {figures.toReversed().map((figure, i) => {
                                            const figureDef = resolveDef(figure.figure);
                                            const id = figure.id!;
                                            const on = id === spec?.id;
                                            return (
                                                <li key={id} className={`flex items-center rounded-[10px] border-2 border-solid pr-1 ${on ? 'border-[var(--lila)] bg-[var(--lila)]/20' : 'border-transparent bg-[var(--celeste)]/8'}`}>
                                                    <button type="button" aria-pressed={on} onClick={() => select(card, on ? null : id)} className={`flex min-w-0 flex-1 cursor-pointer items-center gap-2 border-none bg-transparent px-1.5 py-1 text-left text-xs font-bold text-[var(--celeste)] font-[Nunito] ${figure.hidden ? 'opacity-45' : ''}`}>
                                                        {figureDef && <FigureThumb def={figureDef} options={figure.options} size={28} />}
                                                        <span className="truncate">{figureDef ? es(figureDef.label) : String(figure.figure)}{figure.hidden ? ' (oculta)' : ''}</span>
                                                    </button>
                                                    <button type="button" title="Traer al frente" aria-label="Traer al frente" disabled={i === 0} onClick={() => reorderFigure(card, target, id, 1)} className={ICON_BUTTON}><MoveUp size={14} /></button>
                                                    <button type="button" title="Enviar atrás" aria-label="Enviar atrás" disabled={i === figures.length - 1} onClick={() => reorderFigure(card, target, id, -1)} className={ICON_BUTTON}><MoveDown size={14} /></button>
                                                    <button type="button" title={figure.hidden ? 'Mostrar' : 'Ocultar'} aria-label={figure.hidden ? 'Mostrar' : 'Ocultar'} onClick={() => updateFigure(card, target, id, { hidden: figure.hidden ? undefined : true })} className={ICON_BUTTON}>{figure.hidden ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                                                    <button type="button" title="Duplicar" aria-label="Duplicar" onClick={() => duplicateFigure(card, target, id)} className={ICON_BUTTON}><Copy size={14} /></button>
                                                    <button type="button" title="Borrar (Supr)" aria-label="Borrar" onClick={() => removeFigure(card, target, id)} className={ICON_BUTTON}><Trash2 size={14} /></button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}

                                {spec?.id && def && <FigureForm key={spec.id} spec={spec} def={def} onChange={(patch, key) => updateFigure(card, target, spec.id!, patch, key)} />}
                            </>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 border-0 border-t border-solid border-[var(--celeste)]/20 pt-2.5">
                            <span className="w-full text-[11px] font-semibold opacity-75">Copiar de {otherTarget} (reemplaza las figuras de esta vista):</span>
                            {card && <button type="button" onClick={() => copyFromOtherTarget(target, card)} className={`${CHIP} ${CHIP_OFF}`}>Esta tarjeta</button>}
                            <button type="button" onClick={() => copyFromOtherTarget(target)} className={`${CHIP} ${CHIP_OFF}`}>Todas las tarjetas</button>
                        </div>
                    </div>

                    <footer className="flex shrink-0 flex-col gap-2 border-0 border-t border-solid border-[var(--celeste)]/20 px-3 py-2.5">
                        {status.kind === 'error' && <p role="alert" className="m-0 rounded-[8px] px-2 py-1.5 text-xs font-bold" style={{ backgroundColor: COLORS.ROJO, color: COLORS.TEXTO_SOBRE_ROJO }}>No se guardó: {status.message}</p>}
                        <div className="flex items-center gap-2">
                            <div className="flex">
                                <button type="button" title="Deshacer (Ctrl+Z)" aria-label="Deshacer" disabled={!edit.past.length} onClick={undo} className={ICON_BUTTON}><Undo2 size={16} /></button>
                                <button type="button" title="Rehacer (Ctrl+Y)" aria-label="Rehacer" disabled={!edit.future.length} onClick={redo} className={ICON_BUTTON}><Redo2 size={16} /></button>
                            </div>
                            <button type="button" disabled={!dirty} onClick={discardChanges} className={SECONDARY}>DESCARTAR</button>
                            <button type="button" disabled={!dirty || status.kind === 'saving'} onClick={save} className={PRIMARY}>GUARDAR</button>
                        </div>
                    </footer>
                </>
            )}
        </section>,
        document.body,
    );
};

export default DecorEditor;
