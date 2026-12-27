// src/theme/index.ts
import { OUTLINES, THEMES, type Outlines, type Palette as LogoPalette, type ThemeName } from './SinfoniaLogo';
import type { SnowOptions } from '../components/overlays/SnowOverlay';

/*
 * Paleta global.
 *
 * `COLORS` no contiene colores sino referencias a variables CSS (`var(--c-...)`): así se usa igual que antes
 * (`style={{ color: COLORS.AZUL_PRINCIPAL }}`, atributos de SVG, Tailwind con `var(...)`), pero el color real
 * lo pone el tema activo en <html> con `applyTheme`, sin volver a renderizar nada.
 *
 * Limitación: al ser una variable CSS, el valor NO se puede usar como texto en cálculos de color (hex → rgb,
 * canvas...) ni concatenarle un alfa (`${color}33`): para eso está `withAlpha`.
 *
 * Un tema puede cambiar CUALQUIERA de estos colores: los tres de marca (celeste / azul principal / azul secundario)
 * y también rojo, amarillo y verde. Solo el tema "Original" tiene que respetar su significado (rojo = error o
 * desconectado, verde = conectado, amarillo = aviso); en los demás cada color puede ser lo que el tema quiera.
 */
export const COLORS = {
    // Colores principales
    CELESTE_PRINCIPAL: 'var(--c-celeste-principal)',
    AZUL_PRINCIPAL: 'var(--c-azul-principal)',
    AZUL_SECUNDARIO: 'var(--c-azul-secundario)',
    ROJO: 'var(--c-rojo)',
    AMARILLO: 'var(--c-amarillo)',
    VERDE: 'var(--c-verde)',

    // Variantes de rojo y amarillo. Si el tema cambia el color principal, estas se derivan solas de él
    // (a menos que el tema las defina); si no, conservan los valores originales.
    ROJO_CLARO: 'var(--c-rojo-claro)',       // rojo sobre fondos oscuros (icono de cámara apagada)
    ROJO_SUAVE: 'var(--c-rojo-suave)',       // botones destructivos y mensajes de error
    ROJO_FUERTE: 'var(--c-rojo-fuerte)',     // el rojo suave al pasar el ratón
    ROJO_BRILLO: 'var(--c-rojo-brillo)',     // parte alta de la cara del botón de pánico
    ROJO_SOMBRA: 'var(--c-rojo-sombra)',     // parte baja de la cara del botón de pánico
    ROJO_OSCURO: 'var(--c-rojo-oscuro)',     // borde del botón de pánico y contorno de las alertas
    AMARILLO_SUAVE: 'var(--c-amarillo-suave)', // fondo de los avisos

    // Color del texto (e iconos) sobre superficies rojas: píldoras de alerta, botón de pánico, botones de detener...
    TEXTO_SOBRE_ROJO: 'var(--c-texto-sobre-rojo)',

    // Fondo de la página (detrás de las tarjetas) y color del borde del tablero y de su barra de scroll. Por defecto siguen
    // a CELESTE_PRINCIPAL y AZUL_PRINCIPAL; una paleta puede darles colores propios (p. ej. página oscura con borde claro).
    FONDO_PAGINA: 'var(--c-fondo-pagina)',
    BORDE_TABLERO: 'var(--c-borde-tablero)',
};

type ColorName = keyof typeof COLORS;
type Palette = Record<ColorName, string>;

// Nombre de la variable CSS de cada color
const CSS_VARS: Record<ColorName, string> = {
    CELESTE_PRINCIPAL: '--c-celeste-principal',
    AZUL_PRINCIPAL: '--c-azul-principal',
    AZUL_SECUNDARIO: '--c-azul-secundario',
    ROJO: '--c-rojo',
    AMARILLO: '--c-amarillo',
    VERDE: '--c-verde',
    ROJO_CLARO: '--c-rojo-claro',
    ROJO_SUAVE: '--c-rojo-suave',
    ROJO_FUERTE: '--c-rojo-fuerte',
    ROJO_BRILLO: '--c-rojo-brillo',
    ROJO_SOMBRA: '--c-rojo-sombra',
    ROJO_OSCURO: '--c-rojo-oscuro',
    AMARILLO_SUAVE: '--c-amarillo-suave',
    TEXTO_SOBRE_ROJO: '--c-texto-sobre-rojo',
    FONDO_PAGINA: '--c-fondo-pagina',
    BORDE_TABLERO: '--c-borde-tablero',
};

// Valores del tema "Original" (el que se ve si el tema no define su propia paleta)
const BASE_PALETTE: Palette = {
    CELESTE_PRINCIPAL: '#CFDDFC',
    AZUL_PRINCIPAL: '#00214B',
    AZUL_SECUNDARIO: '#8F8AF9',
    ROJO: '#D91A5D',
    AMARILLO: '#FFDC4F',
    VERDE: '#28DE64',
    ROJO_CLARO: '#FF5C5C',
    ROJO_SUAVE: '#E88B93',
    ROJO_FUERTE: '#DC3545',
    ROJO_BRILLO: '#F0407D',
    ROJO_SOMBRA: '#C4144F',
    ROJO_OSCURO: '#8E0F3A',
    AMARILLO_SUAVE: '#FFF8E1',
    TEXTO_SOBRE_ROJO: '#FFFFFF',
    FONDO_PAGINA: '#CFDDFC',
    BORDE_TABLERO: '#00214B',
};

// Variantes derivadas: de qué color principal salen y cómo se calculan cuando un tema cambia ese color principal
const mix = (color: string, percent: number, other: 'white' | 'black') => `color-mix(in srgb, ${color} ${percent}%, ${other})`;
const DERIVED: Partial<Record<ColorName, { from: ColorName; derive: (color: string) => string }>> = {
    ROJO_CLARO: { from: 'ROJO', derive: (c) => mix(c, 60, 'white') },
    ROJO_SUAVE: { from: 'ROJO', derive: (c) => mix(c, 55, 'white') },
    ROJO_FUERTE: { from: 'ROJO', derive: (c) => mix(c, 92, 'black') },
    ROJO_BRILLO: { from: 'ROJO', derive: (c) => mix(c, 82, 'white') },
    ROJO_SOMBRA: { from: 'ROJO', derive: (c) => mix(c, 90, 'black') },
    ROJO_OSCURO: { from: 'ROJO', derive: (c) => mix(c, 60, 'black') },
    AMARILLO_SUAVE: { from: 'AMARILLO', derive: (c) => mix(c, 12, 'white') },
    // La página y el borde del tablero siguen a los colores claro y oscuro de la paleta mientras no definan los suyos
    FONDO_PAGINA: { from: 'CELESTE_PRINCIPAL', derive: (c) => c },
    BORDE_TABLERO: { from: 'AZUL_PRINCIPAL', derive: (c) => c },
};

/*
 * Paletas por tema. Un tema puede tener varias paletas (variantes) entre las que se elige en el modal de temas;
 * la primera de cada tema es la que se usa por defecto. Un tema que no aparece aquí usa los colores originales
 * (solo cambia el logo).
 *
 * Una paleta puede definir cualquier subconjunto de colores: los que no define quedan como en el Original, y las
 * variantes (rojo suave, oscuro...) se derivan del color principal que sí haya cambiado. Además TODA paleta define, de forma
 * explícita, el color de cada tarjeta (`cards`, una entrada por tarjeta, ver CardId) y el del menú lateral (`sinfonia`);
 * no hay tonos que se repartan solos.
 *
 * LOGO: las letras del logo de cada tema (THEMES en SinfoniaLogo.tsx) no cambian con la paleta. El logo se dibuja
 * sobre el fondo del menú lateral (`sinfonia.fondo`). Si ese color coincide con una letra, esa letra desaparecería: hay
 * que elegir uno que contraste con las letras. Nada se elige solo; en desarrollo, `warnLogoContrast` avisa por consola
 * si alguna letra casi no se ve.
 */
// Las tarjetas de la cuadrícula, por componente (ver CardTone.tsx y App.tsx). El menú lateral es aparte: `sinfonia`
export type CardId =
    | 'controlSeguridad' | 'animations' | 'texto' | 'led' | 'cameras' | 'postureControl'
    | 'webService' | 'audioService' | 'breathingBody' | 'movement' | 'headMovement' | 'pictureService' | 'autonomousLife' | 'tracker' | 'tabletVisibility'
    | 'quickAction' | 'hotWords' | 'scriptsCreator';

// Una tarjeta de la cuadrícula: `fondo` es su color, `tinta` el de lo que va encima (textos, botones claros...) y
// `gradient` los de un degradado en diagonal (de arriba a la izquierda a abajo a la derecha) que se pinta encima de `fondo`, que
// queda de respaldo y como color del texto de las píldoras: la tinta tiene que leerse sobre todos ellos
export type CardSpec = { fondo: string; tinta: string; gradient?: string[] };

// La tarjeta del logo (el menú lateral, y su barra y desplegable en móvil): su color. Los textos y píldoras del
// menú usan los colores de la paleta, así que no lleva tinta
export type SinfoniaSpec = { fondo: string };

// Las figuras que decoran las tarjetas no van aquí, sino en un archivo JSON por paleta (ver theme/decorations.ts)
// `cards`: el color de cada tarjeta de la cuadrícula, una entrada por tarjeta (ver CardId)
// `sinfonia`: lo mismo para la tarjeta del menú lateral, donde va el logo
// `cardOutline`: color CSS de un contorno fino que se dibuja alrededor de todas las tarjetas (para que se distingan de una
// página de tono parecido); si no se define, las tarjetas no llevan contorno.
// `logoOutlines`: contornos de las letras del logo propios de esta paleta (mismo formato que OUTLINES en SinfoniaLogo.tsx). Se
// aplican encima de los del tema, y `all: false` los quita todos: sirve cuando el menú de la paleta no es del color que
// esperan los del tema (p. ej. un menú oscuro en un tema cuyos contornos son para menú claro).
// `logoGradient`: colores de un degradado para el fondo del menú lateral (donde va el logo), encima de `sinfonia.fondo`, que queda de
// respaldo. Sirve cuando no hay un color liso que quede bien (p. ej. el arcoíris). Los contornos del logo tienen que
// leerse sobre todos sus colores (ver `logoOutlines`).
// `logoColors`: colores de las letras del logo propios de esta paleta (mismo orden que THEMES en SinfoniaLogo.tsx: S, I, N, F,
// O, N, i, A, estrella). Si no los define, se usan los del tema. Sirve para que dos paletas del mismo tema lleven el
// logo distinto (p. ej. de un solo color sobre un fondo en degradado, o en colores sobre un fondo oscuro).
// `border`: borde decorativo que se dibuja alrededor del tablero principal (el marco de las tarjetas), en vez de la línea lisa de
// BORDE_TABLERO. Es el id de un borde de components/borders (ver BoardBorder.tsx); para añadir uno nuevo, se registra allí y se
// añade su id a `BoardBorderId`. Si la paleta no lo define, el tablero lleva la línea lisa de siempre.
// `snow`: nieve que cae por toda la pantalla (la dibuja components/overlays/PageSnow con SnowOverlay). Acepta las opciones de
// SnowOverlay (densidad, tamaño, viento...). Los copos lejanos pasan por detrás de las tarjetas y los cercanos por delante.
export type BoardBorderId = 'luces' | 'calabazas' | 'fantasmas' | 'corazones' | 'cuerda' | 'bastones' | 'enamorados' | 'embrujo' | 'brujas' | 'espectros';

