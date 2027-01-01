/**
 * 手書き風の4象限マトリクス。
 *
 * 区画を4枚の白い紙で並べ、左と下に軸の矢印を引き、区画の中に札を並べる。
 * 点数で点を打つ形は `reader-scatter.ts` が持つ。
 */
import {
  iconAt,
  linesAt,
  measured,
  type PartLayout,
  picture,
  type PicturePart,
  pictureTop,
  px,
  roleOf,
  rowsOf,
} from "../../blocks/box/picture";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { placementsOf } from "./placements";
import { axisParts, sideOf } from "./reader-axes";
import { readerScatter } from "./reader-scatter";

const WAITING = { ja: "まだ置いていない物", en: "Not placed yet" } satisfies Record<
  NotationLang,
  string
>;

export function readerMatrix(diagram: DiagramModel, lang: NotationLang): PartLayout {
  if (diagram.matrix!.shape === "scatter") return readerScatter(diagram);
  const R = READER_LOOK.quarters;
  const P = READER_LOOK.parts.box;
  const { axes, items } = diagram.matrix!;
  const areas = diagram.boxes.slice(0, 4);
  const placed = new Map(placementsOf(diagram).map((move) => [move.item, move.area]));
  const inside = areas.map((area) => items.filter((item) => placed.get(item.id) === area.id));
  const waiting = items.filter((item) => !placed.has(item.id));

  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const side = sideOf(axes[1]);
  const gap = px(R.gap);
  const wide = (w - pad - side.start - gap) / 2;
  const room = wide - px(R.inset * 2);
  const lead = (icon: string | undefined) => (icon ? px(P.icon + R.iconGap) : 0);
  const half = (room - px(R.cardGap)) / 2;
  // どの名前も半分の幅に入る時だけ、札を2つずつ並べる
  const across = items.every(
    (item) => measured(item.name, "name") + lead(item.icon) + px(P.padding * 2) <= half,
  )
    ? 2
    : 1;
  const cardW = across === 2 ? half : room;
  const lines = new Map(
    items.map((item) => [
      item.id,
      rowsOf(item.name, "name", cardW - px(P.padding * 2) - lead(item.icon)),
    ]),
  );
  const most = Math.max(1, ...[...lines.values()].map((names) => names.length));
  const cardH = px(R.card + (most - 1) * R.line);
  const titles = areas.map((area) => rowsOf(area.name, "name", room));
  const heads = titles.map((names) => px(R.head + (Math.max(1, names.length) - 1) * R.line));
  const tall = areas.map((_, i) => {
    const count = Math.ceil(inside[i]!.length / across);
    const list = count * cardH + Math.max(0, count - 1) * px(R.cardGap);
    return Math.max(px(R.least), heads[i]! + list + px(R.inset));
  });
  const rowH = [Math.max(tall[0] ?? 0, tall[1] ?? 0), Math.max(tall[2] ?? 0, tall[3] ?? 0)];
  const frame = { x: side.start, y: top, w: wide * 2 + gap, h: rowH[0]! + gap + rowH[1]! };

  const parts: PicturePart[] = [];
  let beat = 0;
  areas.forEach((area, i) => {
    const x = side.start + (i % 2) * (wide + gap);
    const y = top + (i < 2 ? 0 : rowH[0]! + gap);
    const role = roleOf(area);
    parts.push({
      id: area.id,
      beat,
      ...(role ? { role, tone: "role" as const } : { tone: "paper" as const }),
      weight: role ? P.stroke : 0,
      radius: R.radius,
      box: { x, y, w: wide, h: rowH[i < 2 ? 0 : 1]! },
      words: linesAt(titles[i]!, x + px(R.inset), y + heads[i]! / 2, "name"),
    });
    inside[i]!.forEach((item, k) => {
      const at = {
        x: x + px(R.inset) + (k % across) * (cardW + px(R.cardGap)),
        y: y + heads[i]! + Math.floor(k / across) * (cardH + px(R.cardGap)),
        w: cardW,
        h: cardH,
      };
      const names = lines.get(item.id)!;
      const nameW = Math.max(...names.map((name) => measured(name, "name")));
      const cx = at.x + at.w / 2 + lead(item.icon) / 2;
      parts.push({
        id: item.id,
        beat: ++beat,
        tone: "paper",
        weight: P.stroke,
        box: at,
        glyph: iconAt(item, cx - nameW / 2 - px(R.iconGap + P.icon / 2), at.y + at.h / 2),
        words: linesAt(names, cx, at.y + at.h / 2, "name", "middle"),
      });
    });
  });
  parts.push(...axisParts(diagram, frame, side, { left: 0, below: 0 }));
  let bottom = frame.y + frame.h + px(R.lineGap + R.axisDrop + R.line / 2);
  if (waiting.length) {
    const list = waiting.map((item) => item.name).join(lang === "ja" ? "、" : ", ");
    const names = rowsOf(`${WAITING[lang]} ${list}`, "name", frame.w);
    const high = names.length * px(R.line);
    parts.push({
      id: "waiting",
      beat,
      words: linesAt(names, frame.x, bottom + px(R.line / 2) + high / 2, "name"),
    });
    bottom += px(R.line / 2) + high;
  }
  return picture(diagram, w, bottom + pad / 2, parts, beat + 2);
}
