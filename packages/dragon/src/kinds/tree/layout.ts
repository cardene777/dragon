/**
 * 木の図の置き場所 (#3233)。見た目の元は step 2 で本人が選んだ「根を上」の試作 (`.context/propose/merkle-look/`)。
 *
 * 葉 (`leaf`) と親 (`node`) の出来事を書いた順に辿り、親を持たない最後の箱を根にする。根を上に置き、根からの深さごとに段を下げて並べる。
 * 子を持たない箱 (葉) は書いた順に左から同じ間で並べ、親は最初の子と最後の子の真ん中の上に置く。
 * 子から親への木の線は、子の上端から縦に出て、子の段と親の段の間の高さで横に渡り、親の下端へ縦に入る。
 * 値を持つ葉は箱に値だけを出し、名札を葉の下の札に出す。値を持つ親は値を大きく、名札を小さく出す。値を持たない箱は名札だけを出す。
 * 根の箱は左に枝の絵柄を持ち、ほかの木の箱より大きい。
 *
 * 木でない箱 (`box`) は木の右に、根の上端の高さから縦に並べる。中身の帯は図の下に置く。
 * 親子の箱どうしの線は木の線の上を走り、ほかの線は箱の向き合う辺どうしを結ぶ。
 * 段の番号は、箱が現れる段では最初に現れた箱の左に、線を引く段では最初の線の上に置く。
 *
 * 原本の JSON が書く前の名札を子に持つ時や、もう親を持つ箱を子にする時は、その子を除いて描く。箱と同じ名札の木の箱は描かない。
 */
import { readerParts, currentDesign, boxLook } from "../../look/design";
import {
  pathLegend,
  readerTree,
  type TreeArt,
  type TreePath,
  type TreeReaderBox,
} from "../../layout/tree/reader-layout";
import { DEFAULT_LANG, type NotationLang } from "../../words";
import { readerUnit } from "../../blocks/box/reader";
import { READER_LOOK } from "../../look/typography";
import { APART, type ColorKey, LOOK, type TextStyle, TYPE } from "../../look/values";
import type { Carry, DiagramModel, LabelSide } from "../../schema";
import { textWidth } from "../../layout/measure";
import {
  along,
  badgeBlocked,
  badgeOnPath,
  badgeRect,
  besideSameSpot,
  boxColors,
  boxWidth,
  carrierHalf,
  edgeColor,
  edgesOf,
  gapBetween,
  labelWidth,
  type Layout,
  layoutStrip,
  loopUnder,
  pathLength,
  placeLabel,
  placeSlot,
  askedSide,
  pullApart,
  lineKey,
  type Point,
  type Rect,
  type SceneBadge,
  type SceneBox,
  type SceneEdge,
  type SceneLabel,
  seatCarriers,
  shapedSize,
  slotBoxWidth,
  slotRooms,
  stripBadge,
  stripNeed,
} from "../../layout/scene";

/** 木の箱。`lines` は箱の中の字を上から並べた行で、`baselines` と `styles` は行ごとの基準線の高さと字の形 */
export interface TreePlaced extends Rect {
  icon?: string;
  main?: true;
  id: string;
  name?: string;
  kind: "leaf" | "node";
  /** 根からの深さ。根が 0 */
  depth: number;
  parent?: string;
  children: string[];
  /** 箱を書いた段と、段の中の出来事の番号 */
  step: number;
  event: number;
  hash?: string;
  reached?: true;
  root: boolean;
  cx: number;
  cy: number;
  color: ColorKey;
  lines: string[];
  baselines: number[];
  styles: TextStyle[];
  /** 値を持つ葉の下に置く、名札の札 */
  card?: Rect & { text: string };
  /** 手書き風の箱の中身と塗り方 */
  reader?: TreeReaderBox;
}

/** 子 (`from`) から親 (`to`) への木の線。親を書いた段と出来事で現れる */
export interface TreeLink {
  from: string;
  to: string;
  step: number;
  event: number;
  points: Point[];
}

/** 木の線の上を走る線。`link` は走る木の線の子の名札 */
export interface TreeRun {
  step: number;
  event: number;
  link: string;
}

export interface TreeLayout extends Layout {
  kind: "tree";
  nodes: TreePlaced[];
  links: TreeLink[];
  runs: TreeRun[];
  trails?: Set<string>;
  /** 手書き風の線の切れと、分かれ目 */
  art?: Pick<TreeArt, "pieces" | "joints">;
}


