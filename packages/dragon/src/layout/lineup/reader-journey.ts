/** 層を上から下へ移る物の、着いた順と移った線と札。層の見た目と階段の見た目が使う */
import { linesAt, measured, type PicturePart, px } from "../../blocks/box/picture";
import type { Rect } from "../scene";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { LineupLayout } from "../../kinds/lineup/layout";

const R = READER_LOOK.strata;

/** `stops` は層ごとに初めて着いた段で、`moves` は続けて通った2つの層 */
export function journey(diagram: DiagramModel, layout: LineupLayout) {
  const at = new Map(layout.lanes.map((lane, i) => [lane.id, i]));
  const stops = new Map<number, number>();
  const moves = new Map<string, { from: number; to: number; step: number }>();
  const chips = layout.chips
    .filter((chip) => !chip.trace)
    .sort((a, b) => a.step - b.step || a.event - b.event);
  for (const { id } of diagram.lineup?.items ?? []) {
    let before: number | undefined;
    for (const chip of chips.filter((one) => one.id === id)) {
      const lane = at.get(chip.lane)!;
      if (!stops.has(lane)) stops.set(lane, chip.step);
      const key = `${before}>${lane}`;
      if (before !== undefined && before !== lane && !moves.has(key))
        moves.set(key, { from: before, to: lane, step: chip.step });
      before = lane;
    }
  }
  return { stops, moves: [...moves.values()] };
}

/** 層を移る物。名前と説明を1つの札に書く。1つだけの物は、`middle` に真ん中を合わせる */
export function carried(
  diagram: DiagramModel,
  x: number,
  cy: number,
  middle?: number,
): { parts: PicturePart[]; first?: Rect } {
  const inset = px(R.inset);
  const near = px(R.gap / 2);
  const h = px(R.item);
  let left = x;
  const parts = (diagram.lineup?.items ?? []).map((item): PicturePart & { box: Rect } => {
    const role = paintColorOf(item.color);
    const name = item.label ?? item.id;
    const nameW = measured(name, "name");
    const w = nameW + inset * 2 + (item.note ? near + measured(item.note, "note") : 0);
    if (middle !== undefined && diagram.lineup?.items.length === 1) left = Math.max(x, middle - w / 2);
    const box = { x: left, y: cy - h / 2, w, h };
    left += w + near;
    return {
      id: item.id,
      beat: 0,
      box,
      touch: box,
      ...(role ? { role, tone: "role" as const } : { tone: "sand" as const }),
      weight: READER_LOOK.parts.wire.stroke,
      radius: R.radius,
      words: [
        ...linesAt([name], box.x + inset, cy, "name"),
        ...(item.note ? linesAt([item.note], box.x + inset + nameW + near, cy, "note") : []),
      ],
    };
  });
  return { parts, ...(parts[0] ? { first: parts[0].box } : {}) };
}

/** 層ごとに、着いた時にした事 */
export const lastValues = (layout: LineupLayout): ReadonlyMap<string, string> =>
  new Map((layout.bandNotes ?? []).map((note) => [note.lane, note.text.text]));
