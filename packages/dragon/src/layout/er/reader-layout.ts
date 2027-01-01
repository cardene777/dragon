/**
 * 手書き風の表どうしの関係の図の並べ方。
 *
 * 表の幅と行の高さを全部そろえ、置き場所 (`reader-place.ts`) と線の道 (`reader-routes.ts`) を選ぶ。
 * 同じ項目を指す線は途中から1本になるので、描く線は分かれ目で切り、どの結びが通るかを1切れごとに持つ。
 */
import { readerUnit } from "../../blocks/box/reader";
import { textWidth } from "../measure";
import { placedRects, placedWire, port } from "../placement";
import { geometryAsked } from "../placement-options";
import { forksOf, piecesOf, wireCorners } from "../shared-wires";
import type { Point, SceneEdge } from "../scene";
import { paintColorOf } from "../../look/color-role";
import { currentDesign } from "../../look/design";
import { READER_LOOK } from "../../look/typography";
import { FREE_PLACEMENT } from "../../look/grid-placement";
import type { ColorKey } from "../../look/values";
import type { DiagramModel, DiagramEvent } from "../../schema";
import { DEFAULT_LANG, type NotationLang } from "../../words";
import { type ErLayout, type ErLink, type ErTableBox, erFieldOf, erTableOf } from "../../kinds/er/layout";
import { broken, crossingsOf, lineColors } from "./reader-cross";
import { type Bond, placeTables } from "./reader-place";
import { erChanges } from "./reader-change";
import { tableType } from "./reader-type";

const R = READER_LOOK.tables;

export interface ErPiece {
  points: Point[];
  /** この切れを通る結び。`<始まり>><終わり>` */
  pairs: string[];
  color: ColorKey;
  /** 交わる所の弧の手前と先で分けた線。隣り合う切れの端の間を、弧で飛び越える */
  parts: Point[][];
}

export interface ErFork {
  at: Point;
  pairs: string[];
  color: ColorKey;
}

type Edge = Extract<DiagramEvent, { type: "edge" }>;
type FieldBond = Bond & { ref: string; single: boolean };

function authoredTables(
  diagram: DiagramModel,
  source: NonNullable<DiagramModel["er"]>["tables"],
  bonds: readonly FieldBond[],
  placed: ReturnType<typeof placeTables>,
  head: number,
  row: number,
) {
  const unit = currentDesign().type?.unit ?? 1;
  const boxes = placed.seats.map((seat, i) => ({ ...seat, id: source[i]!.id }));
  const asked = geometryAsked(diagram, source);
  const written = new Map<string, Edge>();
  for (const step of diagram.steps)
    for (const event of step.events)
      if (event.type === "edge" && (event.out || event.in || event.via))
        written.set(`${event.from}>${event.to}`, event);
  if (!asked && !written.size) return { ...placed, authored: false };
  const rects = asked
    ? placedRects(
        boxes,
        new Map(source.map((table) => [table.id, table])),
        diagram.placement,
        bonds.map(({ from, to }) => ({ from: boxes[from]!.id, to: boxes[to]!.id })),
        unit,
        FREE_PLACEMENT,
      )
    : new Map(boxes.map((box) => [box.id, box]));
  const seats = boxes.map((box, i) => {
    const at = rects.get(box.id)!;
    return { ...at, col: box.col, h: Math.max(at.h, head + source[i]!.fields.length * row) };
  });
  const byId = new Map(source.map((table, i) => [table.id, seats[i]!]));
  const points = bonds.map((bond, i) => {
    const a = seats[bond.from]!;
    const b = seats[bond.to]!;
    const forward = written.get(`${bond.ref}>${bond.key}`);
    const backward = written.get(`${bond.key}>${bond.ref}`);
    const spec = forward ?? backward;
    if (!asked && !spec) return placed.points[i]!;
    const out = (forward ? spec?.out : spec?.in) ?? (a.x <= b.x ? "right" : "left");
    const into = (forward ? spec?.in : spec?.out) ?? (a.x < b.x ? "left" : "right");
    const endpoint = (seat: typeof a, side: typeof out, dy: number): Point =>
      side === "right" || side === "left"
        ? [side === "right" ? seat.x + seat.w : seat.x, seat.y + dy]
        : port(seat, side);
    return placedWire(
      a,
      b,
      { out, in: into, via: spec?.via },
      unit,
      spec?.via ? byId.get(spec.via.box) : undefined,
      seats.filter((seat) => seat !== a && seat !== b),
      { start: endpoint(a, out, bond.fromY), end: endpoint(b, into, bond.toY) },
    );
  });
  const pad = readerUnit(READER_LOOK.padding);
  const minX = Math.min(
    ...seats.map((seat) => seat.x),
    ...points.flatMap((path) => path.map(([x]) => x)),
  );
  const dx = Math.max(0, pad - minX);
  return {
    authored: true,
    seats: seats.map((seat) => ({ ...seat, x: seat.x + dx })),
    points: points.map((path) => path.map(([x, y]): Point => [x + dx, y])),
    width: Math.max(
      placed.width,
      Math.max(
        ...seats.map((seat) => seat.x + seat.w),
        ...points.flatMap((path) => path.map(([x]) => x)),
      ) +
        dx +
        pad,
    ),
  };
}

