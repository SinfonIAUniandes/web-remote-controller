import { useState, useEffect, useRef } from "react";
import { Bot, ChevronDown, House, Megaphone, type LucideIcon } from "lucide-react";
import { COLORS, themeLogoColors, themeLogoOutlines, themeLogoPlate, themeSinfonia } from "../../theme";
import { useIpStatus } from "../../hooks/useIpStatus";
import { useTheme, type ThemeSelection } from "../../theme/useTheme";
import { useDecor } from "../../hooks/useDecor";
import { usePillsLayout } from "../../hooks/usePillsLayout";
import BatteryIcon from "../status/BatteryIcon";
import BatteryPill from "../status/BatteryPill";
import IpPill from "../status/IpPill";
import RobotSliders from "../status/RobotSliders";
import SinfoniaLogo from "../../theme/SinfoniaLogo";
import ThemeModal from "../../theme/ThemeModal";
import PanicButton from "../status/PanicButton";
import Decorated from "../decorator/Decorated";
import "../decorator/christmas"; // registra las figuras de Navidad

type LateralMenuProps = {
    activeTab: string
    setActiveTab: (tab: string) => void
}

const TABS: { id: string; label: string; icon: LucideIcon }[] = [
    { id: 'principal', label: 'Principal', icon: House },
    { id: 'servicios', label: 'Servicios', icon: Bot },
    { id: 'scripts', label: 'Scripts', icon: Megaphone },
];

// Alto de la barra compacta (h-14 = 56px). Se usa también para saber cuándo mostrarla.
const COMPACT_BAR_HEIGHT = 56;

type NavButtonsProps = {
    activeTab: string
    onSelect: (tab: string) => void
    // 'full': el menú completo (columna en escritorio, fila en móvil); 'dropdown': el desplegable de la barra compacta
    variant: 'full' | 'dropdown'
    // Solo 'full' en escritorio: comparte la barra lateral con las píldoras, así que en ventanas bajas los botones se encogen
    withPills?: boolean
}

function NavButtons({ activeTab, onSelect, variant, withPills = false }: NavButtonsProps) {
    const [hoveredTab, setHoveredTab] = useState<string | null>(null);

    const containerClass = variant === 'full'
        ? `grid h-auto w-full grid-cols-3 items-center justify-items-center gap-2 py-2 md:w-auto md:gap-4 md:py-0 desk:flex desk:w-[125px] desk:flex-col desk:justify-center desk:gap-2 ${withPills ? "" : "desk:py-4"}`
        : "grid w-full grid-cols-3 gap-2";
    const buttonClass = variant === 'full'
        ? `inline-flex h-[28vw] w-[28vw] max-h-[105px] max-w-[125px] cursor-pointer flex-col items-center justify-center gap-[3px] rounded-[30px] border-none p-0 sm:h-[110px] sm:w-[110px] desk:w-[125px] ${
            // De 90px (ventana de 720px, el mínimo para que quepan las píldoras) a los 105px de siempre (desde 765px)
            withPills ? "desk:h-[clamp(90px,calc(90px+(100vh-720px)/3),105px)]" : "desk:h-[125px]"
        }`
        : "inline-flex h-[88px] w-full cursor-pointer flex-col items-center justify-center gap-[3px] rounded-[24px] border-none p-0";

    return (
        // `stopPropagation`: al editar la decoración, cambiar de pestaña no debe seleccionar la tarjeta del menú
        <nav aria-label="Menú Navegación" className={containerClass} onPointerDown={(event) => event.stopPropagation()}>
            {TABS.map((tab) => (
                <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelect(tab.id)}
                    onMouseEnter={() => setHoveredTab(tab.id)}
                    onMouseLeave={() => setHoveredTab(null)}
                    className={buttonClass}
                    style={{
                        // Si está activo o el mouse está encima, mostramos el color de realce
                        background: (activeTab === tab.id || hoveredTab === tab.id) ? COLORS.AZUL_SECUNDARIO : COLORS.CELESTE_PRINCIPAL,
                    }}
                >
                    <div
                        className="flex h-[25px] flex-col justify-center self-stretch text-center font-['Nunito'] text-base font-bold"
                        style={{ color: COLORS.AZUL_PRINCIPAL }}
                    >
                        {tab.label}
                    </div>
                    {/* El nombre ya está en el texto del botón: el icono es decorativo */}
                    <tab.icon aria-hidden="true" size={35} strokeWidth={2} style={{ color: COLORS.AZUL_PRINCIPAL }} />
                </button>
            ))}
        </nav>
    );
}

