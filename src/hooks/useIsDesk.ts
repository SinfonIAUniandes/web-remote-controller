import { useMediaQuery } from './useMediaQuery';

// Si la pantalla es de escritorio: desde el breakpoint `desk` de Tailwind (85rem = 1360px, ver index.css), donde el diseño pasa
// a ser de alto fijo. Por debajo (móvil y tablet) las tarjetas van apiladas. Sirve para lo que no se puede decidir solo con
// clases de CSS, como elegir las figuras de una tarjeta o las opciones de un borde.
export const useIsDesk = () => useMediaQuery('(min-width: 85rem)');