const legendOf = (
  linked: boolean,
  changed: boolean,
  lang: NotationLang,
): NonNullable<ErLayout["wireLegend"]> => [
  ...(changed
    ? [{ label: lang === "ja" ? "書き換わる値" : "Changed", swatch: "amber" as const }]
    : []),
  ...(linked
    ? [
        { label: lang === "ja" ? "1行だけ" : "One row", end: "one" as const },
        { label: lang === "ja" ? "何行も" : "Many rows", end: "many" as const },
      ]
    : []),
];

export function readerEr(diagram: DiagramModel, lang: NotationLang = DEFAULT_LANG): ErLayout {
  const px = readerUnit;
  const source = diagram.er?.tables ?? [];
  const index = new Map(source.map((t, i) => [t.id, i]));
  const marked = source.some((t) => t.fields.some((f) => f.key || f.ref));
  const markRoom = marked ? px(R.mark + R.markGap) : 0;
  const pad = px(R.pad);
  const type = tableType();
  const changes = erChanges(diagram);
  const head = px(R.header);
  const row = px(R.row);
  const w = Math.max(
    px(R.width),
    ...source.flatMap((t) => [
      pad * 2 + textWidth(t.name, type.title) + (t.icon ? px(R.headIcon + R.markGap) : 0),
      ...t.fields.map(
        (f) =>
          pad * 2 +
          markRoom +
          textWidth(f.name, type.field) +
          px(R.valueGap) +
          textWidth(changes.get(`${t.id}.${f.name}`)?.shown ?? f.value, type.value),
      ),
    ]),
  );
  const rowY = (ref: string): number => {
    const k =
      source[index.get(erTableOf(ref)) ?? 0]?.fields.findIndex((f) => f.name === erFieldOf(ref)) ??
      0;
    return head + (k + 0.5) * row;
  };
  const bonds = source.flatMap((t, from) =>
    t.fields.flatMap((f): FieldBond[] => {
      const to = f.ref === undefined ? undefined : index.get(erTableOf(f.ref));
      if (f.ref === undefined || to === undefined) return [];
      const ref = `${t.id}.${f.name}`;
      // 指す項目が表のたった1つの鍵なら、同じ番号の行は1行しか無い
      const single = Boolean(f.key) && t.fields.filter((one) => one.key).length === 1;
      return [{ from, to, fromY: rowY(ref), toY: rowY(f.ref), key: f.ref, ref, single }];
    }),
  );
  const automatic = placeTables(
    source.map((t) => ({ h: head + t.fields.length * row })),
    bonds,
    {
      width: px(READER_LOOK.width),
      w,
      margin: px(READER_LOOK.padding),
      rowGap: px(R.rowGap),
      gap: px(R.gap),
      widest: px(R.widest),
      side: px(R.side),
      lane: px(R.lane),
      channel: px(R.lane),
      clear: px(R.clear),
      row,
    },
    {
      gap: px(R.tight.gap),
      side: px(R.tight.side),
      lane: px(R.tight.lane),
      channel: px(R.tight.lane),
    },
  );
  const placed = authoredTables(diagram, source, bonds, automatic, head, row);
  const paths = placed.points.map(wireCorners);
  const high = Math.min(
    ...placed.seats.map((s) => s.y),
    ...paths.flatMap((p) => p.map(([, y]) => y - px(R.lane))),
  );
  const down = px(READER_LOOK.padding) - high;
  const lift = (points: Point[]): Point[] => points.map(([x, y]) => [x, y + down]);
  const paint = (i: number): ColorKey => paintColorOf(source[i]!.color) ?? "blue";

  const written = new Map(
    diagram.steps.flatMap((step) =>
      step.events.flatMap((e) => (e.type === "edge" ? [[`${e.from}>${e.to}`, true] as const] : [])),
    ),
  );
  const pairOf = (bond: (typeof bonds)[number]): string =>
    written.has(`${bond.key}>${bond.ref}`) ? `${bond.key}>${bond.ref}` : `${bond.ref}>${bond.key}`;
  const links: ErLink[] = bonds.map((bond, i) => {
    const points = lift(paths[i]!);
    const first = points[0]!;
    const last = points.at(-1)!;
    return {
      from: bond.ref,
      to: bond.key,
      points,
      many: first,
      one: last,
      manyDir: points[1]![0] > first[0] ? 1 : -1,
      oneDir: points.at(-2)![0] > last[0] ? 1 : -1,
      ...(bond.single ? { single: true as const } : {}),
    };
  });
  const strands = [...new Set(bonds.map((bond) => bond.key))].flatMap((key) =>
    piecesOf(
      key,
      bonds.flatMap((bond, i) =>
        bond.key === key ? [{ points: links[i]!.points, pair: pairOf(bond) }] : [],
      ),
    ),
  );
  const crossings = crossingsOf(strands);
  const colors = lineColors(
    strands,
    crossings,
    new Map(bonds.map((bond) => [bond.key, paint(bond.to)])),
    R.lines,
    px(R.lane) * 1.5,
  );
  const colorOf = (key: string): ColorKey => colors.get(key) ?? paint(index.get(erTableOf(key))!);
  const pieces = strands.map((strand, i): ErPiece => ({
    points: strand.points,
    pairs: strand.pairs,
    color: colorOf(strand.key),
    parts: broken(strand, i, crossings, px(R.hop)),
  }));
  const forks = forksOf(strands).map(({ at, key, pairs }): ErFork => ({
    at,
    pairs,
    color: colorOf(key),
  }));
  const tables: ErTableBox[] = source.map((t, i) => {
    const seat = placed.seats[i]!;
    const y = seat.y + down;
    return {
      id: t.id,
      name: t.name,
      color: paint(i),
      ...(t.icon ? { icon: t.icon } : {}),
      x: seat.x,
      y,
      w: seat.w,
      h: seat.h,
      markX: seat.x + pad + px(R.mark) / 2,
      nameX: seat.x + pad + markRoom,
      valueX: seat.x + seat.w - pad,
      rows: t.fields.map((f, k) => {
        const own = f.ref ?? (f.key ? `${t.id}.${f.name}` : undefined);
        const top = y + head + k * row;
        return {
          field: f.name,
          x: seat.x,
          y: top,
          w: seat.w,
          h: row,
          cy: top + row / 2,
          ...(f.ref !== undefined
            ? { mark: "ref" as const }
            : f.key
              ? { mark: "key" as const }
              : {}),
          ...(own === undefined ? {} : { match: colorOf(own) }),
          ...(changes.has(`${t.id}.${f.name}`)
            ? { changed: changes.get(`${t.id}.${f.name}`)!.shown }
            : {}),
        };
      }),
    };
  });
  const edges = diagram.steps.flatMap((step, s) =>
    step.events.flatMap((e, k): SceneEdge[] => {
      if (e.type !== "edge") return [];
      const link = links.find(
        (l) => (l.from === e.from && l.to === e.to) || (l.from === e.to && l.to === e.from),
      );
      if (!link) return [];
      const forward = link.from === e.from;
      const value = source[index.get(erTableOf(e.from)) ?? -1]?.fields.find(
        (f) => f.name === erFieldOf(e.from),
      )?.value;
      return [
        {
          step: s,
          event: k,
          from: e.from,
          to: e.to,
          points: forward ? link.points : [...link.points].reverse(),
          color: "slate",
          carry: value ? { kind: "tag", text: value } : e.carry,
          stageFrom: erTableOf(e.from),
          stageTo: erTableOf(e.to),
          ownTip: true,
        },
      ];
    }),
  );
  const bottom = Math.max(
    ...tables.map((t) => t.y + t.h),
    ...links.flatMap((l) => l.points.map(([, y]) => y)),
  );
  return {
    kind: "er",
    compact: true,
    reveal: "parallel",
    fixedWires: true,
    // 段の数だけ伸ばす。足りないと、描く処理が手書き風の線を使わない
    revealLimit: Math.max(
      currentDesign().reveal?.longest ?? 15,
      1.3 * diagram.steps.reduce((sum, one) => sum + Math.max(1, one.events.length), 0) + 1.4,
    ),
    artworkTop:
      Math.min(...tables.map((t) => t.y), ...links.flatMap((l) => l.points.map(([, y]) => y))) - 1,
    width: placed.width,
    height: bottom + px(READER_LOOK.padding),
    regions: [],
    boxes: [],
    lifelines: [],
    edges,
    labels: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
    tables,
    links,
    pieces,
    forks,
    notes: [],
    ...(placed.authored ? { placementInspection: { boxes: tables, edges, labels: [] } } : {}),
    ...(links.length || changes.size
      ? { wireLegend: legendOf(links.length > 0, changes.size > 0, lang) }
      : {}),
  };
}
