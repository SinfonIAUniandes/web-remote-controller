import type { ComponentType } from "react";
import { useIsDesk } from "../../hooks/useIsDesk";
import type { BoardBorderId } from "../../theme";
import LedRopeBorder, { INSET as ROPE_INSET } from "./rope-lights/LedRopeBorder";
import { HAUNTING_PRESET, LOVERS_PRESET, RAINBOW_PRESET } from "./rope-lights/led-presets";
import ChristmasBorder, { INSET as CHRISTMAS_INSET } from "./string-lights/ChristmasBorder";
import GhostBorder, { INSET as GHOST_INSET } from "./string-lights/GhostBorder";
import HalloweenBorder, { INSET as HALLOWEEN_INSET } from "./string-lights/HalloweenBorder";
import ValentineBorder, { INSET as VALENTINE_INSET } from "./string-lights/ValentineBorder";

/*
 * Registro de los bordes decorativos del tablero principal. Cada paleta puede elegir uno (`border` en theme/index.ts, ver
 * BoardBorderId). BoardBorder.tsx lo dibuja y App.tsx reserva el espacio que declara aquí.
 *
 * Un borde es un componente que se dibuja a sí mismo llenando su contenedor (`h-full w-full`), sin hijos: BoardBorder lo
 * coloca como una capa encima del marco del tablero, sin tocar el diseño de las tarjetas. Para añadir un borde nuevo:
 *   1. Crea su componente en esta carpeta.
 *   2. Añade su id a `BoardBorderId` (theme/index.ts) y regístralo en BORDERS, aquí abajo.
 *   3. Úsalo en una paleta con `border: '<id>'`.
 */
export type BorderDef = {
    Component: ComponentType;
    // Distancia (px) de la línea central del borde al borde de su capa: lo que el dibujo sobresale hacia fuera del marco
    inset: number;
    // Espacio (px) que necesita fuera del tablero. `bottom`: lo que cuelga por debajo (p. ej. el controlador de las luces);
    // `side`: margen lateral en pantallas pequeñas, donde el tablero ocupa todo el ancho y se recortaría
    bottom: number;
    side: number;
    // Si el tablero lleva su barra de scroll propia (CustomScrollbar). Un borde que sobresale hacia dentro del marco (como
    // las luces) choca con ella, así que lo desactiva: el tablero sigue scrolleando con la rueda, el teclado y el táctil, y
    // los bordes difuminados de arriba y abajo avisan de que hay más contenido
    scrollbar: boolean;
};

// Cuerda LED de la paleta Orgullo: solo el patrón arcoíris (por eso no hay controlador) y una cuerda ancha y suave, con la
// onda larga y poco irregular. Definidos fuera del componente para que no cambien en cada render
const ROPE_PATTERNS = [RAINBOW_PRESET];
const ROPE_OPTIONS = {
    ledSpacing: 24,
    tubeWidth: 7,
    diffusion: 0.29,
    waveLength: 57,
    waveJitter: 0.16,
    amp: 7.2,
    ampJitter: 0.1,
};

// Cuerda LED de la paleta Bastón de caramelo (Navidad): solo el patrón `candy cane` (sin controlador) y las opciones por
// defecto de la cuerda. Sus franjas miden 20px, así que necesita los LEDs juntos (`ledSpacing` 6 por defecto): con la
// separación de 24px de la cuerda arcoíris no se distinguirían
const CANDY_PATTERNS = [
    {
      name: "candy cane",
      accent: "#ff1f3d",
      layers: [
        { kind: "segments" as const, palette: ["#ff1f3d", "#ffffff"], period: 62, speed: 1.08, width: 1, softness: 0.5 },
      ],
    }


];

const CANDY_OPTIONS = {
    mode: "border" as const,
      ledSpacing: 13,
      tubeWidth: 8.5,
      diffusion: 0.1,
      glow: 0.94,
      brightness: 0.67,
      speed: 0.3,
}


// Cuerda LED de la paleta Enamorados (San Valentín): el patrón propio `lovers` (dos enamorados que corren en sentidos
// opuestos), una cuerda ondulada como la arcoíris y los LEDs algo más juntos, para que los cometas se vean suaves
const LOVERS_PATTERNS = [LOVERS_PRESET];
const LOVERS_OPTIONS = {
    ledSpacing: 10,
    tubeWidth: 7,
    waveLength: 57,
    waveJitter: 0.16,
    amp: 7.2,
    ampJitter: 0.1,
};