/** 書いた順の木の箱。子は書いた後の、まだ親を持たない木の箱だけを残す */
export interface Grown {
  name?: string;
  note?: string;
  color?: ColorKey;
  icon?: string;
  main?: true;
  id: string;
  kind: "leaf" | "node";
  children: string[];
  step: number;
  event: number;
  hash?: string;
}

function grow(diagram: DiagramModel): { grown: Grown[]; parents: Map<string, string> } {
  const boxes = new Set(diagram.boxes.map((b) => b.id));
  const byId = new Set<string>();
  const parents = new Map<string, string>();
  const grown: Grown[] = [];
  const childrenByParent = new Map<string, string[]>();
  for (const { events } of diagram.steps)
    for (const event of events) {
      if (event.type !== "node" || event.parent === undefined) continue;
      const children = childrenByParent.get(event.parent) ?? [];
      children.push(event.id);
      childrenByParent.set(event.parent, children);
      parents.set(event.id, event.parent);
    }
  diagram.steps.forEach((step, s) => {
    step.events.forEach((e, k) => {
      if ((e.type !== "leaf" && e.type !== "node") || byId.has(e.id) || boxes.has(e.id)) return;
      const children =
        e.type === "node"
          ? e.children === undefined
            ? (childrenByParent.get(e.id) ?? [])
            : [...new Set(e.children)].filter((c) => byId.has(c) && !parents.has(c))
          : [];
      for (const c of children) parents.set(c, e.id);
      grown.push({
        id: e.id,
        ...(e.name !== undefined ? { name: e.name } : {}),
        kind: e.type,
        children,
        step: s,
        event: k,
        ...(e.hash !== undefined ? { hash: e.hash } : {}),
        ...(e.icon ? { icon: e.icon } : {}),
        ...(e.main ? { main: true } : {}),
        ...(e.note ? { note: e.note } : {}),
        ...(e.color ? { color: e.color } : {}),
      });
      byId.add(e.id);
    });
  });
  return { grown, parents };
}

/** 箱の中の字の行と、行ごとの字の形。根は名札を上に値を下に、ほかの箱は値を上に名札を下に置く */
function linesOf(g: Grown, root: boolean): { text: string; style: TextStyle }[] {
  if (g.hash === undefined) return [{ text: g.name ?? g.id, style: TYPE.boxName }];
  if (root)
    return [
      { text: g.name ?? g.id, style: TYPE.rootName },
      { text: g.hash, style: TYPE.rootHash },
    ];
  if (g.kind === "leaf") return [{ text: g.hash, style: TYPE.treeHash }];
  return [
    { text: g.hash, style: TYPE.treeHash },
    { text: g.name ?? g.id, style: TYPE.treeName },
  ];
}

/** 箱どうしの線。縦の範囲が重なれば横に、横の範囲が重なれば縦に、どちらも重ならなければ送る側から縦に出て受ける側の高さで横に入る */
function route(a: Rect, b: Rect): Point[] {
  const i = LOOK.edge.inset;
  const top = Math.max(a.y, b.y);
  const bottom = Math.min(a.y + a.h, b.y + b.h);
  if (bottom > top) {
    const y = (top + bottom) / 2;
    return b.x >= a.x + a.w
      ? [
          [a.x + a.w + i, y],
          [b.x - i, y],
        ]
      : [
          [a.x - i, y],
          [b.x + b.w + i, y],
        ];
  }
  const left = Math.max(a.x, b.x);
  const right = Math.min(a.x + a.w, b.x + b.w);
  if (right > left) {
    const x = (left + right) / 2;
    return b.y >= a.y + a.h
      ? [
          [x, a.y + a.h + i],
          [x, b.y - i],
        ]
      : [
          [x, a.y - i],
          [x, b.y + b.h + i],
        ];
  }
  const ax = a.x + a.w / 2;
  const ty = b.y + b.h / 2;
  return [
    [ax, b.y > a.y ? a.y + a.h + i : a.y - i],
    [ax, ty],
    [b.x > ax ? b.x - i : b.x + b.w + i, ty],
  ];
}