// Menú lateral: logo (abre el modal de apariencia), pestañas y píldoras: en móvil / tablet, volumen y velocidad; en escritorio,
// las cuatro (IP, batería, velocidad y volumen) si el usuario las quiere aquí y caben (ver usePillsLayout).
// En móvil / tablet, al hacer scroll aparece una barra compacta fija con un desplegable con todo el menú.
export default function LateralMenu({ activeTab, setActiveTab }: LateralMenuProps) {
    const { connected } = useIpStatus();
    const { theme, palette, changeTheme } = useTheme();
    const { pillsInSidebar } = usePillsLayout();
    const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);

    // Color de la tarjeta del menú (la paleta lo define en `sinfonia`) y sus figuras. Mientras se edita la decoración solo quedan
    // activas las pestañas, para ir de un tablero a otro: el resto del menú es inerte
    const sinfonia = themeSinfonia(theme, palette);
    const menuBackground = sinfonia?.fondo ?? COLORS.AZUL_PRINCIPAL;
    const { figures, editor, editing, outline } = useDecor('sinfonia');

    // Móvil: el menú completo queda en el flujo de la página; al salir de vista aparece la barra compacta fija
    const fullMenuRef = useRef<HTMLDivElement>(null);
    const [isCompact, setIsCompact] = useState(false);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    // --- Detecta cuándo el menú completo salió de la vista (scroll hacia abajo) ---
    useEffect(() => {
        const el = fullMenuRef.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                const scrolledPast = !entry.isIntersecting && entry.boundingClientRect.top < 0;
                setIsCompact(scrolledPast);
                if (!scrolledPast) setIsDropdownOpen(false);
            },
            // Se considera "fuera de vista" cuando ya solo asoman ~56px, justo donde empieza la barra
            { rootMargin: `-${COMPACT_BAR_HEIGHT}px 0px 0px 0px` },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const handleSelectTabFromDropdown = (tab: string) => {
        setActiveTab(tab);
        setIsDropdownOpen(false);
    };

    const openThemeModal = () => {
        setIsDropdownOpen(false);
        setIsThemeModalOpen(true);
    };

    const handleSelectTheme = (selection: ThemeSelection) => {
        changeTheme(selection);
        setIsThemeModalOpen(false);
    };

    const activeTabInfo = TABS.find((tab) => tab.id === activeTab) ?? TABS[0];
    const ActiveTabIcon = activeTabInfo.icon;

    // El logo es un botón: al hacer clic abre el modal de apariencia (tema, paleta y sitio de las píldoras)
    const logoButton = (
        <button
            type="button"
            onClick={openThemeModal}
            aria-label="Cambiar apariencia"
            title="Cambiar apariencia"
            inert={editing}
            className="mb-3 cursor-pointer border-none bg-transparent p-0 transition-transform duration-200 hover:scale-105"
        >
            <SinfoniaLogo theme={theme} colors={themeLogoColors(theme, palette)} outlines={themeLogoOutlines(theme, palette)} className="block h-auto w-[370px] desk:w-[200px]" />
        </button>
    );

    return (
        <>
            {/* ── MENÚ COMPLETO (en el flujo de la página) ── */}
            {/* La caja de Decorated hace de hijo del aside (App.tsx) y lleva las figuras, que pueden sobresalir de la tarjeta; el
                recorte `overflow-hidden` es de la tarjeta, no de la caja. Sin aislar, para que no atrape lo que lleve `fixed` */}
            <Decorated figures={figures} editor={editor} className={`w-full desk:flex desk:min-h-0 desk:flex-1 desk:flex-col ${outline}`} style={{ isolation: "auto" }}>
                <div
                    ref={fullMenuRef}
                    className={`flex min-h-[220px] w-full flex-col items-center justify-between overflow-hidden rounded-[25px] p-3 sm:min-h-[250px] md:min-h-0 md:flex-row md:gap-6 md:px-6 desk:h-full desk:flex-1 desk:flex-col desk:justify-center desk:p-5 desk:w-[220px] ${pillsInSidebar ? "desk:gap-5" : "desk:gap-10"}`}
                    style={{ backgroundColor: menuBackground, ...themeLogoPlate(theme, palette) }}
                >
                    {logoButton}

                    <NavButtons activeTab={activeTab} onSelect={setActiveTab} variant="full" withPills={pillsInSidebar} />

                    {/* Móvil / tablet: volumen y velocidad (la IP y la batería van sobre el borde del tablero, BoardBorderPills) */}
                    <RobotSliders inert={editing} className="flex w-full flex-row flex-wrap items-center justify-center gap-3 md:w-auto md:flex-col md:flex-nowrap desk:hidden" />

                    {/* Escritorio: las cuatro píldoras, si no van sobre el borde del tablero */}
                    {pillsInSidebar && (
                        <div inert={editing} className="flex w-full flex-col gap-2">
                            <IpPill className="w-full justify-center" />
                            <BatteryPill className="w-full justify-center" />
                            <RobotSliders stacked showHint className="flex w-full flex-col gap-2" />
                        </div>
                    )}
                </div>
            </Decorated>

            {/* ── BARRA COMPACTA + DESPLEGABLE (solo móvil / tablet) ── */}
            {/* El fondo va fuera de la barra: un ancestro con translate cambiaría el "fixed" de sus hijos */}
            {isDropdownOpen && (
                <button
                    type="button"
                    aria-label="Cerrar menú"
                    onClick={() => setIsDropdownOpen(false)}
                    className="fixed inset-0 z-30 cursor-default border-none bg-black/40 p-0 desk:hidden"
                />
            )}
            <div
                className={`fixed inset-x-0 top-0 z-40 transition-[transform,visibility] duration-200 desk:hidden ${
                    isCompact ? 'translate-y-0' : '-translate-y-full invisible'
                }`}
            >
                <div
                    className="flex items-center gap-2 px-3 shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
                    style={{ height: COMPACT_BAR_HEIGHT, backgroundColor: menuBackground, ...themeLogoPlate(theme, palette, 90) }}
                >
                    <div className="hidden min-[420px]:block">
                        <BatteryIcon />
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsDropdownOpen((open) => !open)}
                        aria-expanded={isDropdownOpen}
                        aria-controls="menu-dropdown"
                        className="flex h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-[16px] border-none px-3"
                        style={{ background: COLORS.CELESTE_PRINCIPAL, color: COLORS.AZUL_PRINCIPAL }}
                    >
                        <ActiveTabIcon aria-hidden="true" size={24} strokeWidth={2} className="shrink-0" />
                        <span
                            className="truncate font-['Nunito'] text-sm font-bold"
                            style={{ color: COLORS.AZUL_PRINCIPAL }}
                        >
                            {activeTabInfo.label}
                        </span>
                        {/* Estado de la conexión: verde si hay conexión; rojo si no la hay o falta la IP (la IP se edita en IpPill) */}
                        <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ background: connected ? COLORS.VERDE : COLORS.ROJO }}
                        />
                        <ChevronDown
                            aria-hidden="true"
                            size={20}
                            strokeWidth={3}
                            className={`ml-auto shrink-0 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`}
                        />
                    </button>

                    {/* Esc ya lo escucha el botón de pánico principal; aquí no se duplica */}
                    <PanicButton compact enableHotkey={false} />
                </div>

                {isDropdownOpen && (
                    <div
                        id="menu-dropdown"
                        className="flex max-h-[calc(100dvh-4.5rem)] flex-col items-center gap-4 overflow-y-auto overscroll-contain rounded-b-[25px] p-4 shadow-[0_8px_16px_rgba(0,0,0,0.4)]"
                        style={{ backgroundColor: menuBackground, ...themeLogoPlate(theme, palette) }}
                    >
                        <div className="flex shrink-0 items-center justify-center gap-3">
                            <BatteryIcon />
                            {logoButton}
                        </div>

                        <NavButtons activeTab={activeTab} onSelect={handleSelectTabFromDropdown} variant="dropdown" />

                        <RobotSliders inert={editing} className="flex w-full flex-col items-center gap-3" />
                    </div>
                )}
            </div>

            <ThemeModal
                isOpen={isThemeModalOpen}
                currentTheme={theme}
                currentPalette={palette}
                onClose={() => setIsThemeModalOpen(false)}
                onSelect={handleSelectTheme}
            />
        </>
    );
}
