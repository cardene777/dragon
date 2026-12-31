import { validateDensity } from "../blocks/density/validate";
import { layout } from "./heat/layout";
import { readerHeat } from "../blocks/density/draw";
import { readerParts } from "../look/design";
import { drawnLayout, pictureTimes, type PartLayout } from "../blocks/box/picture";
import { PICTURE } from "../look/picture";
import { renderScenes } from "../blocks/scene/draw";
import { mountScenes } from "../scene-player";
import type { KindParts } from "./kind-parts";
export const parts: KindParts<PartLayout> = {
  layout: (diagram, lang) => (readerParts() ? readerHeat(diagram, lang) : layout(diagram)),
  validate: validateDensity,
  times: (diagram, timeline) =>
    pictureTimes(diagram, timeline, {
      beats: (diagram.density?.filter((axis) => axis.side === "row").length ?? 0) + 1,
      lead: PICTURE.density.lead,
      beat: PICTURE.density.beat,
    }),
  draw: drawnLayout,
  scenes: { render: (m, o, l) => renderScenes(m, o, l, true), mount: mountScenes },
};
declare module "./registry" {
  interface LaterKinds {
    heat: typeof import("./heat");
  }
}
