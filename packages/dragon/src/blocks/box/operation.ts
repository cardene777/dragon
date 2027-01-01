import type { Layout, Point, Rect } from "../../layout/scene";
import { currentDesign } from "../../look/design";
import { READER_LOOK } from "../../look/typography";
import type { ColorKey } from "../../look/values";
import type { DiagramModel } from "../../schema";
import type { DetailFacts } from "../pop/reader-fields";
import {
  inColumns,
  numberColumns,
  numberRow,
  type Numbers,
  type NumberTints,
  type NumberRow,
} from "./numbers";
import {
  iconAt,
  linesAt,
  measured,
  picture,
  pictureTop,
  px,
  rowsOf,
  type PartLayout,
  type PicturePart,
} from "./picture";

export type OperationLink = {
  from: string;
  to: string;
  points: Point[];
  step: number;
  event: number;
  label?: string;
  description?: string;
  code?: string;
  item?: string;
  items?: readonly string[];
  movement?: "money" | "request";
};

export type OperationLayout = PartLayout & {
  facts: DetailFacts[];
  links: OperationLink[];
};

export function operationLook(legacy: boolean) {
  return legacy ? undefined : currentDesign().operation;
}

/** 箱の種類ごとの塗り方 */
export type Paint = {
  role?: ColorKey;
  mode: "head" | "rim" | "full";
  pattern?: "none" | "stripes" | "dots";
  ink?: ColorKey;
  rim?: ColorKey;
  dashed?: boolean;
};

export function painted(
  tile: PicturePart,
  rect: Rect,
  header: number,
  paint: Paint,
): PicturePart[] {
  const { words, glyph, badge, ...face } = tile;
  const whole = header >= rect.h - 1;
  const pattern = paint.pattern === "none" ? undefined : paint.pattern;
  const corner = tile.radius;
  return [
    {
      ...face,
      ...(paint.mode === "full" ? { tone: "role" as const, role: paint.role } : {}),
      weight: 0,
    },
    ...(paint.mode === "rim" && !pattern
      ? []
      : [
          {
            id: tile.id + "-head",
            detailId: tile.id,
            beat: tile.beat,
            role: paint.role,
            tone:
              paint.mode === "rim"
                ? ("paper" as const)
                : paint.role
                  ? ("role" as const)
                  : ("sand" as const),
            weight: 0,
            radius: corner,
            box: {
              x: rect.x,
              y: rect.y,
              w: rect.w,
              h: whole ? rect.h : header,
            },
            topRounded: true,
            square: !whole,
            stripes: pattern ? paint.role : undefined,
            pattern,
          },
        ]),
    {
      id: tile.id + "-edge",
      detailId: tile.id,
      beat: tile.beat,
      box: rect,
      tone: "outline",
      weight: tile.weight,
      rim: paint.rim,
      rimDashed: paint.dashed,
    },
    {
      id: tile.id + "-name",
      detailId: tile.id,
      beat: tile.beat,
      wordInk: paint.ink,
      words,
      glyph,
      badge,
    },
  ];
}

