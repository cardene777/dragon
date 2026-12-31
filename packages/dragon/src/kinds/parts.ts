import { validateAnnotation } from "../blocks/annotation/validate";
import { readerParts } from "../look/design";
import { layout } from "./parts/layout";
import { readerPieces } from "../blocks/annotation/draw";
import { drawnLayout, pictureTimes, type PartLayout } from "../blocks/box/picture";
import { renderScenes } from "../blocks/scene/draw";
import { mountScenes } from "../scene-player";
import type { KindParts } from "./kind-parts";
export const parts: KindParts<PartLayout> = {
  layout: (diagram) => (readerParts() ? readerPieces(diagram) : layout(diagram)),
  validate: validateAnnotation,
  times: pictureTimes,
  draw: drawnLayout,
  scenes: { render: (m, o, l) => renderScenes(m, o, l, true), mount: mountScenes },
};
declare module "./registry" {
  interface LaterKinds {
    parts: typeof import("./parts");
  }
}
