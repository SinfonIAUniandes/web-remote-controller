import { useCallback, useSyncExternalStore } from 'react';

// Si se cumple una media query de CSS, actualizado cuando cambia (al redimensionar la ventana, girar el móvil...)
export const useMediaQuery = (query: string): boolean => {
    const subscribe = useCallback((callback: () => void) => {
        const media = window.matchMedia(query);
        media.addEventListener('change', callback);
        return () => media.removeEventListener('change', callback);
    }, [query]);
    return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
};