type PaletteVariant = { label: string; colors: Partial<Palette>; cards: Record<CardId, CardSpec>; sinfonia: SinfoniaSpec; cardOutline?: string; logoOutlines?: Outlines; logoGradient?: string[]; logoColors?: LogoPalette; border?: BoardBorderId; snow?: Partial<SnowOptions> };

const THEME_PALETTES: Partial<Record<ThemeName, Record<string, PaletteVariant>>> = {
    // Original: la primera paleta no cambia nada (son los colores de siempre); OG tampoco cambia colores, solo las imágenes
    // (ver PALETTE_IMAGES en images.ts)
    default: {
        original: {
            label: 'Original',
            colors: {},
            // Los colores de siempre en todas las tarjetas y en el menú
            cards: {
                // Principal
                controlSeguridad: { fondo: '#00214B', tinta: '#CFDDFC' },
                animations: { fondo: '#00214B', tinta: '#CFDDFC' },
                texto: { fondo: '#00214B', tinta: '#CFDDFC' },
                led: { fondo: '#00214B', tinta: '#CFDDFC' },
                cameras: { fondo: '#00214B', tinta: '#CFDDFC' },
                postureControl: { fondo: '#00214B', tinta: '#CFDDFC' },
                // Servicios
                webService: { fondo: '#00214B', tinta: '#CFDDFC' },
                audioService: { fondo: '#00214B', tinta: '#CFDDFC' },
                breathingBody: { fondo: '#00214B', tinta: '#CFDDFC' },
                movement: { fondo: '#00214B', tinta: '#CFDDFC' },
                headMovement: { fondo: '#00214B', tinta: '#CFDDFC' },
                pictureService: { fondo: '#00214B', tinta: '#CFDDFC' },
                autonomousLife: { fondo: '#00214B', tinta: '#CFDDFC' },
                tracker: { fondo: '#00214B', tinta: '#CFDDFC' },
                tabletVisibility: { fondo: '#00214B', tinta: '#CFDDFC' },
                // Scripts
                quickAction: { fondo: '#00214B', tinta: '#CFDDFC' },
                hotWords: { fondo: '#00214B', tinta: '#CFDDFC' },
                scriptsCreator: { fondo: '#00214B', tinta: '#CFDDFC' },
            },
            sinfonia: { fondo: '#00214B' },
        },
        og: {
            label: 'OG',
            colors: {},
            cards: {
                // Principal
                controlSeguridad: { fondo: '#00214B', tinta: '#CFDDFC' },
                animations: { fondo: '#00214B', tinta: '#CFDDFC' },
                texto: { fondo: '#00214B', tinta: '#CFDDFC' },
                led: { fondo: '#00214B', tinta: '#CFDDFC' },
                cameras: { fondo: '#00214B', tinta: '#CFDDFC' },
                postureControl: { fondo: '#00214B', tinta: '#CFDDFC' },
                // Servicios
                webService: { fondo: '#00214B', tinta: '#CFDDFC' },
                audioService: { fondo: '#00214B', tinta: '#CFDDFC' },
                breathingBody: { fondo: '#00214B', tinta: '#CFDDFC' },
                movement: { fondo: '#00214B', tinta: '#CFDDFC' },
                headMovement: { fondo: '#00214B', tinta: '#CFDDFC' },
                pictureService: { fondo: '#00214B', tinta: '#CFDDFC' },
                autonomousLife: { fondo: '#00214B', tinta: '#CFDDFC' },
                tracker: { fondo: '#00214B', tinta: '#CFDDFC' },
                tabletVisibility: { fondo: '#00214B', tinta: '#CFDDFC' },
                // Scripts
                quickAction: { fondo: '#00214B', tinta: '#CFDDFC' },
                hotWords: { fondo: '#00214B', tinta: '#CFDDFC' },
                scriptsCreator: { fondo: '#00214B', tinta: '#CFDDFC' },
            },
            sinfonia: { fondo: '#00214B' },
        },
    },
    // Las tres paletas de Navidad tienen cada una su identidad, no solo otros tonos:
    //   Clásica     → nieve y pino: página azul hielo, tarjetas verde pino y rojo arándano
    //   Vino        → noche de vino: página oscura, tarjetas claras (champán, rosa, salvia) y borde dorado
    //   Rojo y verde → fiesta: página roja con borde de nieve, tarjetas verdes y blancas
    christmas: {
        clasica: {
            label: 'Clásica',
            colors: {
                FONDO_PAGINA: '#D3E3EE',      // azul hielo: la página
                CELESTE_PRINCIPAL: '#F7FAFC', // nieve: superficies claras (píldoras, campos)
                AZUL_PRINCIPAL: '#0E3B2E',    // verde pino: menú, borde del tablero, texto sobre claro
                AZUL_SECUNDARIO: '#EDB93F',   // dorado: acento (pestaña activa, píldoras, tiradores)
                ROJO: '#CC1F36',              // rojo navideño: alertas, desconectado, botón de pánico
                AMARILLO: '#F9D56E',          // amarillo claro: avisos
                VERDE: '#4CC38A',             // verde acebo: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#0E3B2E', tinta: '#F7FAFC' }, // verde pino
                animations: { fondo: '#8B1E32', tinta: '#F7FAFC' }, // rojo arándano
                texto: { fondo: '#0E3B2E', tinta: '#F7FAFC' }, // verde pino
                led: { fondo: '#8B1E32', tinta: '#F7FAFC' }, // rojo arándano
                cameras: { fondo: '#8B1E32', tinta: '#F7FAFC' }, // rojo arándano
                postureControl: { fondo: '#0E3B2E', tinta: '#F7FAFC' }, // verde pino
                // Servicios
                webService: { fondo: '#0E3B2E', tinta: '#F7FAFC' }, // verde pino
                audioService: { fondo: '#0E3B2E', tinta: '#F7FAFC' }, // verde pino
                breathingBody: { fondo: '#8B1E32', tinta: '#F7FAFC' }, // rojo arándano
                movement: { fondo: '#0E3B2E', tinta: '#F7FAFC' }, // verde pino
                headMovement: { fondo: '#8B1E32', tinta: '#F7FAFC' }, // rojo arándano
                pictureService: { fondo: '#8B1E32', tinta: '#F7FAFC' }, // rojo arándano
                autonomousLife: { fondo: '#0E3B2E', tinta: '#F7FAFC' }, // verde pino
                tracker: { fondo: '#8B1E32', tinta: '#F7FAFC' }, // rojo arándano
                tabletVisibility: { fondo: '#0E3B2E', tinta: '#F7FAFC' }, // verde pino
                // Scripts
                quickAction: { fondo: '#0E3B2E', tinta: '#F7FAFC' }, // verde pino
                hotWords: { fondo: '#8B1E32', tinta: '#F7FAFC' }, // rojo arándano
                scriptsCreator: { fondo: '#0E3B2E', tinta: '#F7FAFC' }, // verde pino
            },
            sinfonia: { fondo: '#0E3B2E' },
        },
        'rojo-verde': {
            label: 'Diciembre',
            colors: {
                FONDO_PAGINA: '#B3192E',      // rojo navideño: la página
                CELESTE_PRINCIPAL: '#FBF4EA', // nieve: superficies claras
                AZUL_PRINCIPAL: '#0E3B2E',    // verde pino: menú, texto sobre claro, diálogos
                BORDE_TABLERO: '#FBF4EA',     // nieve: borde y barra de scroll
                AZUL_SECUNDARIO: '#F2C14E',   // dorado: acento
                ROJO: '#5C0A17',              // burdeos: sobre la página roja y las tarjetas verdes se distingue
                AMARILLO: '#F6C945',          // dorado: avisos
                VERDE: '#4CC38A',             // verde acebo: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                animations: { fondo: '#FBF4EA', tinta: '#9E1B2F' }, // nieve, con tinta roja
                texto: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                led: { fondo: '#FBF4EA', tinta: '#9E1B2F' }, // nieve, con tinta roja
                cameras: { fondo: '#FBF4EA', tinta: '#9E1B2F' }, // nieve, con tinta roja
                postureControl: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                // Servicios
                webService: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                audioService: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                breathingBody: { fondo: '#FBF4EA', tinta: '#9E1B2F' }, // nieve, con tinta roja
                movement: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                headMovement: { fondo: '#FBF4EA', tinta: '#9E1B2F' }, // nieve, con tinta roja
                pictureService: { fondo: '#FBF4EA', tinta: '#9E1B2F' }, // nieve, con tinta roja
                autonomousLife: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                tracker: { fondo: '#FBF4EA', tinta: '#9E1B2F' }, // nieve, con tinta roja
                tabletVisibility: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                // Scripts
                quickAction: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                hotWords: { fondo: '#FBF4EA', tinta: '#9E1B2F' }, // nieve, con tinta roja
                scriptsCreator: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
            },
            sinfonia: { fondo: '#0E3B2E' },
        },
        'rojo-verde-2': {
            label: 'Rudolf',
            colors: {
                CELESTE_PRINCIPAL: '#FBF4EA', // nieve
                AZUL_PRINCIPAL: '#9E1B2F',    // rojo navideño: texto sobre claro
                AZUL_SECUNDARIO: '#9BDDB3',   // verde menta: acento
                ROJO: '#D61F3A',              // rojo
                AMARILLO: '#F6C945',          // dorado: avisos
                VERDE: '#4CC38A',             // verde acebo: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#9E1B2F', tinta: '#FBF4EA' }, // rojo
                animations: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                texto: { fondo: '#9E1B2F', tinta: '#FBF4EA' }, // rojo
                led: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                cameras: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                postureControl: { fondo: '#9E1B2F', tinta: '#FBF4EA' }, // rojo
                // Servicios
                webService: { fondo: '#9E1B2F', tinta: '#FBF4EA' }, // rojo
                audioService: { fondo: '#9E1B2F', tinta: '#FBF4EA' }, // rojo
                breathingBody: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                movement: { fondo: '#9E1B2F', tinta: '#FBF4EA' }, // rojo
                headMovement: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                pictureService: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                autonomousLife: { fondo: '#9E1B2F', tinta: '#FBF4EA' }, // rojo
                tracker: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                tabletVisibility: { fondo: '#9E1B2F', tinta: '#FBF4EA' }, // rojo
                // Scripts
                quickAction: { fondo: '#9E1B2F', tinta: '#FBF4EA' }, // rojo
                hotWords: { fondo: '#12553A', tinta: '#FBF4EA' }, // verde
                scriptsCreator: { fondo: '#9E1B2F', tinta: '#FBF4EA' }, // rojo
            },
            // El rojo se confunde con la letra roja del logo (contraste 2.4): el menú lateral va en verde pino
            sinfonia: { fondo: '#0E3B2E' },
        },
        vino: {
            label: 'Vino',
            colors: {
                FONDO_PAGINA: '#2B0B16',      // vino casi negro: la página, oscura
                CELESTE_PRINCIPAL: '#F6E7CF', // champán: superficies claras
                AZUL_PRINCIPAL: '#4A1020',    // vino: menú, texto sobre claro, diálogos
                BORDE_TABLERO: '#E8C27A',     // dorado: borde y barra de scroll
                AZUL_SECUNDARIO: '#5DBB87',   // verde acebo: acento
                ROJO: '#D92B45',              // rojo
                AMARILLO: '#F0C75E',          // dorado: avisos
                VERDE: '#5DBB87',             // verde: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#F6E7CF', tinta: '#4A1020' }, // champán
                animations: { fondo: '#EBC4BC', tinta: '#4A1020' }, // rosa palo
                texto: { fondo: '#D5E3C9', tinta: '#4A1020' }, // salvia
                led: { fondo: '#F6E7CF', tinta: '#4A1020' }, // champán
                cameras: { fondo: '#D5E3C9', tinta: '#4A1020' }, // salvia
                postureControl: { fondo: '#EBC4BC', tinta: '#4A1020' }, // rosa palo
                // Servicios
                webService: { fondo: '#F6E7CF', tinta: '#4A1020' }, // champán
                audioService: { fondo: '#D5E3C9', tinta: '#4A1020' }, // salvia
                breathingBody: { fondo: '#F6E7CF', tinta: '#4A1020' }, // champán
                movement: { fondo: '#D5E3C9', tinta: '#4A1020' }, // salvia
                headMovement: { fondo: '#EBC4BC', tinta: '#4A1020' }, // rosa palo
                pictureService: { fondo: '#EBC4BC', tinta: '#4A1020' }, // rosa palo
                autonomousLife: { fondo: '#EBC4BC', tinta: '#4A1020' }, // rosa palo
                tracker: { fondo: '#D5E3C9', tinta: '#4A1020' }, // salvia
                tabletVisibility: { fondo: '#F6E7CF', tinta: '#4A1020' }, // champán
                // Scripts
                quickAction: { fondo: '#F6E7CF', tinta: '#4A1020' }, // champán
                hotWords: { fondo: '#EBC4BC', tinta: '#4A1020' }, // rosa palo
                scriptsCreator: { fondo: '#D5E3C9', tinta: '#4A1020' }, // salvia
            },
            sinfonia: { fondo: '#4A1020' },
        },
        // Noche de luces: modo oscuro para que las luces del borde (components/borders/ChristmasBorder.tsx) brillen. Página
        // casi negra con un matiz azul de medianoche, tarjetas oscuras (pino, arándano, azul noche) con un contorno claro tenue
        // para separarlas de la página, y el borde de nieve de la guirnalda
        luces: {
            label: 'Luces',
            colors: {
                FONDO_PAGINA: '#060B16',      // azul medianoche casi negro: la página, para que las luces destaquen
                CELESTE_PRINCIPAL: '#F4EFE4', // nieve cálida: píldoras, campos y texto sobre lo oscuro
                AZUL_PRINCIPAL: '#0E3B2E',    // verde pino: menú, diálogos y texto sobre claro
                BORDE_TABLERO: '#FEF3C7',     // crema: barra de scroll (el borde lo dibuja la guirnalda, de este mismo color)
                AZUL_SECUNDARIO: '#EDB93F',   // dorado: acento (pestaña activa, tiradores)
                ROJO: '#E5384F',              // rojo navideño: alertas, desconectado, botón de pánico
                AMARILLO: '#F9D56E',          // amarillo claro: avisos
                VERDE: '#4CC38A',             // verde acebo: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#0E3B2E', tinta: '#F4EFE4' }, // verde pino
                animations: { fondo: '#5A1424', tinta: '#F4EFE4' }, // arándano
                texto: { fondo: '#14284B', tinta: '#F4EFE4' }, // azul noche
                led: { fondo: '#0E3B2E', tinta: '#F4EFE4' }, // verde pino
                cameras: { fondo: '#14284B', tinta: '#F4EFE4' }, // azul noche
                postureControl: { fondo: '#5A1424', tinta: '#F4EFE4' }, // arándano
                // Servicios
                webService: { fondo: '#0E3B2E', tinta: '#F4EFE4' }, // verde pino
                audioService: { fondo: '#14284B', tinta: '#F4EFE4' }, // azul noche
                breathingBody: { fondo: '#0E3B2E', tinta: '#F4EFE4' }, // verde pino
                movement: { fondo: '#14284B', tinta: '#F4EFE4' }, // azul noche
                headMovement: { fondo: '#5A1424', tinta: '#F4EFE4' }, // arándano
                pictureService: { fondo: '#5A1424', tinta: '#F4EFE4' }, // arándano
                autonomousLife: { fondo: '#5A1424', tinta: '#F4EFE4' }, // arándano
                tracker: { fondo: '#14284B', tinta: '#F4EFE4' }, // azul noche
                tabletVisibility: { fondo: '#0E3B2E', tinta: '#F4EFE4' }, // verde pino
                // Scripts
                quickAction: { fondo: '#0E3B2E', tinta: '#F4EFE4' }, // verde pino
                hotWords: { fondo: '#5A1424', tinta: '#F4EFE4' }, // arándano
                scriptsCreator: { fondo: '#14284B', tinta: '#F4EFE4' }, // azul noche
            },
            sinfonia: { fondo: '#0E3B2E' },
            // Las tarjetas oscuras se parecen a la página oscura: un contorno claro tenue las separa
            cardOutline: 'rgba(244, 239, 228, 0.22)',
            border: 'luces',
        },
        // Bastón de caramelo: oscura para que brille la cuerda LED de franjas rojas y blancas del borde
        // (components/borders/rope-lights, patrón `candy cane`). Página negro cereza, tarjetas de arándano, pino y ciruela, y
        // un acento menta que hace de la tercera franja de un bastón
        bastones: {
            label: 'Bastón de caramelo',
            colors: {
                FONDO_PAGINA: '#14060B',      // negro cereza: la página, para que la cuerda destaque
                CELESTE_PRINCIPAL: '#FFF5F0', // blanco menta-crema: píldoras, campos y texto sobre lo oscuro
                AZUL_PRINCIPAL: '#3A0E1A',    // arándano oscuro: menú, diálogos y texto sobre claro
                BORDE_TABLERO: '#C9C6D8',     // gris lila: el del tubo apagado de la cuerda (el borde lo dibuja ella)
                AZUL_SECUNDARIO: '#7FE0B8',   // menta: acento (pestaña activa, tiradores)
                ROJO: '#FF3B4E',              // rojo bastón: alertas, desconectado, botón de pánico
                AMARILLO: '#FFD166',          // dorado claro: avisos
                VERDE: '#4CC38A',             // verde acebo: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#4A1020', tinta: '#FFF5F0' }, // arándano
                animations: { fondo: '#0F3B33', tinta: '#FFF5F0' }, // pino menta
                texto: { fondo: '#2B1230', tinta: '#FFF5F0' }, // ciruela
                led: { fondo: '#4A1020', tinta: '#FFF5F0' }, // arándano
                cameras: { fondo: '#2B1230', tinta: '#FFF5F0' }, // ciruela
                postureControl: { fondo: '#0F3B33', tinta: '#FFF5F0' }, // pino menta
                // Servicios
                webService: { fondo: '#4A1020', tinta: '#FFF5F0' }, // arándano
                audioService: { fondo: '#2B1230', tinta: '#FFF5F0' }, // ciruela
                breathingBody: { fondo: '#4A1020', tinta: '#FFF5F0' }, // arándano
                movement: { fondo: '#2B1230', tinta: '#FFF5F0' }, // ciruela
                headMovement: { fondo: '#0F3B33', tinta: '#FFF5F0' }, // pino menta
                pictureService: { fondo: '#0F3B33', tinta: '#FFF5F0' }, // pino menta
                autonomousLife: { fondo: '#0F3B33', tinta: '#FFF5F0' }, // pino menta
                tracker: { fondo: '#2B1230', tinta: '#FFF5F0' }, // ciruela
                tabletVisibility: { fondo: '#4A1020', tinta: '#FFF5F0' }, // arándano
                // Scripts
                quickAction: { fondo: '#4A1020', tinta: '#FFF5F0' }, // arándano
                hotWords: { fondo: '#0F3B33', tinta: '#FFF5F0' }, // pino menta
                scriptsCreator: { fondo: '#2B1230', tinta: '#FFF5F0' }, // ciruela
            },
            sinfonia: { fondo: '#3A0E1A' },
            // Las tarjetas oscuras se parecen a la página oscura: un contorno claro tenue las separa
            cardOutline: 'rgba(255, 245, 240, 0.22)',
            border: 'bastones',
            // Nieve por toda la pantalla: la densidad es por área, así que con la pantalla entera es mucho menor que la de una tarjeta
            snow: { density: 0.45 },
        },
    },
    valentines: {
        rosa: {
            label: 'Rosa',
            colors: {
                CELESTE_PRINCIPAL: '#ffc7d0', // rosa muy claro
                AZUL_PRINCIPAL: '#4A0E2B',    // ciruela: menú, texto sobre claro
                AZUL_SECUNDARIO: '#FF7FA6',   // rosa: acento
                ROJO: '#D61F52',              // carmesí
                AMARILLO: '#FFC857',          // ámbar: avisos
                VERDE: '#5FD3A3',             // menta: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#4A0E2B', tinta: '#FFF1F4' }, // ciruela
                animations: { fondo: '#8E1B4F', tinta: '#FFF1F4' }, // frambuesa
                texto: { fondo: '#6B1030', tinta: '#FFF1F4' }, // burdeos
                led: { fondo: '#7A1658', tinta: '#FFF1F4' }, // magenta oscuro
                cameras: { fondo: '#8E1B4F', tinta: '#FFF1F4' }, // frambuesa
                postureControl: { fondo: '#4A0E2B', tinta: '#FFF1F4' }, // ciruela
                // Servicios
                webService: { fondo: '#4A0E2B', tinta: '#FFF1F4' }, // ciruela
                audioService: { fondo: '#6B1030', tinta: '#FFF1F4' }, // burdeos
                breathingBody: { fondo: '#7A1658', tinta: '#FFF1F4' }, // magenta oscuro
                movement: { fondo: '#6B1030', tinta: '#FFF1F4' }, // burdeos
                headMovement: { fondo: '#8E1B4F', tinta: '#FFF1F4' }, // frambuesa
                pictureService: { fondo: '#8E1B4F', tinta: '#FFF1F4' }, // frambuesa
                autonomousLife: { fondo: '#4A0E2B', tinta: '#FFF1F4' }, // ciruela
                tracker: { fondo: '#8E1B4F', tinta: '#FFF1F4' }, // frambuesa
                tabletVisibility: { fondo: '#4A0E2B', tinta: '#FFF1F4' }, // ciruela
                // Scripts
                quickAction: { fondo: '#4A0E2B', tinta: '#FFF1F4' }, // ciruela
                hotWords: { fondo: '#8E1B4F', tinta: '#FFF1F4' }, // frambuesa
                scriptsCreator: { fondo: '#6B1030', tinta: '#FFF1F4' }, // burdeos
            },
            sinfonia: { fondo: '#4A0E2B' },
        },
        // Modo oscuro: noche de San Valentín, página casi negra con tarjetas de vino y rosa, y un borde rosa que brilla
        oscuro: {
            label: 'Modo oscuro',
            colors: {
                FONDO_PAGINA: '#903962',      // color mas clarito, pinche claude que no sabe (el original es el de abajo, no lo usen)
                // FONDO_PAGINA: '#14070D',      // negro rosado: la página, oscura
                CELESTE_PRINCIPAL: '#FFE9F0', // rosa pálido: superficies claras (píldoras, campos)
                AZUL_PRINCIPAL: '#3A1226',    // vino oscuro: menú, texto sobre claro, diálogos
                BORDE_TABLERO: '#FF5C93',     // rosa vivo: borde y barra de scroll
                AZUL_SECUNDARIO: '#FF8FB1',   // rosa: acento
                ROJO: '#E11D48',              // carmesí: alertas, desconectado, botón de pánico
                AMARILLO: '#FFC857',          // ámbar: avisos
                VERDE: '#5FD3A3',             // menta: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#3B1226', tinta: '#FFE9F0' }, // vino
                animations: { fondo: '#561A3A', tinta: '#FFE9F0' }, // frambuesa oscura
                texto: { fondo: '#2F1020', tinta: '#FFE9F0' }, // burdeos casi negro
                led: { fondo: '#6B1F42', tinta: '#FFE9F0' }, // rosa oscuro
                cameras: { fondo: '#561A3A', tinta: '#FFE9F0' }, // frambuesa oscura
                postureControl: { fondo: '#3B1226', tinta: '#FFE9F0' }, // vino
                // Servicios
                webService: { fondo: '#3B1226', tinta: '#FFE9F0' }, // vino
                audioService: { fondo: '#2F1020', tinta: '#FFE9F0' }, // burdeos casi negro
                breathingBody: { fondo: '#6B1F42', tinta: '#FFE9F0' }, // rosa oscuro
                movement: { fondo: '#2F1020', tinta: '#FFE9F0' }, // burdeos casi negro
                headMovement: { fondo: '#561A3A', tinta: '#FFE9F0' }, // frambuesa oscura
                pictureService: { fondo: '#561A3A', tinta: '#FFE9F0' }, // frambuesa oscura
                autonomousLife: { fondo: '#3B1226', tinta: '#FFE9F0' }, // vino
                tracker: { fondo: '#561A3A', tinta: '#FFE9F0' }, // frambuesa oscura
                tabletVisibility: { fondo: '#3B1226', tinta: '#FFE9F0' }, // vino
                // Scripts
                quickAction: { fondo: '#3B1226', tinta: '#FFE9F0' }, // vino
                hotWords: { fondo: '#561A3A', tinta: '#FFE9F0' }, // frambuesa oscura
                scriptsCreator: { fondo: '#2F1020', tinta: '#FFE9F0' }, // burdeos casi negro
            },
            sinfonia: { fondo: '#3A1226' },
            // Las tarjetas oscuras se parecen a la página oscura: un contorno rosa tenue las separa
            cardOutline: 'rgba(255, 143, 177, 0.35)',
        },
        // Corazones: oscura para que brillen los corazones de peluche del borde (components/borders/ValentineBorder.tsx). Página
        // casi negra con un matiz ciruela, tarjetas de vino y uva, y el rosa del cable de la guirnalda como borde
        corazones: {
            label: 'Corazones',
            colors: {
                FONDO_PAGINA: '#100610',      // negro ciruela: la página, para que los corazones destaquen
                CELESTE_PRINCIPAL: '#FFE9F0', // rosa pálido: píldoras, campos y texto sobre lo oscuro
                AZUL_PRINCIPAL: '#3A1226',    // vino oscuro: menú, diálogos y texto sobre claro
                BORDE_TABLERO: '#FB7185',     // rosa: el del cable de ValentineBorder (el borde lo dibuja la guirnalda)
                AZUL_SECUNDARIO: '#FFB3C7',   // rosa claro: acento (pestaña activa, tiradores)
                ROJO: '#E11D48',              // carmesí: alertas, desconectado, botón de pánico
                AMARILLO: '#FFC857',          // ámbar: avisos
                VERDE: '#5FD3A3',             // menta: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#3B1226', tinta: '#FFE9F0' }, // vino
                animations: { fondo: '#2E1648', tinta: '#FFE9F0' }, // uva
                texto: { fondo: '#4F1A33', tinta: '#FFE9F0' }, // frambuesa oscura
                led: { fondo: '#3B1226', tinta: '#FFE9F0' }, // vino
                cameras: { fondo: '#4F1A33', tinta: '#FFE9F0' }, // frambuesa oscura
                postureControl: { fondo: '#2E1648', tinta: '#FFE9F0' }, // uva
                // Servicios
                webService: { fondo: '#3B1226', tinta: '#FFE9F0' }, // vino
                audioService: { fondo: '#4F1A33', tinta: '#FFE9F0' }, // frambuesa oscura
                breathingBody: { fondo: '#3B1226', tinta: '#FFE9F0' }, // vino
                movement: { fondo: '#4F1A33', tinta: '#FFE9F0' }, // frambuesa oscura
                headMovement: { fondo: '#2E1648', tinta: '#FFE9F0' }, // uva
                pictureService: { fondo: '#2E1648', tinta: '#FFE9F0' }, // uva
                autonomousLife: { fondo: '#2E1648', tinta: '#FFE9F0' }, // uva
                tracker: { fondo: '#4F1A33', tinta: '#FFE9F0' }, // frambuesa oscura
                tabletVisibility: { fondo: '#3B1226', tinta: '#FFE9F0' }, // vino
                // Scripts
                quickAction: { fondo: '#3B1226', tinta: '#FFE9F0' }, // vino
                hotWords: { fondo: '#2E1648', tinta: '#FFE9F0' }, // uva
                scriptsCreator: { fondo: '#4F1A33', tinta: '#FFE9F0' }, // frambuesa oscura
            },
            sinfonia: { fondo: '#3A1226' },
            // Las tarjetas oscuras se parecen a la página oscura: un contorno rosa tenue las separa
            cardOutline: 'rgba(255, 179, 199, 0.28)',
            border: 'corazones',
        },
        // Enamorados: oscura para que brille la cuerda LED del borde con el patrón propio `lovers` (components/borders/rope-lights/
        // led-presets.ts): dos luces, una rosa y otra clara, que corren en sentidos opuestos y se encienden al cruzarse. La
        // cuerda pone el rosa, así que la paleta va en vino casi negro, con un acento champán que no compite con ella
        enamorados: {
            label: 'Enamorados',
            colors: {
                FONDO_PAGINA: '#12040A',      // negro vino: la página, para que la cuerda destaque
                CELESTE_PRINCIPAL: '#FFF0F5', // rosa blanquecino: píldoras, campos y texto sobre lo oscuro
                AZUL_PRINCIPAL: '#4A0E2B',    // ciruela: menú, diálogos y texto sobre claro
                BORDE_TABLERO: '#C9C6D8',     // gris lila: el del tubo apagado de la cuerda (el borde lo dibuja ella)
                AZUL_SECUNDARIO: '#F6D9B0',   // champán: acento (pestaña activa, tiradores)
                ROJO: '#F43F5E',              // rojo frambuesa: alertas, desconectado, botón de pánico
                AMARILLO: '#FFC857',          // ámbar: avisos
                VERDE: '#5FD3A3',             // menta: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#4A0E2B', tinta: '#FFF0F5' }, // ciruela
                animations: { fondo: '#5C1030', tinta: '#FFF0F5' }, // burdeos
                texto: { fondo: '#2A0F2E', tinta: '#FFF0F5' }, // uva oscura
                led: { fondo: '#4A0E2B', tinta: '#FFF0F5' }, // ciruela
                cameras: { fondo: '#2A0F2E', tinta: '#FFF0F5' }, // uva oscura
                postureControl: { fondo: '#5C1030', tinta: '#FFF0F5' }, // burdeos
                // Servicios
                webService: { fondo: '#4A0E2B', tinta: '#FFF0F5' }, // ciruela
                audioService: { fondo: '#2A0F2E', tinta: '#FFF0F5' }, // uva oscura
                breathingBody: { fondo: '#4A0E2B', tinta: '#FFF0F5' }, // ciruela
                movement: { fondo: '#2A0F2E', tinta: '#FFF0F5' }, // uva oscura
                headMovement: { fondo: '#5C1030', tinta: '#FFF0F5' }, // burdeos
                pictureService: { fondo: '#5C1030', tinta: '#FFF0F5' }, // burdeos
                autonomousLife: { fondo: '#5C1030', tinta: '#FFF0F5' }, // burdeos
                tracker: { fondo: '#2A0F2E', tinta: '#FFF0F5' }, // uva oscura
                tabletVisibility: { fondo: '#4A0E2B', tinta: '#FFF0F5' }, // ciruela
                // Scripts
                quickAction: { fondo: '#4A0E2B', tinta: '#FFF0F5' }, // ciruela
                hotWords: { fondo: '#5C1030', tinta: '#FFF0F5' }, // burdeos
                scriptsCreator: { fondo: '#2A0F2E', tinta: '#FFF0F5' }, // uva oscura
            },
            sinfonia: { fondo: '#4A0E2B' },
            // Las tarjetas oscuras se parecen a la página oscura: un contorno rosa tenue las separa
            cardOutline: 'rgba(255, 176, 204, 0.28)',
            border: 'enamorados',
        },
    },
    halloween: {
        calabaza: {
            label: 'Calabaza',
            colors: {
                CELESTE_PRINCIPAL: '#F7EBDD', // hueso a la luz de una vela
                AZUL_PRINCIPAL: '#1D0F2E',    // morado casi negro: menú, texto sobre claro
                AZUL_SECUNDARIO: '#FF7518',   // naranja calabaza: acento
                ROJO: '#7B2CBF',              // morado de bruja: alertas, desconectado, botón de pánico
                AMARILLO: '#FFC300',          // amarillo vela: avisos
                VERDE: '#7CD336',             // verde baba: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#1D0F2E', tinta: '#F7EBDD' }, // morado casi negro
                animations: { fondo: '#3D1F66', tinta: '#F7EBDD' }, // morado
                texto: { fondo: '#1E3A17', tinta: '#F7EBDD' }, // verde musgo
                led: { fondo: '#6B2A0A', tinta: '#F7EBDD' }, // marrón calabaza
                cameras: { fondo: '#3D1F66', tinta: '#F7EBDD' }, // morado
                postureControl: { fondo: '#1D0F2E', tinta: '#F7EBDD' }, // morado casi negro
                // Servicios
                webService: { fondo: '#1D0F2E', tinta: '#F7EBDD' }, // morado casi negro
                audioService: { fondo: '#1E3A17', tinta: '#F7EBDD' }, // verde musgo
                breathingBody: { fondo: '#6B2A0A', tinta: '#F7EBDD' }, // marrón calabaza
                movement: { fondo: '#1E3A17', tinta: '#F7EBDD' }, // verde musgo
                headMovement: { fondo: '#3D1F66', tinta: '#F7EBDD' }, // morado
                pictureService: { fondo: '#3D1F66', tinta: '#F7EBDD' }, // morado
                autonomousLife: { fondo: '#1D0F2E', tinta: '#F7EBDD' }, // morado casi negro
                tracker: { fondo: '#3D1F66', tinta: '#F7EBDD' }, // morado
                tabletVisibility: { fondo: '#1D0F2E', tinta: '#F7EBDD' }, // morado casi negro
                // Scripts
                quickAction: { fondo: '#1D0F2E', tinta: '#F7EBDD' }, // morado casi negro
                hotWords: { fondo: '#3D1F66', tinta: '#F7EBDD' }, // morado
                scriptsCreator: { fondo: '#1E3A17', tinta: '#F7EBDD' }, // verde musgo
            },
            sinfonia: { fondo: '#1D0F2E' },
        },
        noche: {
            label: 'Noche de brujas',
            colors: {
                FONDO_PAGINA: '#100A1A',      // negro violáceo: la página, oscura
                CELESTE_PRINCIPAL: '#F1E4D0', // hueso: superficies claras (píldoras, campos)
                AZUL_PRINCIPAL: '#2B1646',    // morado noche: menú, texto sobre claro, diálogos
                BORDE_TABLERO: '#FF7518',     // naranja calabaza: borde y barra de scroll
                AZUL_SECUNDARIO: '#7CD336',   // verde baba: acento
                ROJO: '#8B3DDB',              // morado de bruja: alertas, desconectado, botón de pánico
                AMARILLO: '#FFC300',          // amarillo vela: avisos
                VERDE: '#7CD336',             // verde baba: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#4A2A7A', tinta: '#F1E4D0' }, // morado hechizo
                animations: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                texto: { fondo: '#4A2A7A', tinta: '#F1E4D0' }, // morado hechizo
                led: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                cameras: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                postureControl: { fondo: '#4A2A7A', tinta: '#F1E4D0' }, // morado hechizo
                // Servicios
                webService: { fondo: '#4A2A7A', tinta: '#F1E4D0' }, // morado hechizo
                audioService: { fondo: '#4A2A7A', tinta: '#F1E4D0' }, // morado hechizo
                breathingBody: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                movement: { fondo: '#4A2A7A', tinta: '#F1E4D0' }, // morado hechizo
                headMovement: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                pictureService: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                autonomousLife: { fondo: '#4A2A7A', tinta: '#F1E4D0' }, // morado hechizo
                tracker: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                tabletVisibility: { fondo: '#4A2A7A', tinta: '#F1E4D0' }, // morado hechizo
                // Scripts
                quickAction: { fondo: '#4A2A7A', tinta: '#F1E4D0' }, // morado hechizo
                hotWords: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                scriptsCreator: { fondo: '#4A2A7A', tinta: '#F1E4D0' }, // morado hechizo
                // { fondo: '#F1E4D0', tinta: '#2B1646' }, // hueso
                // { fondo: '#7A3A12', tinta: '#F1E4D0' }, // marrón calabaza
            },
            sinfonia: { fondo: '#2B1646' },
        },
        // Brujas y calabazas: Noche de brujas con el borde de calabazas colgando (components/borders/string-lights/
        // HalloweenBorder), en verde baba y morado de bruja (ver BRUJAS_OPTIONS en borders/registry.tsx). El borde es casi
        // negro a propósito (#1c1917, el mismo BORDE_TABLERO): solo los cordones lo dejan ver, así que el contraste bajo con
        // la página es cosa buscada y los avisos de contraste de la consola, esperados
        brujas: {
            label: 'Brujas y calabazas',
            colors: {
                FONDO_PAGINA: '#150b22',      // morado muy oscuro: la página
                CELESTE_PRINCIPAL: '#F1E4D0', // hueso: superficies claras (píldoras, campos)
                AZUL_PRINCIPAL: '#2A1548',    // morado noche: menú, texto sobre claro, diálogos
                BORDE_TABLERO: '#1c1917',     // casi negro: el borde
                AZUL_SECUNDARIO: '#7CD336',   // verde baba: acento (como las calabazas)
                ROJO: '#A855F7',              // morado de las calabazas: alertas, desconectado, botón de pánico
                AMARILLO: '#FFC300',          // amarillo vela: avisos
                VERDE: '#7CD336',             // verde baba: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#3D2270', tinta: '#F1E4D0' }, // morado hechizo
                animations: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                texto: { fondo: '#3D2270', tinta: '#F1E4D0' }, // morado hechizo
                led: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                cameras: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                postureControl: { fondo: '#3D2270', tinta: '#F1E4D0' }, // morado hechizo
                // Servicios
                webService: { fondo: '#3D2270', tinta: '#F1E4D0' }, // morado hechizo
                audioService: { fondo: '#3D2270', tinta: '#F1E4D0' }, // morado hechizo
                breathingBody: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                movement: { fondo: '#3D2270', tinta: '#F1E4D0' }, // morado hechizo
                headMovement: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                pictureService: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                autonomousLife: { fondo: '#3D2270', tinta: '#F1E4D0' }, // morado hechizo
                tracker: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                tabletVisibility: { fondo: '#3D2270', tinta: '#F1E4D0' }, // morado hechizo
                // Scripts
                quickAction: { fondo: '#3D2270', tinta: '#F1E4D0' }, // morado hechizo
                hotWords: { fondo: '#1F4A1B', tinta: '#F1E4D0' }, // verde pantano
                scriptsCreator: { fondo: '#3D2270', tinta: '#F1E4D0' }, // morado hechizo
            },
            sinfonia: { fondo: '#2A1548' },
            border: 'brujas',
        },
        // Espectros: el borde de fantasmas en naranja y morado, con el cable y el controlador en gris oscuro (ver
        // ESPECTROS_OPTIONS en borders/registry.tsx). Página casi negra con un matiz morado grisáceo, que se funde con el gris
        // del cable; el naranja y el morado de los fantasmas son también el acento y las alertas
        espectros: {
            label: 'Espectros',
            colors: {
                FONDO_PAGINA: '#0F0B16',      // negro grisáceo con matiz morado: la página, para que los fantasmas destaquen
                CELESTE_PRINCIPAL: '#EDE4F5', // lila hueso: píldoras, campos y texto sobre lo oscuro
                AZUL_PRINCIPAL: '#231638',    // morado noche: menú, diálogos y texto sobre claro
                BORDE_TABLERO: '#4a4a55',     // gris: el del cable de la guirnalda (el borde lo dibuja ella)
                AZUL_SECUNDARIO: '#FF8A3D',   // naranja de los fantasmas: acento (pestaña activa, tiradores)
                ROJO: '#A855F7',              // morado de los fantasmas: alertas, desconectado, botón de pánico
                AMARILLO: '#FFC857',          // ámbar: avisos
                VERDE: '#7CD336',             // verde baba: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#2B1A4A', tinta: '#F3EAF9' }, // morado hechizo
                animations: { fondo: '#3A1E0E', tinta: '#F3EAF9' }, // marrón calabaza
                texto: { fondo: '#1F1C2E', tinta: '#F3EAF9' }, // pizarra
                led: { fondo: '#2B1A4A', tinta: '#F3EAF9' }, // morado hechizo
                cameras: { fondo: '#1F1C2E', tinta: '#F3EAF9' }, // pizarra
                postureControl: { fondo: '#3A1E0E', tinta: '#F3EAF9' }, // marrón calabaza
                // Servicios
                webService: { fondo: '#2B1A4A', tinta: '#F3EAF9' }, // morado hechizo
                audioService: { fondo: '#1F1C2E', tinta: '#F3EAF9' }, // pizarra
                breathingBody: { fondo: '#2B1A4A', tinta: '#F3EAF9' }, // morado hechizo
                movement: { fondo: '#1F1C2E', tinta: '#F3EAF9' }, // pizarra
                headMovement: { fondo: '#3A1E0E', tinta: '#F3EAF9' }, // marrón calabaza
                pictureService: { fondo: '#3A1E0E', tinta: '#F3EAF9' }, // marrón calabaza
                autonomousLife: { fondo: '#3A1E0E', tinta: '#F3EAF9' }, // marrón calabaza
                tracker: { fondo: '#1F1C2E', tinta: '#F3EAF9' }, // pizarra
                tabletVisibility: { fondo: '#2B1A4A', tinta: '#F3EAF9' }, // morado hechizo
                // Scripts
                quickAction: { fondo: '#2B1A4A', tinta: '#F3EAF9' }, // morado hechizo
                hotWords: { fondo: '#3A1E0E', tinta: '#F3EAF9' }, // marrón calabaza
                scriptsCreator: { fondo: '#1F1C2E', tinta: '#F3EAF9' }, // pizarra
            },
            sinfonia: { fondo: '#231638' },
            // Las tarjetas oscuras se parecen a la página oscura: un contorno lila tenue las separa
            cardOutline: 'rgba(237, 228, 245, 0.2)',
            border: 'espectros',
        },
        // Las dos paletas siguientes son oscuras para que brillen las luces del borde, y cada una lleva el suyo
        // (components/borders). Calabazas: negro violáceo con naranja calabaza; el borde es el violeta de HalloweenBorder
        calabazas: {
            label: 'Calabazas encendidas',
            colors: {
                FONDO_PAGINA: '#0C0714',      // negro violáceo: la página, para que las calabazas destaquen
                CELESTE_PRINCIPAL: '#F3E6D2', // hueso: píldoras, campos y texto sobre lo oscuro
                AZUL_PRINCIPAL: '#241238',    // morado noche: menú, diálogos y texto sobre claro
                BORDE_TABLERO: '#7C3AED',     // violeta: el del cable de HalloweenBorder (el borde lo dibuja la guirnalda)
                AZUL_SECUNDARIO: '#FF8A1F',   // naranja calabaza: acento (pestaña activa, tiradores)
                ROJO: '#E2483D',              // rojo sangre: alertas, desconectado, botón de pánico
                AMARILLO: '#FFC300',          // amarillo vela: avisos
                VERDE: '#7CD336',             // verde baba: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#2A1647', tinta: '#F3E6D2' }, // morado hechizo
                animations: { fondo: '#44200A', tinta: '#F3E6D2' }, // marrón calabaza
                texto: { fondo: '#1C3014', tinta: '#F3E6D2' }, // verde musgo
                led: { fondo: '#2A1647', tinta: '#F3E6D2' }, // morado hechizo
                cameras: { fondo: '#1C3014', tinta: '#F3E6D2' }, // verde musgo
                postureControl: { fondo: '#44200A', tinta: '#F3E6D2' }, // marrón calabaza
                // Servicios
                webService: { fondo: '#2A1647', tinta: '#F3E6D2' }, // morado hechizo
                audioService: { fondo: '#1C3014', tinta: '#F3E6D2' }, // verde musgo
                breathingBody: { fondo: '#2A1647', tinta: '#F3E6D2' }, // morado hechizo
                movement: { fondo: '#1C3014', tinta: '#F3E6D2' }, // verde musgo
                headMovement: { fondo: '#44200A', tinta: '#F3E6D2' }, // marrón calabaza
                pictureService: { fondo: '#44200A', tinta: '#F3E6D2' }, // marrón calabaza
                autonomousLife: { fondo: '#44200A', tinta: '#F3E6D2' }, // marrón calabaza
                tracker: { fondo: '#1C3014', tinta: '#F3E6D2' }, // verde musgo
                tabletVisibility: { fondo: '#2A1647', tinta: '#F3E6D2' }, // morado hechizo
                // Scripts
                quickAction: { fondo: '#2A1647', tinta: '#F3E6D2' }, // morado hechizo
                hotWords: { fondo: '#44200A', tinta: '#F3E6D2' }, // marrón calabaza
                scriptsCreator: { fondo: '#1C3014', tinta: '#F3E6D2' }, // verde musgo
            },
            sinfonia: { fondo: '#241238' },
            // Las tarjetas oscuras se parecen a la página oscura: un contorno tenue las separa
            cardOutline: 'rgba(243, 230, 210, 0.2)',
            border: 'calabazas',
        },
        // Fantasmas: noche azul de luna con fantasmas de luz cálida; el borde es el índigo claro de GhostBorder
        fantasmas: {
            label: 'Fantasmas',
            colors: {
                FONDO_PAGINA: '#070A18',      // azul medianoche casi negro: la página
                CELESTE_PRINCIPAL: '#E8ECFA', // luz de luna: píldoras, campos y texto sobre lo oscuro
                AZUL_PRINCIPAL: '#161B3A',    // azul tinta: menú, diálogos y texto sobre claro
                BORDE_TABLERO: '#A5B4FC',     // índigo claro: el del cable de GhostBorder (el borde lo dibuja la guirnalda)
                AZUL_SECUNDARIO: '#86EFC9',   // verde ectoplasma: acento (pestaña activa, tiradores)
                ROJO: '#E0527A',              // rosa frambuesa: alertas, desconectado, botón de pánico
                AMARILLO: '#FFD98A',          // luz de vela: avisos
                VERDE: '#6EE7A8',             // verde espectral: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#1E2550', tinta: '#E8ECFA' }, // índigo
                animations: { fondo: '#14323C', tinta: '#E8ECFA' }, // verde azulado
                texto: { fondo: '#2D1F4F', tinta: '#E8ECFA' }, // violeta
                led: { fondo: '#1E2550', tinta: '#E8ECFA' }, // índigo
                cameras: { fondo: '#2D1F4F', tinta: '#E8ECFA' }, // violeta
                postureControl: { fondo: '#14323C', tinta: '#E8ECFA' }, // verde azulado
                // Servicios
                webService: { fondo: '#1E2550', tinta: '#E8ECFA' }, // índigo
                audioService: { fondo: '#2D1F4F', tinta: '#E8ECFA' }, // violeta
                breathingBody: { fondo: '#1E2550', tinta: '#E8ECFA' }, // índigo
                movement: { fondo: '#2D1F4F', tinta: '#E8ECFA' }, // violeta
                headMovement: { fondo: '#14323C', tinta: '#E8ECFA' }, // verde azulado
                pictureService: { fondo: '#14323C', tinta: '#E8ECFA' }, // verde azulado
                autonomousLife: { fondo: '#14323C', tinta: '#E8ECFA' }, // verde azulado
                tracker: { fondo: '#2D1F4F', tinta: '#E8ECFA' }, // violeta
                tabletVisibility: { fondo: '#1E2550', tinta: '#E8ECFA' }, // índigo
                // Scripts
                quickAction: { fondo: '#1E2550', tinta: '#E8ECFA' }, // índigo
                hotWords: { fondo: '#14323C', tinta: '#E8ECFA' }, // verde azulado
                scriptsCreator: { fondo: '#2D1F4F', tinta: '#E8ECFA' }, // violeta
            },
            sinfonia: { fondo: '#161B3A' },
            cardOutline: 'rgba(165, 180, 252, 0.28)',
            border: 'fantasmas',
        },
        // Embrujo: oscura para que brille la cuerda LED del borde con el patrón propio `haunting` (components/borders/rope-lights/
        // led-presets.ts): bruma violeta, una llama de calabaza que da la vuelta despacio y destellos verde fantasma. Página
        // negra con un matiz verde pantano (las otras paletas de Halloween oscuras son violáceas), acento naranja calabaza
        embrujo: {
            label: 'Embrujo',
            colors: {
                FONDO_PAGINA: '#07100B',      // negro verdoso: la página, para que la cuerda destaque
                CELESTE_PRINCIPAL: '#EFE6D6', // hueso: píldoras, campos y texto sobre lo oscuro
                AZUL_PRINCIPAL: '#1A0F2B',    // morado casi negro: menú, diálogos y texto sobre claro
                BORDE_TABLERO: '#C9C6D8',     // gris lila: el del tubo apagado de la cuerda (el borde lo dibuja ella)
                AZUL_SECUNDARIO: '#FF7518',   // naranja calabaza: acento (pestaña activa, tiradores)
                ROJO: '#B84DFF',              // morado de bruja: alertas, desconectado, botón de pánico
                AMARILLO: '#FFC300',          // amarillo vela: avisos
                VERDE: '#8BE04A',             // verde baba: conectado, interruptores activos
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#1A3322', tinta: '#EFE6D6' }, // verde pantano
                animations: { fondo: '#2E1A4A', tinta: '#EFE6D6' }, // morado hechizo
                texto: { fondo: '#3A1A08', tinta: '#EFE6D6' }, // marrón calabaza
                led: { fondo: '#1A3322', tinta: '#EFE6D6' }, // verde pantano
                cameras: { fondo: '#3A1A08', tinta: '#EFE6D6' }, // marrón calabaza
                postureControl: { fondo: '#2E1A4A', tinta: '#EFE6D6' }, // morado hechizo
                // Servicios
                webService: { fondo: '#1A3322', tinta: '#EFE6D6' }, // verde pantano
                audioService: { fondo: '#3A1A08', tinta: '#EFE6D6' }, // marrón calabaza
                breathingBody: { fondo: '#1A3322', tinta: '#EFE6D6' }, // verde pantano
                movement: { fondo: '#3A1A08', tinta: '#EFE6D6' }, // marrón calabaza
                headMovement: { fondo: '#2E1A4A', tinta: '#EFE6D6' }, // morado hechizo
                pictureService: { fondo: '#2E1A4A', tinta: '#EFE6D6' }, // morado hechizo
                autonomousLife: { fondo: '#2E1A4A', tinta: '#EFE6D6' }, // morado hechizo
                tracker: { fondo: '#3A1A08', tinta: '#EFE6D6' }, // marrón calabaza
                tabletVisibility: { fondo: '#1A3322', tinta: '#EFE6D6' }, // verde pantano
                // Scripts
                quickAction: { fondo: '#1A3322', tinta: '#EFE6D6' }, // verde pantano
                hotWords: { fondo: '#2E1A4A', tinta: '#EFE6D6' }, // morado hechizo
                scriptsCreator: { fondo: '#3A1A08', tinta: '#EFE6D6' }, // marrón calabaza
            },
            sinfonia: { fondo: '#1A0F2B' },
            // Las tarjetas oscuras se parecen a la página oscura: un contorno tenue las separa
            cardOutline: 'rgba(239, 230, 214, 0.2)',
            border: 'embrujo',
        },
    },
    // Orgullo: Arcoíris es la clara, con el logo de un solo color sobre un menú en degradado; Medianoche y Cuerda LED son oscuras, con
    // las letras de colores del tema, aclaradas para leerse sobre su menú
    pride: {
        arcoiris: {
            label: 'Arcoíris',
            colors: {
                // Las tarjetas son lo único colorido y el resto es neutro: página casi blanca, píldoras blancas en el menú e
                // índigo como ancla oscura (texto, campos, borde). Un solo acento, el periwinkle, análogo al índigo
                FONDO_PAGINA: '#FBF8FF',      // casi blanco con un matiz lavanda: la página, para que las tarjetas destaquen
                CELESTE_PRINCIPAL: '#FFFFFF', // blanco: píldoras y campos
                AZUL_PRINCIPAL: '#33235A',    // índigo: ancla oscura (texto, borde del tablero, diálogos)
                AZUL_SECUNDARIO: '#8A82F5',   // periwinkle: el único acento (pestaña activa, tiradores); análogo al índigo
                // Los estados son los tonos de la bandera, más profundos para leerse sobre los pasteles
                ROJO: '#C92D4B',              // rojo de la bandera: alertas, desconectado, botón de pánico
                ROJO_SUAVE: '#DC4660',        // rojo más claro: botones de detener / borrar
                AMARILLO: '#D99A00',          // amarillo de la bandera: avisos
                VERDE: '#238A5A',             // verde de la bandera: conectado, interruptores activos
            },
            // Cada tarjeta es un degradado suave entre dos colores vecinos del arcoíris, y seguidas lo recorren entero (Medianoche
            // hace lo mismo con colores lisos). Con la bandera completa en cada tarjeta, las franjas quedaban apretadas detrás del
            // texto. La tinta es índigo opaco: si es translúcida, el degradado la ensucia. `fondo` es un tono claro del mismo
            // color: es el del texto de las píldoras, y el respaldo del degradado
            cards: {
                // Principal: el arcoíris baja por la columna izquierda y sigue en la derecha
                controlSeguridad: { fondo: '#FFE3DC', tinta: '#33235A', gradient: ['#FF8FA3', '#FFB98A'] }, // coral a durazno
                animations: { fondo: '#FFEFD6', tinta: '#33235A', gradient: ['#FFB07C', '#FFE07A'] }, // durazno a miel
                texto: { fondo: '#F8F6D2', tinta: '#33235A', gradient: ['#FFE27A', '#9FE6B0'] }, // miel a menta
                led: { fondo: '#DDF6F1', tinta: '#33235A', gradient: ['#90E6BC', '#8CCBFF'] }, // menta a cielo
                cameras: { fondo: '#E3EBFF', tinta: '#33235A', gradient: ['#8FC8FF', '#BDA6FF'] }, // cielo a lavanda
                postureControl: { fondo: '#F6E4FF', tinta: '#33235A', gradient: ['#C2A8FF', '#FFA3CC'] }, // lavanda a rosa
                // Servicios: de arriba abajo, sin dos tarjetas vecinas iguales
                webService: { fondo: '#FFE3DC', tinta: '#33235A', gradient: ['#FF8FA3', '#FFB98A'] }, // coral a durazno
                audioService: { fondo: '#F8F6D2', tinta: '#33235A', gradient: ['#FFE27A', '#9FE6B0'] }, // miel a menta
                breathingBody: { fondo: '#DDF6F1', tinta: '#33235A', gradient: ['#90E6BC', '#8CCBFF'] }, // menta a cielo
                movement: { fondo: '#F6E4FF', tinta: '#33235A', gradient: ['#C2A8FF', '#FFA3CC'] }, // lavanda a rosa
                headMovement: { fondo: '#E3EBFF', tinta: '#33235A', gradient: ['#8FC8FF', '#BDA6FF'] }, // cielo a lavanda
                pictureService: { fondo: '#FFEFD6', tinta: '#33235A', gradient: ['#FFB07C', '#FFE07A'] }, // durazno a miel
                autonomousLife: { fondo: '#E3EBFF', tinta: '#33235A', gradient: ['#8FC8FF', '#BDA6FF'] }, // cielo a lavanda
                tracker: { fondo: '#F6E4FF', tinta: '#33235A', gradient: ['#C2A8FF', '#FFA3CC'] }, // lavanda a rosa
                tabletVisibility: { fondo: '#FFE3DC', tinta: '#33235A', gradient: ['#FF8FA3', '#FFB98A'] }, // coral a durazno
                // Scripts
                quickAction: { fondo: '#FFE3DC', tinta: '#33235A', gradient: ['#FF8FA3', '#FFB98A'] }, // coral a durazno
                hotWords: { fondo: '#DDF6F1', tinta: '#33235A', gradient: ['#90E6BC', '#8CCBFF'] }, // menta a cielo
                scriptsCreator: { fondo: '#F6E4FF', tinta: '#33235A', gradient: ['#C2A8FF', '#FFA3CC'] }, // lavanda a rosa
            },
            // El menú lleva el arcoíris completo (`logoGradient`, abajo); este color queda de respaldo
            sinfonia: { fondo: '#F1E8FF' },
            // Un filo índigo fino para que los pasteles no se deshagan en la página clara
            cardOutline: 'rgba(51, 35, 90, 0.28)',
            // Los mismos colores que las tarjetas, en el orden de la bandera
            logoGradient: [
                '#FF8FA3', // coral
                '#FFB98A', // durazno
                '#FFE27A', // miel
                '#90E6BC', // menta
                '#8CCBFF', // cielo
                '#C2A8FF', // lavanda
                '#FFA3CC', // rosa
            ],
            // Logo de un solo color (índigo): se lee sobre todas las franjas del degradado, sin contornos
            logoColors: Array<string>(9).fill('#33235A'),
        },
        // La bandera de noche, en negro y oro. Cada tarjeta es de un solo color de la bandera, en tono joya, y el arcoíris lo hace
        // el tablero entero (como Arcoíris, que lo hace con degradados claros). Falta el amarillo a propósito: oscuro
        // se vuelve marrón, así que lo pone el oro del borde y del acento. Lo demás es neutro: negro y azul-negro con un matiz índigo.
        medianoche: {
            label: 'Medianoche',
            colors: {
                FONDO_PAGINA: '#0B0A16',      // casi negro con matiz índigo: la página
                CELESTE_PRINCIPAL: '#F4EEFF', // lila casi blanco: píldoras, campos y texto sobre lo oscuro
                AZUL_PRINCIPAL: '#1D1838',    // azul-negro: menú, diálogos y texto sobre claro (un paso por encima de la página)
                BORDE_TABLERO: '#F5C45E',     // oro: borde y barra de scroll (el amarillo de la bandera)
                AZUL_SECUNDARIO: '#F5C45E',   // oro: el único acento (pestaña activa, tiradores)
                ROJO: '#FF5C6C',              // rojo coral: alertas, desconectado, botón de pánico
                ROJO_SUAVE: '#FF8FA3',        // rosa coral: botones de detener / borrar
                AMARILLO: '#FFD166',          // oro claro: avisos
                VERDE: '#4ADE80',             // verde: conectado, interruptores activos
                TEXTO_SOBRE_ROJO: '#1D1838',  // sobre el coral se lee mejor la tinta oscura que el blanco
            },
            cards: {
                // Principal: la bandera baja por la columna izquierda y sigue en la derecha
                controlSeguridad: { fondo: '#7D1433', tinta: '#F4EEFF' }, // rubí
                animations: { fondo: '#A3410F', tinta: '#F4EEFF' }, // naranja quemado
                texto: { fondo: '#0C5C40', tinta: '#F4EEFF' }, // esmeralda
                led: { fondo: '#183B88', tinta: '#F4EEFF' }, // zafiro
                cameras: { fondo: '#42207F', tinta: '#F4EEFF' }, // amatista
                postureControl: { fondo: '#7F1D66', tinta: '#F4EEFF' }, // magenta
                // Servicios: de arriba abajo, sin dos tarjetas vecinas del mismo color
                webService: { fondo: '#7D1433', tinta: '#F4EEFF' }, // rubí
                audioService: { fondo: '#0C5C40', tinta: '#F4EEFF' }, // esmeralda
                breathingBody: { fondo: '#183B88', tinta: '#F4EEFF' }, // zafiro
                movement: { fondo: '#42207F', tinta: '#F4EEFF' }, // amatista
                headMovement: { fondo: '#7F1D66', tinta: '#F4EEFF' }, // magenta
                pictureService: { fondo: '#A3410F', tinta: '#F4EEFF' }, // naranja quemado
                autonomousLife: { fondo: '#42207F', tinta: '#F4EEFF' }, // amatista
                tracker: { fondo: '#7F1D66', tinta: '#F4EEFF' }, // magenta
                tabletVisibility: { fondo: '#7D1433', tinta: '#F4EEFF' }, // rubí
                // Scripts
                quickAction: { fondo: '#7D1433', tinta: '#F4EEFF' }, // rubí
                hotWords: { fondo: '#183B88', tinta: '#F4EEFF' }, // zafiro
                scriptsCreator: { fondo: '#42207F', tinta: '#F4EEFF' }, // amatista
            },
            sinfonia: { fondo: '#1D1838' },
            // Un filo claro muy tenue, para que las tarjetas no se recorten en seco contra la página
            cardOutline: 'rgba(244, 238, 255, 0.16)',
            // Los colores del logo del tema, aclarados para la noche: sobre el menú oscuro se leen todos sin contornos (con los
            // originales, el azul, el violeta y el marrón de la estrella casi no se veían). La estrella, en el oro de la paleta
            logoColors: ['#FF5263', '#FF9A3D', '#FFE45C', '#3DDC84', '#5C9DFF', '#B981FF', '#FFAFD2', '#7FE3F7', '#F5C45E'],
            logoOutlines: { all: false },
        },
        // Cuerda LED: un cuarto a oscuras donde la única luz es la cuerda arcoíris del borde (components/borders/rope-lights). Las
        // tarjetas son como vidrio negro que la refleja: un color de neón en la esquina de arriba que se apaga hasta casi negro. Solo
        // tonos fríos y magenta (los cálidos, tan oscuros, se vuelven marrón: esos los pone la cuerda) y un acento violeta eléctrico
        cuerda: {
            label: 'Cuerda LED',
            colors: {
                FONDO_PAGINA: '#06040C',      // casi negro con matiz violeta: la página, para que la cuerda destaque
                CELESTE_PRINCIPAL: '#F4EEFF', // lila casi blanco: píldoras, campos y texto sobre lo oscuro
                AZUL_PRINCIPAL: '#1A1338',    // violeta casi negro: menú, diálogos y texto sobre claro
                BORDE_TABLERO: '#C9C6D8',     // gris lila: el del tubo apagado de la cuerda (el borde lo dibuja ella)
                AZUL_SECUNDARIO: '#A985FF',   // violeta eléctrico: el único acento (pestaña activa, tiradores)
                ROJO: '#FF5C6C',              // rojo coral: alertas, desconectado, botón de pánico
                ROJO_SUAVE: '#FF8FA3',        // rosa coral: botones de detener / borrar
                AMARILLO: '#FFD166',          // oro claro: avisos
                VERDE: '#4ADE80',             // verde: conectado, interruptores activos
                TEXTO_SOBRE_ROJO: '#1A1338',  // sobre el coral se lee mejor la tinta oscura que el blanco
            },
            cards: {
                // Principal
                controlSeguridad: { fondo: '#571452', tinta: '#F4EEFF', gradient: ['#571452', '#110C22'] }, // magenta
                animations: { fondo: '#17398A', tinta: '#F4EEFF', gradient: ['#17398A', '#110C22'] }, // azul
                texto: { fondo: '#0A5062', tinta: '#F4EEFF', gradient: ['#0A5062', '#110C22'] }, // turquesa
                led: { fondo: '#3D1C86', tinta: '#F4EEFF', gradient: ['#3D1C86', '#110C22'] }, // violeta
                cameras: { fondo: '#3D1C86', tinta: '#F4EEFF', gradient: ['#3D1C86', '#110C22'] }, // violeta
                postureControl: { fondo: '#571452', tinta: '#F4EEFF', gradient: ['#571452', '#110C22'] }, // magenta
                // Servicios
                webService: { fondo: '#571452', tinta: '#F4EEFF', gradient: ['#571452', '#110C22'] }, // magenta
                audioService: { fondo: '#3D1C86', tinta: '#F4EEFF', gradient: ['#3D1C86', '#110C22'] }, // violeta
                breathingBody: { fondo: '#17398A', tinta: '#F4EEFF', gradient: ['#17398A', '#110C22'] }, // azul
                movement: { fondo: '#0A5062', tinta: '#F4EEFF', gradient: ['#0A5062', '#110C22'] }, // turquesa
                headMovement: { fondo: '#3D1C86', tinta: '#F4EEFF', gradient: ['#3D1C86', '#110C22'] }, // violeta
                pictureService: { fondo: '#17398A', tinta: '#F4EEFF', gradient: ['#17398A', '#110C22'] }, // azul
                autonomousLife: { fondo: '#0A5062', tinta: '#F4EEFF', gradient: ['#0A5062', '#110C22'] }, // turquesa
                tracker: { fondo: '#17398A', tinta: '#F4EEFF', gradient: ['#17398A', '#110C22'] }, // azul
                tabletVisibility: { fondo: '#571452', tinta: '#F4EEFF', gradient: ['#571452', '#110C22'] }, // magenta
                // Scripts
                quickAction: { fondo: '#571452', tinta: '#F4EEFF', gradient: ['#571452', '#110C22'] }, // magenta
                hotWords: { fondo: '#0A5062', tinta: '#F4EEFF', gradient: ['#0A5062', '#110C22'] }, // turquesa
                scriptsCreator: { fondo: '#3D1C86', tinta: '#F4EEFF', gradient: ['#3D1C86', '#110C22'] }, // violeta
            },
            sinfonia: { fondo: '#1A1338' },
            // El menú, del mismo vidrio que las tarjetas
            logoGradient: ['#2C1F63', '#110C22'],
            // Un filo violeta tenue, para que la parte oscura de cada tarjeta no se pierda en la página
            cardOutline: 'rgba(169, 133, 255, 0.3)',
            // Los colores del logo en versión neón (los mismos que Medianoche, con la estrella en lila): se leen sin contornos
            logoColors: ['#FF5263', '#FF9A3D', '#FFE45C', '#3DDC84', '#5C9DFF', '#B981FF', '#FFAFD2', '#7FE3F7', '#D9CCFF'],
            logoOutlines: { all: false },
            border: 'cuerda',
        },
    },
};

