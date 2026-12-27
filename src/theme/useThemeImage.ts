import { themeImage, type ThemeImageSlot } from './images';
import { useTheme } from './useTheme';

// Imagen de `slot` para el tema y la paleta actuales (ver images.ts). Si ni la paleta ni el tema definen ninguna,
// devuelve `fallback`: la imagen por defecto del componente.
export const useThemeImage = (slot: ThemeImageSlot, fallback: string): string => {
    const { theme, palette } = useTheme();
    return themeImage(theme, slot, palette) ?? fallback;
};
