/** 手書き風の計算式の図と数字のカードが使う箱。絵、名前、数、短い文、これまでの数の小さな棒を、真ん中にそろえて縦に積む */
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import {
  iconAt,
  linesAt,
  measured,
  type PaperWord,
  type PicturePart,
  prominent,
  px,
  roleOf,
  rowsOf,
  writing,
} from "../box/picture";
import { readAmount } from "./amount";
import type { NumericTile } from "./block";

const UP = /増え|上が|伸び|\b(?:up|more|higher)\b/iu;
const DOWN = /減|下が|\b(?:down|less|fewer|lower)\b/iu;

/** 増えたか減ったかを書いた文の先頭に、向きの矢印を付ける */
const trended = (note: string) =>
  UP.test(note) ? "↑ " + note : DOWN.test(note) ? "↓ " + note : note;

/** 同じidの項目は、最後に書いた値で1つにまとめる */
export const tilesOf = (diagram: DiagramModel): NumericTile[] => [
  ...new Map(
    diagram.steps
      .flatMap((step) => step.events.filter((event) => event.type === "numeric-tile"))
      .map((tile) => [tile.id, tile]),
  ).values(),
];

/** 1行に並ぶ箱の、段ごとの高さをそろえて積む */
export function tileRow(tiles: readonly NumericTile[], w: number) {
  const T = READER_LOOK.totals;
  const room = w - px(T.pad) * 2;
  const high = (lines: string[], style: "name" | "note") =>
    lines.length * writing(style).size * T.line;
  const rows = tiles.map((tile) => ({
    names: rowsOf(tile.name, "name", room),
    notes: rowsOf(tile.sub === undefined ? undefined : trended(tile.sub), "note", room),
  }));
  const size = Math.min(
    px(READER_LOOK.type.large),
    ...tiles.map(
      ({ value }) => (writing("large").size * room) / Math.max(1, measured(value, "large")),
    ),
  );
  const deep = [
    tiles.some(({ icon }) => icon) ? px(READER_LOOK.parts.box.icon) : 0,
    Math.max(...rows.map(({ names }) => high(names, "name"))),
    px(READER_LOOK.type.large * T.line),
    Math.max(...rows.map(({ notes }) => high(notes, "note"))),
    tiles.some(({ past }) => past) ? px(T.past.height) : 0,
  ];
  const gap = px(T.gap);
  const stack = deep.reduce((sum, h) => sum + (h ? h + gap : 0), -gap);
  const height = Math.max(px(T.tile), stack + px(T.pad) * 2);

  const draw = (index: number, x: number, y: number, beat: number): PicturePart[] => {
    const tile = tiles[index]!;
    const { names, notes } = rows[index]!;
    const cx = x + w / 2;
    let at = y + (height - stack) / 2;
    const [iconY, nameY, valueY, noteY, pastY] = deep.map((h) => {
      const middle = at + h / 2;
      at += h ? h + gap : 0;
      return middle;
    }) as [number, number, number, number, number];
    const said = readAmount(tile.value);
    const value: PaperWord = {
      text: tile.value,
      x: cx,
      cy: valueY,
      style: "large",
      size,
      align: "middle",
      // 数え上げる動きは数の後ろの字だけを足して描くので、お金の記号が前に付く値は止めて見せる
      ...(said && !said.symbol && Number.isFinite(said.value)
        ? { count: { to: said.value, unit: said.unit, group: said.group } }
        : {}),
    };
    const role = roleOf(tile);
    return [
      {
        id: `tile-${tile.id}`,
        detailId: tile.id,
        beat,
        box: { x, y, w, h: height },
        role,
        tone: role ? "role" : "paper",
        weight: READER_LOOK.parts.box[prominent(tile) ? "focus" : "stroke"],
        glyph: iconAt(tile, cx, iconY),
        words: [
          ...linesAt(names, cx, nameY, "name", "middle"),
          value,
          ...linesAt(notes, cx, noteY, "note", "middle"),
        ],
      },
      ...pastBars(tile, cx, pastY, room, beat),
    ];
  };
  return { height, draw };
}

/** これまでの数を小さな棒で並べ、最後の1本だけを主役の色で塗る */
function pastBars(
  tile: NumericTile,
  cx: number,
  cy: number,
  room: number,
  beat: number,
): PicturePart[] {
  const P = READER_LOOK.totals.past;
  const past = tile.past ?? [];
  const top = Math.max(...past, 0) || 1;
  const step = Math.min(px(P.bar + P.gap), room / Math.max(1, past.length));
  const gap = Math.min(px(P.gap), step / 4);
  const foot = cy + px(P.height) / 2;
  const left = cx - (step * past.length - gap) / 2;
  return past.map((value, i) => {
    const h = Math.max(px(P.least), (px(P.height) * value) / top);
    return {
      id: `past-${tile.id}-${i}`,
      detailId: tile.id,
      beat,
      ...(i === past.length - 1
        ? { role: "blue" as const, tone: "selected" as const }
        : { tone: "sand" as const }),
      rim: "ink" as const,
      weight: P.edge,
      radius: P.radius,
      box: { x: left + i * step, y: foot - h, w: step - gap, h },
    };
  });
}
