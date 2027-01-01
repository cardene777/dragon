import { panel, panelRoom } from "../box/panel";
import {
  linesAt,
  measured,
  picture,
  pictureTop,
  px,
  rowsOf,
  type PicturePart,
} from "../box/picture";
import type { Point } from "../../layout/scene";
import { paintColorOf } from "../../look/color-role";
import { PICTURE } from "../../look/picture";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";

/** 書いた字を区切り、区切りと同じ色の箱へ線でつなぐ */
export function readerPieces(diagram: DiagramModel) {
  const look = READER_LOOK.pieces;
  const frame = READER_LOOK.panel;
  const stages = PICTURE.annotation.stages;
  const source = diagram.annotation ?? "";
  const pieces = [
    ...new Map(
      diagram.steps
        .flatMap((step) => step.events.filter((event) => event.type === "annotation"))
        .map((event) => [`${event.from}-${event.to}`, event]),
    ).values(),
  ].sort((a, b) => a.from - b.from);
  const pad = px(READER_LOOK.padding);
  const gap = px(READER_LOOK.gap);
  const inset = px(frame.inset);
  const top = pictureTop();
  const count = Math.max(1, pieces.length);
  const titles = pieces.map((piece, i) => ({
    id: "part-" + i,
    name: piece.name,
    icon: piece.icon,
  }));
  const wide = Math.max(
    (px(READER_LOOK.width) - 2 * pad - gap * (count - 1)) / count,
    ...titles.map(panelRoom),
  );
  const written = measured(source, "symbol");
  const boxW = Math.min(px(look.widest), wide);
  const across = boxW * count + gap * (count - 1);
  const width = Math.max(px(READER_LOOK.width), across + 2 * pad, written + 2 * pad);
  const start = (width - across) / 2;
  const x = (width - written) / 2;
  const code = Array.from(source);
  const at = (n: number) => x + measured(code.slice(0, n).join(""), "symbol");

  const palette = READER_LOOK.mind.branches;
  const colored = pieces.some((piece) => piece.color);
  const roles = pieces.map((piece, i) =>
    colored ? paintColorOf(piece.color) : palette[i % palette.length],
  );

  const strip = px(look.strip);
  const spans = pieces.map((piece, i) => {
    const before = i ? at(piece.from - 1) - at(pieces[i - 1]!.to) : Infinity;
    const after = i < pieces.length - 1 ? at(pieces[i + 1]!.from - 1) - at(piece.to) : Infinity;
    const spare = (room: number) => Math.max(0, Math.min(px(look.bleed), (room - px(2)) / 2));
    const left = at(piece.from - 1) - spare(before);
    const right = at(piece.to) + spare(after);
    return { left, right, middle: (left + right) / 2 };
  });
  const centers = pieces.map((_, i) => start + i * (boxW + gap) + boxW / 2);

  // 横へ動く線は、外へ行く物ほど上の段を通す。途中で交わらない
  const near = px(2);
  const lefts = pieces.map((_, i) => i).filter((i) => centers[i]! < spans[i]!.middle - near);
  const rights = pieces
    .map((_, i) => i)
    .filter((i) => centers[i]! > spans[i]!.middle + near)
    .reverse();
  const level = (i: number) => Math.max(0, lefts.indexOf(i), rights.indexOf(i));
  const levels = Math.max(lefts.length, rights.length, 1);
  const base = top + strip;
  const boxTop = base + px(look.drop * 2) + (levels - 1) * px(look.level);
  const notes = pieces.map((piece) => rowsOf(piece.sub, "name", boxW - inset * 2));
  const line = px(READER_LOOK.type.name * PICTURE.lineSpace);
  const body = Math.max(
    px(look.body),
    Math.max(1, ...notes.map((n) => n.length)) * line + inset * 2,
  );
  const height = px(frame.head) + body;

  const parts: PicturePart[] = [];
  pieces.forEach((piece, i) => {
    const span = spans[i]!;
    const role = roles[i];
    parts.push({
      id: "source-" + i,
      detailId: piece.name,
      beat: 0,
      box: { x: span.left, y: top, w: span.right - span.left, h: strip },
      touch: { x: span.left, y: top, w: span.right - span.left, h: strip },
      ...(role
        ? { face: `var(--face-${role})`, tone: "paper" as const }
        : { tone: "sand" as const }),
      weight: 0,
      radius: frame.radius,
    });
  });
  parts.push({
    id: "code",
    beat: 0,
    end: pieces.length + 1,
    words: [{ text: source, x, cy: top + strip / 2, style: "symbol" }],
  });
  pieces.forEach((piece, i) => {
    const span = spans[i]!;
    const beat = i + 1;
    const role = roles[i];
    const cx = centers[i]!;
    const turn = base + px(look.drop) + level(i) * px(look.level);
    // 帯の真下に近い箱へは、小さな段を作らず真っすぐ下ろす
    const straight =
      Math.abs(cx - span.middle) <= px(look.near) &&
      cx > span.left + px(frame.radius) &&
      cx < span.right - px(frame.radius);
    const points: Point[] =
      straight || Math.abs(cx - span.middle) <= near
        ? [
            [cx, base],
            [cx, boxTop],
          ]
        : [
            [span.middle, base],
            [span.middle, turn],
            [cx, turn],
            [cx, boxTop],
          ];
    parts.push({
      id: "link-" + i,
      detailId: piece.name,
      selectWire: true,
      beat,
      delay: stages[1],
      wire: { ink: true, width: look.stroke, points },
    });
    const rect = { x: cx - boxW / 2, y: boxTop, w: boxW, h: height };
    parts.push(
      ...panel(titles[i]!, rect, { role, beat }).map((part) => ({
        ...part,
        detailId: piece.name,
        delay: stages[2],
      })),
      {
        id: "note-" + i,
        detailId: piece.name,
        beat,
        delay: stages[2],
        words: linesAt(notes[i]!, cx, boxTop + px(frame.head) + body / 2, "name", "middle"),
      },
    );
  });
  return picture(diagram, width, boxTop + height + pad, parts, pieces.length + 1);
}
