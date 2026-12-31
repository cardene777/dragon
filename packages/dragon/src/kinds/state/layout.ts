import { paintBoxColor } from "../../look/color-role";
import { readerState } from "../../layout/state/reader-layout";
import { READER_LOOK, typography } from "../../look/typography";
import { ghostContent } from "../../blocks/side-path/fit";
import { currentDesign } from "../../look/design";
/**
 * 状態遷移図の置き場所 (#3163)。
 *
 * 状態は段で初めて辿り着く順に `LOOK.state.columns` つずつ並べ、段ごとに読む向きを替えて折り返す (#3171)。
 * 1 段目は左から右へ、2 段目は右から左へ、3 段目は再び左から右へ読み、どの段の状態も 1 段目の同じ列に揃える。
 * 段の最後の状態の真下に次の段の最初の状態が来るので、段をまたぐ線は真下への 1 本になる。
 * 始まりの印は最初の状態の上に、終わりの印は終わりへ移る状態の下に置く。
 *
 * どの段も辿り着かない状態は点線の札にして、1 段目の上の脇道の囲みへ寄せる。札は絵柄を左に、名前を右に並べる (#3171)。
 * 囲みは脇道へ入る状態のうち最も左の状態の列から図の右端までを占め、始まりの印が囲みの左に収まる時は、
 * 始まりの印を囲みと同じ高さに置く。最初の段より前に書いた線のうち、どの段にも出ない線は通らない道として点線で引き、
 * 脇道の状態から出る線と終わりの印も囲みの中に置く。脇道へ入る線は、1 段目の上端と囲みの間を横に通り、点線の札の下端へ並べて入る。
 */
import { FIGURE_TEXT } from "../../figure-text";
import { LOOK, TYPE } from "../../look/values";
import type { DiagramModel, LabelSide, StatePath } from "../../schema";
import { type NotationLang, STATE_ENDS } from "../../words";
import { textBox, textWidth } from "../../layout/measure";
import {
  badgeBlocked,
  badgeOnPath,
  badgeRect,
  besideSameSpot,
  boxColors,
  boxWidth,
  carrierHalf,
  carrierSeats,
  cornerBadge,
  edgeColor,
  edgesOf,
  type EdgeEvent,
  labelStyle,
  labelText,
  labelWidth,
  type Layout,
  lineBadges,
  lineKey,
  loopBadge,
  loopLabelBase,
  loopUnder,
  longest,
  layoutStrip,
  markText,
  shapedSize,
  type Point,
  placeLabel,
  placeSlot,
  askedSide,
  pullApart,
  type Rect,
  type SceneBox,
  type SceneEdge,
  type SceneEnd,
  type SceneLabel,
  type ScenePath,
  type SceneSide,
  seatCarriers,
  shiftContent,
  slotBoxWidth,
  slotRooms,
  stripNeed,
} from "../../layout/scene";

const isEnd = (id: string): boolean => (STATE_ENDS as readonly string[]).includes(id);

/** 段で初めて辿り着く状態の順。線の送る側と受ける側を、段の順に見て初めて出た順に並べる */
export function visitOrder(diagram: DiagramModel): string[] {
  const order: string[] = [];
  const add = (id: string): void => {
    if (!isEnd(id) && !order.includes(id)) order.push(id);
  };
  for (const { edge } of edgesOf(diagram)) {
    add(edge.from);
    add(edge.to);
  }
  return order;
}

/** 線の両端が同じ 2 つの線か */
const same = (a: { from: string; to: string }, b: { from: string; to: string }): boolean =>
  a.from === b.from && a.to === b.to;

