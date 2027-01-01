import { KIND_FOLDERS } from "../kinds/index";
import type { Kind } from "../kinds/kind";
import type { DiagramModel } from "../schema";
import { userBoxOf } from "../user-blocks";
import { currentDesign } from "./design";
import { COLOR_ORDER, type ColorKey } from "./values";

const HAND_DISTINCT_COLORS = COLOR_ORDER.filter((color) => color !== "rose");
export const mainItemColor = (): ColorKey | undefined =>
  currentDesign().surface ? "green" : undefined;
export const distinctColors = (): readonly ColorKey[] =>
  currentDesign().surface ? HAND_DISTINCT_COLORS : COLOR_ORDER;

// The handwritten palette keeps its established slots for automatic colors.
export function paintColorOf<T extends ColorKey | undefined>(authored: T): T | "blue" | "green" {
  if (!currentDesign().surface) return authored;
  return authored === "blue" ? "green" : authored === "green" ? "blue" : authored;
}

export function authoredBoxColor(box: { id?: string; color?: ColorKey }): ColorKey | undefined {
  return box.color ?? (currentDesign().surface && box.id ? userBoxOf(box.id)?.color : undefined);
}

export const paintBoxColor = (box?: Parameters<typeof authoredBoxColor>[0]): ColorKey | undefined =>
  box && paintColorOf(authoredBoxColor(box));

/** The input's optional color stays separate from the layout's display color. */
export function partColor(
  diagram: Pick<DiagramModel, "kind">,
  authored: ColorKey | undefined,
  index: number,
  part?: string,
  classic: readonly ColorKey[] = COLOR_ORDER,
): ColorKey {
  if (authored !== undefined) return paintColorOf(authored);
  if (!currentDesign().surface) return classic[index % classic.length] ?? "slate";
  const kind: Kind = KIND_FOLDERS[diagram.kind];
  if (!part || !kind.distinguishColors?.includes(part)) return "slate";
  const distinct = distinctColors();
  return distinct[index % distinct.length] ?? "slate";
}