// Paletas que ofrece un tema (id + nombre), en orden; vacío si el tema no cambia los colores
export const themePaletteOptions = (theme: ThemeName) =>
    Object.entries(THEME_PALETTES[theme] ?? {}).map(([id, variant]) => ({ id, label: variant.label }));

// Id de la paleta por defecto de un tema (la primera); undefined si el tema no tiene paletas
export const defaultPaletteId = (theme: ThemeName): string | undefined => themePaletteOptions(theme)[0]?.id;

// Si `paletteId` es una paleta de ese tema
export const isPaletteOf = (theme: ThemeName, paletteId: string) => Boolean(THEME_PALETTES[theme]?.[paletteId]);

// Colores de una paleta de un tema (por defecto, la primera): los originales, encima los que la paleta define y,
// para las variantes que no define, las derivadas del color principal que haya cambiado
// Variante elegida de un tema: la indicada, o la primera si no existe
const resolveVariant = (theme: ThemeName, paletteId?: string): PaletteVariant | undefined => {
    const variants = THEME_PALETTES[theme];
    return variants?.[paletteId ?? ''] ?? variants?.[defaultPaletteId(theme) ?? ''];
};

// Color de una tarjeta de la cuadrícula en una paleta
export const themeCard = (theme: ThemeName, paletteId: string | undefined, card: CardId): CardSpec | undefined => resolveVariant(theme, paletteId)?.cards[card];