/** Use one horizontal path when the recorded main path and its terminal branches fit. */
function stateRows(diagram: DiagramModel): Layout | undefined {
  const design = currentDesign();
  const style = design.composition?.state;
  if (
    !style ||
    diagram.view === "follow" ||
    diagram.state?.paths.length ||
    diagram.strip ||
    diagram.define
  )
    return undefined;
  const unit = design.type?.unit ?? 1;
  const margin = design.composition!.margin / unit;
  const steps = edgesOf(diagram);
  if (
    !steps.length ||
    steps.some(
      ({ edge }) =>
        (edge.carry.kind !== "none" && edge.carry.kind !== "envelope") ||
        isEnd(edge.from) ||
        isEnd(edge.to),
    )
  )
    return undefined;
  if (diagram.steps.some((step) => step.events.some((event) => event.type !== "edge")))
    return undefined;
  const forward = new Map<string, string[]>();
  const inward = new Set(steps.map(({ edge }) => edge.to));
  for (const { edge } of steps)
    forward.set(edge.from, [...(forward.get(edge.from) ?? []), edge.to]);
  const roots = diagram.boxes.filter((box) => !inward.has(box.id)).map((box) => box.id);
  const walk = (id: string, visited: ReadonlySet<string>): string[] => {
    if (visited.has(id)) return [];
    const next = new Set([...visited, id]);
    return [
      id,
      ...((forward.get(id) ?? [])
        .map((to) => walk(to, next))
        .sort((a, b) => b.length - a.length)[0] ?? []),
    ];
  };
  if (roots.length !== 1) return undefined;
  const main = walk(roots[0]!, new Set());
  const other = diagram.boxes.filter((box) => !main.includes(box.id));
  if (other.length > 1 || other.some((box) => forward.has(box.id) || !inward.has(box.id)))
    return undefined;
  if (
    steps.some(
      ({ edge }) => main.includes(edge.to) && main.indexOf(edge.to) !== main.indexOf(edge.from) + 1,
    )
  )
    return undefined;
  const nameWidths = diagram.boxes.map((box) => textWidth(box.name, TYPE.boxName));
  const w = Math.max(
    style.box / unit,
    ...nameWidths.map((width) => width + (style.padding * 2) / unit),
  );
  const h = Math.max(
    ...diagram.boxes.map(
      (box) => (style.height + (box.icon ? style.iconHeight : 0) + (box.sub ? 18 : 0)) / unit,
    ),
  );
  const gap = Math.max(
    style.gap / unit,
    ...steps
      .filter(({ edge }) => main.includes(edge.to))
      .map(({ edge }) => labelWidth(edge.label ?? "") + (style.labelGap * 2) / unit),
    ...steps
      .filter(({ edge }) => !main.includes(edge.to) && edge.label)
      .map(
        ({ edge }) =>
          2 * (labelWidth(edge.label!) + LOOK.label.padX * 2 + style.labelGap / unit) - w,
      ),
  );
  const width = Math.max(
    style.width / unit,
    gap * (main.length - 1) + w * main.length + margin * 2,
  );
  if (width > style.maxWidth / unit) return undefined;
  const x = (width - gap * (main.length - 1) - w * main.length) / 2;
  const y = margin;
  const make = (id: string, cx: number, cy: number): SceneBox => {
    const box = diagram.boxes.find((box) => box.id === id)!;
    return {
      ...box,
      color: paintBoxColor(box) ?? "slate",
      x: cx - w / 2,
      y: cy - h / 2,
      w,
      h,
      cx,
      cy,
    };
  };
  const boxes = main.map((id, i) => make(id, x + w / 2 + i * (w + gap), y + h / 2));
  const side = other[0];
  const inputs = side
    ? steps
        .filter(({ edge }) => edge.to === side.id)
        .map(({ edge }) => boxes.find((box) => box.id === edge.from)!)
    : [];
  const mid = inputs.length
    ? (Math.min(...inputs.map((box) => box.cx)) + Math.max(...inputs.map((box) => box.cx))) / 2
    : 0;
  const branch = side ? make(side.id, mid, y + h * 1.5 + style.branch / unit) : undefined;
  if (branch) boxes.push(branch);
  const edges: SceneEdge[] = [];
  const labels: SceneLabel[] = [];
  for (const { edge, step, event } of steps) {
    const a = boxes.find((box) => box.id === edge.from)!;
    const b = boxes.find((box) => box.id === edge.to)!;
    const side = b === branch;
    const turn = a.y + h + style.arm / unit;
    const start: Point = side ? [a.cx, a.y + h] : [a.x + w, a.cy];
    const finish: Point = side ? [b.cx, b.y] : [b.x, b.cy];
    const points: Point[] = side ? [start, [a.cx, turn], [b.cx, turn], finish] : [start, finish];
    const sections = side
      ? points
          .slice(1)
          .flatMap((point, i) =>
            point[0] === points[i]![0] && point[1] === points[i]![1] ? [] : [[points[i]!, point]],
          )
      : undefined;
    edges.push({ ...edge, step, event, points, sections, color: "slate" });
    if (edge.label) {
      const label = labelText(edge.label);
      const lw = labelWidth(edge.label) + LOOK.label.padX * 2;
      const lh = LOOK.label.h;
      labels.push({
        step,
        event,
        text: label,
        family: labelStyle(edge.label).family,
        w: lw,
        h: lh,
        color: "slate",
        x: side && a.cx === b.cx ? a.cx + style.labelGap / unit : (start[0] + finish[0] - lw) / 2,
        y:
          side && a.cx === b.cx
            ? (start[1] + turn - lh) / 2
            : (side ? turn : a.cy) - lh - style.labelGap / unit,
      });
    }
  }
  const bottom = Math.max(...boxes.map((box) => box.y + box.h));
  const layout: Layout = {
    kind: diagram.kind,
    reveal: "serial",
    choiceColumns: true,
    width,
    height: bottom + margin,
    boxes,
    edges,
    labels,
    lifelines: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
    regions: [],
  };
  const numbered = lineBadges(edges, diagram.steps.length);
  layout.badges = diagram.steps.map((step, index) => {
    const mark = numbered.get(index);
    return mark
      ? { step: index, x: mark.point[0], y: mark.point[1], color: mark.edge.color }
      : cornerBadge(step.events, index, layout);
  });
  return layout;
}