export function layoutTree(diagram: DiagramModel, lang: NotationLang = DEFAULT_LANG): TreeLayout {
  const { margin, gap, box: B, tree: T, badge: BD } = LOOK;
  const design = currentDesign();
  const hand = design.composition?.tree;
  const unit = design.type?.unit ?? 1;
  const { grown, parents } = grow(diagram);
  const tops = grown.filter((g) => !parents.has(g.id));
  const rootId = tops[tops.length - 1]?.id;
  const byId = new Map(grown.map((g) => [g.id, g]));

  // 根からの深さ。親を持たない箱から子へ辿る
  const depth = new Map<string, number>();
  const walk = (id: string, d: number): void => {
    depth.set(id, d);
    for (const c of byId.get(id)?.children ?? []) walk(c, d + 1);
  };
  for (const t of tops) walk(t.id, 0);

  const winners = new Map<string, string>();
  const reached = new Set<string>();
  const trails = new Set<string>();
  const climbed = new Set<string>();
  let previous = new Set<string>();
  if (readerParts())
    for (const [step, stage] of diagram.steps.entries()) {
      const arrivals = new Map<string, { from: string; text: string; event: number }[]>();
      for (const [event, edge] of stage.events.entries()) {
        if (
          edge.type !== "edge" ||
          edge.carry.kind !== "tag" ||
          !byId.get(edge.to)?.children.includes(edge.from)
        )
          continue;
        const list = arrivals.get(edge.to) ?? [];
        list.push({ from: edge.from, text: edge.carry.text, event });
        arrivals.set(edge.to, list);
      }
      if (!arrivals.size) continue;
      for (const [to, incoming] of arrivals) {
        const walk = incoming.find((edge) => previous.has(edge.from)) ?? incoming[0]!;
        trails.add(`${step}:${walk.event}`);
        climbed.add(walk.from);
        if (byId.get(to)?.hash === undefined) winners.set(to, walk.text);
        else
          for (const edge of incoming)
            if (edge !== walk && byId.get(edge.from)?.hash === edge.text) reached.add(edge.from);
      }
      previous = new Set(arrivals.keys());
    }
  const texts = new Map(
    grown.map((g) => {
      const lines = linesOf(g, g.id === rootId);
      const winner = winners.get(g.id);
      return [g.id, winner ? [...lines, { text: winner, style: TYPE.boxSub }] : lines] as const;
    }),
  );
  // 木の外の箱は根の段に置くので、箱の大きさを先に決めて、根の段の高さに渡す
  const rooms = slotRooms(diagram);
  const boxFit = (b: DiagramModel["boxes"][number]) => {
    // 形を持つ箱は、中身が形の内に収まる大きさにする (#3520)
    const fit = shapedSize(
      diagram,
      b.id,
      Math.max(
        boxWidth(diagram, b.id, true),
        slotBoxWidth(rooms.get(b.id), b.icon !== undefined, B.padX),
      ),
      true,
      rooms,
    );
    const h =
      readerParts() && b.icon && b.sub
        ? Math.max(fit.h, READER_LOOK.parts.box.noteHeight / unit)
        : fit.h;
    return { fit, h };
  };
  const stackHeight = diagram.boxes.reduce((sum, b, i) => sum + boxFit(b).h + (i ? gap : 0), 0);
  const path: TreePath = { winners, climbed, reached };
  const art: TreeArt | undefined =
    readerParts() && rootId !== undefined
      ? readerTree(grown, parents, depth, rootId, path, stackHeight)
      : undefined;
  const widest = (id: string): number =>
    Math.max(0, ...(texts.get(id) ?? []).map((line) => textWidth(line.text, line.style)));
  const textX = currentDesign().surface
    ? Math.max(
        T.root.textX,
        T.root.iconX +
          Math.min(T.root.h - 2 * currentDesign().surface!.shortBox.pad, boxLook().icon) +
          currentDesign().surface!.shortBox.gap,
      )
    : T.root.textX;
  const slots = grown.filter((g) => g.children.length === 0);
  const slotGap = hand ? hand.gap / unit : T.slotGap;
  const target = hand
    ? Math.min(
        hand.box,
        (design.composition!.width - 2 * design.composition!.margin) / Math.max(1, slots.length) -
          hand.gap,
      ) / unit
    : 0;
  const ownWidth = (g: Grown): number =>
    hand
      ? Math.max(target, Math.max(widest(g.id), g.icon ? design.box.icon : 0) + design.box.padX * 2)
      : g.id === rootId
        ? Math.max(T.root.w, textX + widest(g.id) + T.root.padR)
        : Math.max(T.w, widest(g.id) + T.padX * 2);
  const compact =
    currentDesign().composition &&
    !diagram.boxes.length &&
    !diagram.strip &&
    grown.every((g) => g.hash === undefined);
  const depthWidths = new Map<number, number>();
  if (compact) {
    for (const g of grown) {
      const row = depth.get(g.id) ?? 0;
      depthWidths.set(row, Math.max(depthWidths.get(row) ?? 0, ownWidth(g)));
    }
  }
  const widthOf = (g: Grown): number => depthWidths.get(depth.get(g.id) ?? 0) ?? ownWidth(g);
  const cardW = (g: Grown): number =>
    Math.max(
      T.card.minW,
      T.card.padX * 2 + T.card.icon + T.card.gap + textWidth(g.name ?? g.id, TYPE.treeCard),
    );
  const hasCard = (g: Grown): boolean => g.kind === "leaf" && g.hash !== undefined;

  // 子を持たない箱を書いた順に左から並べる。間は一番広い箱か札の幅に、隣の箱との間を足した長さ
  const pitch =
    Math.max(
      ...grown
        .filter((g) => g.id !== rootId || g.children.length === 0)
        .map((g) => Math.max(widthOf(g), hasCard(g) ? cardW(g) : 0)),
      hand ? target : T.w,
    ) + slotGap;
  const x0 = hand ? design.composition!.margin / unit : margin + BD.r * 2 + BD.inset;
  const xs = new Map<string, number>();
  slots.forEach((g, i) => xs.set(g.id, x0 + pitch * (i + 0.5)));
  const xOf = (id: string): number => {
    const known = xs.get(id);
    if (known !== undefined) return known;
    const kids = byId.get(id)?.children ?? [];
    const x = (xOf(kids[0] as string) + xOf(kids[kids.length - 1] as string)) / 2;
    xs.set(id, x);
    return x;
  };
  const top0 = margin + T.top;
  const rowHeights: number[] = [];
  const heightOf = (g: Grown) =>
    hand
      ? (g.icon ? design.composition!.iconBox.height : hand.height) / unit +
        ((texts.get(g.id)?.length ?? 1) - 1) * TYPE.boxName.size
      : g.id === rootId
        ? T.root.h
        : T.h;
  if (hand)
    for (const g of grown) {
      const d = depth.get(g.id) ?? 0;
      rowHeights[d] = Math.max(rowHeights[d] ?? 0, heightOf(g));
    }
  const yOf = (d: number): number => top0 + T.root.h / 2 + d * T.row;

  const colors = boxColors(diagram);
  if (art) for (const n of art.nodes) colors.set(n.id, n.color);
  const nodes: TreePlaced[] =
    art?.nodes ??
    grown.map((g) => {
      const root = g.id === rootId;
      const d = depth.get(g.id) ?? 0;
      const cx = xOf(g.id);
      const cy = hand
        ? x0 +
          rowHeights.slice(0, d).reduce((sum, h) => sum + h + hand.rowGap / unit, 0) +
          rowHeights[d]! / 2
        : yOf(d);
      const w = widthOf(g);
      const h = heightOf(g);
      const lines = texts.get(g.id) ?? [];
      const baselines = hand
        ? lines.map(
            (line, i) =>
              cy +
              (g.icon ? (design.box.icon + design.composition!.iconBox.gap / unit) / 2 : 0) +
              (i - (lines.length - 1) / 2) * TYPE.boxName.size +
              line.style.size * 0.35,
          )
        : lines.length === 1
          ? [cy + T.oneY]
          : root
            ? [cy + T.root.nameY, cy + T.root.hashY]
            : [cy + T.hashY, cy + T.nameY];
      const parent = parents.get(g.id);
      const color: ColorKey = root ? T.rootColor : T.color;
      colors.set(g.id, color);
      const cw = cardW(g);
      return {
        id: g.id,
        ...(g.name === undefined ? {} : { name: g.name }),
        kind: g.kind,
        depth: d,
        ...(parent !== undefined ? { parent } : {}),
        children: g.children,
        step: g.step,
        event: g.event,
        ...(g.hash !== undefined ? { hash: g.hash } : {}),
        root,
        ...(reached.has(g.id) ? { reached: true as const } : {}),
        ...(g.icon ? { icon: g.icon } : {}),
        ...(g.main ? { main: true } : {}),
        x: cx - w / 2,
        y: cy - h / 2,
        w,
        h,
        cx,
        cy,
        color,
        lines: lines.map((line) => line.text),
        baselines,
        styles: lines.map((line) => line.style),
        ...(hasCard(g)
          ? {
              card: {
                x: cx - cw / 2,
                y: cy + T.card.drop - T.card.h / 2,
                w: cw,
                h: T.card.h,
                text: g.name ?? g.id,
              },
            }
          : {}),
      };
    });
  const placed = new Map(nodes.map((n) => [n.id, n]));

  // 子から親への木の線。子の段と親の段の間の高さで横に渡る
  const links: TreeLink[] =
    art?.links ??
    nodes.flatMap((p) =>
      p.children.flatMap((id): TreeLink[] => {
        const c = placed.get(id);
        if (!c) return [];
        const mid = (c.y + p.y + p.h) / 2;
        const points: Point[] = [
          [c.cx, c.y - (hand ? 0 : LOOK.edge.inset)],
          [c.cx, mid],
          [p.cx, mid],
          [p.cx, p.y + p.h + (hand ? 0 : LOOK.edge.inset)],
        ];
        const later = c.step > p.step || (c.step === p.step && c.event > p.event) ? c : p;
        return [{ from: c.id, to: p.id, step: later.step, event: later.event, points }];
      }),
    );

  // 木でない箱は、木の右に根の上端の高さから縦に並べる。根と箱の間の線に名前を書く時は、名前の分だけ根から離す
  const treeRight = Math.max(
    x0,
    ...nodes.flatMap((n) => [n.x + n.w, ...(n.card ? [n.card.x + n.card.w] : [])]),
  );
  const rootBox = nodes.find((n) => n.root);
  const ids = new Set(diagram.boxes.map((b) => b.id));
  const named = edgesOf(diagram).flatMap(({ edge }) =>
    edge.label !== undefined && (ids.has(edge.from) || ids.has(edge.to))
      ? [labelWidth(edge.label) + LOOK.label.padX * 2]
      : [],
  );
  // 根と箱を行きと帰りで結ぶ線は離して2本引くので、2つの段の番号が運ぶ物の待つ所と着く所を避けて真ん中に並ぶ長さまで、根から離す (#3607)
  const lines = edgesOf(diagram).map(({ edge }) => edge);
  const paired = lines.flatMap((edge) =>
    edge.from !== edge.to &&
    (ids.has(edge.from) || ids.has(edge.to)) &&
    lines.some((o) => o.from === edge.to && o.to === edge.from)
      ? [pairReach(edge.carry)]
      : [],
  );
  const rootRight = rootBox ? rootBox.x + rootBox.w : x0;
  const outerBoxX = Math.max(
    treeRight + T.boxGap,
    rootRight + Math.max(0, ...named) + gap * 2,
    rootRight + Math.max(0, ...paired),
  );
  const paperWidth = art
    ? readerUnit(Math.max(READER_LOOK.width, art.width * unit + READER_LOOK.padding * 2))
    : 0;
  let by = art && rootBox ? rootBox.cy - stackHeight / 2 : (rootBox?.y ?? top0);
  // 手書き風では、根の段の空いた側の端に置く。根から離す長さが足りない時は、右へ紙を広げる
  const apart = Math.max(
    readerUnit(READER_LOOK.tree.aside),
    ...named.map((n) => n + gap * 2),
    ...paired,
  );
  const asideX = (w: number): number => {
    const edge = readerUnit(READER_LOOK.padding);
    const right = paperWidth - edge - w;
    if (right >= rootRight + apart) return right;
    return rootBox && edge + w + apart <= rootBox.x ? edge : rootRight + apart;
  };
  const boxes: SceneBox[] = diagram.boxes.map((b) => {
    const { fit, h } = boxFit(b);
    const { w } = fit;
    const boxX = art ? asideX(w) : outerBoxX;
    const y = by;
    by += h + gap;
    const box: SceneBox = {
      id: b.id,
      name: b.name,
      ...(b.sub !== undefined ? { sub: b.sub } : {}),
      ...(b.icon !== undefined ? { icon: b.icon } : {}),
      color: colors.get(b.id) ?? "slate",
      x: boxX,
      y,
      ...fit,
      h,
      cx: boxX + w / 2,
      cy: y + h / 2,
    };
    placeSlot(box, rooms.get(b.id));
    return box;
  });
  const boxById = new Map(boxes.map((b) => [b.id, b]));

  // 線。親子の箱どうしの線は木の線の上を、向きに合わせて走る
  const runs: TreeRun[] = [];
  const edges: SceneEdge[] = diagram.steps.flatMap((step, s) =>
    step.events.flatMap((e, k): SceneEdge[] => {
      if (e.type !== "edge") return [];
      const a: Rect | undefined = placed.get(e.from) ?? boxById.get(e.from);
      const b: Rect | undefined = placed.get(e.to) ?? boxById.get(e.to);
      if (!a || !b) return [];
      const up = links.find((l) => l.from === e.from && l.to === e.to);
      const down = links.find((l) => l.from === e.to && l.to === e.from);
      const link = up ?? down;
      if (link) runs.push({ step: s, event: k, link: link.from });
      const points = up ? up.points : down ? [...down.points].reverse() : e.from === e.to ? loopUnder({ cx: a.x + a.w / 2, y: a.y, h: a.h }) : route(a, b);
      return [{ step: s, event: k, from: e.from, to: e.to, points, color: edgeColor(e, colors), carry: e.carry }];
    }),
  );
  seatCarriers(edges, boxById, rooms);
  // 木の線を走らない線のうち、同じ2つの箱を行きと帰りで結ぶ線は、構成図と状態遷移図と同じく離す (#3607)。木の線を走る線は木の線の上に描くので離さない
  const isRun = (e: SceneEdge): boolean =>
    runs.some((r) => r.step === e.step && r.event === e.event);
  const outward = pullApart(
    edges.filter((e) => !isRun(e)),
    askedSide(diagram),
  );

  const layout: TreeLayout = {
    kind: "tree",
    ...((art || compact) && nodes.length
      ? { artworkTop: Math.min(...nodes.map((n) => n.y)) - 1 }
      : {}),
    ...(art || compact ? { compact: true } : {}),
    ...(art ? { choiceColumns: true } : {}),
    ...(art ? { art: { pieces: art.pieces, joints: art.joints } } : {}),
    ...(art && trails.size ? { wireLegend: pathLegend(path, diagram.strip?.title, lang) } : {}),
    width: 0,
    height: 0,
    regions: [],
    boxes,
    lifelines: [],
    edges,
    labels: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
    nodes,
    links,
    runs,
    ...(trails.size ? { trails } : {}),
  };
  layout.badges = badgesOf(diagram, layout, outward);
  layout.labels = labelsOf(diagram, layout, outward);

  const cards = nodes.flatMap((n) => (n.card ? [n.card] : []));
  const solids: Rect[] = [...nodes, ...cards, ...boxes, ...layout.labels];
  const points = edges.flatMap((e) => e.points);
  const right = Math.max(...solids.map((r) => r.x + r.w), ...points.map(([x]) => x), x0);
  const bottom = Math.max(...solids.map((r) => r.y + r.h), ...points.map(([, y]) => y), top0);
  const width = art
    ? Math.max(paperWidth, right + readerUnit(READER_LOOK.padding))
    : Math.max(right + margin, stripNeed(diagram) + margin * 2);
  const strip = art ? undefined : layoutStrip(diagram, margin, bottom + gap, width - margin * 2);
  layout.width = width;
  layout.height =
    (strip ? strip.y + strip.h : bottom) + (art ? readerUnit(READER_LOOK.padding) : margin);
  if (strip) layout.strip = strip;
  // 中身の帯だけを書き換える段の番号は帯の左上に置くので、帯を置いた後に決め直す
  layout.badges = badgesOf(diagram, layout, outward);
  return layout;
}