// Cuerda LED de la paleta Embrujo (Halloween): el patrón propio `haunting` y una cuerda más nerviosa que la de las otras
// paletas (onda corta e irregular)
const HAUNTING_PATTERNS = [HAUNTING_PRESET];
const HAUNTING_OPTIONS = {
    ledSpacing: 8,
    tubeWidth: 7,
    diffusion: 0.45,
    waveLength: 40,
    waveJitter: 0.35,
    amp: 6,
    ampJitter: 0.25,
};

// Calabazas de la paleta Brujas y calabazas (Halloween): las mismas de `calabazas`, pero en verde baba y morado de bruja.
// Todo es a propósito oscuro: el borde es casi negro y solo los cordones (gris, verde y morado) lo dejan ver, así que no
// hay que aclararlo
const BRUJAS_OPTIONS = {
    borderColor: "#1c1917",
    pumpkinColors: ["#7cd336", "#a855f7"],
    braidColors: ["#4a4a55", "#7cd336", "#6d28d9"],
};

// Fantasmas de la paleta Espectros (Halloween): los de `fantasmas`, pero naranjas y morados, con el cable y el controlador
// en gris oscuro
const ESPECTROS_OPTIONS = {
    controllerColor: "#4a4a55",
    ghostColors: ["#ff8a3d", "#a855f7"],
    borderColor: "#4a4a55",
};

// Corazones de la paleta Corazones (San Valentín). En escritorio (desde `desk`, 1360px, el mismo punto de corte de App.tsx)
// usan los valores por defecto; en móvil `sideHug` va a 1 (todos los corazones de los lados cuelgan justo sobre el borde, en
// vez de a su lado) para que no sobresalgan tanto
const CORAZONES_MOBILE_OPTIONS = { sideHug: 1, controllerPosition: "bottom-right" };
const CORAZONES_DESK_OPTIONS = {};

function CorazonesBorder() {
    const desk = useIsDesk();
    return (
        <ValentineBorder
            radius={24}
            className="h-full w-full"
            contentPadding={0}
            options={desk ? CORAZONES_DESK_OPTIONS : CORAZONES_MOBILE_OPTIONS}
        />
    );
}

const FANTASMAS_OPTIONS = {
    controllerColor: "#57534e",
    borderColor: "#57534e",
    mouthChance: 0.53,
    sleepyChance: 0.55,
    texture: "none" as const,
    patterns:[
      { name: "steady", keyframes: [[0, 1], [100, 1]] },
      { name: "glow", duration: 6, keyframes: [[70, 1], [100, 0], [30, 0], [70, 0], [0, 0], [30, 1]], easing: "smooth", phase: "sync" },
      { name: "flicker", duration: 2.4, keyframes: [[0, 1], [8, 0.78], [15, 0.97], [29, 0.6], [36, 0.93], [55, 0.7], [64, 1], [81, 0.65], [90, 0.92], [100, 1]], easing: "smooth", phase: "random" },
      { name: "float", duration: 3.6, keyframes: [[0, 0.22], [22, 1], [46, 0.22], [100, 0.22]], easing: "smooth", phase: "chase", packets: 1 },
      { name: "boo", duration: 4.2, keyframes: [[0, 0.22], [10, 0.22], [13, 1], [20, 0.3], [100, 0.22]], easing: "smooth", phase: "random" },
      { name: "twinkle", duration: 2.8, keyframes: [[0, 1], [40, 0.3], [55, 1], [75, 0.55], [100, 1]], easing: "smooth", phase: "random" },
    ]
};

