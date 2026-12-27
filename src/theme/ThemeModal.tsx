import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, TriangleAlert } from 'lucide-react';
import { COLORS, defaultPaletteId, themeCardFondos, themeLogoColors, themeLogoOutlines, themeLogoPlate, themePalette, themePaletteOptions, themeSinfonia } from '.';
import type { ThemeSelection } from './useTheme';
import { canDecorate, startEditing } from './decorStore';
import { useIsDesk } from '../hooks/useIsDesk';
import { usePillsLayout, type PillsLayout } from '../hooks/usePillsLayout';
import CustomScrollbar from '../components/layout/CustomScrollbar';
import SinfoniaLogo, { THEMES, THEME_LABELS, type ThemeName } from './SinfoniaLogo';

type ThemeModalProps = {
    isOpen: boolean;
    currentTheme: ThemeName;
    currentPalette?: string;
    onClose: () => void;
    // Se llama solo al pulsar ACEPTAR, con el tema (y la paleta) elegidos
    onSelect: (selection: ThemeSelection) => void;
};

const THEME_NAMES = Object.keys(THEMES) as ThemeName[];

// Dónde pueden ir las píldoras en escritorio (ver usePillsLayout)
const PILLS_OPTIONS: { id: PillsLayout; label: string }[] = [
    { id: 'sidebar', label: 'Barra lateral' },
    { id: 'border', label: 'Borde del tablero' },
];

type ThemeDialogProps = Omit<ThemeModalProps, 'isOpen'>;

// Muestras de una paleta: el color de la página, los distintos que usan sus tarjetas y el acento
const PaletteSwatches = ({ theme, palette }: { theme: ThemeName; palette: string }) => {
    const { FONDO_PAGINA, AZUL_PRINCIPAL, AZUL_SECUNDARIO } = themePalette(theme, palette);
    const cards = themeCardFondos(theme, palette);
    const colors = [FONDO_PAGINA, ...(cards.length ? cards : [AZUL_PRINCIPAL]), AZUL_SECUNDARIO];
    return (
        <span className="flex items-center gap-1" aria-hidden="true">
            {colors.map((color, i) => (
                <span key={`${color}-${i}`} className="h-3 w-3 shrink-0 rounded-full border border-solid border-white/60" style={{ backgroundColor: color }} />
            ))}
        </span>
    );
};