/**
 * 行きと帰りで離した2本の線の段の番号を、真ん中から線の出る側へ寄せる長さ (#3607)。
 * 2本は `pullApart` が `APART.line` と線の太さの分だけ離すので、真ん中に並べた2つの番号は、崩れの確かめが近すぎると数える間 (`APART.badge`) より近い。
 * 2つを反対の向きにこの長さずつ寄せると、番号の縁どうしが `APART.badge` より離れる
 */
const PAIR_LEAD = Math.sqrt(Math.max(0, (LOOK.badge.r * 2 + APART.badge + 0.5) ** 2 - (APART.line + LOOK.stroke.edgeOn) ** 2)) / 2;

/**
 * 段の番号。箱が現れる段は最初に現れた木の箱の左に置き、左が埋まっていれば左上の角、右、右上の角の順に空きを探す。
 * 線を引く段は最初の線の上に置く。木の線を走る線は、子の側の曲がり角から横の線に沿って `LOOK.tree.badgeAlong` 進めた所に、ほかの線は真ん中に置き、
 * 運ぶ物が出発を待つ所と着いた所を空ける。同じ 2 つの箱を結ぶ線を前の段が通っていれば、前の段の番号と同じ所に置いて数字を入れ替える (#3184)。
 * どちらも無い段は、書き換える箱の左上の角か、帯の左上の角の丸みの中に置き、それも無ければ前の段の番号の所に置く。
 * 線の番号のほかで前の段の番号と同じ所に来た番号は、前の番号の脇に並べる (#3525)。
 * 行きと帰りで離した線 (`outward` が持つ線) は、真ん中から線の出る側へ `PAIR_LEAD` 寄せた所から探す。2本の真ん中は番号どうしが近すぎるので、
 * 2つの番号が真ん中の空きを分け合い、運ぶ物が待つ所と着いた所に押し出されない (#3607)
 */