// Color de la tarjeta del menú lateral (donde va el logo) en una paleta
export const themeSinfonia = (theme: ThemeName, paletteId?: string): SinfoniaSpec | undefined => resolveVariant(theme, paletteId)?.sinfonia;

// Colores distintos de las tarjetas de una paleta, en orden (para dibujar sus muestras); de un degradado, el primero
export const themeCardFondos = (theme: ThemeName, paletteId?: string): string[] => {
    const cards = resolveVariant(theme, paletteId)?.cards;
    return cards ? [...new Set(Object.values(cards).map((card) => card.gradient?.[0] ?? card.fondo))] : [];
};

// Color del contorno de las tarjetas de una paleta (undefined si no tiene)
const themeCardOutline = (theme: ThemeName, paletteId?: string): string | undefined => resolveVariant(theme, paletteId)?.cardOutline;

// Colores de las letras del logo propios de una paleta (undefined si no los define: se usan los del tema)
export const themeLogoColors = (theme: ThemeName, paletteId?: string): LogoPalette | undefined => resolveVariant(theme, paletteId)?.logoColors;

// Contornos del logo propios de una paleta (undefined si no tiene)
export const themeLogoOutlines = (theme: ThemeName, paletteId?: string): Outlines | undefined => resolveVariant(theme, paletteId)?.logoOutlines;

