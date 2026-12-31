import type { ParseState } from "../blocks/block";
import { SIDES } from "../blocks/edge-label/block";
import { nearest } from "../nearest";
import { fail, type Attr } from "../read-kit";
import type { SourceLine } from "../tokenize";
import {
  PORTS,
  type BoxPlacement,
  type EdgePlacement,
  type Gap,
  type GroupPlacement,
  type Move,
  type Placement,
  type Port,
} from "./placement";

export const PLACE_ATTRS = {
  box: ["size", "move"],
  table: ["size", "move"],
  group: ["move", "pad"],
  edge: ["out", "in", "via", "along"],
} as const;

export function requirePlacement(
  source: SourceLine,
  at: number,
  key: string,
  state: ParseState,
): void {
  if (state.rules?.placement) return;
  const hint =
    state.rules?.placementOrder?.[state.lang] ??
    (state.lang === "ja"
      ? "この図の部品の決まりに従って自動で並べる"
      : "its parts determine placement automatically");
  throw fail(
    source,
    at,
    state.lang === "ja"
      ? `${state.kind} では ${key} を書けない。${hint}`
      : `${state.kind} does not take ${key}: ${hint}`,
  );
}

function bad(
  source: SourceLine,
  at: number,
  key: string,
  word: string,
  allowed: readonly string[],
  state: ParseState,
): never {
  const suggestion = nearest(word, allowed);
  throw fail(
    source,
    at,
    state.lang === "ja"
      ? `${key} は ${allowed.join("、")} のどれか${suggestion ? `。${word} は ${suggestion} のことか` : ""}`
      : `${key} must be one of ${allowed.join(", ")}${suggestion ? `. Did you mean ${suggestion}?` : ""}`,
  );
}

const value = (source: SourceLine, attrs: Map<string, Attr>, key: string, state: ParseState) => {
  const attr = attrs.get(key);
  if (attr) requirePlacement(source, attr.at, key, state);
  return attr;
};
const decimal = /^\d+(?:\.\d+)?$/u;
function amount(
  source: SourceLine,
  at: number,
  key: string,
  word: string,
  state: ParseState,
  low = 0,
  high = 10000,
): number {
  const n = Number(word);
  if (!decimal.test(word) || n < low || n > high)
    bad(source, at, key, word, [`${low}–${high}`], state);
  return n;
}

function movement(
  source: SourceLine,
  attrs: Map<string, Attr>,
  state: ParseState,
): Move | undefined {
  const move = value(source, attrs, "move", state);
  if (!move) return;
  const tokens = move.value.split(/\s+/u);
  const result = { x: 0, y: 0 };
  const seen = new Set<string>();
  for (let i = 0; i < tokens.length; i += 2) {
    const direction = tokens[i]!;
    const axis = direction === "right" || direction === "left" ? "x" : "y";
    if (!["left", "right", "up", "down"].includes(direction) || seen.has(axis))
      bad(source, move.at, "move", direction, ["right", "left", "down", "up"], state);
    seen.add(axis);
    result[axis] =
      (direction === "left" || direction === "up" ? -1 : 1) *
      amount(source, move.at, "move", tokens[i + 1] ?? "", state);
  }
  return result;
}

export function boxPlacement(
  source: SourceLine,
  attrs: Map<string, Attr>,
  state: ParseState,
): BoxPlacement {
  const size = value(source, attrs, "size", state);
  const move = movement(source, attrs, state);
  if (!size) return move ? { move } : {};
  const dimensions = size.value.split(/x/iu);
  if (dimensions.length !== 2) bad(source, size.at, "size", size.value, ["220x130"], state);
  return {
    size: {
      width: amount(source, size.at, "size", dimensions[0]!, state, 1),
      height: amount(source, size.at, "size", dimensions[1]!, state, 1),
    },
    ...(move ? { move } : {}),
  };
}