function badgesOf(diagram: DiagramModel, layout: TreeLayout, outward: Map<SceneEdge, LabelSide>): SceneBadge[] {
  const { r, inset } = LOOK.badge;
  const apart = r * 2 + inset;
  const taken: Point[] = [];
  const out: SceneBadge[] = [];
  const solids: Rect[] = [...layout.nodes, ...layout.nodes.flatMap((n) => (n.card ? [n.card] : [])), ...layout.boxes];
  const free = (p: Point): boolean =>
    taken.every(([x, y]) => Math.hypot(p[0] - x, p[1] - y) >= apart) && solids.every((s) => gapBetween(badgeRect(p), s) >= LOOK.label.touch);
  const put = (s: number, p: Point, color: ColorKey): void => {
    taken.push(p);
    out.push({ step: s, x: p[0], y: p[1], color });
  };
  const passed = new Map<string, Point>();
  const lineOf = new Map<number, string>();
  diagram.steps.forEach((step, s) => {
    const k = step.events.findIndex((e) => e.type === "leaf" || e.type === "node" || e.type === "edge");
    const first = step.events[k];
    const n = layout.nodes.find((x) => x.step === s && x.event === k);
    if (first && first.type !== "edge" && n) {
      const spots: Point[] = [
        [n.x - inset - r, n.cy],
        [n.x, n.y],
        [n.x + n.w + inset + r, n.cy],
        [n.x + n.w, n.y],
      ];
      put(s, spots.find(free) ?? (spots[0] as Point), n.color);
      return;
    }
    const e = layout.edges.find((x) => x.step === s && x.event === k);
    if (first?.type === "edge" && e) {
      const run = layout.runs.some((x) => x.step === s && x.event === k);
      // 木の線を走る線は行きも帰りも同じ木の線の上を走るので 2 つの箱の組で、離した行きと帰りの線は引いた線の形で同じ線とみなす
      const key = run ? [e.from, e.to].sort().join("\n") : lineKey(e);
      const lines = layout.edges.filter((x) => x !== e).map((x) => x.points);
      const point = passed.get(key) ?? (run ? onLink(e.points, free) : midway(e, free, outward.has(e) ? PAIR_LEAD : 0)) ?? badgeOnPath(e.points, taken, lines);
      passed.set(key, point);
      lineOf.set(s, key);
      put(s, point, e.color);
      return;
    }
    const box = step.events.flatMap((ev) => (ev.type === "swap" || ev.type === "action" ? [ev.box] : [])).flatMap((id) => layout.boxes.filter((b) => b.id === id))[0];
    if (box) {
      out.push({ step: s, x: box.x, y: box.y, color: box.color });
      return;
    }
    if (layout.strip && step.events.some((ev) => ev.type === "strip")) {
      const [x, y] = stripBadge(layout.strip);
      out.push({ step: s, x, y, color: "slate" });
      return;
    }
    const before = out[out.length - 1];
    const root = layout.nodes.find((x) => x.root);
    out.push(before ? { ...before, step: s } : { step: s, x: root?.x ?? LOOK.margin, y: root?.y ?? LOOK.margin, color: root?.color ?? "slate" });
  });
  const cards: Rect[] = [...layout.nodes, ...layout.nodes.flatMap((n) => (n.card ? [n.card] : []))];
  return besideSameSpot(out, badgeBlocked(layout, cards), (before, after) => lineOf.has(before.step) && lineOf.get(before.step) === lineOf.get(after.step));
}

