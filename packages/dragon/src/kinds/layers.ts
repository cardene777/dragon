import { layout } from "./layers/layout";
import { drawnLayout, pictureTimes, type PartLayout } from "../blocks/box/picture";
import { renderScenes } from "../blocks/scene/draw";
import { mountScenes } from "../scene-player";
import type { KindParts } from "./kind-parts";

export const parts: KindParts<PartLayout> = {
  layout,
  times: pictureTimes,
  draw: drawnLayout,
  scenes: {
    render: (model, options, lang) => renderScenes(model, options, lang, true),
    mount: mountScenes,
  },
};

declare module "./registry" {
  interface LaterKinds {
    layers: typeof import("./layers");
  }
}