// Estilo del fondo del menú lateral para una paleta: solo añade `backgroundImage` si la paleta tiene `logoGradient`. Se usa
// junto a `backgroundColor: themeSinfonia(...).fondo`, que queda debajo. `angle`: dirección del degradado (180 = de arriba abajo;
// 90 = de izquierda a derecha, para una barra baja y ancha).
export const themeLogoPlate = (theme: ThemeName, paletteId?: string, angle = 180): { backgroundImage?: string } => {
    const colors = resolveVariant(theme, paletteId)?.logoGradient;
    return colors?.length ? { backgroundImage: `linear-gradient(${angle}deg, ${colors.join(', ')})` } : {};
};

// Borde decorativo del tablero de una paleta (undefined si no tiene: línea lisa de BORDE_TABLERO)
export const themeBoardBorder = (theme: ThemeName, paletteId?: string): BoardBorderId | undefined => resolveVariant(theme, paletteId)?.border;

// Nieve de las tarjetas de una paleta (undefined si no tiene)
export const themeSnow = (theme: ThemeName, paletteId?: string): Partial<SnowOptions> | undefined => resolveVariant(theme, paletteId)?.snow;

export const themePalette = (theme: ThemeName, paletteId?: string): Palette => {
    const overrides = resolveVariant(theme, paletteId)?.colors ?? {};
    const palette: Palette = { ...BASE_PALETTE, ...overrides };
    (Object.keys(DERIVED) as ColorName[]).forEach((name) => {
        const spec = DERIVED[name]!;
        if (!overrides[name] && overrides[spec.from]) palette[name] = spec.derive(overrides[spec.from]!);
    });
    return palette;
};

