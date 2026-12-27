import type { DecorEditor } from '../components/decorator/Decorated';
import type { FigureSpec } from '../components/decorator/decor-types';
import type { DecorId } from '../theme/decorations';
import { select, updateFigure, useDecorState } from '../theme/decorStore';
import { useTheme } from '../theme/useTheme';
import { useIsDesk } from './useIsDesk';

const NO_FIGURES: FigureSpec[] = [];

// Figuras de una tarjeta (o del menú) en la paleta y el tamaño de pantalla actuales, listas para <Decorated>. Mientras se edita la
// decoración son las del borrador, con `editor` (arrastrar, girar y cambiar de tamaño sobre la propia tarjeta) y con un contorno
// que marca lo que se puede decorar; al pulsar la tarjeta se selecciona.
export const useDecor = (card: DecorId): { figures: FigureSpec[]; editor?: DecorEditor; editing: boolean; outline: string } => {
    const { palette } = useTheme();
    const { saved, edit } = useDecorState();
    const target = useIsDesk() ? 'desk' : 'mobile';

    if (!edit || edit.palette !== palette) {
        return { figures: saved[palette ?? '']?.[card]?.[target] ?? NO_FIGURES, editing: false, outline: '' };
    }
    const selected = edit.card === card;
    return {
        figures: edit.draft[card]?.[target] ?? NO_FIGURES,
        editing: true,
        outline: `cursor-pointer rounded-[25px] outline-offset-4 ${selected ? 'outline-3 outline-solid outline-[#6ea8ff]' : 'outline-2 outline-dashed outline-[#6ea8ff]/60 hover:outline-[#6ea8ff]'}`,
        editor: {
            selectedId: selected ? edit.figure : null,
            onSelect: (id) => select(card, id),
            onChange: (id, patch) => updateFigure(card, target, id, patch),
        },
    };
};