/** 木の線の上の段の番号の点。最初の曲がり角から横の線に沿って進め、横の線が短い時は縦の線の真ん中の脇に置く */
function onLink(points: Point[], free: (p: Point) => boolean): Point | undefined {
  // 親の真下の子は、曲がり角の無い線で上がる
  const [p0, p1, p2 = p1] = points as [Point, Point, Point?];
  const flat = Math.abs(p2[0] - p1[0]);
  const { r, inset } = LOOK.badge;
  if (flat >= LOOK.tree.badgeAlong + r) {
    const p = along(points, pathLength([p0, p1]) + LOOK.tree.badgeAlong);
    if (free(p)) return p;
  }
  const side: Point = [p1[0] + r + inset, p1[1]];
  return free(side) ? side : undefined;
}

/**
 * 根と箱を行きと帰りで結ぶ2本の線を引くのに要る、根の右の縁から箱の左の縁までの長さ (#3607)。
 * 線は両端を `LOOK.edge.inset` 空け、`midway` は運ぶ物の待つ所と着く所を空けた真ん中に、2つの番号を `PAIR_LEAD` ずつ反対の向きへ寄せて並べる
 */
function pairReach(carry: Carry): number {
  const room = carrierHalf(carry)[0] + LOOK.badge.r + LOOK.badge.inset;
  return 2 * (LOOK.edge.inset + room + PAIR_LEAD) + 1;
}