// Se monta solo mientras el modal está abierto, así la selección pendiente arranca siempre en el tema actual
const ThemeDialog = ({ currentTheme, currentPalette, onClose, onSelect }: ThemeDialogProps) => {
    const [pending, setPending] = useState<ThemeSelection>({ theme: currentTheme, palette: currentPalette });
    const isDesk = useIsDesk();
    const { pillsLayout, setPillsLayout, fitsSidebar } = usePillsLayout();
    const [pendingPills, setPendingPills] = useState<PillsLayout>(pillsLayout);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Se eligió la barra lateral, pero la ventana es demasiado baja: irán en el borde
    const pillsDontFit = pendingPills === 'sidebar' && !fitsSidebar;

    const handleAccept = () => {
        setPillsLayout(pendingPills);
        onSelect(pending);
    };

    // Decorar las tarjetas de la paleta elegida: la aplica, cierra el modal y abre el editor. Solo con `npm run dev` (que es donde
    // se puede guardar) y en las paletas que tienen archivo de decoración
    const decoratePalette = import.meta.env.DEV && canDecorate(pending.palette) ? pending.palette : undefined;
    const handleDecorate = () => {
        handleAccept();
        if (decoratePalette) startEditing(decoratePalette);
    };

    // Portal a <body>, igual que IpModal: el menú crea su propio stacking context
    return createPortal(
        <div
            onClick={onClose}
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-[rgba(0,0,0,0.7)] p-4"
            style={{ '--azul': COLORS.AZUL_PRINCIPAL, '--celeste': COLORS.CELESTE_PRINCIPAL, '--lila': COLORS.AZUL_SECUNDARIO } as React.CSSProperties}
        >
            <div
                role="dialog"
                aria-label="Apariencia"
                onClick={e => e.stopPropagation()}
                className="flex max-h-full w-full max-w-[850px] flex-col items-center gap-4 overflow-hidden rounded-[20px] bg-[var(--azul)] px-6 pb-6"
            >
                <div className="flex h-[30px] w-[245px] max-w-full shrink-0 items-center justify-center rounded-b-[20px] bg-[var(--celeste)] text-base font-extrabold text-[var(--azul)] font-[Nunito]">
                    APARIENCIA
                </div>

                {/* Solo el contenido (píldoras y temas) scrollea: el título y los botones se quedan fijos arriba y abajo. La barra es la propia de la app,
                    en un hueco a la derecha para no tapar las tarjetas */}
                <div className="relative flex min-h-0 w-full flex-1 flex-col">
                <div ref={scrollRef} className="no-native-scrollbar min-h-0 flex-1 overflow-y-auto pr-5">
                {/* Sitio de las píldoras ("Ajustes rápidos" para el usuario): solo en escritorio, que es donde se puede elegir */}
                {isDesk && (
                    <div
                        role="group"
                        aria-label="Sitio de los ajustes rápidos"
                        className="mb-2.5 flex w-full flex-col gap-2.5 rounded-[14px] border-2 border-solid border-[var(--celeste)]/30 px-4 py-3 font-[Nunito]"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                            <span className="text-sm font-extrabold text-[var(--celeste)]">Ajustes rápidos (IP, batería, velocidad y volumen)</span>
                            <div className="flex gap-1.5">
                                {PILLS_OPTIONS.map(({ id, label }) => {
                                    const on = pendingPills === id;
                                    // La opción elegida que no se puede cumplir va en el color de error, como el aviso de debajo
                                    const failing = on && id === 'sidebar' && pillsDontFit;
                                    return (
                                        <button
                                            key={id}
                                            type="button"
                                            aria-pressed={on}
                                            onClick={() => setPendingPills(id)}
                                            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-solid px-3 py-1 text-xs font-bold font-[Nunito] transition-colors ${
                                                failing
                                                    ? ''
                                                    : on
                                                        ? 'border-[var(--lila)] bg-[var(--lila)]/25 text-[var(--celeste)]'
                                                        : 'border-[var(--celeste)]/30 bg-transparent text-[var(--celeste)]/80 hover:border-[var(--celeste)]'
                                            }`}
                                            style={failing ? { backgroundColor: COLORS.ROJO, borderColor: COLORS.TEXTO_SOBRE_ROJO, color: COLORS.TEXTO_SOBRE_ROJO } : undefined}
                                        >
                                            {failing && <TriangleAlert aria-hidden="true" size={14} strokeWidth={2.75} className="shrink-0" />}
                                            {label}
                                            {/* Lo que se ve de verdad mientras la barra lateral elegida no cabe */}
                                            {id === 'border' && pillsDontFit && (
                                                <span className="-mr-1.5 rounded-full bg-[var(--lila)] px-2 py-0.5 text-[10px] font-extrabold leading-none text-[var(--azul)]">En uso</span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        {pillsDontFit && (
                            <div
                                role="alert"
                                className="flex items-center gap-2.5 rounded-[10px] border-2 border-solid px-3 py-2"
                                // El contorno lo separa del fondo en las paletas cuyo modal también es rojo (p. ej. Rudolf)
                                style={{ backgroundColor: COLORS.ROJO, borderColor: COLORS.TEXTO_SOBRE_ROJO, color: COLORS.TEXTO_SOBRE_ROJO }}
                            >
                                <TriangleAlert aria-hidden="true" size={22} strokeWidth={2.5} className="shrink-0" />
                                <span className="text-xs font-semibold leading-snug">
                                    <strong className="block text-sm font-extrabold">Se muestran en: Borde del tablero</strong>
                                    La barra lateral requiere una ventana más alta. Tu preferencia se aplicará automáticamente cuando haya espacio suficiente.
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {decoratePalette && (
                    <div className="mb-2.5 flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-[14px] border-2 border-solid border-[var(--celeste)]/30 px-4 py-3 font-[Nunito]">
                        <span className="text-sm font-extrabold text-[var(--celeste)]">Decoración de {themePaletteOptions(pending.theme).find(({ id }) => id === decoratePalette)?.label}</span>
                        <button
                            type="button"
                            onClick={handleDecorate}
                            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-solid border-[var(--lila)] bg-[var(--lila)] px-3 py-1 text-xs font-bold text-[var(--azul)] font-[Nunito]"
                        >
                            <Sparkles aria-hidden="true" size={14} strokeWidth={2.5} className="shrink-0" />
                            Editar decoración
                        </button>
                    </div>
                )}

                <div className="grid w-full grid-cols-1 gap-2.5 min-[640px]:grid-cols-2">
                    {THEME_NAMES.map(name => {
                        const selected = name === pending.theme;
                        const palettes = themePaletteOptions(name);
                        // El logo se ve sobre el color de menú (`sinfonia.fondo`) de la paleta que tendría ese tema (la elegida, o la de por defecto)
                        const logoPalette = selected ? pending.palette : defaultPaletteId(name);
                        const logoBackground = themeSinfonia(name, logoPalette)?.fondo ?? themePalette(name, logoPalette).AZUL_PRINCIPAL;
                        return (
                            <div
                                key={name}
                                className={`flex flex-col overflow-hidden rounded-[14px] border-2 border-solid font-[Nunito] transition-colors ${
                                    selected
                                        ? 'border-[var(--lila)] bg-[var(--lila)]/20'
                                        : 'border-[var(--celeste)]/30 bg-transparent hover:border-[var(--celeste)]'
                                }`}
                            >
                                {/* Elegir el tema: si ya era el elegido se conserva su paleta; si no, la de por defecto */}
                                <button
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => setPending(selected ? pending : { theme: name, palette: defaultPaletteId(name) })}
                                    className="flex w-full cursor-pointer flex-col items-center border-none bg-transparent p-0 font-[Nunito]"
                                >
                                    {/* Cabecera con el color del menú lateral de ese tema: así se verá el logo */}
                                    <span className="flex w-full justify-center px-3 py-4" style={{ backgroundColor: logoBackground, ...themeLogoPlate(name, logoPalette, 90) }}>
                                        <SinfoniaLogo theme={name} colors={themeLogoColors(name, logoPalette)} outlines={themeLogoOutlines(name, logoPalette)} className="block h-auto w-full max-w-[240px]" />
                                    </span>
                                    <span className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-3 py-2">
                                        <span className="text-sm font-extrabold text-[var(--celeste)]">{THEME_LABELS[name]}</span>
                                        {/* Un tema con una sola paleta: solo se muestran sus colores */}
                                        {palettes.length === 1 && <PaletteSwatches theme={name} palette={palettes[0].id} />}
                                    </span>
                                </button>

                                {/* Varias paletas: se elige entre ellas */}
                                {palettes.length > 1 && (
                                    <div className="flex w-full flex-wrap justify-center gap-1.5 px-3 pb-3" role="group" aria-label={`Paletas de ${THEME_LABELS[name]}`}>
                                        {palettes.map(option => {
                                            const on = selected && pending.palette === option.id;
                                            return (
                                                <button
                                                    key={option.id}
                                                    type="button"
                                                    aria-pressed={on}
                                                    title={`Paleta ${option.label}`}
                                                    onClick={() => setPending({ theme: name, palette: option.id })}
                                                    className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-solid bg-transparent px-2 py-0.5 text-[11px] font-bold font-[Nunito] transition-colors ${
                                                        on
                                                            ? 'border-[var(--lila)] bg-[var(--lila)]/25 text-[var(--celeste)]'
                                                            : 'border-[var(--celeste)]/30 text-[var(--celeste)]/80 hover:border-[var(--celeste)]'
                                                    }`}
                                                >
                                                    <PaletteSwatches theme={name} palette={option.id} />
                                                    {option.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
                </div>
                <CustomScrollbar
                    scrollRef={scrollRef}
                    className="bottom-0 right-0 top-0 flex"
                    color={COLORS.CELESTE_PRINCIPAL}
                    accent={COLORS.AZUL_SECUNDARIO}
                    grip={COLORS.AZUL_PRINCIPAL}
                />
                </div>

                <div className="flex w-full shrink-0 gap-2.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-8 flex-1 cursor-pointer rounded-[90px] border-2 border-solid border-[var(--celeste)]/50 bg-transparent text-xs font-bold text-[var(--celeste)] font-[Nunito] transition-colors hover:border-[var(--celeste)]"
                    >
                        CANCELAR
                    </button>
                    <button
                        type="button"
                        onClick={handleAccept}
                        className="h-8 flex-1 cursor-pointer rounded-[90px] border-none bg-[var(--celeste)] text-xs font-bold text-[var(--azul)] font-[Nunito]"
                    >
                        ACEPTAR
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

const ThemeModal = ({ isOpen, ...props }: ThemeModalProps) => (isOpen ? <ThemeDialog {...props} /> : null);

export default ThemeModal;
