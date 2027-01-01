import { attrs, quote, shown } from "../../print-kit";
import { fail, readDeclared } from "../../read-kit";
import type { BlockReading } from "../block";
import { readLook } from "../color/read";

export interface GridMessages {
  gridColumns: string;
  gridRow: (expected: number) => string;
}

function cellsOf(value: string, spaced = false): string[] {
  const cells: string[] = [];
  const token = spaced
    ? /\s*("(?:[^"\\]|\\.)*"|(?:[^",]|,(?=[^\s,"]))+?)\s*(?:,(?=\s)|$)/guy
    : /\s*("(?:[^"\\]|\\.)*"|[^",]+?)\s*(?:,|$)/guy;
  let at = 0;
  while (at < value.length) {
    const match = token.exec(value);
    if (!match || !match[1]?.trim()) return [];
    const raw = match[1].trim();
    try {
      cells.push(raw.startsWith('"') ? (JSON.parse(raw) as string) : raw);
    } catch {
      return [];
    }
    at = token.lastIndex;
  }
  return cells;
}

export const reading: BlockReading<GridMessages> = {
  read: {
    column(source, state) {
      state.beforeSteps(source);
      const col = readDeclared(source, "column", state.attrs.column ?? [], state.m, ["main"]);
      state.claim(source, col.id, col.idAt);
      const { note, ...look } = readLook(source, col.attrs, state.m);
      (state.figure.columns ??= []).push({
        id: col.id,
        name: col.name ?? col.id,
        ...look,
        ...(note ? { sub: note } : {}),
        ...(col.attrs.has("main") ? { main: true } : {}),
      });
    },
  },
  take(source, state) {
    const step = state.inStep(source);
    const found = /^row\s+("(?:[^"\\]|\\.)*"|[^:]+?)\s*:\s*(.+)$/u.exec(source.text);
    const expected = state.figure.columns?.length ?? 0;
    const spacedCells = found ? cellsOf(found[2]!, true) : [];
    const cells = spacedCells.length === expected ? spacedCells : found ? cellsOf(found[2]!) : [];
    if (!found || cells.length !== expected || cells.some((cell) => !cell.trim()))
      throw fail(source, 0, state.m.gridRow(expected));
    const label = cellsOf(found[1]!);
    if (label.length !== 1) throw fail(source, 0, state.m.gridRow(expected));
    step.events.push({ type: "grid-row", name: label[0]!, cells });
    return true;
  },
  settle(state, head) {
    const count = state.figure.columns?.length ?? 0;
    const max =
      state.head.get("shape")?.value === "side" ? Infinity : (state.rules?.maxColumns ?? Infinity);
    if (count < (state.rules?.minColumns ?? 2) || count > max)
      throw fail(head, 0, state.m.gridColumns);
  },
  print: {
    declare: (diagram) =>
      (diagram.columns ?? []).map(
        (col) =>
          `column ${col.id}${shown(col.id, col.name)}${attrs(
            [
              ["note", col.sub],
              ["color", col.color],
              ["icon", col.icon],
            ],
            col.main ? ["main"] : [],
          )}`,
      ),
    events: { "grid-row": (row) => `row ${quote(row.name)}: ${row.cells.map(quote).join(", ")}` },
  },
  messages: {
    ja: {
      gridColumns: "column を 2 つ以上書く。前と後の図は 2 つだけ書く",
      gridRow: (n) => `row の名前の後ろに、${n} 列分の値をコンマで区切って書く`,
    },
    en: {
      gridColumns: "Declare at least two columns. A before-and-after diagram takes exactly two.",
      gridRow: (n) => `Write a row label followed by ${n} comma-separated values.`,
    },
  },
};