// Aplica la paleta de un tema a toda la app (escribe las variables CSS en <html>)
export const applyTheme = (theme: ThemeName, paletteId?: string) => {
    const root = document.documentElement;
    const palette = themePalette(theme, paletteId);
    (Object.keys(CSS_VARS) as ColorName[]).forEach((name) => root.style.setProperty(CSS_VARS[name], palette[name]));
    root.dataset.theme = theme;
    root.dataset.palette = paletteId ?? defaultPaletteId(theme) ?? '';

    // Contorno de las tarjetas: index.css lo dibuja cuando existe `data-card-outline`
    const outline = themeCardOutline(theme, paletteId);
    if (outline) {
        root.style.setProperty('--c-card-outline', outline);
        root.dataset.cardOutline = '';
    } else {
        root.style.removeProperty('--c-card-outline');
        delete root.dataset.cardOutline;
    }
};

// Versión de un color con transparencia (`percent` = opacidad, 0-100). Sustituye a `${color}33`, que con variables CSS no funciona.
export const withAlpha = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;

// --- Aviso (solo en desarrollo) de letras del logo que casi no se ven sobre su fondo ---
const MIN_LOGO_CONTRAST = 3;
const LOGO_LETTERS = ['S', 'I', 'N', 'F', 'O', 'N', 'i', 'A', 'estrella'];

