import { useId, type ReactNode } from 'react';
import { Dices, Plus, X } from 'lucide-react';
import { parse, toHex } from '../decorator/decor-utils';

// Piezas del panel del editor. Usan los colores de la paleta: `--celeste` (tinta), `--azul` (fondo) y `--lila` (acento)

export const CHIP = 'cursor-pointer whitespace-nowrap rounded-full border-2 border-solid px-2.5 py-0.5 text-[11px] font-bold font-[Nunito] transition-colors';
export const CHIP_ON = 'border-[var(--lila)] bg-[var(--lila)]/25 text-[var(--celeste)]';
export const CHIP_OFF = 'border-[var(--celeste)]/30 bg-transparent text-[var(--celeste)]/80 hover:border-[var(--celeste)]';

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="flex min-h-7 items-center gap-2">
        <span className="w-[108px] shrink-0 text-xs font-semibold leading-tight text-[var(--celeste)]/85">{label}</span>
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-1.5">{children}</div>
    </div>
);

type SliderRowProps = { label: string; value: number; min: number; max: number; step: number; unit?: string; onChange: (value: number) => void };

// Barra para tantear y casilla para escribir el valor exacto (que puede pasarse de los topes de la barra)
export const SliderRow = ({ label, value, min, max, step, unit = '', onChange }: SliderRowProps) => {
    const id = useId();
    return (
        <Row label={label}>
            <input
                type="range" aria-label={label} min={min} max={max} step={step} value={value}
                onChange={(e) => onChange(Number(e.target.value))}
                className="h-5 min-w-0 flex-1 cursor-pointer accent-[var(--lila)]"
            />
            <span className="flex w-[62px] items-center gap-0.5 rounded-md bg-[var(--celeste)]/12 px-1.5">
                <input
                    id={id} type="number" aria-label={`${label}, valor`} step={step} value={value}
                    onChange={(e) => { if (e.target.value !== '' && Number.isFinite(Number(e.target.value))) onChange(Number(e.target.value)); }}
                    className="h-6 w-full min-w-0 border-none bg-transparent p-0 text-right text-xs font-bold tabular-nums text-[var(--celeste)] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:hidden"
                />
                {unit && <label htmlFor={id} className="text-[10px] text-[var(--celeste)]/70">{unit}</label>}
            </span>
        </Row>
    );
};

export const ChoiceRow = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }) => (
    <Row label={label}>
        {options.map(([id, text]) => (
            <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`${CHIP} ${value === id ? CHIP_ON : CHIP_OFF}`}>{text}</button>
        ))}
    </Row>
);

export const SwitchRow = ({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) => (
    <Row label={label}>
        <button
            type="button" role="switch" aria-checked={value} aria-label={label} onClick={() => onChange(!value)}
            className={`relative h-5 w-9 cursor-pointer rounded-full border-none p-0 transition-colors ${value ? 'bg-[var(--lila)]' : 'bg-[var(--celeste)]/25'}`}
        >
            <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-[left] ${value ? 'left-[18px]' : 'left-0.5'}`} />
        </button>
    </Row>
);

// El selector del navegador solo entiende #rrggbb
const Swatch = ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) => (
    <input
        type="color" aria-label={label} title={value} value={toHex(parse(value))} onChange={(e) => onChange(e.target.value)}
        className="h-6 w-8 cursor-pointer rounded-md border border-solid border-[var(--celeste)]/50 bg-transparent p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-[5px] [&::-webkit-color-swatch]:border-none"
    />
);

export const ColorRow = ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) => (
    <Row label={label}><Swatch label={label} value={value} onChange={onChange} /></Row>
);

export const ColorsRow = ({ label, value, min = 1, max = 8, onChange }: { label: string; value: string[]; min?: number; max?: number; onChange: (value: string[]) => void }) => (
    <Row label={label}>
        {value.map((color, i) => (
            <span key={i} className="relative">
                <Swatch label={`${label} ${i + 1}`} value={color} onChange={(next) => onChange(value.with(i, next))} />
                {value.length > min && (
                    <button
                        type="button" aria-label={`Quitar color ${i + 1}`} onClick={() => onChange(value.toSpliced(i, 1))}
                        className="absolute -right-1.5 -top-1.5 flex h-3.5 w-3.5 cursor-pointer items-center justify-center rounded-full border-none bg-[var(--celeste)] p-0 text-[var(--azul)]"
                    >
                        <X size={10} strokeWidth={3.5} />
                    </button>
                )}
            </span>
        ))}
        {value.length < max && (
            <button type="button" aria-label="Agregar color" onClick={() => onChange([...value, value.at(-1) ?? '#ffffff'])} className={`${CHIP} ${CHIP_OFF} px-1`}><Plus size={13} /></button>
        )}
    </Row>
);

export const SeedRow = ({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) => (
    <Row label={label}>
        <button type="button" onClick={() => onChange((value % 999) + 1)} className={`${CHIP} ${CHIP_OFF} inline-flex items-center gap-1`}><Dices size={13} /> Otra variante</button>
    </Row>
);
