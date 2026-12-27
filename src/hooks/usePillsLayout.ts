import { useSyncExternalStore } from 'react';
import { useIsDesk } from './useIsDesk';
import { useMediaQuery } from './useMediaQuery';

// Dónde van las píldoras (IP, batería, velocidad y volumen) en escritorio: en la barra lateral, bajo las pestañas, o sobre el
// borde de arriba del tablero. Lo elige el usuario en el modal de apariencia y se recuerda entre sesiones, aparte del tema.
export type PillsLayout = 'sidebar' | 'border';

const STORAGE_KEY = 'pills_layout';

// Alto mínimo de la ventana para que quepan en la barra lateral (logo + pestañas + píldoras). Si es menor van al borde, sin
// perder la elección: vuelven solas cuando la ventana crece. Si cambia el alto de lo que hay en el menú, hay que volver a medirlo
const SIDEBAR_FITS = '(min-height: 720px)';

const load = (): PillsLayout => {
    try {
        if (localStorage.getItem(STORAGE_KEY) === 'border') return 'border';
    } catch { /* localStorage puede no estar disponible */ }
    return 'sidebar';
};

// Vive fuera de React para que la compartan el menú, el borde del tablero y el modal (igual que el tema, ver useTheme)
let current: PillsLayout = load();
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

const setPillsLayout = (layout: PillsLayout) => {
    current = layout;
    try {
        localStorage.setItem(STORAGE_KEY, layout);
    } catch { /* sin almacenamiento: vale para esta sesión */ }
    listeners.forEach((listener) => listener());
};

export const usePillsLayout = () => {
    const pillsLayout = useSyncExternalStore(subscribe, () => current);
    const isDesk = useIsDesk();
    const fitsSidebar = useMediaQuery(SIDEBAR_FITS);
    return {
        // Lo que eligió el usuario (puede no poder cumplirse ahora mismo)
        pillsLayout,
        setPillsLayout,
        fitsSidebar,
        // Lo que se dibuja. Solo en escritorio: en móvil y tablet los sliders van siempre en el menú, y la IP y la batería en el borde
        pillsInSidebar: isDesk && fitsSidebar && pillsLayout === 'sidebar',
    };
};
