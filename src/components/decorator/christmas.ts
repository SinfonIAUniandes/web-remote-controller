import { registerFigure } from "./decor-types";
import { ChristmasBallDef } from "./ChristmasBall";
import { ChristmasStarDef } from "./ChristmasStar";
import { ChristmasTreeDef } from "./ChristmasTree";
import { ChristmasBowDef } from "./ChristmasBow";
import { ChristmasHollyDef } from "./ChristmasHolly";
import { ChristmasCandyCaneDef } from "./ChristmasCandyCane";
import { ChristmasIciclesDef } from "./ChristmasIcicles";
import { ChristmasGarlandDef } from "./ChristmasGarland";

/** Every Christmas figure, in the order the workbench lists them. */
export const CHRISTMAS_FIGURES = [
  ChristmasBallDef,
  ChristmasStarDef,
  ChristmasTreeDef,
  ChristmasBowDef,
  ChristmasHollyDef,
  ChristmasCandyCaneDef,
  ChristmasIciclesDef,
  ChristmasGarlandDef,
];

/** Importing this file registers them, so `figure: "ball"` works in <Decorated>. */
CHRISTMAS_FIGURES.forEach((d) => registerFigure(d));

export {
  ChristmasBallDef,
  ChristmasStarDef,
  ChristmasTreeDef,
  ChristmasBowDef,
  ChristmasHollyDef,
  ChristmasCandyCaneDef,
  ChristmasIciclesDef,
  ChristmasGarlandDef,
};