/** 木の線でない線の段の番号の点。運ぶ物が待つ線の両端を空け、真ん中から外へ空きを探す。線が短くて空かない時は返さない */
function midway(e: SceneEdge, free: (p: Point) => boolean, lead: number): Point | undefined {
  const length = pathLength(e.points);
  const room = carrierHalf(e.carry)[0] + LOOK.badge.r + LOOK.badge.inset;
  // 探し始める所は、真ん中から線の出る側へ `lead` 寄せた所。両端の `room` の内に収める
  const start = Math.min(Math.max(length / 2 - lead, room), length - room);
  for (let d = 0; d <= length - 2 * room; d += 1) {
    for (const at of [start - d, start + d]) {
      if (at < room || at > length - room) continue;
      const p = along(e.points, at);
      if (free(p)) return p;
    }
  }
  return undefined;
}

/** 線の名前。箱と木の箱から離し、葉の下の札と同じ段の名前に重ねず、同じ時刻に見える段の番号に食い込ませない */
function labelsOf(
  diagram: DiagramModel,
  layout: TreeLayout,
  outward: Map<SceneEdge, LabelSide>,
): SceneLabel[] {
  const labels: SceneLabel[] = [];
  const cards = layout.nodes.flatMap((n) => (n.card ? [n.card] : []));
  for (const e of layout.edges) {
    const source = diagram.steps[e.step]?.events[e.event];
    if (source?.type !== "edge" || source.label === undefined) continue;
    // 手書き風の図は、段の番号を図の中に出さない
    const seen = (layout.art ? [] : layout.badges)
      .filter((b) => b.step <= e.step)
      .map((b) => badgeRect([b.x, b.y]));
    // 行きと帰りで離した線の名前はずらした側に置き、反対の側 (組の相手の線の側) は探さない (#3607)
    const side = source.labelSide ?? outward.get(e);
    labels.push(
      placeLabel(
        {
          step: e.step,
          event: e.event,
          text: source.label,
          points: e.points,
          color: e.color,
          ...(readerParts()
            ? { offset: READER_LOOK.treeTrail.caption / (currentDesign().type?.unit ?? 1) }
            : {}),
          ...(side ? { side } : {}),
          ...(outward.has(e) ? {} : { flip: true }),
        },
        {
          hard: [...layout.nodes, ...layout.boxes],
          soft: [...cards, ...labels.filter((l) => l.step === e.step)],
          touch: seen,
        },
      ),
    );
  }
  return labels;
}