export function layoutState(diagram: DiagramModel, lang: NotationLang): Layout {
  if (typography() === READER_LOOK.type && !diagram.define && diagram.boxes.length)
    return readerState(diagram, lang);
  const compact = stateRows(diagram);
  if (compact) return compact;
  const { box: B, state: T, margin, gap } = LOOK;
  const inset = LOOK.edge.inset;
  const words = FIGURE_TEXT[lang];
  const colors = boxColors(diagram);
  const steps = edgesOf(diagram);
  const walked = visitOrder(diagram);
  const ghosts = diagram.boxes.map((b) => b.id).filter((id) => !walked.includes(id));
  const notTaken: StatePath[] = (diagram.state?.paths ?? []).filter((p) => !steps.some(({ edge }) => same(edge, p)));
  const lines: { from: string; to: string; label?: string }[] = [...steps.map(({ edge }) => edge), ...notTaken];
  const G = T.ghost;
  // 点線の札は絵柄の右に名前と下の字を並べるので、その幅を測る
  const ghostHeight = (id: string): number => {
    const source = diagram.boxes.find((b) => b.id === id);
    return currentDesign().surface
      ? ghostContent(source?.name ?? id, source?.sub, source?.icon).height
      : G.h;
  };
  const ghostWidth = (id: string): number => {
    const source = diagram.boxes.find((b) => b.id === id);
    if (currentDesign().surface)
      return ghostContent(source?.name ?? id, source?.sub, source?.icon).width;
    return (
      G.pad * 2 +
      B.icon +
      G.gap +
      Math.max(
        textWidth(source?.name ?? id, TYPE.boxName),
        textWidth(source?.sub ?? "", TYPE.boxSub),
      )
    );
  };
  // 運ぶ物を出し入れする状態は、絵柄の横に置き場を並べ、置き場の枠を右上の済んだ印から離せる幅にする (#3176)
  const carriedIn = slotRooms(diagram);
  const doneSide = Math.max(B.padX, T.done.inset + T.done.r + LOOK.slot.clear);
  // 形を持つ状態は、中身が形の内に収まる大きさにする (#3520)。点線の札は形を持たずに描く
  const fits = new Map(
    diagram.boxes.map((b) => [
      b.id,
      ghosts.includes(b.id)
        ? { w: ghostWidth(b.id), h: ghostHeight(b.id) }
        : shapedSize(
            diagram,
            b.id,
            Math.max(
              boxWidth(diagram, b.id, true),
              slotBoxWidth(carriedIn.get(b.id), b.icon !== undefined, doneSide),
            ),
            true,
            carriedIn,
          ),
    ]),
  );
  const widths = new Map([...fits].map(([id, fit]) => [id, fit.w]));
  const columnCount = Math.max(1, Math.min(T.columns, walked.length));
  const rowCount = Math.max(1, Math.ceil(walked.length / T.columns));
  // 奇数番目の段は右から左へ並べ、段の最後の状態の真下から次の段を始める
  const slot = new Map(
    walked.map((id, k) => {
      const row = Math.floor(k / T.columns);
      const at = k % T.columns;
      return [id, { row, col: row % 2 === 0 ? at : columnCount - 1 - at }];
    }),
  );

  // 列の幅と列の間。隣の列を横に結ぶ名前のある線は、名前が収まるまで間を広げる
  const colW = Array.from({ length: columnCount }, (_, c) => Math.max(B.minW, ...walked.filter((id) => slot.get(id)?.col === c).map((id) => widths.get(id) ?? B.minW)));
  const between = Array.from({ length: Math.max(0, columnCount - 1) }, () => T.columnGap as number);
  // 同じ向きの線に段ごとに違う名前を付けると、済んだ名前も薄く残るので、名前を線に沿って横に並べる幅を取る (#3607)
  const namesOn = new Map<string, Set<string>>();
  for (const line of lines) {
    if (line.label === undefined) continue;
    const key = `${line.from}\n${line.to}`;
    namesOn.set(key, (namesOn.get(key) ?? new Set<string>()).add(line.label));
  }
  for (const line of lines) {
    const a = slot.get(line.from);
    const b = slot.get(line.to);
    const names = namesOn.get(`${line.from}\n${line.to}`);
    if (!a || !b || !names || a.row !== b.row || Math.abs(a.col - b.col) !== 1) continue;
    const i = Math.min(a.col, b.col);
    const row = [...names].reduce((sum, text) => sum + pillWidth(text), 0) + LOOK.label.soft * (names.size - 1);
    between[i] = Math.max(between[i] ?? 0, row + T.labelRoom * 2);
  }
  const colLeft: number[] = [];
  for (let c = 0; c < columnCount; c++) colLeft.push(c === 0 ? margin : (colLeft[c - 1] as number) + (colW[c - 1] as number) + (between[c - 1] as number));
  const center = (c: number): number => (colLeft[c] as number) + (colW[c] as number) / 2;

  // 脇道の囲みの高さ。囲みの名前と 2 行の添え書きと、点線の札が並ぶ
  const isGhost = (id: string): boolean => ghosts.includes(id);
  const enteringFrom = new Set(
    notTaken.filter((p) => isGhost(p.to) && !isGhost(p.from) && !isEnd(p.from)).map((p) => p.from),
  );
  const notes = [
    words.sideNote,
    ...(enteringFrom.size > 0 ? [words.sideFrom(enteringFrom.size)] : []),
  ];
  const titleW = Math.max(
    textWidth(words.side, TYPE.regionName),
    ...notes.map((note) => textWidth(note, TYPE.regionNote)),
  );
  const sideH =
    T.side.pad * 2 +
    Math.max(
      G.h,
      ...ghosts.map(ghostHeight),
      TYPE.regionName.size + LOOK.region.line * notes.length + T.side.pad / 4,
    );
  // 1 段目の上には、脇道の囲みか、始まりの印から最初の状態へ下りる間を空ける。どちらも無ければ空けない
  const starts = lines.some((line) => line.from === "start");
  const top0 = margin + (ghosts.length > 0 ? sideH + T.side.gap : starts ? T.start + T.drop : 0);
  // 段の高さは段で最も高い状態の高さ。形を持つ状態は中身を収めるために高くなる (#3520)
  const rowH = Array.from({ length: rowCount }, (_, r) => Math.max(B.h, ...walked.filter((id) => slot.get(id)?.row === r).map((id) => fits.get(id)?.h ?? B.h)));
  const rowY = (row: number): number => top0 + rowH.slice(0, row).reduce((sum, h) => sum + h + T.rowGap, 0);

  const boxOf = (id: string, cx: number, y: number, ghost: boolean): SceneBox => {
    const source = diagram.boxes.find((b) => b.id === id);
    const fit = fits.get(id) ?? { w: B.minW, h: B.h };
    const { w, h } = fit;
    return {
      id,
      name: source?.name ?? id,
      ...(source?.sub !== undefined ? { sub: source.sub } : {}),
      ...(source?.icon !== undefined ? { icon: source.icon } : {}),
      color: colors.get(id) ?? "slate",
      x: cx - w / 2,
      y,
      ...fit,
      cx,
      cy: y + h / 2,
      ...(ghost ? { ghost: true } : {}),
    };
  };
  // 段より低い状態は段の真ん中に置き、同じ段の状態を結ぶ線をまっすぐにする
  const boxes: SceneBox[] = walked.map((id) => {
    const s = slot.get(id) as { row: number; col: number };
    return boxOf(id, center(s.col), rowY(s.row) + ((rowH[s.row] as number) - (fits.get(id)?.h ?? B.h)) / 2, false);
  });
  for (const box of boxes) placeSlot(box, carriedIn.get(box.id), doneSide);
  const byId = new Map(boxes.map((b) => [b.id, b]));
  const below = (box: SceneBox): boolean => boxes.some((other) => other !== box && Math.abs(other.cx - box.cx) < 0.5 && other.y > box.y);

  const ends: SceneEnd[] = [];
  const first = boxes[0];
  const contentRight = Math.max(...boxes.map((b) => b.x + b.w));

  // 脇道の囲み。囲みの左端は脇道へ入る状態のうち最も左の箱に揃え、右端は図の右端まで伸ばす。点線の札は入ってくる状態の真ん中に置く
  let side: SceneSide | undefined;
  const lane = margin + sideH + T.side.lane;
  if (ghosts.length > 0) {
    const sourcesOf = (id: string): SceneBox[] => notTaken.filter((p) => p.to === id).flatMap((p) => byId.get(p.from) ?? []);
    const all = ghosts.flatMap(sourcesOf);
    const x = Math.max(margin, Math.min(...(all.length > 0 ? all.map((b) => b.x) : [margin + T.side.pad])) - T.side.pad);
    let cursor = x + T.side.pad + titleW + gap * 2;
    const wanted = ghosts.map((id) => {
      const from = sourcesOf(id);
      return { id, cx: from.length > 0 ? from.reduce((sum, b) => sum + b.cx, 0) / from.length : cursor };
    });
    wanted.sort((a, b) => a.cx - b.cx);
    let right = x;
    for (const { id, cx } of wanted) {
      const w = widths.get(id) ?? B.minW;
      const left = Math.max(cx - w / 2, cursor);
      const ghost = boxOf(id, left + w / 2, margin + (sideH - ghostHeight(id)) / 2, true);
      boxes.push(ghost);
      byId.set(id, ghost);
      const finishes = notTaken.some((p) => p.from === id && p.to === "finish");
      if (finishes) ends.push({ kind: "finish", x: ghost.x + ghost.w + T.beside, y: ghost.cy, r: T.end.r, ghost: true, text: "", box: id });
      right = finishes ? ghost.x + ghost.w + T.beside + T.end.r : ghost.x + ghost.w;
      cursor = right + gap * 2;
    }
    const rightmost = Math.max(right + T.side.pad, contentRight);
    side = { x, y: margin, w: rightmost - x, h: sideH, title: words.side, notes };
  }

  // 始まりの印は最初の状態の上。脇道の囲みの左に字まで収まる時は、囲みと同じ高さに置く
  if (first && starts) {
    const reach = first.cx + T.start + T.text + textWidth(words.start, TYPE.regionNote) + gap;
    const y = side && reach < side.x ? side.y + T.side.pad + T.start : first.y - T.drop;
    ends.unshift({ kind: "start", x: first.cx, y, r: T.start, ghost: false, text: words.start });
  }

  // 終わりの印は終わりへ移る状態の下。下に状態がある時は右に置く
  for (const box of boxes.filter((b) => !b.ghost && lines.some((line) => line.from === b.id && line.to === "finish"))) {
    ends.push(
      below(box)
        ? { kind: "finish", x: box.x + box.w + T.beside, y: box.cy, r: T.end.r, ghost: false, text: words.end, box: box.id }
        : { kind: "finish", x: box.cx, y: box.y + box.h + T.below, r: T.end.r, ghost: false, text: words.end, box: box.id },
    );
  }

  /** 状態どうしを結ぶ線。同じ段の隣は横にまっすぐ、段をまたぐ線は段の間の真ん中を通る */
  const between2 = (a: SceneBox, b: SceneBox): Point[] => {
    const sa = slot.get(a.id);
    const sb = slot.get(b.id);
    if (!sa || !sb) return [[a.cx, a.y + a.h], [b.cx, b.y - inset]];
    if (sa.row === sb.row && Math.abs(sa.col - sb.col) === 1) {
      return b.cx > a.cx
        ? [[a.x + a.w, a.cy], [b.x - inset, b.cy]]
        : [[a.x, a.cy], [b.x + b.w + inset, b.cy]];
    }
    if (sa.row === sb.row) {
      const y = a.y + a.h + T.rowGap / 4;
      return [
        [a.cx, a.y + a.h],
        [a.cx, y],
        [b.cx, y],
        [b.cx, b.y + b.h + inset],
      ];
    }
    if (currentDesign().composition && Math.abs(sa.row - sb.row) > 1) {
      const left = Math.min(...boxes.map((box) => box.x)) - T.rowGap / 4;
      const right = Math.max(...boxes.map((box) => box.x + box.w)) + T.rowGap / 4;
      const side = a.cx + b.cx < left + right ? left : right;
      const down = sb.row > sa.row;
      const start = down ? a.y + a.h : a.y;
      const end = down ? b.y - inset : b.y + b.h + inset;
      const out = down ? rowY(sa.row + 1) - T.rowGap / 2 : rowY(sa.row) - T.rowGap / 2;
      const into = down ? rowY(sb.row) - T.rowGap / 2 : rowY(sb.row + 1) - T.rowGap / 2;
      return [
        [a.cx, start],
        [a.cx, out],
        [side, out],
        [side, into],
        [b.cx, into],
        [b.cx, end],
      ];
    }
    if (sb.row > sa.row) {
      if (Math.abs(a.cx - b.cx) < 0.5) return [[a.cx, a.y + a.h], [b.cx, b.y - inset]];
      const y = a.y + a.h + T.rowGap / 2;
      return [[a.cx, a.y + a.h], [a.cx, y], [b.cx, y], [b.cx, b.y - inset]];
    }
    if (Math.abs(a.cx - b.cx) < 0.5) return [[a.cx, a.y], [b.cx, b.y + b.h + inset]];
    const y = b.y + b.h + T.rowGap / 2;
    return [[a.cx, a.y], [a.cx, y], [b.cx, y], [b.cx, b.y + b.h + inset]];
  };

  /** 点線の箱へ入る所。同じ箱へ入る線を、入ってくる状態の左から順に箱の下端へ並べる */
  const entryOf = (from: string, to: SceneBox): number => {
    const sources = notTaken.filter((p) => p.to === to.id).flatMap((p) => byId.get(p.from) ?? []).sort((a, b) => a.cx - b.cx);
    const k = sources.findIndex((b) => b.id === from);
    if (sources.length <= 1)
      return Math.min(
        Math.max(sources[0]?.cx ?? to.cx, to.x + T.side.entry),
        to.x + to.w - T.side.entry,
      );
    return (
      to.x + T.side.entry + ((to.w - T.side.entry * 2) * Math.max(0, k)) / (sources.length - 1)
    );
  };
  /** 状態が線を出す所の横の位置。最初の状態は上端の真ん中に始まりからの線が入るので、脇道へは少し右から出る */
  const exitX = (box: SceneBox): number =>
    starts && box === first ? box.cx + T.side.entry : box.cx;

  const finishOf = (id: string): SceneEnd | undefined => ends.find((e) => e.kind === "finish" && e.box === id);
  const route = (from: string, to: string): Point[] => {
    if (from === "start") {
      const start = ends.find((e) => e.kind === "start");
      const target = byId.get(to);
      if (!start || !target) return [];
      return [[start.x, start.y + start.r], [target.cx, target.y - inset]];
    }
    const a = byId.get(from);
    if (!a) return [];
    if (to === "finish") {
      const end = finishOf(from);
      if (!end) return [];
      return Math.abs(end.x - a.cx) < 0.5 ? [[a.cx, a.y + a.h], [a.cx, end.y - end.r - inset]] : [[a.x + a.w, a.cy], [end.x - end.r - inset, a.cy]];
    }
    const b = byId.get(to);
    if (!b) return [];
    if (from === to) return loopUnder(a);
    if (b.ghost && !a.ghost) {
      const sx = exitX(a);
      const ex = entryOf(from, b);
      return Math.abs(sx - ex) < 0.5 ? [[sx, a.y], [ex, b.y + b.h + inset]] : [[sx, a.y], [sx, lane], [ex, lane], [ex, b.y + b.h + inset]];
    }
    if (a.ghost && b.ghost) return [[a.x + a.w, a.cy], [b.x - inset, b.cy]];
    if (a.ghost) return [[a.cx, a.y + a.h], [a.cx, lane], [b.cx, lane], [b.cx, b.y - inset]];
    return between2(a, b);
  };

  /**
   * 終わりへ着いた札が留まる所。終わりの印と字に掛からないよう、下に置いた印なら左、右に置いた印なら下に留まる。
   * 状態へ着いた札は、その状態の置き場に留まる (同じ状態へ戻る輪も、回った後に置き場へ戻る)
   */
  const settleOf = (edge: EdgeEvent): Point | undefined => {
    const end = edge.to === "finish" ? finishOf(edge.from) : undefined;
    if (!end) return undefined;
    const from = byId.get(edge.from);
    return from && Math.abs(end.x - from.cx) < 0.5 ? [end.x - end.r - gap - carrierHalf(edge.carry)[0], end.y] : [end.x, end.y + end.r + gap + LOOK.carrier.tagH / 2];
  };
  /** 始まりの印から出る札は、印の右の字に掛からないよう、印の左で走り出しを待つ。段の番号を載せた線の上では待たない */
  const waitOf = (edge: EdgeEvent): Point | undefined => {
    const start = edge.from === "start" ? ends.find((e) => e.kind === "start") : undefined;
    return start ? [start.x - start.r - LOOK.slot.mark - carrierHalf(edge.carry)[0], start.y] : undefined;
  };

  const sceneEdges: SceneEdge[] = steps.map(({ step, event, edge }) => {
    const settle = settleOf(edge);
    const wait = edge.carry.kind === "none" ? undefined : waitOf(edge);
    return {
      step,
      event,
      from: edge.from,
      to: edge.to,
      points: route(edge.from, edge.to),
      color: colorOf(edge, colors),
      carry: edge.carry,
      ...(settle ? { settle } : {}),
      ...(wait ? { wait } : {}),
    };
  });
  // 状態を出入りする運ぶ物は、着いた状態の置き場に留まり、出る状態の置き場で走り出しを待つ (#3176)
  seatCarriers(sceneEdges, byId, carriedIn);
  // 同じ2つの状態を行きと帰りで結ぶ線は、崩れの検査の下限より広く左右に離す。名前はずらした側に置く (#3175、#3521)
  const outward = pullApart(sceneEdges, askedSide(diagram));

  const paths: ScenePath[] = notTaken.map((p) => ({ from: p.from, to: p.to, points: route(p.from, p.to) }));

  // 線の名前。同じ状態へ戻る輪は輪の下に置き、終わりへ移る線は印の字と反対の左に置く。
  // 段が終わった名前も薄く残るので、段を問わず先に置いた全ての名前と、印に添えた字を避ける (#3175)
  // 段の番号も済んだ後まで残るので、全ての番号を避ける。同じ状態へ戻る弧の番号は、弧に重ねず弧の右に置く
  const badgeAt = (edge: SceneEdge, taken: Point[], lines: Point[][]): Point =>
    edge.from === edge.to ? loopBadge(edge.points) : badgeOnPath(edge.points, taken, lines);
  const labels: SceneLabel[] = [];
  const marks: Rect[] = ends.flatMap((e) =>
    e.text === "" ? [] : [textBox(e.text, ...markText(e), TYPE.regionNote)],
  );
  const badgeRects = [...lineBadges(sceneEdges, diagram.steps.length, badgeAt).values()].map((b) =>
    badgeRect(b.point),
  );
  const soft: Rect[] = [
    ...(side ? [{ x: side.x, y: side.y, w: T.side.pad + titleW, h: side.h }] : []),
    ...marks,
  ];
  // 名前は段が終わると札を外した薄い字で残り、通らない道の名前は初めから札を持たないので、自分の線より他の線と道に横切らせない
  const others = (own: Point[]): Point[][] => [...sceneEdges.map((o) => o.points), ...paths.map((o) => o.points)].filter((line) => line !== own);
  // 同じ線に段ごとに違う名前が付き、名前の側が決まっている (ずらした線か、側の指示がある) 時は、名前を段の順に線に沿って並べた所から探す (#3607)。
  // 済んだ名前も薄く残るので、後の名前を外へ積むと線から離れ (#3528)、反対の側は組の相手の線が在る (#3521)
  const rowBase = namesInRow(diagram, sceneEdges, outward);
  for (const e of sceneEdges) {
    const source = diagram.steps[e.step]?.events[e.event];
    if (source?.type !== "edge" || source.label === undefined) continue;
    const loop = e.from === e.to;
    // 同じ線に同じ名前を置いた段が前に在れば、その名前の所に重ねて名前を 1 つにまとめる。前の段の薄い名前はこの段が始まると消す (#3184)
    const key = lineKey(e);
    const named = labels.filter((l) => l.text === source.label && sceneEdges.some((o) => o.step === l.step && o.event === l.event && lineKey(o) === key));
    const same = named[named.length - 1];
    if (same) {
      same.until = e.step;
      labels.push({ x: same.x, y: same.y, w: same.w, h: same.h, step: e.step, event: e.event, text: same.text, family: same.family, color: e.color });
      continue;
    }
    const w = labelWidth(source.label) + LOOK.label.padX * 2;
    // 輪の名前は輪の下から探し、空いていなければ横へずらす
    const row = rowBase.get(`${key}\n${source.label}`);
    const below = loop
      ? { side: "below" as const, base: loopLabelBase(e.points, w) }
      : row
        ? { base: row }
        : {};
    // 指示の無い線の名前は、空いていなければ反対の側も探す。ずらした線は自分の側だけを探す
    const side2 = source.labelSide ?? (e.to === "finish" ? "left" : outward.get(e));
    labels.push(
      placeLabel(
        { step: e.step, event: e.event, text: source.label, points: e.points, color: e.color, ...(side2 ? { side: side2 } : loop ? {} : { flip: true }), ...below },
        { hard: boxes, soft: [...soft, ...labels], touch: badgeRects, lines: others(e.points) },
      ),
    );
  }
  // 脇道へ入る線の名前は、横に通る所の下の、状態から上へ出る所の右に置く。他の名前に重なる時は、横に通る所に沿って右か左へずらす (#3175)
  const placed: Rect[] = [];
  notTaken.forEach((p, i) => {
    const path = paths[i] as ScenePath;
    if (p.label === undefined || path.points.length === 0) return;
    const style = labelStyle(p.label);
    const into = byId.get(p.to)?.ghost === true && byId.get(p.from)?.ghost !== true;
    const x0 = (path.points[0] as Point)[0];
    const lead = into ? { side: "below" as const, base: { x: x0 + LOOK.label.soft, y: lane + LOOK.label.soft }, slide: Math.max(...path.points.map(([x]) => Math.abs(x - x0))) } : {};
    const rect = placeLabel({ step: -1, event: i, text: p.label, points: path.points, color: "slate", ...lead }, { hard: boxes, soft: [...soft, ...labels, ...placed], touch: badgeRects, lines: others(path.points) });
    placed.push(rect);
    path.label = { x: rect.x, y: rect.y, w: rect.w, h: rect.h, text: labelText(p.label), family: style.family };
  });

  const layout: Layout = { kind: "state", width: 0, height: 0, regions: [], boxes, lifelines: [], edges: sceneEdges, labels, actions: [], badges: [], paths, ends, ...(side ? { side } : {}) };
  // 名前が左か上へ出たら、全体を右か下へ寄せる。始まりの印の左で待つ札と終わりの印の脇に留まる札も、図の中に収める (#3515)
  const seatsBefore = carrierSeats(sceneEdges);
  const lefts = [
    ...boxes.map((b) => b.x),
    ...labels.map((l) => l.x),
    ...paths.flatMap((p) => (p.label ? [p.label.x] : [])),
    ...seatsBefore.map((r) => r.x),
    ...(currentDesign().composition
      ? [...sceneEdges, ...paths].flatMap((edge) => edge.points.map((point) => point[0]))
      : []),
  ];
  const tops = [
    ...labels.map((l) => l.y),
    ...paths.flatMap((p) => (p.label ? [p.label.y] : [])),
    ...seatsBefore.map((r) => r.y),
  ];
  const shift = Math.max(0, margin - Math.min(...lefts));
  const drop = tops.length > 0 ? Math.max(0, margin - Math.min(...tops)) : 0;
  if (shift > 0 || drop > 0) shiftContent(layout, shift, drop);
  const endRight = (e: SceneEnd): number => e.x + (e.text === "" ? e.r : T.text + textWidth(e.text, TYPE.regionNote));
  // 寄せた後の留まる所。右端と下端はここから数える
  const seats = carrierSeats(sceneEdges);
  const rights = [
    ...boxes.map((b) => b.x + b.w),
    ...labels.map((l) => l.x + l.w),
    ...ends.map(endRight),
    ...sceneEdges.flatMap((e) => e.points.map((p) => p[0])),
    ...paths.flatMap((p) => [...p.points.map((q) => q[0]), ...(p.label ? [p.label.x + p.label.w] : [])]),
    ...(side ? [side.x + side.w] : []),
    ...seats.map((r) => r.x + r.w),
  ];
  const bottoms = [
    ...boxes.map((b) => b.y + b.h),
    ...labels.map((l) => l.y + l.h),
    ...ends.map((e) => e.y + e.r),
    ...labels.map((label) => label.y + label.h),
    ...sceneEdges.flatMap((e) => e.points.map((p) => p[1])),
    ...seats.map((r) => r.y + r.h),
  ];
  // 帯の最後に、段が辿り着く順に状態を点で並べる
  const trail = { title: words.trail, states: walked.map((id) => ({ box: id, color: colors.get(id) ?? "slate" })) };
  const width = Math.max(Math.max(...rights) + margin, stripNeed(diagram, trail) + margin * 2);
  const bottom = Math.max(...bottoms, rowY(rowCount - 1) + (rowH[rowCount - 1] as number));
  const strip = layoutStrip(diagram, margin, bottom + gap, width - margin * 2, trail);
  layout.width = width;
  layout.height = (strip ? strip.y + strip.h : bottom) + margin;
  if (strip) layout.strip = strip;
  const placedBadges = lineBadges(sceneEdges, diagram.steps.length, badgeAt);
  // 同じ線を通る段の番号は後の段が始まると入れ替え (#3184)、同じ状態の角に来た番号は前の番号の脇に並べる (#3525)
  const lineOf = (step: number): string | undefined => {
    const line = placedBadges.get(step);
    return line ? lineKey(line.edge) : undefined;
  };
  // 始まりと終わりの印と、印に添えた字も避ける
  const endParts: Rect[] = layout.ends.flatMap((e) => [{ x: e.x - e.r, y: e.y - e.r, w: e.r * 2, h: e.r * 2 }, ...(e.text === "" ? [] : [textBox(e.text, ...markText(e), TYPE.regionNote)])]);
  layout.badges = besideSameSpot(
    diagram.steps.map((step, s) => {
      const line = placedBadges.get(s);
      if (!line) return cornerBadge(step.events, s, layout);
      return { step: s, x: line.point[0], y: line.point[1], color: line.edge.color };
    }),
    badgeBlocked(layout, endParts),
    (before, after) => lineOf(before.step) !== undefined && lineOf(before.step) === lineOf(after.step),
  );
  return layout;
}

