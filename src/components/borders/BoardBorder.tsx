import type { BoardBorderId } from "../../theme";
import { BORDERS, FRAME_BORDER } from "./registry";

// Capa con el borde decorativo de la paleta (ver registry.tsx). Va dentro del marco del tablero (que es `relative`) y no
// captura clics, salvo los botones del propio borde (p. ej. el que cambia el patrón de las luces).
const BoardBorder = ({ id }: { id: BoardBorderId }) => {
    const { Component, inset } = BORDERS[id];
    // `inset` se mide desde el borde exterior de la capa hasta la línea central; la capa se coloca respecto al interior del marco
    const outset = -(inset + FRAME_BORDER / 2);
    return (
        <div className="pointer-events-none absolute z-[15] [&_button]:pointer-events-auto" style={{ inset: outset }}>
            <Component />
        </div>
    );
};

export default BoardBorder;
