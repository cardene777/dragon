import { paintBoxColor } from "../../look/color-role";
import { READER_LOOK, typography } from "../../look/typography";
import { readerBoxSize, readerUnit, readerWireGap } from "../../blocks/box/reader";
import type { Point, SceneBox, SceneEdge } from "../../layout/scene";
import {
  iconAt,
  measured,
  picture,
  pictureTop,
  prominent,
  px,
  roleOf,
  type PicturePart,
} from "../../blocks/box/picture";
import { PICTURE } from "../../look/picture";
import type { DiagramModel } from "../../schema";

export function layout(diagram: DiagramModel) {
  const S = PICTURE.steps;
  const num = diagram.boxes.length;
  const reader = typography() === READER_LOOK.type;
  if (reader) return readerSteps(diagram);
  const columns = Math.min(num, S.columns);
  const margin = px(PICTURE.margin),
    pad = px(S.pad);
  const gap = px(S.colGap),
    rowGap = px(S.rowGap);
  const width = Math.max(
    (px(PICTURE.width) - 2 * margin - gap * (columns - 1)) / columns,
    ...diagram.boxes.map(
      (b) => Math.max(measured(b.name, "name"), measured(b.sub, "note")) + 2 * pad,
    ),
  );
  const h = px(
    S.minHeight +
      (diagram.boxes.some((box) => box.icon) ? 56 + S.numberGap : 0) -
      (diagram.boxes.some((box) => box.sub) ? 0 : 24),
  );
  const parts: PicturePart[] = [];
  const top = pictureTop();
  for (const [i, box] of diagram.boxes.entries()) {
    const row = Math.floor(i / columns),
      col = i % columns;
    const x = margin + col * (width + gap),
      y = top + row * (h + rowGap);
    const role = roleOf(box);
    const extra = box.icon ? px(55 + S.numberGap) : 0;
    parts.push({
      id: box.id,
      beat: i,
      box: { x, y, w: width, h },
      role,
      tone: role ? "role" : "sand",
      weight: prominent(box) ? PICTURE.primary : PICTURE.stroke,
      glyph: iconAt(box, x + pad + px(22), y + px(S.head + 13 + S.numberGap)),
      words: [
        { text: String(i + 1), x: x + pad, cy: y + px(29), style: "large" },
        { text: box.name, x: x + pad, cy: y + px(S.head + 12) + extra, style: "name" },
        ...(box.sub
          ? [{ text: box.sub, x: x + pad, cy: y + px(S.head + 38) + extra, style: "note" } as const]
          : []),
      ],
    });
  }
  return picture(
    diagram,
    2 * margin + columns * width + (columns - 1) * gap,
    top + Math.ceil(num / columns) * (h + rowGap) - rowGap + margin,
    parts,
    num,
  );
}

function readerSteps(diagram: DiagramModel) {
  const count = diagram.boxes.length;
  const pad = readerUnit(READER_LOOK.padding);
  const gap = readerWireGap(0);
  const rowGap = gap;
  const width = readerUnit(READER_LOOK.width);
  const sizes = diagram.boxes.map((box) => readerBoxSize(box.name, box.sub));
  const minimum = Math.max(...sizes.map((size) => size.w));
  const capacity = Math.max(
    1,
    Math.min(PICTURE.steps.readerColumns, Math.floor((width - 2 * pad + gap) / (minimum + gap))),
  );
  const cols = Math.ceil(count / Math.max(1, Math.ceil(count / capacity)));
  const w = Math.max(minimum, (width - 2 * pad - (cols - 1) * gap) / Math.max(1, cols));
  const h = Math.max(...sizes.map((size) => size.h));
  const boxes: SceneBox[] = diagram.boxes.map((box, i) => {
    const row = Math.floor(i / cols);
    const col = row % 2 ? cols - 1 - (i % cols) : i % cols;
    const x = pad + col * (w + gap);
    const cy = pad + h / 2 + row * (h + rowGap);
    return {
      ...box,
      x,
      y: cy - sizes[i]!.h / 2,
      w,
      h: sizes[i]!.h,
      cx: x + w / 2,
      cy,
      color: paintBoxColor(box) ?? "slate",
    };
  });
  const parts: PicturePart[] = [];
  const layout = picture(
    diagram,
    Math.max(width, w + 2 * pad),
    Math.max(pad, ...boxes.map((box) => box.y + box.h)) + pad,
    parts,
    count,
  );
  const byId = new Map(boxes.map((box) => [box.id, box]));
  const edges: SceneEdge[] = [];
  for (const [step, stage] of diagram.steps.entries())
    for (const [event, link] of stage.events.entries()) {
      if (link.type !== "edge") continue;
      const a = byId.get(link.from),
        b = byId.get(link.to);
      if (!a || !b) continue;
      const ax = a.x + a.w / 2,
        bx = b.x + b.w / 2;
      const ay = a.y + a.h / 2,
        by = b.y + b.h / 2;
      const points: Point[] =
        ay === by
          ? [
              [ax < bx ? a.x + a.w : a.x, ay],
              [ax < bx ? b.x : b.x + b.w, by],
            ]
          : ax === bx
            ? [
                [ax, a.y + a.h],
                [bx, b.y],
              ]
            : [
                [ax, a.y + a.h],
                [ax, (a.y + a.h + b.y) / 2],
                [bx, (a.y + a.h + b.y) / 2],
                [bx, b.y],
              ];
      parts.push({
        id: `link-${step}-${event}`,
        beat: step,
        wire: {
          points,
          arrow: true,
          ink: true,
          width: READER_LOOK.parts.wire.stroke,
          timing: { step, event },
        },
      });
      edges.push({ ...link, color: "slate", step, event, points });
    }
  return {
    ...layout,
    boxes,
    edges,
    ownLinks: true as const,
    choiceColumns: true,
    replayReveal: "serial" as const,
    imageNumbers: boxes.map((box, i) => ({
      box: box.id,
      value: i + 1,
      at: [box.x, box.y] as Point,
      exact: true as const,
    })),
  };
}
