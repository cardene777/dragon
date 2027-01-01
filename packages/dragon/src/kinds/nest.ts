import { nestingErrors } from "../blocks/box/relations";
import { layout } from "./nest/layout";
import { readerNest } from "../layout/nest/reader-layout";
import { readerParts } from "../look/design";
import { drawnLayout, pictureTimes, type PartLayout } from "../blocks/box/picture";
import { renderScenes } from "../blocks/scene/draw";
import { mountScenes } from "../scene-player";
import type { KindParts } from "./kind-parts";

export const parts: KindParts<PartLayout> = {
  layout: (diagram) => (readerParts() ? readerNest(diagram) : layout(diagram)),
  validate: nestingErrors,
  times: pictureTimes,
  draw: drawnLayout,
  scenes: {
    render: (model, options, lang) => renderScenes(model, options, lang, true),
    mount: mountScenes,
  },
};

declare module "./registry" {
  interface LaterKinds {
    nest: typeof import("./nest");
  }
}
