/** 置いた箱と引いた線から、描く処理へ渡す場面を組む。 */
import { readerUnit } from "../../blocks/box/reader";
import { notTakenLegend } from "../../blocks/side-path/legend";
import {
  type EdgeEvent,
  labelStyle,
  labelText,
  markText,
  type Rect,
  type Layout,
  type SceneBox,
  type SceneEdge,
  type SceneEnd,
  type SceneLabel,
  type ScenePath,
  shiftContent,
} from "../scene";
import { exactWidth } from "../measure";
import { READER_LOOK } from "../../look/typography";
import { TYPE } from "../../look/values";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import type { Link, Wire } from "./wire-shapes";
import { type Page, seatWord } from "./wires";

export interface StateLink extends Link {
  /** 段で通る線。無ければ、今回は通らない道 */
  taken: { edge: EdgeEvent; step: number; event: number }[];
}

export interface Placed {
  boxes: SceneBox[];
  wires: Wire<StateLink>[];
  ends: SceneEnd[];
  page: Page;
  lang: NotationLang;
}

/** 始まりか終わりの印と、添えた字が占める所 */
function markRect(end: SceneEnd): Rect {
  const { x, y, r, text, captionBelow } = end;
  if (!text) return { x: x - r, y: y - r, w: r * 2, h: r * 2 };
  const { size } = TYPE.regionNote;
  const w = exactWidth(text, size);
  const [tx, ty] = markText(end);
  return captionBelow
    ? { x: x - Math.max(r, w / 2), y: y - r, w: Math.max(r * 2, w), h: ty - y + r + size * 0.2 }
    : { x: x - r, y: y - r, w: tx + w - x + r, h: r * 2 };
}

export function stateScene(diagram: DiagramModel, placed: Placed): Layout {
  const { boxes, wires, ends, page, lang } = placed;
  const pad = readerUnit(READER_LOOK.padding);
  const edges: SceneEdge[] = [];
  const labels: SceneLabel[] = [];
  const paths: ScenePath[] = [];
  const marks = [...boxes, ...ends.map(markRect)];
  // 線を分けた後の場所で、言葉を置き直す
  for (const wire of wires) wire.word = undefined;
  for (const wire of wires) {
    const { link, points } = wire;
    const others = wires.filter((other) => other !== wire);
    const seat = seatWord(wire, others, marks, page);
    if (seat) wire.word = seat.rect;
    const word = (text: string) => ({
      ...seat!.rect,
      text: labelText(text),
      family: labelStyle(text).family,
      size: readerUnit(READER_LOOK.parts.wire.type),
      color:
        boxes.find((box) => box.id === link.to)?.color === "rose"
          ? ("rose" as const)
          : ("slate" as const),
    });
    for (const { edge, step, event } of link.taken) {
      edges.push({ ...edge, step, event, color: "slate", points });
      if (edge.label && seat) labels.push({ ...word(edge.label), step, event, numbered: true });
    }
    if (!link.taken.length)
      paths.push({
        from: link.from,
        to: link.to,
        points,
        ...(link.label && seat ? { label: word(link.label) } : {}),
      });
  }
  const layout: Layout = {
    kind: diagram.kind,
    reveal: "serial",
    choiceColumns: true,
    ...(paths.length ? { wireLegend: notTakenLegend(lang) } : {}),
    width: 0,
    height: 0,
    boxes,
    edges: edges.sort((a, b) => a.step - b.step || a.event - b.event),
    labels,
    paths,
    ends,
    badges: [],
    regions: [],
    actions: [],
    lifelines: [],
  };
  const words = [...labels, ...paths.flatMap((path) => (path.label ? [path.label] : []))];
  const ys = [
    ...[...boxes, ...words].flatMap((part) => [part.y, part.y + part.h]),
    ...ends.flatMap((end) => [end.y - end.r, end.y + end.r]),
    ...wires.flatMap((wire) => wire.points.map((point) => point[1])),
  ];
  const xs = [
    ...[...boxes, ...words].flatMap((part) => [part.x, part.x + part.w]),
    ...ends.flatMap((end) => [end.x - end.r, end.x + end.r]),
    ...wires.flatMap((wire) => wire.points.map((point) => point[0])),
  ];
  // 言葉と外を回る線まで数えて、紙の左右の真ん中に置く
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  layout.width = Math.max(readerUnit(READER_LOOK.width), right - left + pad * 2);
  layout.height = Math.max(...ys) - Math.min(...ys) + pad * 2;
  shiftContent(layout, (layout.width - left - right) / 2, pad - Math.min(...ys));
  return layout;
}
