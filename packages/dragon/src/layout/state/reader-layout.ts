/** 手書き風の状態遷移図の並べ方。箱の置き方は `seats.ts`、線の引き方は `wires.ts` が決める。 */
import { readerBoxSize, readerUnit as px, readerWireGap } from "../../blocks/box/reader";
import { FIGURE_TEXT } from "../../figure-text";
import { exactWidth } from "../measure";
import { foldedSlot } from "../rows";
import {
  crossesRect,
  edgesOf,
  gapBetween,
  labelText,
  type Layout,
  type Point,
  type Rect,
  type SceneBox,
  type SceneEnd,
} from "../scene";
import { paintBoxColor } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import { LOOK } from "../../look/values";
import type { DiagramModel, StatePath } from "../../schema";
import { type NotationLang, STATE_ENDS } from "../../words";
import { type StateLink, stateScene } from "./reader-scene";
import { fillStateRows, longestPath, type Seat, seatStates } from "./seats";
import { spreadPorts } from "./wire-ports";
import { portOf, type Side, type Wire } from "./wire-shapes";
import { drawWires, type Page } from "./wires";

const isEnd = (id: string) => (STATE_ENDS as readonly string[]).includes(id);
/** 行を 1 つ増やす重み。線の重みと同じ物差しで、短い線のために段を増やしすぎない */
const ROW = 4;
const wordSize = () => px(READER_LOOK.parts.wire.type);

function linksOf(diagram: DiagramModel): StateLink[] {
  const links = new Map<string, StateLink>();
  const add = ({ from, to, label }: StatePath, taken: StateLink["taken"]) => {
    const key = `${from}>${to}`;
    const known = links.get(key);
    if (known) {
      known.taken.push(...taken);
      return;
    }
    const w = label ? exactWidth(labelText(label), wordSize()) + LOOK.label.padX * 2 : 0;
    links.set(key, {
      from,
      to,
      taken,
      ...(label ? { label, word: { w, h: LOOK.label.h } } : {}),
    });
  };
  for (const found of edgesOf(diagram)) add(found.edge, [found]);
  for (const path of diagram.state?.paths ?? []) add(path, []);
  return [...links.values()];
}

/** 自分へ戻る線。空いている下か上の辺で輪にする */
function loopOf(link: StateLink, box: SceneBox, wires: readonly Wire[]): Wire {
  const busy = (side: Side) =>
    wires.some(
      (w) =>
        (w.link.from === box.id && w.out === side) || (w.link.to === box.id && w.into === side),
    );
  const side: Side = busy("bottom") && !busy("top") ? "top" : "bottom";
  const y = portOf(box, side)[1];
  const far = y + (side === "top" ? -1 : 1) * px(READER_LOOK.state.sideRail);
  const reach = box.w / 4;
  return {
    link,
    out: side,
    into: side,
    points: [
      [box.cx + reach, y],
      [box.cx + reach, far],
      [box.cx - reach, far],
      [box.cx - reach, y],
    ],
  };
}

/** 始まりと終わりの印。線の付いていない辺のうち、箱と線に当たらない所に置く */
function endOf(
  link: StateLink,
  box: SceneBox,
  boxes: readonly SceneBox[],
  wires: readonly Wire[],
  page: Page,
  text: string,
): { end: SceneEnd; wire: Wire } {
  const start = isEnd(link.from) && link.from === "start";
  const r = start ? px(READER_LOOK.parts.wire.head / 2) : LOOK.state.end.r;
  const sides: Side[] = start
    ? ["top", "left", "right", "bottom"]
    : ["bottom", "right", "left", "top"];
  const seats = sides.map((side) => {
    const port = portOf(box, side);
    const dx = side === "left" ? -1 : side === "right" ? 1 : 0;
    const dy = side === "top" ? -1 : side === "bottom" ? 1 : 0;
    // 横の線は、上に載る言葉より長くする
    const word = dx && link.word ? link.word.w + px(READER_LOOK.state.wordRoom) : 0;
    const away = Math.max(px(READER_LOOK.flow.endWire), word) + r;
    const at: Point = [port[0] + dx * away, port[1] + dy * away];
    const rim: Point = [at[0] - dx * r, at[1] - dy * r];
    return { side, port, at, rim };
  });
  const free = seats.find(({ side, at }) => {
    const mark: Rect = { x: at[0] - r, y: at[1] - r, w: r * 2, h: r * 2 };
    return (
      mark.x >= page.left &&
      mark.x + mark.w <= page.right &&
      boxes.every((other) => gapBetween(mark, other) >= px(8)) &&
      wires.every(
        (wire) =>
          !crossesRect(wire.points, mark, -px(8)) &&
          !(wire.link.from === box.id && wire.out === side) &&
          !(wire.link.to === box.id && wire.into === side),
      )
    );
  });
  const { side, port, at, rim } = free ?? seats[0]!;
  return {
    end: {
      kind: start ? "start" : "finish",
      x: at[0],
      y: at[1],
      r,
      ghost: false,
      text,
      box: box.id,
      ...(side === "left" || side === "right" ? { captionBelow: true as const } : {}),
    },
    wire: { link, out: side, into: side, points: start ? [rim, port] : [port, rim] },
  };
}