export function groupPlacement(
  source: SourceLine,
  attrs: Map<string, Attr>,
  state: ParseState,
): GroupPlacement {
  const authored = attrs.get("pad") ?? attrs.get("move");
  if (authored && state.rules?.placement?.groups === false)
    throw fail(
      source,
      authored.at,
      state.lang === "ja"
        ? "この図では囲みの位置や余白を指定できない"
        : "This diagram does not support group placement or padding",
    );
  const pad = value(source, attrs, "pad", state);
  const move = movement(source, attrs, state);
  return {
    ...(pad ? { pad: amount(source, pad.at, "pad", pad.value, state) } : {}),
    ...(move ? { move } : {}),
  };
}

export function edgePlacement(
  source: SourceLine,
  attrs: Map<string, Attr>,
  state: ParseState,
): EdgePlacement {
  const rules = state.rules?.placement;
  const ports = rules?.ports ?? PORTS;
  const readPort = (key: string): Port | undefined => {
    const attr = value(source, attrs, key, state);
    if (!attr) return;
    const port = ports.find((p) => p === attr.value);
    if (!port) bad(source, attr.at, key, attr.value, ports, state);
    return port;
  };
  const out = readPort("out"),
    into = readPort("in");
  const via = value(source, attrs, "via", state),
    along = value(source, attrs, "along", state);
  const result: EdgePlacement = { ...(out ? { out } : {}), ...(into ? { in: into } : {}) };
  if (via) {
    const [side, box, ...remaining] = via.value.split(/\s+/u);
    const direction = SIDES.find((s) => s === side);
    if (!direction) bad(source, via.at, "via", side ?? "", SIDES, state);
    if (!box || remaining.length)
      bad(
        source,
        via.at,
        "via",
        via.value,
        ["above <box>", "below <box>", "left <box>", "right <box>"],
        state,
      );
    const ids = [
      ...state.figure.boxes.map((b) => b.id),
      ...state.figure.flow.choices.map((b) => b.id),
      ...state.figure.er.tables.map((t) => t.id),
    ];
    if (!ids.includes(box)) bad(source, via.at, "via", box, ids, state);
    result.via = { side: direction, box };
  }
  if (along) {
    if (rules?.captions === false)
      throw fail(
        source,
        along.at,
        state.lang === "ja"
          ? "表を結ぶ線には言葉を置かない"
          : "A relation between tables does not have a caption",
      );
    if (!along.value.endsWith("%")) bad(source, along.at, "along", along.value, ["0%–100%"], state);
    result.along = amount(source, along.at, "along", along.value.slice(0, -1), state, 0, 100);
  }
  return result;
}

export function readGap(source: SourceLine, state: ParseState): Gap {
  const gap: Gap = {};
  for (const words of source.text.slice(3).split(",")) {
    const [axis, n, ...extra] = words.trim().split(/\s+/u);
    if ((axis !== "across" && axis !== "down") || !n || extra.length || gap[axis] !== undefined)
      bad(source, 4, "gap", words.trim(), ["across 130", "down 84"], state);
    gap[axis] = amount(source, 4, "gap", n, state);
  }
  return gap;
}

export function placementRows(
  rows: readonly SourceLine[],
  ids: readonly string[],
  state: ParseState,
): Placement["rows"] {
  if (!rows.length) return;
  const seen = new Map<string, { x: number; y: number }[]>();
  const cells = rows.map((source, y) => {
    const row = source.text
      .slice(3)
      .split(",")
      .map((id) => id.trim());
    row.forEach((id, x) => {
      if (id === "-") return;
      if (!ids.includes(id)) bad(source, 4, "row", id, ids, state);
      seen.set(id, [...(seen.get(id) ?? []), { x, y }]);
    });
    return { cells: row };
  });
  for (const [id, items] of seen) {
    const xs = items.map((p) => p.x),
      ys = items.map((p) => p.y);
    if (
      (Math.max(...xs) - Math.min(...xs) + 1) * (Math.max(...ys) - Math.min(...ys) + 1) !==
      items.length
    )
      throw fail(
        rows[items.at(-1)!.y]!,
        4,
        state.lang === "ja"
          ? `row の ${id} は離さず1つの四角にする`
          : `Cells for ${id} must form one rectangle`,
      );
  }
  return cells;
}
