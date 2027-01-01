import { HOUSE_ICONS } from "./house-icons";
import { LUCIDE_NAMES } from "./lucide-names";

export const ICON_NAMES: readonly string[] = [
  ...new Set([...LUCIDE_NAMES, ...Object.keys(HOUSE_ICONS)]),
];
