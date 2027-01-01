/**
 * 部品の対応の図 (`pairs`、#4178) の並べ方。
 *
 * 2 つの列の部品を書いた順に上から並べ、対になる 2 つの部品を同じ行に揃える。対の線は左の部品の右の縁から右の部品の左の縁へ引く横の線で、
 * 中身の札を線の中ほどに置く。`[look: middle]` は列の間を真ん中の列にし、中身の札をその中に置く。
 * 例の札の組は部品の外側の横に置き、違う所の帯は対の行の下に左右の列に跨って置く。
 * 枠の幅に狭い幅を渡した時は、左の列を上に、右の列を下に重ね、対の線を右の道に通して縦に結び、中身の札を右の部品の下に置く。
 * 描き方 (`render/pairs.ts`) を読まない
 */
import { textWidth } from "../../layout/measure";
import type { Layout, Point, Rect } from "../../layout/scene";
import { wrap } from "../../layout/wrap";
import { WRAP } from "../../look/values";
import { PAIRS_LOOK, PAIRS_TYPE } from "../../look/pairs";
import type { PairsPart, PairsSpec, PairsStepEvent } from "../../pairs/types";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import type { KindOptions } from "../kind-parts";

const L = PAIRS_LOOK;
const T = PAIRS_TYPE;

/** 図に出す字。言葉ごとに持つ */
export const PAIRS_TEXT = {
  ja: { example: "例", middle: "同じ形" },
  en: { example: "Example", middle: "Same shape" },
} as const;

export type PairsWords = (typeof PAIRS_TEXT)[NotationLang];

/** 列。`head` は見出しの帯 */
export interface PairsSideSeat extends Rect {
  id: string;
  name: string;
  head: Rect;
}

/** 部品の札。`lines` と `noteLines` は折った名前と説明、`paired` は対になった段 */
export interface PairsPartSeat extends Rect {
  id: string;
  name: string;
  side: string;
  lines: string[];
  noteLines: string[];
  paired?: number;
  event?: number;
}

/** 対。`points` は最初が左の部品、最後が右の部品の側の線、`label` は中身の札 */
export interface PairsJoin {
  left: string;
  right: string;
  step: number;
  event: number;
  points: Point[];
  label: Rect & { lines: string[] };
}

/** 例の札の組。`box` は組の全体、`head` は見出しの左の基準点 */
export interface PairsExampleSeat {
  part: string;
  step: number;
  event: number;
  box: Rect;
  head: Point;
  before: Rect & { text: string };
  after: Rect & { text: string };
}

/** 違う所の帯。`link` は帯から関わる対の線へ引く線、`leftLines` と `rightLines` は折った左右の文 */
export interface PairsDifferSeat extends Rect {
  name: string;
  step: number;
  event: number;
  of: string;
  link: Point[];
  leftLines: string[];
  rightLines: string[];
  /** 左の文と右の文の置き場。狭い幅では上下に重ねる */
  leftAt: Point;
  rightAt: Point;
  neqAt: Point;
}

export interface PairsLayout extends Layout {
  kind: "pairs";
  look: "lines" | "middle";
  narrow: boolean;
  words: PairsWords;
  sides: PairsSideSeat[];
  parts: PairsPartSeat[];
  pairs: PairsJoin[];
  middle?: Rect & { head: Rect };
  examples: PairsExampleSeat[];
  differs: PairsDifferSeat[];
}

/** 段の中の出来事を、段の番号と段の中の番号を添えて並べる */
function eventsOf(
  steps: DiagramModel["steps"],
): { step: number; index: number; event: PairsStepEvent }[] {
  return steps.flatMap((step, s) =>
    step.events.map((event, index) => ({ step: s, index, event: event as PairsStepEvent })),
  );
}

