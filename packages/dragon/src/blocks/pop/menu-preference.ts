import { DETAIL_MENU } from "../../look/detail-menu";
import type { MenuPlace } from "./block";
import { menuPlace } from "./detail-position";

export const DETAIL_PLACES = ["right", "inside", "below"] as const;
type Place = (typeof DETAIL_PLACES)[number];
export const MENU_PREFERENCE_EVENT = "dragon-menu-place";
const remembered = new WeakMap<Window, Place>();

export function isDetailPlace(value: unknown): value is Place {
  return DETAIL_PLACES.some((place) => place === value);
}

/** `clipped` は、図を囲む枠がはみ出した物を切る時に立てる。図の外には置けない */
export function availableDetailPlaces(width: number, clipped = false): readonly Place[] {
  return DETAIL_PLACES.filter(
    (place) => width >= DETAIL_MENU.placeMinimum[place] && !(clipped && place === "right"),
  );
}

export function detailMenuPreference(win: Window, initial: MenuPlace, clipped = false): Place {
  let preferred = remembered.get(win);
  if (preferred === undefined) {
    try {
      const saved = win.localStorage.getItem(MENU_PREFERENCE_EVENT);
      if (isDetailPlace(saved)) preferred = saved;
    } catch {
      // Sandboxed embeds still share the in-memory preference for this page.
    }
  }
  const available = availableDetailPlaces(win.innerWidth, clipped);
  if (preferred && available.includes(preferred)) return preferred;
  const fallback = menuPlace(initial, win.innerWidth);
  if (available.includes(fallback)) return fallback;
  return clipped ? "below" : menuPlace("auto", win.innerWidth);
}

export function chooseDetailPlace(win: Window, place: Place): void {
  remembered.set(win, place);
  try {
    win.localStorage.setItem(MENU_PREFERENCE_EVENT, place);
  } catch {
    // The in-memory preference is sufficient for this page.
  }
  win.dispatchEvent(new Event(MENU_PREFERENCE_EVENT));
}
