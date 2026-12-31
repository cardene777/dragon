import type { Diagram } from "../../schema";
import { userBlock, type UserBlocks, withUserBlocks } from "../../user-blocks";
import { HOUSE_ICONS } from "./house-icons";
import { IMPLICIT_ICONS } from "./implicit-icons";
import { LUCIDE_NAMES } from "./lucide-names";

const paths: Record<string, string> = { ...IMPLICIT_ICONS, ...HOUSE_ICONS };
export const ICONS: Readonly<Record<string, string>> = paths;

const optional = new Set(LUCIDE_NAMES.filter((name) => !Object.hasOwn(paths, name)));
const isOptional = (value: unknown): boolean => typeof value === "string" && optional.has(value);

function usesOptionalIcon(value: unknown): boolean {
  if (value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some(usesOptionalIcon);
  const record = value as Readonly<Record<string, unknown>>;
  return (
    isOptional(record.icon) ||
    (record.kind === "icon" && isOptional(record.name)) ||
    (typeof record.block === "string" && isOptional(userBlock(record.block, "box")?.icon)) ||
    Object.values(record).some(usesOptionalIcon)
  );
}

let loading: Promise<void> | undefined;

/** Draw with every requested icon available, including icons supplied by box definitions. */
export async function loadDiagramIcons(diagram: Diagram, blocks?: UserBlocks): Promise<void> {
  if (loading) return loading;
  if (!withUserBlocks([blocks, diagram.define], () => usesOptionalIcon(diagram))) return;
  loading = import("./lucide").then(({ LUCIDE_PATHS }) => {
    Object.assign(paths, LUCIDE_PATHS, HOUSE_ICONS);
  });
  try {
    await loading;
  } catch (error) {
    loading = undefined;
    throw error;
  }
}