/** 部品の札の名前と説明の行と高さ */
function partBox(part: PairsPart, w: number): { lines: string[]; noteLines: string[]; h: number } {
  const room = w - L.part.padX * 2;
  const lines = wrap(part.name, T.part, room);
  const noteLines = part.note === undefined ? [] : wrap(part.note, T.note, room);
  return {
    lines,
    noteLines,
    h: Math.max(
      L.part.minH,
      L.part.padY * 2 + lines.length * L.part.lineH + noteLines.length * L.part.noteH,
    ),
  };
}

/** 中身の札の行と大きさ */
function labelBox(text: string, w: number): { lines: string[]; w: number; h: number } {
  const lines = wrap(text, T.label, w - L.label.padX * 2);
  return {
    lines,
    w: Math.ceil(Math.max(...lines.map((line) => textWidth(line, T.label))) + L.label.padX * 2),
    h: lines.length * L.label.lineH + L.label.padY * 2,
  };
}

/** 例の札の組の幅 */
const exampleWidth = (before: string, after: string, words: PairsWords): number =>
  Math.ceil(
    Math.max(
      textWidth(before, T.example),
      textWidth(after, T.example),
      textWidth(words.example, T.exampleHead),
    ) +
      L.example.padX * 2,
  );

/** 例の札の組の高さ */
const EXAMPLE_H = L.example.head + L.example.h * 2 + L.example.gapY;

/** 例の札の組を (`x`, `y`) に置く */
function exampleAt(
  part: string,
  step: number,
  event: number,
  before: string,
  after: string,
  x: number,
  y: number,
  w: number,
): PairsExampleSeat {
  return {
    part,
    step,
    event,
    box: { x, y, w, h: EXAMPLE_H },
    head: [x, y + L.example.head - L.example.gapY],
    before: { x, y: y + L.example.head, w, h: L.example.h, text: before },
    after: {
      x,
      y: y + L.example.head + L.example.h + L.example.gapY,
      w,
      h: L.example.h,
      text: after,
    },
  };
}

/** 違う所の帯の文の行と高さ。`half` は左右の文を並べる時の片方の幅、`stack` は上下に重ねるか */
function differBox(
  left: string,
  right: string,
  w: number,
  stack: boolean,
): { leftLines: string[]; rightLines: string[]; h: number } {
  const D = L.differ;
  const room = stack ? w - D.padX * 2 : (w - D.padX * 2 - D.neqW) / 2;
  const leftLines = wrap(left, T.differ, room);
  const rightLines = wrap(right, T.differ, room);
  const body = stack
    ? (leftLines.length + rightLines.length) * D.lineH + D.lineH
    : Math.max(leftLines.length, rightLines.length) * D.lineH;
  return { leftLines, rightLines, h: D.padY * 2 + D.nameH + body };
}

/** 行。左の部品と右の部品 (どちらかが無い行もある) */
interface Row {
  left?: string;
  right?: string;
}

/** 対になる 2 つの部品を同じ行に揃えながら、列ごとに書いた順に行を組む。対が交わる時は揃えられない部品を 1 つで行にする */
function rowsOf(
  left: readonly string[],
  right: readonly string[],
  partner: ReadonlyMap<string, string>,
): Row[] {
  const rows: Row[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length || j < right.length) {
    const l = left[i];
    const r = right[j];
    if (l === undefined) {
      rows.push({ right: r });
      j++;
      continue;
    }
    if (r === undefined) {
      rows.push({ left: l });
      i++;
      continue;
    }
    const lp = partner.get(l);
    const rp = partner.get(r);
    if (lp === r || (lp === undefined && rp === undefined)) {
      rows.push({ left: l, right: r });
      i++;
      j++;
    } else if (lp === undefined) {
      rows.push({ left: l });
      i++;
    } else if (rp === undefined || right.indexOf(lp) > j) {
      rows.push({ right: r });
      j++;
    } else {
      rows.push({ left: l });
      i++;
    }
  }
  return rows;
}