/** 列の左端の、1 列目の左端からの長さ */
const leftOf = (w: number, gaps: readonly number[], col: number) =>
  gaps.slice(0, col).reduce((sum, gap) => sum + w + gap, 0);

export function readerState(diagram: DiagramModel, lang: NotationLang): Layout {
  const look = READER_LOOK.state;
  const pad = px(READER_LOOK.padding);
  const links = linksOf(diagram);
  const inner = links.filter((link) => !isEnd(link.from) && !isEnd(link.to));
  const walked = inner.filter((link) => link.taken.length);
  const reached = new Set(links.flatMap((l) => (l.taken.length ? [l.from, l.to] : [])));
  const main = longestPath(
    diagram.boxes.map((box) => box.id),
    walked,
  );
  const rest = diagram.boxes.map((box) => box.id).filter((id) => !main.includes(id));
  const rowsAsked = diagram.placement?.rows;
  const columns = rowsAsked?.length
    ? Math.max(1, ...rowsAsked.map(({ cells }) => cells.length))
    : Math.min(main.length, look.columns);

  const sizes = new Map(diagram.boxes.map((box) => [box.id, readerBoxSize(box.name, box.sub)]));
  const natural = Math.max(...[...sizes.values()].map((size) => size.w));
  const h = Math.max(...[...sizes.values()].map((size) => size.h));
  // 隣り合う列の間ごとの、一番長い言葉
  const words = Array.from({ length: columns - 1 }, (_, col) =>
    Math.max(
      0,
      ...inner.map((link) => {
        const [i, j] = [main.indexOf(link.from), main.indexOf(link.to)];
        if (i < 0 || j !== i + 1) return 0;
        const [a, b] = [foldedSlot(i, columns), foldedSlot(j, columns)];
        return a.row === b.row && Math.min(a.col, b.col) === col ? (link.word?.w ?? 0) : 0;
      }),
    ),
  );
  const even = (gaps: number[]) => gaps.map(() => Math.max(...gaps));
  const roomy = even(words.map(readerWireGap));
  const tight = words.map((word) => Math.max(readerWireGap(0), word + px(look.wordRoom)));

  const boxesAt = (seats: ReadonlyMap<string, Seat>, w: number, gaps: number[]): SceneBox[] => {
    const rows = [...new Set([...seats.values()].map((seat) => seat.row))].sort((a, b) => a - b);
    return diagram.boxes.flatMap((box) => {
      const seat = seats.get(box.id);
      if (!seat) return [];
      const size = sizes.get(box.id)!;
      const cx = pad + w / 2 + leftOf(w, gaps, seat.col);
      const cy = pad + h / 2 + rows.indexOf(seat.row) * (h + px(look.rowGap));
      return [
        {
          ...box,
          color: paintBoxColor(box) ?? "slate",
          cx,
          cy,
          w,
          h: size.h,
          x: cx - w / 2,
          y: cy - size.h / 2,
          ...(reached.has(box.id) ? {} : { off: true as const }),
        },
      ];
    });
  };
  const pageOf = (w: number, gaps: number[]): Page => ({
    left: pad - px(look.overhang),
    right: pad + leftOf(w, gaps, columns - 1) + w + px(look.overhang),
  });
  const wide = Math.max(px(look.box), natural);
  const seats = seatStates(
    main,
    rest,
    columns,
    (seats) => {
      const rows = new Set([...seats.values()].map((seat) => seat.row)).size;
      return drawWires(inner, boxesAt(seats, wide, roomy), pageOf(wide, roomy)).cost + rows * ROW;
    },
    rowsAsked,
  );

  const compose = (w: number, gaps: number[]): Layout => {
    const page = pageOf(w, gaps);
    const boxes = boxesAt(seats, w, gaps);
    const at = new Map(boxes.map((box) => [box.id, box]));
    const wires: Wire<StateLink>[] = drawWires(inner, boxes, page).wires;
    spreadPorts(wires);
    for (const link of inner)
      if (link.from === link.to) wires.push({ ...loopOf(link, at.get(link.from)!, wires), link });
    const ends: SceneEnd[] = [];
    for (const link of links.filter((link) => !inner.includes(link))) {
      const box = at.get(isEnd(link.from) ? link.to : link.from);
      if (!box) continue;
      const text = isEnd(link.from) ? "" : FIGURE_TEXT[lang].end;
      const { end, wire } = endOf(link, box, boxes, wires, page, text);
      ends.push(end);
      wires.push({ ...wire, link });
    }
    return stateScene(diagram, { boxes, wires, ends, page, lang });
  };
  // 紙の幅に収まるまで、箱の間、箱の幅の順に詰める。字の大きさは変えない
  const paper = px(READER_LOOK.width) + 0.01;
  let best = compose(wide, roomy);
  for (const gaps of [even(tight), tight]) {
    if (best.width <= paper) break;
    const full = compose(wide, gaps);
    const over = Math.max(0, full.width - paper);
    const fitted = over
      ? compose(Math.max(natural, wide - over / Math.max(1, columns - 1)), gaps)
      : full;
    if (fitted.width < best.width) best = fitted;
  }
  return {
    ...best,
    positionAuthoredCaptions: true,
    ...(rowsAsked?.length ? { placementRows: fillStateRows(rowsAsked, seats, columns) } : {}),
  };
}