export const BORDERS: Record<BoardBorderId, BorderDef> = {
    luces: {
        Component: () => <ChristmasBorder radius={24} className="h-full w-full" contentPadding={0} />,
        inset: CHRISTMAS_INSET,
        // El controlador cuelga del borde de arriba hacia dentro del tablero (`controllerPosition: "top"`), así que no
        // necesita espacio abajo; solo queda el de los bombillos de la fila inferior, que sobresalen ~20px del marco
        // (en escritorio la página deja menos). Si el controlador se mueve abajo, reservar aquí `hangSpace()` de
        // ChristmasBorder (+12 en escritorio, por el `mt-3` del marco, que el alto no descuenta)
        bottom: 28,
        side: 12,
        scrollbar: false,
    },
    calabazas: {
        Component: () => <HalloweenBorder radius={24} className="h-full w-full" contentPadding={0} />,
        inset: HALLOWEEN_INSET,
        // Las calabazas siempre cuelgan hacia abajo: las de la fila inferior quedan por debajo del marco (el controlador va
        // arriba y no cuenta). A los lados cuelgan junto al cable, así que en móvil necesitan margen lateral
        bottom: 48,
        side: 16,
        scrollbar: false,
    },
    espectros: {
        Component: () => <GhostBorder radius={24} className="h-full w-full" contentPadding={0} options={ESPECTROS_OPTIONS} />,
        inset: GHOST_INSET,
        // Mismo tamaño y espacio que `fantasmas`
        bottom: 52,
        side: 24,
        scrollbar: false,
    },
    brujas: {
        Component: () => <HalloweenBorder radius={24} className="h-full w-full" contentPadding={0} options={BRUJAS_OPTIONS} />,
        inset: HALLOWEEN_INSET,
        // Mismo tamaño y espacio que `calabazas`
        bottom: 48,
        side: 16,
        scrollbar: false,
    },
    fantasmas: {
        Component: () => <GhostBorder radius={24} className="h-full w-full" contentPadding={0} options={FANTASMAS_OPTIONS} />,
        inset: GHOST_INSET,
        // Igual que las calabazas, pero los fantasmas son más altos (~31px) y cuelgan de un cordón más corto
        bottom: 52,
        side: 24,
        scrollbar: false,
    },
    corazones: {
        Component: CorazonesBorder,
        inset: VALENTINE_INSET,
        // El controlador va arriba (`controllerPosition: "top"`), así que `bottom` solo cubre los corazones de la fila inferior,
        // que cuelgan ~45px por debajo del marco (son los más grandes). Si el controlador vuelve abajo, reservar `hangSpace()`
        bottom: 40,
        // `side` solo cuenta en móvil, donde `sideHug` va a 1 (ver CorazonesBorder): todos los corazones de los lados cuelgan
        // sobre el borde y sobresalen ~36px como mucho (medido en 375px), así que se devuelve al tablero parte del margen
        // lateral (antes 32). Con 24 los corazones tocan justo el borde de la pantalla; 26 deja holgura para el vaivén
        side: 2,
        scrollbar: false,
    },
    cuerda: {
        Component: () => (
            <LedRopeBorder radius={24} className="h-full w-full" contentPadding={0} initialPattern="rainbow" patterns={ROPE_PATTERNS} options={ROPE_OPTIONS} />
        ),
        inset: ROPE_INSET,
        // Con un solo patrón la cuerda no lleva controlador, así que no cuelga nada: `bottom` solo cubre lo que sobresale la
        // cuerda por debajo del marco (la onda y el grosor del tubo)
        bottom: 10,
        side: 4,
        // La cuerda queda a ras del marco, pero se enrolla por dentro y por fuera: igual que las luces, tapa la barra de scroll
        scrollbar: false,
    },
    bastones: {
        Component: () => (
            <LedRopeBorder radius={24} className="h-full w-full" contentPadding={0} initialPattern="candy cane" patterns={CANDY_PATTERNS} options={CANDY_OPTIONS} />
        ),
        inset: ROPE_INSET,
        // Igual que `cuerda`: sin controlador, solo lo que sobresale la cuerda del marco
        bottom: 10,
        side: 4,
        scrollbar: false,
    },
    embrujo: {
        Component: () => (
            <LedRopeBorder radius={24} className="h-full w-full" contentPadding={0} initialPattern="haunting" patterns={HAUNTING_PATTERNS} options={HAUNTING_OPTIONS} />
        ),
        inset: ROPE_INSET,
        // Igual que `cuerda`: sin controlador, solo lo que sobresale la cuerda del marco
        bottom: 10,
        side: 4,
        scrollbar: false,
    },
    enamorados: {
        Component: () => (
            <LedRopeBorder radius={24} className="h-full w-full" contentPadding={0} initialPattern="lovers" patterns={LOVERS_PATTERNS} options={LOVERS_OPTIONS} />
        ),
        inset: ROPE_INSET,
        // Igual que `cuerda`: sin controlador, solo lo que sobresale la cuerda del marco
        bottom: 10,
        side: 4,
        scrollbar: false,
    },
};

// El marco del tablero (App.tsx) tiene un borde de 5px; la línea central del borde decorativo coincide con la suya
export const FRAME_BORDER = 5;

// Espacio extra que necesita el tablero para un borde (0 si no hay borde). App.tsx lo reserva con variables CSS.
export const boardBorderSpace = (id?: BoardBorderId) => ({
    bottom: id ? BORDERS[id].bottom : 0,
    side: id ? BORDERS[id].side : 0,
});

// Si el tablero muestra su barra de scroll propia: sí, salvo que el borde de la paleta la desactive
export const boardHasScrollbar = (id?: BoardBorderId) => (id ? BORDERS[id].scrollbar : true);