/** 部品の対応の図を並べる */
export function layoutPairs(
  diagram: DiagramModel,
  lang: NotationLang,
  options: KindOptions,
): PairsLayout {
  const spec: PairsSpec = diagram.pairs ?? { sides: [], parts: [] };
  const words = PAIRS_TEXT[lang];
  const look = spec.look === "middle" ? "middle" : "lines";
  const M = L.margin;
  const [leftSide, rightSide] = spec.sides;
  const leftId = leftSide?.id ?? "";
  const rightId = rightSide?.id ?? "";
  const events = eventsOf(diagram.steps);
  // 対。同じ部品を 2 度結ぶ行は最初の対だけを並べ方に使う
  const partner = new Map<string, string>();
  const joins: { left: string; right: string; text: string; step: number; event: number }[] = [];
  for (const { step, index, event } of events) {
    if (event.type !== "pairs-pair" || partner.has(event.left) || partner.has(event.right))
      continue;
    partner.set(event.left, event.right);
    partner.set(event.right, event.left);
    joins.push({ left: event.left, right: event.right, text: event.text, step, event: index });
  }
  const pairedAt = new Map<string, { step: number; event: number }>();
  for (const j of joins) {
    pairedAt.set(j.left, { step: j.step, event: j.event });
    pairedAt.set(j.right, { step: j.step, event: j.event });
  }
  const examples = events.flatMap(({ step, index, event }) =>
    event.type === "pairs-example" ? [{ ...event, step, index }] : [],
  );
  const differs = events.flatMap(({ step, index, event }) =>
    event.type === "pairs-differ" ? [{ ...event, step, index }] : [],
  );
  const partsBy = new Map(spec.parts.map((p) => [p.id, p]));
  const leftParts = spec.parts.filter((p) => p.side === leftId).map((p) => p.id);
  const rightParts = spec.parts.filter((p) => p.side === rightId).map((p) => p.id);
  const sideW = Math.max(
    textWidth(leftSide?.name ?? "", T.side),
    textWidth(rightSide?.name ?? "", T.side),
  );
  const colW = Math.ceil(
    Math.min(
      Math.max(L.part.maxW, Math.ceil(T.part.size * WRAP.least + L.part.padX * 2)),
      Math.max(
        L.part.minW,
        sideW,
        ...spec.parts.map(
          (p) =>
            Math.max(
              textWidth(p.name, T.part),
              p.note === undefined ? 0 : textWidth(p.note, T.note),
            ) +
            L.part.padX * 2,
        ),
      ),
    ),
  );
  const labelRoom0 = Math.max(L.gap.labelW, T.label.size * WRAP.least) + L.label.padX * 2;
  const labelW = Math.max(0, ...joins.map((j) => labelBox(j.text, labelRoom0).w));
  const middleW = look === "middle" ? textWidth(words.middle, T.middle) : 0;
  const gapOf = (pad: number): number =>
    Math.max(L.gap.min, labelW + pad * 2, middleW > 0 ? middleW + pad * 2 : 0);
  const exW = (side: string): number =>
    Math.max(
      0,
      ...examples
        .filter((e) => partsBy.get(e.part)?.side === side)
        .map((e) => exampleWidth(e.before, e.after, words) + L.example.gap),
    );
  // 本文の段の幅 `fit` を超える時は、列の外の例の札の組を部品の下へ移し、まだ超える時は列の間の余白を詰める。
  // 部品と中身の札は字を折る幅の下限 (`WRAP.least`) より細くできないので詰めない
  const outside = exW(leftId) + exW(rightId);
  const examplesUnder = outside > 0 && M * 2 + outside + colW * 2 + gapOf(L.gap.padX) > L.fit;
  const exOut = (side: string): number => (examplesUnder ? 0 : exW(side));
  const sidesW = M * 2 + exOut(leftId) + exOut(rightId);
  const gapPad = Math.max(
    L.gap.padLeast,
    L.gap.padX - Math.ceil(Math.max(0, sidesW + colW * 2 + gapOf(L.gap.padX) - L.fit) / 2),
  );
  const gapW = gapOf(gapPad);
  const wideW = sidesW + colW * 2 + gapW;
  const narrow = options.width !== undefined && options.width < wideW;
  const seats = new Map<string, PairsPartSeat>();
  const seat = (
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    box: ReturnType<typeof partBox>,
  ): void => {
    const part = partsBy.get(id);
    if (!part) return;
    const at = pairedAt.get(id);
    seats.set(id, {
      id,
      name: part.name,
      side: part.side,
      lines: box.lines,
      noteLines: box.noteLines,
      x,
      y,
      w,
      h,
      ...(at ? { paired: at.step, event: at.event } : {}),
    });
  };
  const exampleSeats: PairsExampleSeat[] = [];
  const pairs: PairsJoin[] = [];
  const differSeats: PairsDifferSeat[] = [];
  let sides: PairsSideSeat[];
  let middle: PairsLayout["middle"];
  let width: number;
  let height: number;
  if (!narrow) {
    const leftX = M + exOut(leftId);
    const gapX = leftX + colW;
    const rightX = gapX + gapW;
    const top = M + L.side.head;
    const rows = rowsOf(leftParts, rightParts, partner);
    let y = top;
    const labelRoom = look === "middle" ? gapW - gapPad : labelRoom0;
    for (const row of rows) {
      const l = row.left === undefined ? undefined : partsBy.get(row.left);
      const r = row.right === undefined ? undefined : partsBy.get(row.right);
      const lb = l ? partBox(l, colW) : undefined;
      const rb = r ? partBox(r, colW) : undefined;
      const join =
        l && r && partner.get(l.id) === r.id
          ? joins.find((j) => j.left === l.id && j.right === r.id)
          : undefined;
      const label = join ? labelBox(join.text, labelRoom) : undefined;
      const exs = examples.filter((e) => e.part === row.left || e.part === row.right);
      const h = Math.max(
        lb?.h ?? 0,
        rb?.h ?? 0,
        (label?.h ?? 0) + L.label.padY * 2,
        exs.length > 0 && !examplesUnder ? EXAMPLE_H : 0,
      );
      // 部品の下へ移した例の札の組が足す高さ。左と右の部品の下に積む数の多い方で決まる
      const underH = examplesUnder
        ? Math.max(
            0,
            ...[row.left, row.right].map(
              (id) => exs.filter((e) => e.part === id).length * (EXAMPLE_H + L.example.gapY),
            ),
          )
        : 0;
      const stacked = new Map<string, number>();
      if (l && lb) seat(l.id, leftX, y, colW, h, lb);
      if (r && rb) seat(r.id, rightX, y, colW, h, rb);
      for (const e of exs) {
        const onLeft = e.part === row.left;
        const w = examplesUnder
          ? Math.min(colW - L.part.padX, exampleWidth(e.before, e.after, words))
          : exampleWidth(e.before, e.after, words);
        const k = stacked.get(e.part) ?? 0;
        stacked.set(e.part, k + 1);
        exampleSeats.push(
          exampleAt(
            e.part,
            e.step,
            e.index,
            e.before,
            e.after,
            examplesUnder
              ? (onLeft ? leftX : rightX) + L.part.padX
              : onLeft
                ? leftX - L.example.gap - w
                : rightX + colW + L.example.gap,
            examplesUnder
              ? y + h + L.example.gapY + k * (EXAMPLE_H + L.example.gapY)
              : y + (h - EXAMPLE_H) / 2,
            w,
          ),
        );
      }
      if (join && label) {
        const cy = y + h / 2;
        const lw = look === "middle" ? gapW - gapPad : label.w;
        pairs.push({
          left: join.left,
          right: join.right,
          step: join.step,
          event: join.event,
          points: [
            [gapX, cy],
            [rightX, cy],
          ],
          label: {
            x: gapX + gapW / 2 - lw / 2,
            y: cy - label.h / 2,
            w: lw,
            h: label.h,
            lines: label.lines,
          },
        });
      }
      y += h + underH + L.part.gap;
    }
    const rowsBottom = rows.length > 0 ? y - L.part.gap : top;
    // 対の行で結ばれない対 (交わる対) は、2 つの部品の縁を結ぶ線にする
    for (const join of joins) {
      if (pairs.some((p) => p.left === join.left)) continue;
      const a = seats.get(join.left);
      const b = seats.get(join.right);
      if (!a || !b) continue;
      const label = labelBox(join.text, labelRoom);
      const [ay, by] = [a.y + a.h / 2, b.y + b.h / 2];
      pairs.push({
        left: join.left,
        right: join.right,
        step: join.step,
        event: join.event,
        points: [
          [gapX, ay],
          [gapX + gapW / 2, ay],
          [gapX + gapW / 2, by],
          [rightX, by],
        ],
        label: {
          x: gapX + gapW / 2 - label.w / 2,
          y: (ay + by) / 2 - label.h / 2,
          w: label.w,
          h: label.h,
          lines: label.lines,
        },
      });
    }
    let dy = rowsBottom + L.differ.gap;
    const bandX = leftX;
    const bandW = rightX + colW - leftX;
    differs.forEach((d, k) => {
      const box = differBox(d.left, d.right, bandW, false);
      const join = pairs.find((p) => p.left === d.of);
      const lx = gapX + L.differ.padX + k * L.differ.linkStep;
      const link: Point[] = join
        ? [
            [lx, dy],
            [lx, join.points[0]?.[1] ?? dy],
          ]
        : [];
      differSeats.push({
        name: d.name,
        step: d.step,
        event: d.index,
        of: d.of ?? "",
        link,
        leftLines: box.leftLines,
        rightLines: box.rightLines,
        x: bandX,
        y: dy,
        w: bandW,
        h: box.h,
        leftAt: [bandX + L.differ.padX, dy + L.differ.padY + L.differ.nameH],
        rightAt: [bandX + bandW / 2 + L.differ.neqW / 2, dy + L.differ.padY + L.differ.nameH],
        neqAt: [bandX + bandW / 2, dy + L.differ.padY + L.differ.nameH],
      });
      dy += box.h + L.part.gap;
    });
    const bottom = differs.length > 0 ? dy - L.part.gap : rowsBottom;
    sides = [
      {
        id: leftId,
        name: leftSide?.name ?? "",
        x: leftX,
        y: M,
        w: colW,
        h: rowsBottom - M,
        head: { x: leftX, y: M, w: colW, h: L.side.head },
      },
      {
        id: rightId,
        name: rightSide?.name ?? "",
        x: rightX,
        y: M,
        w: colW,
        h: rowsBottom - M,
        head: { x: rightX, y: M, w: colW, h: L.side.head },
      },
    ];
    if (look === "middle")
      middle = {
        x: gapX + gapPad / 4,
        y: M,
        w: gapW - gapPad / 2,
        h: rowsBottom - M,
        head: { x: gapX + gapPad / 4, y: M, w: gapW - gapPad / 2, h: L.side.head },
      };
    width = rightX + colW + exOut(rightId) + M;
    height = bottom + M;
  } else {
    // 狭い幅。左の列を上に、右の列を下に重ね、対の線を右の道に通す
    const W = options.width as number;
    const inner = W - M * 2;
    const laneW = L.lane.pad + Math.max(1, joins.length) * L.lane.gap;
    const w = Math.floor(inner - laneW);
    const laneX = (k: number): number => M + w + L.lane.pad + (joins.length - 1 - k) * L.lane.gap;
    let y = M;
    const placeSide = (
      ids: readonly string[],
      below: (id: string, y: number) => number,
    ): number => {
      y += L.side.head;
      for (const id of ids) {
        const part = partsBy.get(id);
        if (!part) continue;
        const box = partBox(part, w);
        seat(id, M, y, w, box.h, box);
        y += box.h;
        y = below(id, y) + L.part.gap;
      }
      return y - (ids.length > 0 ? L.part.gap : 0);
    };
    const exampleBelow = (id: string, at: number): number => {
      let yy = at;
      for (const e of examples.filter((x) => x.part === id)) {
        const ew = Math.min(w, exampleWidth(e.before, e.after, words));
        exampleSeats.push(
          exampleAt(
            e.part,
            e.step,
            e.index,
            e.before,
            e.after,
            M + L.part.padX,
            yy + L.example.gapY,
            ew,
          ),
        );
        yy += EXAMPLE_H + L.example.gapY;
      }
      return yy;
    };
    const leftTop = y;
    const leftBottom = placeSide(leftParts, exampleBelow);
    y = leftBottom + L.differ.gap;
    const rightTop = y;
    const labels = new Map<string, Rect & { lines: string[] }>();
    const rightBottom = placeSide(rightParts, (id, at) => {
      const join = joins.find((j) => j.right === id);
      let yy = at;
      if (join) {
        const label = labelBox(join.text, w - L.part.padX);
        labels.set(join.left, {
          x: M + L.part.padX,
          y: yy + L.example.gapY,
          w: Math.min(label.w, w - L.part.padX),
          h: label.h,
          lines: label.lines,
        });
        yy += label.h + L.example.gapY;
      }
      return exampleBelow(id, yy);
    });
    joins.forEach((join, k) => {
      const a = seats.get(join.left);
      const b = seats.get(join.right);
      const label = labels.get(join.left);
      if (!a || !b || !label) return;
      const x = laneX(k);
      const [ay, by] = [a.y + a.h / 2, b.y + b.h / 2];
      pairs.push({
        left: join.left,
        right: join.right,
        step: join.step,
        event: join.event,
        points: [
          [a.x + a.w, ay],
          [x, ay],
          [x, by],
          [b.x + b.w, by],
        ],
        label,
      });
    });
    let dy = rightBottom + L.differ.gap;
    differs.forEach((d) => {
      const box = differBox(d.left, d.right, inner, true);
      const join = pairs.find((p) => p.left === d.of);
      const end = join?.points[2];
      const link: Point[] = join && end ? [[end[0], dy], end] : [];
      const textTop = dy + L.differ.padY + L.differ.nameH;
      differSeats.push({
        name: d.name,
        step: d.step,
        event: d.index,
        of: d.of ?? "",
        link,
        leftLines: box.leftLines,
        rightLines: box.rightLines,
        x: M,
        y: dy,
        w: inner,
        h: box.h,
        leftAt: [M + L.differ.padX, textTop],
        neqAt: [M + L.differ.padX, textTop + box.leftLines.length * L.differ.lineH],
        rightAt: [M + L.differ.padX, textTop + (box.leftLines.length + 1) * L.differ.lineH],
      });
      dy += box.h + L.part.gap;
    });
    sides = [
      {
        id: leftId,
        name: leftSide?.name ?? "",
        x: M,
        y: leftTop,
        w,
        h: leftBottom - leftTop,
        head: { x: M, y: leftTop, w, h: L.side.head },
      },
      {
        id: rightId,
        name: rightSide?.name ?? "",
        x: M,
        y: rightTop,
        w,
        h: rightBottom - rightTop,
        head: { x: M, y: rightTop, w, h: L.side.head },
      },
    ];
    width = W;
    height = (differs.length > 0 ? dy - L.part.gap : rightBottom) + M;
  }
  return {
    kind: "pairs",
    look,
    narrow,
    words,
    width: Math.ceil(width),
    height: Math.ceil(height),
    regions: [],
    boxes: [],
    lifelines: [],
    edges: [],
    labels: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
    sides,
    parts: spec.parts.flatMap((p) => {
      const s = seats.get(p.id);
      return s ? [s] : [];
    }),
    pairs,
    ...(middle ? { middle } : {}),
    examples: exampleSeats,
    differs: differSeats,
  };
}
