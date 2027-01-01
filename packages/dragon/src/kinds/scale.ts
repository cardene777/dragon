import { validateScale } from "../blocks/value-scale/validate";
import { layout } from "./scale/layout";
import { readerScale } from "../blocks/value-scale/draw";
import { readerParts } from "../look/design";
import { drawnLayout, pictureTimes, type PartLayout } from "../blocks/box/picture";
import { renderScenes } from "../blocks/scene/draw";
import { mountScenes } from "../scene-player";
import type { KindParts } from "./kind-parts";
export const parts: KindParts<PartLayout> = {
  layout: (diagram) => (readerParts() ? readerScale(diagram) : layout(diagram)),
  validate: validateScale,
  times: pictureTimes,
  draw: drawnLayout,
  scenes: { render: (m, o, l) => renderScenes(m, o, l, true), mount: mountScenes },
};
declare module "./registry" {
  interface LaterKinds {
    scale: typeof import("./scale");
  }
}
