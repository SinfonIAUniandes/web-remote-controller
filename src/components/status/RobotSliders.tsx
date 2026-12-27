import { SportShoe, TriangleAlert, Volume1, Volume2, VolumeX } from "lucide-react";
import { useRos } from "../../contexts/RosContext";
import { MAX_VOLUME, SAFE_VOLUME } from "../../utils/volume";
import SliderPill from "./SliderPill";

type RobotSlidersProps = {
    className?: string;
    // Cartel de aviso bajo la píldora del volumen cuando pasa de 100
    showHint?: boolean;
    // Barra lateral de escritorio: las píldoras llenan el ancho y el volumen va el último, para que su cartel no tape la velocidad
    stacked?: boolean;
    // Se ven pero no responden (mientras se edita la decoración)
    inert?: boolean;
};

// Volumen y velocidad de la base del robot. Ambos valores viven en RosContext, así que
// pueden mostrarse en varios sitios a la vez (barra lateral o borde del tablero en escritorio, menú en móvil).
const RobotSliders = ({ className = "", showHint = false, stacked = false, inert = false }: RobotSlidersProps) => {
    const { volume, setVolume, baseSpeed, setBaseSpeed } = useRos();

    const VolumeIcon = volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;

    const volumePill = (
        <SliderPill
            icon={VolumeIcon}
            dangerIcon={TriangleAlert}
            label="Volumen"
            value={volume}
            onChange={setVolume}
            max={MAX_VOLUME}
            dangerAbove={SAFE_VOLUME}
            // En la barra lateral solo cabe una línea (y el porcentaje ya se ve en la píldora)
            dangerHint={stacked ? "Puede sonar muy fuerte" : `Más de ${SAFE_VOLUME}% puede sonar muy fuerte`}
            showHint={showHint}
            fill={stacked}
        />
    );
    const speedPill = (
        <SliderPill
            icon={SportShoe}
            label="Velocidad"
            value={Math.round(baseSpeed * 100)}
            onChange={(percent) => setBaseSpeed(percent / 100)}
            fill={stacked}
        />
    );

    return (
        <div className={className} inert={inert}>
            {stacked ? <>{speedPill}{volumePill}</> : <>{volumePill}{speedPill}</>}
        </div>
    );
};

export default RobotSliders;
