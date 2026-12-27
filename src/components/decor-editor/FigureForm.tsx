import type { Control, Edge, FigureDef, FigureSpec, Mode } from '../decorator/decor-types';
import { useUid } from '../decorator/decor-utils';
import { CHIP, CHIP_OFF, ChoiceRow, ColorRow, ColorsRow, SeedRow, SliderRow, SwitchRow } from './controls';
import { es } from './labels';

type Options = NonNullable<FigureSpec['options']>;

// Una figura dibujada en miniatura, con las opciones dadas encima de las suyas por defecto. De las que recorren un borde (guirnaldas,
// carámbanos), que son muy anchas y bajas, se ve solo un tramo: enteras no se distinguiría nada
export const FigureThumb = ({ def, options, size = 48 }: { def: FigureDef; options?: Options; size?: number }) => {
    const uid = useUid();
    const all = { ...def.defaults, ...options };
    const aspect = def.aspect(all);
    const width = def.spans ? size * 2.6 : aspect > 1 ? size / aspect : size;
    return (
        <span aria-hidden="true" className="pointer-events-none flex shrink-0 items-center justify-center overflow-hidden" style={{ width: size, height: size }}>
            <span className="block shrink-0" style={{ width, height: width * aspect }}>
                <def.Component options={all} width={width} height={width * aspect} card={{ w: size, h: size }} uid={uid} />
            </span>
        </span>
    );
};

const EDGES: [Edge, string][] = [['none', 'Libre'], ['top', 'Arriba'], ['right', 'Derecha'], ['bottom', 'Abajo'], ['left', 'Izquierda']];
const MODES: [Mode, string][] = [['hang', 'Cuelga'], ['sit', 'Se apoya'], ['over', 'Encima']];
const LAYERS: ['front' | 'behind', string][] = [['front', 'Delante'], ['behind', 'Detrás']];

// Título de cada grupo de opciones, en el orden en que aparecen
const groupsOf = (controls: Control[], options: Options) => {
    const groups = new Map<string, Control[]>();
    controls.filter((control) => control.when?.(options) ?? true).forEach((control) => {
        const group = control.group ?? 'Look';
        groups.set(group, [...(groups.get(group) ?? []), control]);
    });
    return [...groups];
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section className="flex flex-col gap-1.5 border-0 border-t border-solid border-[var(--celeste)]/20 pt-2.5">
        <h3 className="m-0 text-[11px] font-extrabold uppercase tracking-wide text-[var(--celeste)]/65">{title}</h3>
        {children}
    </section>
);

type FigureFormProps = {
    spec: FigureSpec;
    def: FigureDef;
    // `key`: qué cambió, para que mover un control cuente como un solo paso al deshacer
    onChange: (patch: Partial<FigureSpec>, key?: string) => void;
};

// Todo lo que se puede ajustar de una figura: estilos listos, colocación y las opciones propias que declara (`controls`)
const FigureForm = ({ spec, def, onChange }: FigureFormProps) => {
    const options: Options = { ...def.defaults, ...spec.options };
    const setOption = (key: string, value: unknown) => onChange({ options: { ...spec.options, [key]: value } }, `options.${key}`);

    const edge = spec.edge ?? def.defaultEdge ?? 'none';
    const defaultX = edge === 'left' ? 0 : edge === 'right' ? 1 : 0.5;
    const defaultY = edge === 'top' ? 0 : edge === 'bottom' ? 1 : 0.5;
    const percent = (value: number) => Math.round(value * 1000) / 10;
    const fullEdge = spec.size === 'edge';

    const field = (control: Control) => {
        const { key } = control;
        const label = es(control.label ?? (control.kind === 'seed' ? 'Shuffle' : key));
        const value = options[key];
        switch (control.kind) {
            case 'slider': return <SliderRow key={key} label={label} value={value} min={control.min} max={control.max} step={control.step} unit={control.unit} onChange={(v) => setOption(key, v)} />;
            case 'color': return <ColorRow key={key} label={label} value={value} onChange={(v) => setOption(key, v)} />;
            case 'colors': return <ColorsRow key={key} label={label} value={value} min={control.min} max={control.max} onChange={(v) => setOption(key, v)} />;
            case 'choice': return <ChoiceRow key={key} label={label} value={value} options={control.options.map(([id, text]) => [id, es(text)] as const)} onChange={(v) => setOption(key, v)} />;
            case 'switch': return <SwitchRow key={key} label={label} value={value} onChange={(v) => setOption(key, v)} />;
            case 'seed': return <SeedRow key={key} label={label} value={value} onChange={(v) => setOption(key, v)} />;
        }
    };

    return (
        <div className="flex flex-col gap-3">
            {def.presets && (
                <Section title="Estilos listos">
                    <div className="flex flex-wrap gap-1.5">
                        {def.presets.map((preset) => (
                            <button
                                key={preset.name} type="button" title={es(preset.name)} aria-label={`Estilo ${es(preset.name)}`}
                                onClick={() => onChange({ options: { ...preset.options } }, `preset.${preset.name}`)}
                                className="flex h-14 w-14 cursor-pointer items-center justify-center overflow-hidden rounded-[10px] border-2 border-solid border-[var(--celeste)]/25 bg-[var(--celeste)]/10 p-0 hover:border-[var(--lila)]"
                            >
                                <FigureThumb def={def} options={preset.options} size={42} />
                            </button>
                        ))}
                    </div>
                </Section>
            )}

            <Section title="Colocación">
                <SliderRow label="Horizontal" value={percent(spec.x ?? defaultX)} min={-10} max={110} step={0.5} unit="%" onChange={(v) => onChange({ x: v / 100 })} />
                <SliderRow label="Vertical" value={percent(spec.y ?? defaultY)} min={-10} max={110} step={0.5} unit="%" onChange={(v) => onChange({ y: v / 100 })} />
                {def.spans && <SwitchRow label="Todo el borde" value={fullEdge} onChange={(on) => onChange({ size: on ? 'edge' : 200 })} />}
                {!fullEdge && <SliderRow label="Tamaño" value={typeof spec.size === 'number' ? spec.size : def.defaultSize} min={12} max={def.spans ? 600 : 240} step={1} unit="px" onChange={(v) => onChange({ size: Math.max(4, v) })} />}
                <SliderRow label="Rotación" value={spec.rotate ?? 0} min={-180} max={180} step={1} unit="°" onChange={(v) => onChange({ rotate: v })} />
                <SliderRow label="Opacidad" value={Math.round((spec.opacity ?? 1) * 100)} min={0} max={100} step={5} unit="%" onChange={(v) => onChange({ opacity: Math.min(100, Math.max(0, v)) / 100 })} />
                <SwitchRow label="Reflejar" value={!!spec.flip} onChange={(on) => onChange({ flip: on })} />
                <ChoiceRow label="Borde al que va" value={edge} options={EDGES} onChange={(v) => onChange({ edge: v })} />
                <ChoiceRow label="Cómo se sujeta" value={spec.mode ?? def.defaultMode} options={MODES} onChange={(v) => onChange({ mode: v })} />
                <ChoiceRow label="Capa" value={spec.layer ?? 'front'} options={LAYERS} onChange={(v) => onChange({ layer: v })} />
            </Section>

            {groupsOf(def.controls, options).map(([group, controls]) => (
                <Section key={group} title={es(group)}>{controls.map(field)}</Section>
            ))}

            <button type="button" onClick={() => onChange({ options: {} }, 'reset')} className={`${CHIP} ${CHIP_OFF} self-start`}>Restablecer opciones</button>
        </div>
    );
};

export default FigureForm;
