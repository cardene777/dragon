import { gridValidation } from "../blocks/comparison/validate";
import { readerPairedRows } from "../blocks/comparison/draw";
import { readerParts } from "../look/design";
import { layout } from "./compare/layout";
import { drawnLayout, pictureTimes, type PartLayout } from "../blocks/box/picture";
import { renderScenes } from "../blocks/scene/draw";
import { mountScenes } from "../scene-player";
import type { KindParts } from "./kind-parts";

export const parts: KindParts<PartLayout> = {
  layout: (diagram) => (readerParts() ? readerPairedRows(diagram) : layout(diagram)),
  validate: gridValidation(true),
  times: pictureTimes,
  draw: drawnLayout,
  scenes: {
    render: (model, options, lang) => renderScenes(model, options, lang, true),
    mount: mountScenes,
  },
};

declare module "./registry" {
  interface LaterKinds {
    compare: typeof import("./compare");
  }
}
