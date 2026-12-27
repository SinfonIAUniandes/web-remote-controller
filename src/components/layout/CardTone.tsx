import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { themeCard, type CardId } from "../../theme";
import { useTheme } from "../../theme/useTheme";
import { useDecor } from "../../hooks/useDecor";
import Decorated from "../decorator/Decorated";
import "../decorator/christmas"; // registra las figuras de Navidad (las de las demás temporadas, aquí cuando existan)

type CardToneProps = {
    // Qué tarjeta es: la paleta define su color (theme/index.ts) y sus figuras (theme/decorations) por tarjeta
    card: CardId;
    // Clases de layout de la tarjeta dentro de su contenedor (grid, flex...): van en la caja que la envuelve, que es la que
    // el contenedor ve. Tienen que reproducir cómo se comportaba la tarjeta como hijo directo suyo (p. ej. si lleva un
    // ancho máximo, la caja lo lleva también)
    className?: string;
    children: ReactNode;
};

// Da a una tarjeta (y a todo lo que lleva dentro) el color que le toca en la paleta activa, y le pinta encima sus figuras.
// El color lo hace redefiniendo, solo para esa tarjeta, las variables que usan los componentes: AZUL_PRINCIPAL pasa a ser el
// color de la tarjeta y CELESTE_PRINCIPAL el de lo que va sobre ella. Así los componentes no cambian: píldoras, campos y
// textos se adaptan solos (en una tarjeta clara, la tinta oscura y los textos del color de la tarjeta).
//
// Estructura: <div data-card-tone (contents)> <Decorated (la caja)> <tarjeta/> + figuras </Decorated> </div>
//   · El exterior no tiene caja: solo lleva las variables de color. Por eso `data-card-tone` marca el contrato de index.css:
//     el degradado y el contorno de la paleta se pintan sobre la tarjeta, que es el hijo de la caja (no sobre las figuras,
//     que llevan `data-fig`).
//   · La caja es `Decorated`: `position: relative`, del tamaño de la tarjeta y con las figuras dentro, que pueden sobresalir.
//     Siempre se renderiza (con o sin figuras, con o sin colores) para que cambiar de paleta no recree las tarjetas ni pierda
//     su estado.
//   · Se anula el `isolation: isolate` de Decorated: con él cada tarjeta sería un contexto de apilado propio y los diálogos
//     `fixed` de dentro (HotWords, ScriptsCreator, Cameras) y los desplegables quedarían tapados por las tarjetas siguientes.
const CardTone = ({ card, className = "", children }: CardToneProps) => {
    const { theme, palette } = useTheme();
    const spec = themeCard(theme, palette, card);
    const { figures, editor, editing, outline } = useDecor(card);
    const wrapRef = useRef<HTMLDivElement>(null);

    // Mientras se edita la decoración, la tarjeta queda inerte (ni clics ni teclado): decorarla no puede mover el robot. Los clics
    // caen entonces en la caja, que es la que la selecciona. Las figuras (`data-fig`) siguen activas para poder arrastrarlas
    useEffect(() => {
        const box = wrapRef.current?.firstElementChild;
        if (!editing || !box) return;
        const content = [...box.children].filter((el) => !el.hasAttribute("data-fig"));
        content.forEach((el) => el.setAttribute("inert", ""));
        return () => content.forEach((el) => el.removeAttribute("inert"));
    }, [editing]);

    // Degradado de la tarjeta, si lo tiene: index.css lo pinta cuando el envoltorio lleva `data-card-gradient`
    const gradient = spec?.gradient?.length ? `linear-gradient(135deg, ${spec.gradient.join(", ")})` : undefined;

    const style = spec
        ? ({ "--c-azul-principal": spec.fondo, "--c-celeste-principal": spec.tinta, "--c-card-gradient": gradient } as CSSProperties)
        : undefined;

    return (
        <div ref={wrapRef} data-card-tone="" data-card-gradient={gradient ? "" : undefined} className="contents" style={style}>
            <Decorated figures={figures} editor={editor} className={`${className} ${outline}`} style={{ isolation: "auto" }}>
                {children}
            </Decorated>
        </div>
    );
};

export default CardTone;
