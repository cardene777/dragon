import { validateCalendar } from "../blocks/scale/calendar-validation";
import { layout } from "./plan/layout";
import { drawnLayout, pictureTimes, type PartLayout } from "../blocks/box/picture";
import { renderScenes } from "../blocks/scene/draw";
import { mountScenes } from "../scene-player";
import type { KindParts } from "./kind-parts";
export const parts: KindParts<PartLayout> = {
  layout,
  validate: validateCalendar,
  times: pictureTimes,
  draw: drawnLayout,
  scenes: { render: (m, o, l) => renderScenes(m, o, l, true), mount: mountScenes },
};
declare module "./registry" {
  interface LaterKinds {
    plan: typeof import("./plan");
  }
}