export function operationTile(
  item: { id: string; name: string; sub?: string; icon?: string },
  rect: Rect,
  options: {
    beat?: number;
    role?: ColorKey;
    focus?: boolean;
    number?: number;
    round?: number;
    header?: number;
    fieldHeight?: number;
    glyphInset?: number;
    center?: boolean;
    textLeading?: number;
    /** 名前の下に空きが在る箱で、行を上下の真ん中へ寄せる時の、行を置ける下の端 */
    centerRowsTo?: number;
    numbers?: Numbers;
    tints?: NumberTints;
    paint?: Paint;
    rows?: {
      name: string;
      value: string;
      changed?: boolean;
      /** 行のまとまりの見出し。上に空きを取り、上の線を引かない */
      heading?: boolean;
      /** 数字の見せ方の試作。前の値と、増減 */
      before?: string;
      diff?: string;
      /** 数字でなく言葉の行 */
      plain?: boolean;
      replayValues?: NumberRow["replayValues"];
      replayDiffs?: NumberRow["replayDiffs"];
    }[];
  } = {},
): PicturePart[] {
  const { icon, gap, padding, stroke, focus } = READER_LOOK.parts.box;
  const inner = px(padding);
  const iconRoom = item.icon ? px(icon + gap * 2) : 0;
  const width = rect.w - inner * 2 - iconRoom;
  const title = rowsOf(item.name, "name", width);
  const sub = rowsOf(item.sub, "note", width);
  const header = px(options.header ?? READER_LOOK.operation.minHeight);
  const desk = options.header !== undefined || options.rows?.length ? header : rect.h;
  const cy = rect.y + desk / 2;
  const line = px(options.textLeading ?? READER_LOOK.type.name + gap);
  const nameAt = cy - ((sub.length + title.length - 1) * line) / 2;
  const tx = options.center ? rect.x + rect.w / 2 : rect.x + inner + iconRoom;
  const align = options.center ? "middle" : undefined;
  const role = options.role;
  const beat = options.beat ?? 0;
  const tile: PicturePart = {
    id: item.id,
    beat,
    box: rect,
    touch: rect,
    role,
    tone: role ? "role" : "paper",
    weight: options.focus ? focus : stroke,
    ...(options.round === undefined ? {} : { radius: options.round }),
    glyph: iconAt(
      item,
      options.glyphInset === undefined
        ? tx - (iconRoom + px(gap)) / 2
        : rect.x + inner + options.glyphInset,
      cy,
    ),
    words: [
      ...linesAt(title, tx, nameAt + ((title.length - 1) * line) / 2, "name", align),
      ...linesAt(
        sub,
        tx,
        nameAt + title.length * line + ((sub.length - 1) * line) / 2,
        "note",
        align,
      ),
    ],
    ...(options.number === undefined
      ? {}
      : {
          badge: { x: rect.x, y: rect.y, number: options.number, main: options.focus },
        }),
  };
  const rowHeight = px(options.fieldHeight ?? READER_LOOK.operation.fieldRow);
  const count = options.rows?.length ?? 0;
  const headings = options.rows?.filter((row) => row.heading).length ?? 0;
  const above = (i: number) =>
    (options.rows?.slice(0, i + 1).filter((row) => row.heading).length ?? 0) * rowHeight;
  const spare =
    options.centerRowsTo === undefined || !count
      ? 0
      : Math.max(
          0,
          options.centerRowsTo - rect.y - header - count * rowHeight - headings * rowHeight,
        );
  const ruleAt = (id: string, at: number): PicturePart => ({
    id,
    detailId: item.id,
    beat,
    wire: {
      points: [
        [rect.x + inner, at],
        [rect.x + rect.w - inner, at],
      ],
      quiet: true,
      width: READER_LOOK.operation.groupStroke,
    },
  });
  const numbers = options.numbers;
  const plainRows = (options.rows ?? []).filter((row) => !row.heading && !row.plain);
  const columns = numberColumns(plainRows);
  return [
    ...(options.paint ? painted(tile, rect, desk, options.paint) : [tile]),
    ...(spare ? [ruleAt(item.id + "-rule-head", rect.y + header)] : []),
    ...(options.rows ?? []).flatMap((row, i): PicturePart[] => {
      const at = rect.y + header + spare / 2 + i * rowHeight + above(i);
      const left = rect.x + inner;
      const right = rect.x + rect.w - inner;
      const y = at + rowHeight / 2;
      if (inColumns(numbers) && options.tints && !row.heading && !row.plain)
        return [
          ...((spare || options.paint) && !i ? [] : [ruleAt(item.id + "-rule-" + i, at)]),
          ...numberRow(item.id, i, row, columns, left, right, y, numbers, beat, options.tints),
        ];
      return [
        ...((spare && !i) || row.heading ? [] : [ruleAt(item.id + "-rule-" + i, at)]),
        {
          id: item.id + "-field-" + i,
          detailId: item.id,
          beat,
          role: row.changed ? "blue" : undefined,
          words: [
            ...linesAt([row.name], left, y, "note"),
            ...linesAt([row.value], right, y, "note", "end").map((word) => ({
              ...word,
              replayValues: row.replayValues,
            })),
          ],
        },
      ];
    }),
  ];
}