const isHex = (color: unknown): color is string => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);

const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrastRatio = (a: string, b: string) => {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
};

// Slots del logo, en el mismo orden que las letras de THEMES (S, I, N, F, O, N, i, A, estrella)
const LOGO_SLOTS = ['S', 'I', 'N1', 'F', 'O', 'N2', 'i', 'A', 'star'] as const;
// Color que usa SinfoniaLogo.tsx para un contorno que no define el suyo
const DEFAULT_LOGO_OUTLINE_COLOR = '#FFFFFF';

// Color del contorno de una letra del logo; undefined si no lo tiene. Mismo orden que SinfoniaLogo.tsx: la entrada de la
// letra y luego `all` de la paleta, y lo mismo del tema; un `false` (o un tamaño 0) quita el contorno de esa letra
const logoOutlineColor = (theme: ThemeName, paletteId: string | undefined, slot: (typeof LOGO_SLOTS)[number]): string | undefined => {
    const levels = [themeLogoOutlines(theme, paletteId), OUTLINES[theme]];
    for (const outlines of levels) {
        if (!outlines) continue;
        for (const entry of [outlines[slot], outlines.all]) {
            if (entry === false) return undefined;
            if (!entry) continue;
            return entry.size !== undefined && entry.size <= 0 ? undefined : entry.color ?? DEFAULT_LOGO_OUTLINE_COLOR;
        }
    }
    return undefined;
};