/** 線の色。移った先の状態の色で、終わりへ移る線は終わる状態の色。硬貨を運ぶ線は構成図と同じく硬貨の色 (#3171) */
/** 線の名前の札の幅 */
const pillWidth = (text: string): number => labelWidth(text) + LOOK.label.padX * 2;

/**
 * 同じ線に段ごとに違う名前が付く時の、名前ごとの札の左上 (#3607)。鍵は線の鍵と名前を改行でつないだ字。
 * 名前の側が決まっている線 (ずらした線か、側の指示がある線) だけを扱う。
 * 側が上か下なら一番長い区間の真ん中を中心に横へ、左か右なら縦へ、段の順に `LOOK.label.soft` ずつ空けて並べる
 */
function namesInRow(diagram: DiagramModel, edges: SceneEdge[], outward: Map<SceneEdge, LabelSide>): Map<string, { x: number; y: number }> {
  const byLine = new Map<string, { edge: SceneEdge; text: string; side: LabelSide }[]>();
  for (const edge of edges) {
    const source = diagram.steps[edge.step]?.events[edge.event];
    if (source?.type !== "edge" || source.label === undefined || edge.from === edge.to) continue;
    const side = source.labelSide ?? outward.get(edge);
    if (side === undefined) continue;
    const list = byLine.get(lineKey(edge)) ?? [];
    if (!list.some((x) => x.text === source.label)) list.push({ edge, text: source.label, side });
    byLine.set(lineKey(edge), list);
  }
  const bases = new Map<string, { x: number; y: number }>();
  for (const [key, list] of byLine) {
    const first = list[0];
    if (!first || list.length < 2) continue;
    const { a, b } = longest(first.edge.points);
    const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const flat = first.side === "above" || first.side === "below";
    const sizes = list.map((x) => (flat ? pillWidth(x.text) : LOOK.label.h));
    let at = -(sizes.reduce((sum, size) => sum + size, 0) + LOOK.label.soft * (list.length - 1)) / 2;
    list.forEach((x, k) => {
      const w = pillWidth(x.text);
      bases.set(
        `${key}\n${x.text}`,
        flat
          ? { x: mx + at, y: my + (first.side === "above" ? -LOOK.label.offset : LOOK.label.offset) - LOOK.label.h / 2 }
          : { x: first.side === "left" ? mx - LOOK.label.side - w : mx + LOOK.label.side, y: my + at },
      );
      at += (sizes[k] as number) + LOOK.label.soft;
    });
  }
  return bases;
}

function colorOf(edge: EdgeEvent, colors: Map<string, ReturnType<typeof edgeColor>>): ReturnType<typeof edgeColor> {
  if (edge.carry.kind === "coin") return edgeColor(edge, colors);
  return colors.get(edge.to === "finish" ? edge.from : edge.to) ?? "slate";
}