export function operationLength(items: { name: string; sub?: string }[], minimum: number): number {
  const box = READER_LOOK.parts.box;
  return Math.max(
    px(minimum),
    ...items.map(({ name, sub }) =>
      Math.min(
        px(minimum + READER_LOOK.operation.columnGap),
        Math.max(measured(name, "name"), measured(sub, "note")) +
          px(box.padding * 2 + box.icon + box.gap * 2),
      ),
    ),
  );
}

export function operationWire(
  link: OperationLink,
  beat: number,
  options: {
    role?: ColorKey;
    bold?: boolean;
    dashed?: boolean;
    /** 止まった道か戻る道。線は墨のまま、名前だけを赤で書く */
    stopped?: boolean;
    number?: number;
    centerNumberLabel?: true;
    labelAt?: Point;
  } = {},
): PicturePart {
  const { points } = link;
  const middle = Math.floor((points.length - 1) / 2);
  const a = points[middle]!;
  const b = points[middle + 1]!;
  const [x, y] = options.labelAt ?? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const vertical = Math.abs(a[1] - b[1]) > Math.abs(a[0] - b[0]);
  const offset = px(READER_LOOK.operation.clearance);
  // 番号と言葉の組を、線の真ん中に置く
  const { diameter, gap: numberGap } = READER_LOOK.parts.number;
  const shift =
    options.centerNumberLabel && options.number !== undefined && link.label && !vertical
      ? px((diameter + numberGap) / 2)
      : 0;
  return {
    id: "wire-" + link.step + "-" + link.event,
    beat,
    role: options.role,
    wire: {
      detail: link.from + ">" + link.to,
      points,
      arrow: true,
      dashed: options.dashed,
      ink: !options.role,
      width: options.bold ? READER_LOOK.operation.moneyStroke : READER_LOOK.parts.wire.stroke,
      ...(link.label
        ? {
            label: {
              text: link.label,
              x: x + (vertical ? offset : shift),
              cy: y - (vertical ? 0 : offset * 2),
              style: "edge",
              ...(options.stopped ? { tint: "rose" as const } : {}),
              ...(vertical ? {} : { align: "middle" }),
            },
          }
        : {}),
    },
    ...(options.number === undefined
      ? {}
      : {
          badge: {
            x:
              x +
              shift -
              (link.label && !vertical
                ? measured(link.label, "edge") / 2 +
                  px(READER_LOOK.parts.number.diameter / 2 + READER_LOOK.parts.number.gap)
                : 0),
            y: y - (vertical ? 0 : offset * 2),
            number: options.number,
            main: options.bold,
          },
        }),
  };
}

export function operationBoard(
  diagram: DiagramModel,
  width: number,
  height: number,
  parts: PicturePart[],
  beats: number,
  facts: DetailFacts[],
  links: OperationLink[],
): OperationLayout {
  return {
    ...picture(diagram, width, height, parts, beats),
    artworkTop: pictureTop() - px(READER_LOOK.parts.number.diameter / 2),
    facts,
    links,
  };
}

export function withOperation<L extends Layout>(base: L, board: OperationLayout): L {
  return {
    ...base,
    width: board.width,
    height: board.height,
    artworkTop: board.artworkTop,
    ...(board.wireLegend ? { wireLegend: board.wireLegend } : {}),
    compact: true,
    presentation: board,
    ...(board.replayShortSteps?.length ? { replayShortSteps: board.replayShortSteps } : {}),
  };
}