const warnLogoContrast = () => {
    (Object.keys(THEMES) as ThemeName[]).forEach((theme) => {
        const themeLetters: readonly (string | null | undefined)[] = THEMES[theme];
        const paletteIds: (string | undefined)[] = themePaletteOptions(theme).map((option) => option.id);
        (paletteIds.length ? paletteIds : [undefined]).forEach((paletteId) => {
            const background = themeSinfonia(theme, paletteId)?.fondo;
            if (!background || !isHex(background)) return;
            const letters = themeLogoColors(theme, paletteId) ?? themeLetters;
            letters.forEach((color, i) => {
                if (!isHex(color)) return;
                // Si la letra tiene contorno y este contrasta con el fondo, se lee aunque ella no contraste
                const outline = logoOutlineColor(theme, paletteId, LOGO_SLOTS[i]);
                if (outline && isHex(outline) && contrastRatio(outline, background) >= MIN_LOGO_CONTRAST) return;
                const ratio = contrastRatio(color, background);
                if (ratio < MIN_LOGO_CONTRAST) {
                    console.warn(
                        `[tema] Logo de "${theme}"${paletteId ? ` (paleta "${paletteId}")` : ''}: la letra ${LOGO_LETTERS[i]} (${color}) casi no se ve sobre el fondo del menú (${background}), contraste ${ratio.toFixed(1)}. Cambia sinfonia.fondo en la paleta.`,
                    );
                }
            });
        });
    });
};

// Valor de un color como hex: los hex tal cual, y los `color-mix(in srgb, #hex N%, white|black)` que genera DERIVED
const resolveHex = (color: string): string | null => {
    if (isHex(color)) return color;
    const m = /^color-mix\(in srgb, (#[0-9a-f]{6}) (\d+)%, (white|black)\)$/i.exec(color);
    if (!m) return null;
    const keep = Number(m[2]) / 100;
    const other = m[3] === 'white' ? 255 : 0;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(m[1].slice(i, i + 2), 16));
    return '#' + [r, g, b].map((v) => Math.round(v * keep + other * (1 - keep)).toString(16).padStart(2, '0')).join('');
};

const MIN_TONE_INK_CONTRAST = 4.5;
const MIN_TONE_CLASH_CONTRAST = 1.3;

// Avisa de tonos de tarjeta con la tinta difícil de leer, o casi iguales a un color que aparece sobre las tarjetas
// (acento, rojo, rojo suave de los botones de detener / borrar, verde de los interruptores)
const warnCardTones = () => {
    (Object.keys(THEMES) as ThemeName[]).forEach((theme) => {
        themePaletteOptions(theme).forEach(({ id }) => {
            const palette = themePalette(theme, id);
            const onCards: [ColorName, string | null][] = (['AZUL_SECUNDARIO', 'ROJO', 'ROJO_SUAVE', 'VERDE'] as ColorName[])
                .map((name) => [name, resolveHex(palette[name])]);
            const cards = Object.values(resolveVariant(theme, id)?.cards ?? {});
            // Cada color de un degradado se comprueba como si fuera una tarjeta más, con la tinta de la suya
            const stripes = cards.flatMap(({ gradient = [], tinta }) => gradient.map((fondo) => ({ fondo, tinta })));
            [...cards, ...stripes].forEach(({ fondo, tinta }) => {
                if (isHex(fondo) && isHex(tinta) && contrastRatio(tinta, fondo) < MIN_TONE_INK_CONTRAST) {
                    console.warn(`[tema] "${theme}" (paleta "${id}"): la tinta ${tinta} se lee mal sobre la tarjeta ${fondo} (contraste ${contrastRatio(tinta, fondo).toFixed(1)}).`);
                }
                onCards.forEach(([name, hex]) => {
                    if (isHex(fondo) && hex && contrastRatio(hex, fondo) < MIN_TONE_CLASH_CONTRAST) {
                        console.warn(`[tema] "${theme}" (paleta "${id}"): la tarjeta ${fondo} se confunde con ${name} (${hex}), contraste ${contrastRatio(hex, fondo).toFixed(2)}.`);
                    }
                });
            });
        });
    });
};

const MIN_BORDER_CONTRAST = 3;

// Avisa de paletas cuyo borde del tablero casi no se ve sobre el fondo de la página
const warnPageBorder = () => {
    (Object.keys(THEMES) as ThemeName[]).forEach((theme) => {
        const ids: (string | undefined)[] = themePaletteOptions(theme).map((option) => option.id);
        (ids.length ? ids : [undefined]).forEach((paletteId) => {
            const { FONDO_PAGINA, BORDE_TABLERO } = themePalette(theme, paletteId);
            if (isHex(FONDO_PAGINA) && isHex(BORDE_TABLERO) && contrastRatio(BORDE_TABLERO, FONDO_PAGINA) < MIN_BORDER_CONTRAST) {
                console.warn(`[tema] "${theme}"${paletteId ? ` (paleta "${paletteId}")` : ''}: el borde del tablero (${BORDE_TABLERO}) casi no se ve sobre la página (${FONDO_PAGINA}), contraste ${contrastRatio(BORDE_TABLERO, FONDO_PAGINA).toFixed(1)}.`);
            }
        });
    });
};

if (import.meta.env.DEV) {
    warnLogoContrast();
    warnCardTones();
    warnPageBorder();
}

export const TYPOGRAPHY = {
    FONT_FAMILY_PRINCIPAL: "'Nunito', sans-serif",
    // Pesos de fuente disponibles
    FONT_WEIGHT_EXTRA_LIGHT: 200,
    FONT_WEIGHT_LIGHT: 300,
    FONT_WEIGHT_REGULAR: 400,
    FONT_WEIGHT_MEDIUM: 500,
    FONT_WEIGHT_SEMI_BOLD: 600,
    FONT_WEIGHT_BOLD: 700,
    FONT_WEIGHT_EXTRA_BOLD: 800,
    FONT_WEIGHT_BLACK: 900,
};
