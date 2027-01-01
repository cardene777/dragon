import type { applyScenePlacement } from "./placement-scene";

let placement: typeof applyScenePlacement | undefined;

export function registerScenePlacement(apply: typeof applyScenePlacement): void {
  placement = apply;
}

export const scenePlacementLoaded = (): boolean => placement !== undefined;

export const placeScene: typeof applyScenePlacement = (...args) => {
  if (!placement) throw new Error("Load placement support with loadFor before drawing");
  return placement(...args);
};
