// src/theme/decorations.ts
import type { FigureSpec } from '../components/decorator/decor-types';
import type { CardId } from '.';

/*
 * Figuras decorativas de las tarjetas (components/decorator/Decorated.tsx). Son datos, no código: cada paleta que se puede decorar
 * tiene un archivo en theme/decorations/<id de la paleta>.json, y con `npm run dev` se editan desde la propia app (modal de
 * apariencia → "Editar decoración", ver components/decor-editor). Para que otra paleta se pueda decorar basta con crear su
 * archivo con `{}`. El id de la paleta tiene que ser único entre todos los temas, porque es el nombre del archivo.
 *
 * Cada tarjeta tiene dos listas, `desk` y `mobile`, porque el diseño cambia: en escritorio (desde 1360px, ver useIsDesk) las
 * tarjetas están en una cuadrícula de alto fijo y el menú es una columna alta; por debajo van apiladas, a casi todo el ancho
 * de la pantalla, y el menú es una franja baja. Lo que se pinta en cada caso es solo su lista.
 *
 * Una figura se coloca por la fracción de la tarjeta donde se ata (`x`, `y`: 0 es el borde izquierdo / de arriba, 1 el derecho /
 * de abajo; pueden salirse para sobresalir), con `dx` / `dy` de ajuste en px. El resto de campos, en FigureSpec.
 *
 * Lo que sobresale de una tarjeta cae en el hueco de alrededor, y ahí hay poco sitio:
 *   · Escritorio: 24px entre tarjetas en vertical en Principal, 20px (vertical) y 44px (horizontal) en Servicios, y 30px hasta el
 *     recorte del tablero por la izquierda, la derecha y arriba: lo que lo pase se corta.
 *   · Móvil: ~24px entre tarjetas y ~16px hasta el marco.
 *   · Carámbanos y guirnaldas: su alto es un % de su ancho, así que en una tarjeta ancha quedan mejor en varios tramos cortos.
 */
export type DecorTarget = 'desk' | 'mobile';
export type Decor = Partial<Record<DecorTarget, FigureSpec[]>>;

// Lo que se puede decorar: cada tarjeta de la cuadrícula y la del menú lateral
export type DecorId = CardId | 'sinfonia';
export type PaletteDecor = Partial<Record<DecorId, Decor>>;

// Nombre de cada tarjeta para quien decora. También es la lista de ids válidos y su orden en los archivos
export const DECOR_LABELS: Record<DecorId, string> = {
    sinfonia: 'Menú',
    controlSeguridad: 'Control seguridad',
    animations: 'Animaciones',
    texto: 'Texto',
    led: 'Leds',
    cameras: 'Cámaras',
    postureControl: 'Postura',
    webService: 'Servicio Web',
    audioService: 'Audio',
    breathingBody: 'Control respiración',
    movement: 'Mover base',
    headMovement: 'Mover cabeza',
    pictureService: 'Imagen',
    autonomousLife: 'Modo autónomo',
    tracker: 'Control tracker',
    tabletVisibility: 'Visibilidad tablet',
    quickAction: 'Acciones rápidas',
    hotWords: 'Hot Words',
    scriptsCreator: 'Creador de Scripts',
};

const FILES = import.meta.glob<PaletteDecor>('./decorations/*.json', { eager: true, import: 'default' });

// Decoración guardada de cada paleta, por el id de la paleta
export const SAVED_DECOR: Record<string, PaletteDecor> = Object.fromEntries(
    Object.entries(FILES).map(([path, data]) => [path.replace(/^.*\/|\.json$/g, ''), data]),
);

// En desarrollo, avisa de tarjetas mal escritas en un archivo (sus figuras no se verían en ningún sitio)
if (import.meta.env.DEV) {
    Object.entries(SAVED_DECOR).forEach(([palette, data]) => {
        Object.keys(data).forEach((card) => {
            if (!(card in DECOR_LABELS)) console.warn(`[decoración] ${palette}.json: no existe la tarjeta "${card}".`);
        });
    });
}
