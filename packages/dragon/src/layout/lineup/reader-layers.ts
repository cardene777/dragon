/**
 * 手書き風の層の見た目と、長さを書かない階段の見た目。
 *
 * 上に置いた物が段ごとに次の層へ移る。層は1行ずつ白い箱にし、着いた順の番号を角に、着いた時にした事を右の端に書く。
 */
import {
  iconAt,
  linesAt,
  measured,
  picture,
  type PicturePart,
  pictureTop,
  px,
  rowsOf,
} from "../../blocks/box/picture";
import { timeOf } from "../../blocks/ring/limits";
import type { Point, Rect } from "../scene";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import type { LineupLayout } from "../../kinds/lineup/layout";
import { carried, journey, lastValues } from "./reader-journey";
import { timedStairs } from "./reader-stairs";

const R = READER_LOOK.strata;
const ICON = READER_LOOK.parts.box.icon;

export function readerLayers(diagram: DiagramModel, layout: LineupLayout, lang: NotationLang) {
  const times = diagram.boxes.flatMap((box) => timeOf(box.time ?? "", true) ?? []);
  return layout.shape === "stairs" && times.length === diagram.boxes.length
    ? timedStairs(diagram, layout, times, lang)
    : strata(diagram, layout);
}

/** 層を上から積んだ形。階段は1段ごとに右へずらす */
function strata(diagram: DiagramModel, layout: LineupLayout) {
  const pad = px(READER_LOOK.padding);
  const width = px(READER_LOOK.width);
  const inset = px(R.inset);
  const { stops, moves } = journey(diagram, layout);
  const values = lastValues(layout);
  const count = diagram.boxes.length;
  const shift =
    layout.shape === "stairs" ? px(Math.min(R.shift, R.shifts / Math.max(1, count - 1))) : 0;
  // 隣でない層へ移る線は、層の左を通す
  const jumps = moves.filter(({ from, to }) => Math.abs(from - to) > 1);
  const rail = jumps.length ? px(R.rail) * (jumps.length + 1) : 0;
  const w = width - pad * 2 - rail - shift * (count - 1);
  const leadOf = (box: { icon?: string }): number => (box.icon ? px(ICON + R.near) : 0);
  const nameW =
    Math.max(px(R.name), ...diagram.boxes.map((box) => measured(box.name, "name") + leadOf(box))) +
    inset * 2;
  const valueW = Math.max(0, ...[...values.values()].map((text) => measured(text, "note")));
  const noteX = px(R.pad) + nameW + inset;
  const noteW = w - noteX - inset - (valueW ? valueW + px(R.gap) : 0);
  const notes = diagram.boxes.map((box) => rowsOf(box.sub, "note", noteW));
  const deepest = Math.max(1, ...notes.map((lines) => lines.length));
  const h = px(R.row) + (deepest - 1) * px(R.line);
  const pitch = h + px(R.between);
  const items = carried(diagram, pad + rail, pictureTop() + px(R.item / 2), pad + rail + px(R.pad) + nameW / 2);
  const top = pictureTop() + (items.first ? px(R.item + R.between) : 0);
  const frames = diagram.boxes.map((_, i): Rect => ({
    x: pad + rail + shift * i,
    y: top + i * pitch,
    w,
    h,
  }));
  const portX = (i: number): number => frames[i]!.x + px(R.pad) + nameW / 2;

  const wires: PicturePart[] = [];
  const wire = (id: string, points: Point[], step: number): number =>
    wires.push({
      id,
      beat: step,
      wire: { points, arrow: true, ink: true, width: READER_LOOK.parts.wire.stroke },
    });
  const tip = px(READER_LOOK.parts.wire.tipGap);
  const order = [...stops].sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(([lane]) => lane);
  if (items.first && order[0] === 0) {
    const x = Math.min(portX(0), items.first.x + items.first.w / 2);
    wire(
      "enter",
      [
        [x, items.first.y + items.first.h],
        [x, top - tip],
      ],
      0,
    );
  }
  for (const { from, to, step } of moves) {
    const a = frames[from]!;
    const b = frames[to]!;
    const id = `${from}>${to}`;
    if (Math.abs(from - to) === 1) {
      const both = moves.some((one) => one.from === to && one.to === from);
      const x = Math.max(portX(from), portX(to)) + (both ? px(R.pair) * (to > from ? -1 : 1) : 0);
      const down: Point[] = [
        [x, a.y + a.h],
        [x, b.y - tip],
      ];
      const up: Point[] = [
        [x, a.y],
        [x, b.y + b.h + tip],
      ];
      wire(id, to > from ? down : up, step);
      continue;
    }
    const x =
      pad + px(R.rail) * (jumps.findIndex((one) => one.from === from && one.to === to) + 0.5);
    const [y0, y1] = [a.y + a.h / 2, b.y + b.h / 2];
    wire(
      id,
      [
        [a.x, y0],
        [x, y0],
        [x, y1],
        [b.x - tip, y1],
      ],
      step,
    );
  }

  const rows = diagram.boxes.flatMap((box, i): PicturePart[] => {
    const frame = frames[i]!;
    const cy = frame.y + h / 2;
    const role = paintColorOf(box.color);
    const step = stops.get(i) ?? 0;
    const lead = leadOf(box);
    const name = { x: frame.x + px(R.pad), y: frame.y + px(R.pad), w: nameW, h: h - px(R.pad) * 2 };
    const from = name.x + (name.w - measured(box.name, "name") - lead) / 2;
    const value = values.get(box.id);
    return [
      {
        id: box.id,
        beat: step,
        box: frame,
        touch: frame,
        tone: "paper",
        weight: READER_LOOK.parts.box.stroke,
        words: [
          ...linesAt(notes[i]!, frame.x + noteX, cy, "note"),
          ...(value ? linesAt([value], frame.x + frame.w - inset, cy, "note", "end") : []),
        ],
        ...(stops.has(i)
          ? { badge: { x: frame.x, y: frame.y, number: order.indexOf(i) + 1 } }
          : {}),
      },
      {
        id: `${box.id}-name`,
        detailId: box.id,
        beat: step,
        box: name,
        ...(role ? { role, tone: "role" as const } : { tone: "sand" as const }),
        weight: 0,
        radius: R.radius,
        glyph: iconAt(box, from + px(ICON / 2), cy),
        words: linesAt([box.name], from + lead, cy, "name"),
      },
    ];
  });
  const height = top + count * pitch - px(R.between) + pad;
  return picture(diagram, width, height, [...items.parts, ...wires, ...rows], diagram.steps.length);
}
