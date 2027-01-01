import {
  iconAt,
  linesAt,
  measured,
  picture,
  pictureTop,
  px,
  rowsOf,
  type PicturePart,
} from "../../blocks/box/picture";
import { pairId } from "../../blocks/pop/comparison-fields";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";

export function readerPairs(diagram: DiagramModel) {
  const spec = diagram.pairs;
  if (!spec || spec.sides.length !== 2) return undefined;
  const events = diagram.steps.flatMap((step) => step.events);
  const examples = new Map(
    events.flatMap((event) =>
      event.type === "pairs-example"
        ? [[event.part, event.before + " → " + event.after] as const]
        : [],
    ),
  );
  const pairs = events.filter((event) => event.type === "pairs-pair");
  const differences = events.filter((event) => event.type === "pairs-differ");
  const byId = new Map(
    spec.parts.map((part) => [
      part.id,
      {
        ...part,
        note: examples.get(part.id) ?? part.note,
      },
    ]),
  );
  const paired = new Set(pairs.flatMap((event) => [event.left, event.right]));
  if (
    paired.size !== pairs.length * 2 ||
    pairs.some((e) => !byId.has(e.left) || !byId.has(e.right))
  )
    return undefined;

  const look = READER_LOOK.comparison;
  const part = READER_LOOK.parts.box;
  const pad = px(READER_LOOK.padding);
  const inside = px(READER_LOOK.width) - pad * 2;
  const namePad = px(part.padding);
  const leadOf = (item?: { icon?: string }) => (item?.icon ? px(part.icon + part.gap * 2) : 0);
  const column = Math.max(
    px(READER_LOOK.compact.column),
    ...[...byId.values()].map(
      (item) =>
        Math.max(measured(item.name, "name"), measured(item.note, "note")) +
        namePad * 2 +
        leadOf(item),
    ),
  );
  const gutter = Math.max(px(look.gutter), inside - 2 * column);
  const wrappedDifferences = differences.some((event) =>
    [event.left, event.right].some((name) => rowsOf(name, "name", column - namePad * 3).length > 1),
  );
  const right = pad + column + gutter;
  const mid = pad + column + gutter / 2;
  const parts: PicturePart[] = [];
  const top = pictureTop();
  let y = top;
  let beat = 0;
  for (const [i, side] of spec.sides.entries()) {
    const x = i === 0 ? pad : right;
    parts.push({
      id: "side-" + side.id,
      beat,
      tone: "selected",
      role: "blue",
      square: true,
      weight: 0,
      box: { x, y, w: column, h: px(look.pairsHeader) },
      words: linesAt([side.name], x + column / 2, y + px(look.pairsHeader / 2), "name", "middle"),
    });
  }
  y += px(look.pairsHeader + look.rowGap);

  const row = (
    id: string,
    left: { id: string; name: string; note?: string; icon?: string } | undefined,
    text: string,
    other: { id: string; name: string; note?: string; icon?: string } | undefined,
    different = false,
  ) => {
    beat++;
    const inset = different ? namePad : 0;
    const x = pad + inset;
    const w = column - inset;
    const words = text ? rowsOf(text, "name", gutter - namePad * 3) : [];
    const roomOf = (item: typeof left) => w - namePad * 2 - leadOf(item);
    const namesOf = (item: typeof left) => rowsOf(item?.name, "name", roomOf(item));
    const nameRows = Math.max(namesOf(left).length, namesOf(other).length);
    const h = px(
      Math.max(
        READER_LOOK.matrix.row,
        words.length * READER_LOOK.type.name * 1.3 + part.gap * 2,
        left?.note || other?.note ? READER_LOOK.versus.noted : 0,
        wrappedDifferences || nameRows > 1
          ? nameRows * READER_LOOK.type.name * 1.2 + part.padding * 2
          : 0,
      ),
    );
    const cy = y + h / 2;
    for (const [i, item] of [left, other].entries()) {
      if (!item) continue;
      const start = i === 0 ? x : right + inset;
      const titles = namesOf(item);
      const notes = rowsOf(item.note, "note", roomOf(item));
      // 絵と字の組を、箱の真ん中に置く
      const cx = start + w / 2 + leadOf(item) / 2;
      const half =
        Math.max(
          ...titles.map((text) => measured(text, "name")),
          ...notes.map((text) => measured(text, "note")),
        ) / 2;
      parts.push({
        id: id + "-" + i,
        detailId: item.id,
        beat,
        box: { x: start, y, w, h },
        weight: part.stroke,
        tone: "paper",
        ...(different ? { role: "rose" as const, tone: "role" as const, face: "var(--surf)" } : {}),
        glyph: iconAt(item, cx - half - leadOf(item) + px(part.icon / 2), cy),
        words: [
          ...linesAt(
            titles,
            cx,
            cy - (item.note ? px(READER_LOOK.versus.nameRise) : 0),
            "name",
            "middle",
          ),
          ...(item.note
            ? linesAt(
                notes,
                cx,
                cy + px(READER_LOOK.versus.noteDrop),
                "note",
                "middle",
              )
            : []),
        ],
      });
    }
    if (left && other && words.length) {
      const length = Math.max(...words.map((word) => measured(word, "name"))) + namePad * 2;
      const height = px(Math.max(30, words.length * READER_LOOK.type.name * 1.3 + part.gap * 2));
      parts.push(
        {
          id: id + "-wire",
          detailId: id,
          beat,
          wire: {
            points: [
              [pad + column, cy],
              [right + inset, cy],
            ],
            ink: true,
            dashed: different,
            width: READER_LOOK.parts.wire.stroke,
          },
        },
        {
          id: id + "-badge",
          opaque: true,
          detailId: id,
          beat,
          box: { x: mid - length / 2, y: cy - height / 2, w: length, h: height },
          touch: { x: pad + column, y, w: gutter, h },
          radius: height / (2 * px(1)),
          role: different ? "rose" : "blue",
          tone: "role",
          weight: part.stroke,
          words: linesAt(words, mid, cy, "name", "middle"),
        },
      );
    }
    y += h + px(look.rowGap);
    return cy;
  };

  for (const pair of pairs) {
    const parent = row(
      pairId(pair.left, pair.right),
      byId.get(pair.left),
      pair.text,
      byId.get(pair.right),
    );
    for (const diff of differences.filter((d) => d.of === pair.left)) {
      const cy = row(
        diff.name,
        { id: diff.name, name: diff.left },
        "≠ " + diff.name,
        { id: diff.name, name: diff.right },
        true,
      );
      for (const [i, start] of [pad, right].entries()) {
        const x = start + namePad / 2;
        parts.unshift({
          id: diff.name + "-parent-" + i,
          detailId: diff.name,
          beat,
          wire: {
            points: [
              [x, parent],
              [x, cy],
              [start + namePad, cy],
            ],
            ink: true,
            width: part.stroke,
          },
        });
      }
    }
  }
  const rest = spec.sides.map((side) =>
    [...byId.values()].filter((item) => item.side === side.id && !paired.has(item.id)),
  );
  for (let i = 0; i < Math.max(rest[0]!.length, rest[1]!.length); i++)
    row("unpaired-" + i, rest[0]![i], "", rest[1]![i]);
  for (const diff of differences.filter((d) => !pairs.some((p) => p.left === d.of)))
    row(
      diff.name,
      { id: diff.name, name: diff.left },
      "≠ " + diff.name,
      { id: diff.name, name: diff.right },
      true,
    );
  return picture(diagram, right + column + pad, y - px(look.rowGap) + pad, parts, beat + 1);
}
