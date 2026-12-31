import { DETAIL_MENU } from "../../look/detail-menu";
import type { MenuPlace } from "./block";

export function menuPlace(placement: MenuPlace, viewport: number): Exclude<MenuPlace, "auto"> {
  if (placement !== "auto") return placement;
  const needed = DETAIL_MENU.figure + DETAIL_MENU.width + DETAIL_MENU.sideGap + DETAIL_MENU.margin * 2;
  return viewport >= needed ? "right" : "below";
}

export type PanelSide = "left" | "right";

type Bounds = Pick<DOMRectReadOnly, "left" | "right" | "top" | "bottom">;

function intersection(a: Bounds, b: Bounds): Bounds {
  return {
    left: Math.max(a.left, b.left),
    right: Math.min(a.right, b.right),
    top: Math.max(a.top, b.top),
    bottom: Math.min(a.bottom, b.bottom),
  };
}

const area = (r: Bounds) => Math.max(0, r.right - r.left) * Math.max(0, r.bottom - r.top);

function hidden(rects: readonly Bounds[], view: Bounds, menu: Bounds, shift: number) {
  return rects.reduce((sum, rect) => {
    const moved = {
      left: rect.left + shift,
      right: rect.right + shift,
      top: rect.top,
      bottom: rect.bottom,
    };
    const visible = intersection(moved, view);
    return sum + area(moved) - area(visible) + area(intersection(visible, menu));
  }, 0);
}

/** Choose the nearest position that exposes the selected boxes and link control. */
export function detailPosition(
  view: Bounds,
  menus: Record<PanelSide, Bounds>,
  anchor: Bounds,
  boxes: readonly Bounds[],
  kind: "box" | "edge" | "group",
  gap: number,
  allowShift = true,
): { side: PanelSide; shift: number } {
  const preferred = anchor.left + anchor.right >= view.left + view.right ? "left" : "right";
  if (kind === "box" && boxes.length === 0) boxes = [anchor];
  const targets = [anchor, ...boxes];
  const other = preferred === "left" ? "right" : "left";
  const options = ([preferred, other] as const).map((side) => {
    const menu = menus[side];
    const before = side === "left" ? menu.right : menu.left;
    const shifts = [0];
    if (allowShift && kind !== "group") {
      for (const rect of targets) {
        shifts.push(view.left - rect.left, view.right - rect.right);
        if (rect.bottom <= menu.top || rect.top >= menu.bottom) continue;
        const stop = side === "left" ? rect.left : rect.right;
        shifts.push(before - stop, before - stop + (side === "left" ? gap : -gap));
      }
    }
    const minimal = shifts
      .map((shift) => ({
        side,
        shift,
        lostBoxes: hidden(boxes, view, menu, shift),
        lostTarget: hidden(targets, view, menu, shift),
      }))
      .sort(
        (a, b) =>
          a.lostBoxes - b.lostBoxes ||
          a.lostTarget - b.lostTarget ||
          Math.abs(a.shift) - Math.abs(b.shift),
      )[0]!;
    return { ...minimal, initial: hidden(targets, view, menu, 0) };
  });
  const best =
    kind === "group"
      ? options.sort((a, b) => a.lostTarget - b.lostTarget)[0]!
      : kind === "edge"
        ? options.sort(
            (a, b) =>
              a.lostBoxes - b.lostBoxes || a.lostTarget - b.lostTarget || a.initial - b.initial,
          )[0]!
        : options[0]!.lostBoxes <= options[1]!.lostBoxes
          ? options[0]!
          : options[1]!;
  return { side: best.side, shift: best.shift };
}
