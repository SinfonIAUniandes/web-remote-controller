import type { CSSProperties } from "react";
import { themeSnow } from "../../theme";
import { useTheme } from "../../theme/useTheme";
import SnowOverlay from "./SnowOverlay";

// Nieve de la paleta (`snow` en theme/index.ts) por toda la pantalla, no solo dentro del marco. Son dos lienzos fijos del
// tamaño de la ventana con la misma semilla y densidad, y cada uno dibuja una parte de los copos según su profundidad:
//   · detrás: los copos lejanos (la bruma pequeña, lenta y tenue). Pasan por detrás del menú, el tablero y las tarjetas, y
//     solo se ven sobre la página y entre las tarjetas. Va con `z-index: -1`, así que el contenedor (App.tsx) es `isolate`.
//   · delante: los copos medios y los cercanos (puntos nítidos y cristales). Pasan por encima de todo menos de los diálogos.
// Ninguno captura clics. Este componente va dentro del contenedor raíz de App.tsx.

// Profundidad (0 = el copo más lejano, 1 = el más cercano) a partir de la cual un copo va delante. Con `shape: "mixed"` los
// copos por debajo de 0.4 son la bruma borrosa, y de ahí hacia arriba, puntos y cristales
const SPLIT = 0.4;

// Por encima del tablero (15), las píldoras del borde (20) y el menú móvil (40); por debajo de los diálogos (1000+)
const FRONT_Z = 45;

const FIXED: CSSProperties = { position: "fixed" };

const PageSnow = () => {
    const { theme, palette } = useTheme();
    const snow = themeSnow(theme, palette);
    if (!snow) return null;

    return (
        <>
            <SnowOverlay style={FIXED} options={{ ...snow, placement: "behind", depthRange: [0, SPLIT] }} />
            <SnowOverlay style={{ ...FIXED, zIndex: FRONT_Z }} options={{ ...snow, placement: "front", depthRange: [SPLIT, 1] }} />
        </>
    );
};

export default PageSnow;
