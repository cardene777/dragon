import {
  linesAt,
  rowsOf,
  measured,
  writing,
  picture,
  pictureTop,
  px,
  roleOf,
  prominent,
  iconAt,
  type PicturePart,
} from "../../blocks/box/picture";
import { PICTURE } from "../../look/picture";
import { READER_LOOK, typography } from "../../look/typography";
import type { DiagramModel } from "../../schema";

function joinLines(first: string, second: string, source: string | undefined): string | undefined {
  const adjacent = first + second;
  if (source?.includes(adjacent)) return adjacent;
  const spaced = first + " " + second;
  return source?.includes(spaced) ? spaced : undefined;
}

export function layout(diagram: DiagramModel) {
  const reader = typography() === READER_LOOK.type;
  const A = PICTURE.annotation,
    source = diagram.annotation ?? "";
  const annotations = [
    ...new Map(
      diagram.steps
        .flatMap((s) => s.events.filter((e) => e.type === "annotation"))
        .map((e) => [`${e.from}-${e.to}`, e]),
    ).values(),
  ].sort((a, b) => a.from - b.from);
  const margin = px(PICTURE.margin),
    top = pictureTop();
  const columns = Math.max(1, annotations.length);
  const minimum = Math.max(
    px(A.minWidth),
    measured(source, "symbol") + 2 * margin,
    px(A.width) * columns + 2 * margin,
  );
  const initialRoom = (minimum - 2 * margin) / columns - 3 * px(A.gap);
  const short = writing("edge").size * A.shortLine;
  const noteRows = annotations.map((a) => rowsOf(a.sub, "edge", initialRoom));
  const noteRoom = noteRows.reduce((best, lines, index) => {
    return Math.max(
      best,
      ...lines.slice(1).map((line, i) => {
        if (measured(line, "edge") > short) return initialRoom;
        const joined = joinLines(lines[i]!, line, annotations[index]?.sub);
        if (joined === undefined) return initialRoom;
        const needed = measured(joined, "edge");
        return needed <= initialRoom + px(A.widenNote) ? needed : initialRoom;
      }),
    );
  }, initialRoom);
  const width = minimum + (noteRoom - initialRoom) * columns;
  const x = (width - measured(source, "symbol")) / 2;
  const code = Array.from(source),
    advance = (n: number) => x + measured(code.slice(0, n).join(""), "symbol");
  const base = top + px(A.maxTitle + 12),
    gap = px(A.gap),
    bottom = base + px(A.connector);
  const w = (width - 2 * margin) / columns;
  const names = annotations.map((a) => rowsOf(a.name, "name", initialRoom));
  const notes = noteRows.map((rows, index) => {
    const merged: string[] = [];
    for (const line of rows) {
      const previous = merged.at(-1);
      const joined = previous ? joinLines(previous, line, annotations[index]?.sub) : undefined;
      if (joined && measured(line, "edge") <= short && measured(joined, "edge") <= noteRoom) {
        merged[merged.length - 1] = joined;
      } else merged.push(line);
    }
    return merged;
  });
  const nameHeight = px(28) * Math.max(1, ...names.map((n) => n.length));
  const noteHeight = px(24) * Math.max(1, ...notes.map((n) => n.length));
  const iconHeight = annotations.some((a) => a.icon) ? px(54) : 0;
  const h = Math.max(px(A.box), iconHeight + nameHeight + noteHeight + 2 * gap);
  const parts: PicturePart[] = [
    {
      id: "code",
      beat: 0,
      end: annotations.length + 1,
      words: [{ text: source, x, cy: top + px(25), style: "symbol" }],
    },
  ];
  annotations.forEach((a, i) => {
    const x1 = advance(a.from - 1) + px(2),
      x2 = advance(a.to) - px(2),
      center = (x1 + x2) / 2;
    const cx = margin + (i + 0.5) * w,
      beat = i + 1;
    const bracket = px(A.bracket),
      role = roleOf(a);
    if (reader)
      parts.unshift({
        id: "source-" + i,
        detailId: a.name,
        beat: 0,
        touch: {
          x: advance(a.from - 1),
          y: top,
          w: advance(a.to) - advance(a.from - 1),
          h: px(50),
        },
        selectSurface: true,
      });
    parts.push({
      id: `bracket-${i}`,
      ...(reader ? { detailId: a.name, selectWire: true } : {}),
      beat,
      delay: A.stages[0],
      wire: {
        ink: true,
        width: 2.25,
        points: [
          [x1, base],
          [x1, base + bracket],
          [x2, base + bracket],
          [x2, base],
        ],
      },
    });
    parts.push({
      id: `link-${i}`,
      ...(reader ? { detailId: a.name, selectWire: true } : {}),
      beat,
      delay: A.stages[1],
      wire: {
        ink: true,
        width: 2,
        points: [
          [center, base + bracket],
          [cx, bottom],
        ],
      },
    });
    parts.push({
      id: `part-${i}`,
      ...(reader ? { detailId: a.name } : {}),
      beat,
      delay: A.stages[2],
      role,
      tone: role ? "role" : "sand",
      weight: prominent(a) ? PICTURE.primary : PICTURE.stroke,
      box: { x: cx - (w - gap) / 2, y: bottom, w: w - gap, h },
      glyph: iconAt(a, cx, bottom + gap + px(22)),
      words: [
        ...linesAt(names[i]!, cx, bottom + gap + iconHeight + nameHeight / 2, "name", "middle"),
        ...linesAt(
          notes[i]!,
          cx,
          bottom + gap + iconHeight + nameHeight + noteHeight / 2,
          "edge",
          "middle",
        ),
      ],
    });
  });
  return picture(diagram, width, bottom + h + margin, parts, annotations.length + 1);
}
