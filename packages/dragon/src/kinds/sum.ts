import { layout } from "./sum/layout";
import { readerSum } from "../layout/sum/reader-layout";
import { readerParts } from "../look/design";
import { drawnLayout, pictureTimes, type PartLayout } from "../blocks/box/picture";
import { renderScenes } from "../blocks/scene/draw";
import { mountScenes } from "../scene-player";
import type { KindParts } from "./kind-parts";
export const parts: KindParts<PartLayout> = {
  layout: (diagram) => (readerParts() ? readerSum(diagram) : layout(diagram)),
  times: pictureTimes,
  draw: drawnLayout,
  scenes: { render: (m, o, l) => renderScenes(m, o, l, true), mount: mountScenes },
};
declare module "./registry" {
  interface LaterKinds {
    sum: typeof import("./sum");
  }
}
