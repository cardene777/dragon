import { paintBoxColor } from "../../look/color-role";
import { READER_LOOK, typography } from "../../look/typography";
import { readerBoxSize, readerUnit, readerWireGap } from "../../blocks/box/reader";
import { wrap } from "../../layout/wrap";
import { currentDesign } from "../../look/design";
/**
 * 手順の図の置き場所 (#3561)。見た目の元は step 2 で本人が選んだ動く試作の「上から下へ」。
 *
 * 段で通る本筋の箱と判断は、段の線が初めて辿り着く順に上から下へ 1 列に並べ、中心の横の位置をそろえる。判断はひし形にする。
 * 本筋で隣り合う 2 つを結ぶ線は真下への 1 本になり、間の箱を飛ばす線は本筋の左を通る。
 * 本筋に無い箱 (今回は通らない道の先) は、そこへ道を出す本筋の箱と判断の右に置き、高さはその箱と判断の真ん中の平均にする。
 * 本筋から本筋に無い箱への線は、送る側の右の角から横へ出て、箱の上か下の端へ入る。同じ側から入る線は、高い所を通る線ほど右へ入れ、線を交えない。
 * 始まりの印は最初の箱の上に、終わりの印は終わりへ移る箱の右に置く。
 * 判断の問いは、2 行に折るとひし形が細くなる時だけ、助詞か空白の後で 2 行に折る。
 * 判断から同じ段に書いた 2 本の線は、先に書いた線が本筋を進み、後に書いた線の先の箱は本筋に無い箱と同じ所へ置く。段で辿り着くので点線の縁と薄い字にはしない (#3579)。
 */
import { type MainWalk, walkLine } from "../../blocks/choice/block";
import { gaugeNotes, planGauges, roomUnder, stackHeight, topBand, underBox, widest, withGauges } from "../../blocks/gauge/layout";
import { FIGURE_TEXT } from "../../figure-text";
import { notTakenLegend } from "../../blocks/side-path/legend";
import { type ColorKey, LOOK, TYPE } from "../../look/values";
import type { Box, DiagramModel } from "../../schema";
import { type NotationLang, STATE_ENDS } from "../../words";
import { textBox, textWidth } from "../../layout/measure";
import { anyTwoRows, counterRows, foldedSlot, twoRows } from "../../layout/rows";
import {
  badgeBlocked,
  badgeOnPath,
  badgeRect,
  besideSameSpot,
  type BoxFit,
  boxColors,
  boxWidth,
  carrierHalf,
  carrierSeats,
  cornerBadge,
  edgesOf,
  type EdgeEvent,
  labelStyle,
  labelText,
  labelWidth,
  type Layout,
  layoutStrip,
  lineBadges,
  lineKey,
  loopBadge,
  loopLabelBase,
  loopUnder,
  markText,
  placeLabel,
  type Point,
  askedSide,
  pullApart,
  type Rect,
  type SceneBox,
  type SceneEdge,
  type SceneEnd,
  type SceneLabel,
  type ScenePath,
  shapedSize,
  shiftContent,
  stripNeed,
} from "../../layout/scene";

const isEnd = (id: string): boolean => (STATE_ENDS as readonly string[]).includes(id);

/** 線の両端が同じ 2 つの線か */
const same = (a: { from: string; to: string }, b: { from: string; to: string }): boolean => a.from === b.from && a.to === b.to;

/** 本筋。段の線の送る側と受ける側を、段の順に見て初めて出た順に並べた箱と判断 */
export function mainPath(diagram: DiagramModel): string[] {
  const walk: MainWalk = { main: [], side: [], forked: [] };
  const choices = diagram.flow?.choices ?? [];
  let at = -1;
  for (const { step, edge } of edgesOf(diagram)) {
    if (step !== at) walk.forked.length = 0;
    at = step;
    walkLine(walk, edge, (id) => choices.some((c) => c.id === id));
  }
  return walk.main;
}

/** A decision chain uses one column for the questions and one for the results. */
function decisionColumns(diagram: DiagramModel): Layout | undefined {
  const hand = currentDesign();
  const look = hand.composition?.flow;
  const questions = diagram.flow?.choices ?? [];
  if (
    !look ||
    !questions.length ||
    diagram.view === "follow" ||
    diagram.flow?.paths?.length ||
    diagram.boxes.some((box) => box.block !== undefined) ||
    diagram.steps.some((step) => step.events.some((event) => !["edge", "set"].includes(event.type)))
  )
    return;
  const unit = hand.type?.unit ?? 1;
  const margin = hand.composition!.margin / unit;
  const choiceIds = new Set(questions.map((choice) => choice.id));
  const boxesOf: Box[] = [
    ...diagram.boxes,
    ...questions.map((choice) => ({
      id: choice.id,
      name: choice.name,
      color: LOOK.flow.choice.color,
    })),
  ];
  const allIds = new Set(boxesOf.map((box) => box.id));
  const links = edgesOf(diagram);
  if (
    links.some(
      ({ edge }) =>
        !allIds.has(edge.from) ||
        !allIds.has(edge.to) ||
        edge.labelSide ||
        edge.block ||
        edge.carry.kind === "tag" ||
        edge.carry.kind === "coin",
    )
  )
    return;
  const outgoing = (id: string) => links.filter(({ edge }) => edge.from === id);
  const incoming = (id: string) => links.filter(({ edge }) => edge.to === id);
  const roots = boxesOf.filter((box) => incoming(box.id).length === 0);
  if (roots.length !== 1) return;
  const spine: string[] = [];
  let next: string | undefined = roots[0]?.id;
  while (next !== undefined) {
    if (spine.includes(next)) return;
    spine.push(next);
    const continues = outgoing(next).filter(({ edge }) => outgoing(edge.to).length > 0);
    if (continues.length > 1) return;
    next = continues[0]?.edge.to;
  }
  if (questions.some((choice) => !spine.includes(choice.id))) return;
  // 最後の問いの行き先が2つとも終わりなら、先に書いた方を、真っすぐ進んだ先に置く
  const last = outgoing(spine.at(-1)!);
  if (
    typography() === READER_LOOK.type &&
    last.length > 1 &&
    incoming(last[0]!.edge.to).length === 1
  )
    spine.push(last[0]!.edge.to);
  const all = { ...diagram, boxes: boxesOf };
  const mainW = Math.max(
    look.main / unit,
    ...spine.map((id) => boxWidth(all, id, false) * (choiceIds.has(id) ? 1.17 : 1)),
  );
  const results = boxesOf.filter((box) => !spine.includes(box.id));
  const resultW = Math.max(
    look.result / unit,
    ...results.map((box) => boxWidth(all, box.id, false)),
  );
  const width = Math.max(
    hand.composition!.width / unit,
    margin * 2 + mainW + resultW + (look.pitch / unit) * 2,
    stripNeed(diagram) + margin * 2,
  );
  const left = margin + look.inset / unit;
  const right = width - margin - look.inset / unit - resultW;
  const reader = typography() === READER_LOOK.type;
  const boxH = reader
    ? Math.max(...diagram.boxes.map((box) => readerBoxSize(box.name, box.sub).h))
    : (look.height + (boxesOf.some((box) => box.icon) ? look.iconHeight : 0)) / unit;
  const gap = reader ? readerUnit(READER_LOOK.flow.columnGap) : look.pitch / unit;
  const track = look.track / unit;
  const placed = new Map<string, SceneBox>();
  const put = (id: string, x: number, cy: number, w: number, h: number) => {
    const box = boxesOf.find((source) => source.id === id)!;
    const shape = choiceIds.has(id) ? "diamond" : undefined;
    placed.set(id, {
      ...box,
      x,
      y: cy - h / 2,
      w,
      h,
      cx: x + w / 2,
      cy,
      color: paintBoxColor(box) ?? "slate",
      ...(shape ? { shape } : {}),
      ...(shape &&
      (diagram.flowLayout === "down" || questions.length >= READER_LOOK.flow.compactDecisionCount)
        ? { centerChoice: true as const }
        : {}),
    });
  };
  for (const [index, id] of spine.entries()) {
    const h = !choiceIds.has(id)
      ? boxH
      : reader
        ? readerUnit(READER_LOOK.flow.decision)
        : look.height / unit;
    put(id, left, margin + boxH / 2 + index * (boxH + gap), mainW, h);
  }
  const center = (id: string) => placed.get(id)!.cy;
  const preferred = (id: string) => {
    const rows = incoming(id)
      .map(({ edge }) => center(edge.from))
      .sort((a, b) => a - b);
    return (rows[Math.floor((rows.length - 1) / 2)]! + rows[Math.ceil((rows.length - 1) / 2)]!) / 2;
  };
  const upperLimit = margin + boxH / 2;
  let row = upperLimit - boxH - gap;
  for (const box of [...results].sort((a, b) => preferred(a.id) - preferred(b.id))) {
    row = Math.max(preferred(box.id), row + boxH + gap);
    put(box.id, right, row, resultW, boxH);
  }
  const edges: SceneEdge[] = [];
  const labels: SceneLabel[] = [];
  const rail = (left + mainW + right) / 2;
  for (const { edge, step, event } of links) {
    const a = placed.get(edge.from)!;
    const b = placed.get(edge.to)!;
    let points: Point[];
    let word: Point[];
    if (spine.includes(b.id)) {
      points = [
        [a.cx, a.y + a.h],
        [b.cx, b.y],
      ];
      word = points;
    } else if (a.id === spine.at(-1) && b.cy > a.cy && outgoing(a.id).length > 1) {
      points = [
        [a.cx, a.y + a.h],
        [a.cx, b.cy],
        [b.x, b.cy],
      ];
      word = points.slice(1);
    } else {
      const visits = [...incoming(b.id)].sort((u, v) => center(u.edge.from) - center(v.edge.from));
      const index = visits.findIndex((link) => link.event === event && link.step === step);
      const spacing = look.sharedTrack / unit;
      const y =
        b.cy + (index - (visits.length - 1) / 2) * Math.min(spacing, b.h / (visits.length + 1));
      const trunk = rail + (index - (visits.length - 1) / 2) * spacing;
      const start: Point = [a.x + a.w, a.cy];
      const end: Point = [b.x, y];
      points = a.cy === y ? [start, end] : [start, [trunk, a.cy], [trunk, y], end];
      word = points.slice(0, 2);
    }
    edges.push({ ...edge, step, event, points, color: "slate" });
    if (edge.label === undefined) continue;
    const [p, q] = word as [Point, Point];
    const w = labelWidth(edge.label) + LOOK.label.padX * 2;
    const h = LOOK.label.h;
    const vertical = p[0] === q[0];
    labels.push({
      step,
      event,
      x: vertical ? p[0] + track / 3 : (p[0] + q[0] - w) / 2,
      y: vertical ? (p[1] + q[1] - h) / 2 : p[1] - h - track / 4,
      w,
      h,
      text: labelText(edge.label),
      family: labelStyle(edge.label).family,
      color: reader && b.color === "rose" ? "rose" : "slate",
    });
  }
  const boxes = [...placed.values()];
  const bottom = Math.max(...boxes.map((box) => box.y + box.h));
  const strip = layoutStrip(diagram, margin, bottom + gap, width - margin * 2);
  const layout: Layout = {
    kind: diagram.kind,
    reveal: "serial",
    choiceColumns: true,
    width,
    height: (strip ? strip.y + strip.h : bottom) + margin,
    boxes,
    edges,
    labels,
    regions: [],
    actions: [],
    lifelines: [],
    badges: [],
    paths: [],
    ends: [],
    ...(strip ? { strip } : {}),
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

function flowAcross(diagram: DiagramModel, base: Layout, lang: NotationLang): Layout | undefined {
  const unit = READER_LOOK.type.unit;
  const look = READER_LOOK.flow;
  const margin = READER_LOOK.padding / unit;
  type Link = { edge: { from: string; to: string }; step: number; event: number };
  const links: Link[] = [
    ...edgesOf(diagram),
    ...base.paths.map((edge, event) => ({ edge, step: -1, event })),
  ].filter(({ edge }) => !isEnd(edge.from) && !isEnd(edge.to));
  const wordOf = ({ step, event }: Link) =>
    step < 0
      ? base.paths[event]?.label
      : base.labels.find((label) => label.step === step && label.event === event);
  const incoming = (id: string) => links.filter(({ edge }) => edge.to === id);
  const start = base.boxes.find((box) => !incoming(box.id).length);
  if (!start) return;
  const spine: string[] = [];
  let id: string | undefined = start.id;
  while (id && !spine.includes(id)) {
    spine.push(id);
    id = links.find(({ edge }) => edge.from === id && incoming(edge.to).length === 1)?.edge.to;
  }
  let compactQuestions = false;
  let branchRoom: number = look.branchClearance;
  const longest = (rows: string[]) =>
    Math.max(...rows.map((line) => textWidth(line, TYPE.boxName)));
  const choice = (box: SceneBox) => {
    if (textWidth(box.name, TYPE.boxName) <= readerUnit(look.decisionWidth - look.decisionInset))
      return [box.name];
    const natural = twoRows(box.name);
    const counted = counterRows(box.name);
    const rows = natural.length ? natural : counted.length ? counted : anyTwoRows(box.name);
    if (!compactQuestions) {
      const free = wrap(
        box.name,
        TYPE.boxName,
        readerUnit(look.decisionWidth - look.decisionInset),
        1,
      );
      if (free.length <= 2) return free;
    }
    return [[box.name], ...rows].sort((a, b) => longest(a) - longest(b))[0]!;
  };
  const widthOf = (box: SceneBox) =>
    box.shape
      ? Math.max(
          readerUnit(compactQuestions ? look.compactDecisionWidth : look.decisionWidth),
          ...choice(box).map(
            (line) => textWidth(line, TYPE.boxName) + readerUnit(look.decisionInset),
          ),
        )
      : readerBoxSize(box.name, box.sub).w;
  const sizes = spine.map((id) => base.boxes.find((box) => box.id === id)!);
  const branch = (id: string) => {
    const link = links.find(
      ({ edge }) => edge.from === id && !spine.includes(edge.to) && incoming(edge.to).length === 1,
    );
    return link && base.boxes.find((box) => box.id === link.edge.to);
  };
  const gaps = () =>
    sizes.slice(1).map((box, i) => {
      const previous = sizes[i]!;
      const link = links.find(({ edge }) => edge.from === previous.id && edge.to === box.id);
      const label = link && wordOf(link)?.text;
      const wire =
        label && compactQuestions
          ? labelWidth(label) + readerUnit(look.compactLabelRoom)
          : readerWireGap(label ? labelWidth(label) : 0);
      if (!compactQuestions) return wire;
      const left = branch(previous.id),
        right = branch(box.id);
      if (!left || !right) return wire;
      return Math.max(
        wire,
        (widthOf(left) + widthOf(right) - widthOf(previous) - widthOf(box)) / 2 +
          readerUnit(branchRoom + 1),
      );
    });
  const width = READER_LOOK.width / unit;
  let spaces = gaps();
  const sized = () =>
    sizes.reduce((sum, box) => sum + widthOf(box), 0) + spaces.reduce((a, b) => a + b, 0);
  const entrance = base.ends.find((end) => end.kind === "start");
  const exit = base.ends.find((end) => end.kind === "finish");
  const lead = readerUnit(look.endWire);
  const dot = readerUnit(READER_LOOK.parts.wire.head / 2);
  const before = entrance ? dot * 2 + lead : 0;
  const after = exit ? exit.r * 2 + lead : 0;
  const room = width - margin * 2 - before - after;
  let size = sized();
  if (size > room && sizes.filter((box) => box.shape).length >= look.compactDecisionCount) {
    compactQuestions = true;
    spaces = gaps();
    size = sized();
    if (size > room) {
      branchRoom = look.compactBranchClearance;
      spaces = gaps();
      size = sized();
    }
  }
  if (size > room) return;
  const h = readerUnit(READER_LOOK.parts.box.noteHeight);
  const placed = new Map<string, SceneBox>();
  const put = (box: SceneBox, cx: number, cy: number) => {
    const w = widthOf(box);
    const h = box.shape ? readerUnit(look.decision) : readerBoxSize(box.name, box.sub).h;
    const rows = box.shape ? choice(box) : [];
    const { lines: _lines, centerChoice: _centerChoice, ...body } = box;
    placed.set(box.id, {
      ...body,
      cx,
      cy,
      x: cx - w / 2,
      y: cy - h / 2,
      w,
      h,
      ...(box.shape && (compactQuestions || base.paths.length > 0)
        ? { centerChoice: true as const }
        : {}),
      ...(box.shape && box.at ? { at: [w / 2, box.at[1]] as [number, number] } : {}),
      ...(rows.length > 1
        ? {
            lines: rows.map((text, i) => ({
              text,
              dy: (i - (rows.length - 1) / 2) * readerUnit(look.choiceLine),
            })),
          }
        : {}),
    });
  };
  let x = (width - before - size - after) / 2 + before;
  for (const [i, box] of sizes.entries()) {
    put(box, x + widthOf(box) / 2, margin + h / 2 + LOOK.label.h);
    x += widthOf(box) + (spaces[i] ?? 0);
  }
  const branchGap = look.branchGap / unit;
  const clearance = readerUnit(branchRoom);
  const beforeBox = (box: SceneBox) => box.x;
  const afterBox = (box: SceneBox) => box.x + box.w;
  for (const box of base.boxes.filter((box) => !placed.has(box.id))) {
    const parents = incoming(box.id)
      .map(({ edge }) => placed.get(edge.from))
      .filter((p): p is SceneBox => !!p);
    if (!parents.length) return;
    const w = widthOf(box);
    const parent = parents.length === 1 ? parents[0] : undefined;
    if (
      parent?.shape &&
      links.some(({ edge }) => {
        const sibling = placed.get(edge.to);
        return (
          edge.from === parent.id &&
          sibling &&
          sibling.cy > parent.cy &&
          Math.abs(sibling.cx - parent.cx) < clearance
        );
      })
    ) {
      const link = links.find(({ edge }) => edge.from === parent.id && edge.to === box.id);
      const label = link && wordOf(link);
      const gap = Math.max(clearance, captionRoom(label?.w ?? 0, unit));
      const beside = [
        { x: afterBox(parent) + gap, right: true },
        { x: beforeBox(parent) - gap - w, right: false },
      ].find(({ x, right }) => {
        if (x < margin || x + w > width - margin) return false;
        const from = right ? afterBox(parent) : x;
        const to = right ? x + w : beforeBox(parent);
        return ![...placed.values()].some(
          (other) =>
            other !== parent &&
            Math.abs(other.cy - parent.cy) < h &&
            afterBox(other) + clearance > from &&
            beforeBox(other) - clearance < to,
        );
      });
      if (beside) {
        put(box, beside.x + w / 2, parent.cy);
        continue;
      }
    }
    const cx = Math.max(
      margin + w / 2,
      Math.min(
        width - margin - w / 2,
        parents.reduce((sum, parent) => sum + parent.cx, 0) / parents.length,
      ),
    );
    let cy = Math.max(...parents.map((parent) => parent.cy)) + h + branchGap;
    while (
      [...placed.values()].some(
        (other) =>
          Math.abs(other.cy - cy) < h && Math.abs(other.cx - cx) < (other.w + w) / 2 + clearance,
      )
    )
      cy += h + branchGap;
    put(box, cx, cy);
  }
  const routes = new Map<
    string,
    { points: Point[]; word?: Pick<SceneLabel, "x" | "y" | "w" | "h" | "color"> }
  >();
  const offset = readerUnit(READER_LOOK.parts.wire.labelOffset);
  for (const link of links) {
    const { edge, step, event } = link;
    const a = placed.get(edge.from)!;
    const b = placed.get(edge.to)!;
    const down = a.cy < b.cy;
    if (!down && a.cy !== b.cy) return;
    const visitors = incoming(b.id).sort(
      (p, q) => placed.get(p.edge.from)!.cx - placed.get(q.edge.from)!.cx,
    );
    const port =
      ((visitors.findIndex((entry) => entry.step === step && entry.event === event) -
        (visitors.length - 1) / 2) *
        b.w) /
      (visitors.length + 1);
    const departures = links.filter(
      ({ edge: next }) => next.from === a.id && placed.get(next.to)!.cy > a.cy,
    );
    const sourcePort =
      departures.length > 1
        ? ((departures
            .sort((p, q) => placed.get(p.edge.to)!.cx - placed.get(q.edge.to)!.cx)
            .findIndex((entry) => entry === link) -
            (departures.length - 1) / 2) *
            a.w) /
          (departures.length + 1)
        : 0;
    const left = b.cx < a.cx;
    const first: Point = down ? [a.cx + sourcePort, a.y + a.h] : [left ? a.x : a.x + a.w, a.cy];
    const last: Point = down ? [b.cx + port, b.y] : [left ? b.x + b.w : b.x, b.cy];
    // 同じ箱へ入る線は、同じ高さで折れる
    const turn = last[1] - branchGap / 2;
    const points: Point[] =
      !down || first[0] === last[0]
        ? [first, last]
        : [first, [first[0], turn], [last[0], turn], last];
    const text = wordOf(link)?.text;
    if (text === undefined) {
      routes.set(`${step}/${event}`, { points });
      continue;
    }
    const w = labelWidth(text) + LOOK.label.padX * 2;
    const h = LOOK.label.h;
    // 右へ折れる線の言葉は左、左へ折れる線の言葉は右に置き、折れた線から離す
    const outward = points.length > 2 && last[0] > first[0];
    routes.set(`${step}/${event}`, {
      points,
      word: {
        w,
        h,
        color: b.color === "rose" ? "rose" : "slate",
        x: !down
          ? (first[0] + last[0] - w) / 2
          : outward
            ? first[0] - offset - w
            : first[0] + offset,
        y: down ? (first[1] + (points.length > 2 ? turn : last[1]) - h) / 2 : a.cy - h - offset,
      },
    });
  }
  const ends = base.ends.map((end): SceneEnd => {
    const box =
      end.kind === "start" ? placed.get(start.id)! : placed.get(end.box ?? spine.at(-1)!)!;
    return end.kind === "start"
      ? { ...end, r: dot, x: box.x - lead - dot, y: box.cy, text: "", captionBelow: true }
      : { ...end, x: box.x + box.w + lead + end.r, y: box.cy, captionBelow: true };
  });
  const endRoute = (from: string, to: string): Point[] => {
    const id = from === "start" ? to : from;
    const kind = from === "start" ? "start" : "finish";
    const end =
      ends.find((item) => item.kind === kind && item.box === id) ??
      ends.find((item) => item.kind === kind);
    const box = placed.get(id);
    if (!end || !box) return [];
    return from === "start"
      ? [
          [end.x + end.r, end.y],
          [box.x, box.cy],
        ]
      : [
          [box.x + box.w, box.cy],
          [end.x - end.r, end.y],
        ];
  };
  const edges = base.edges.map((edge): SceneEdge => {
    const points = routes.get(`${edge.step}/${edge.event}`)?.points ?? endRoute(edge.from, edge.to);
    const { sections: _sections, ...rest } = edge;
    return { ...rest, points };
  });
  const labels = base.labels.map((label) => ({
    ...label,
    ...routes.get(`${label.step}/${label.event}`)?.word,
  }));
  const paths = base.paths.map((path, event) => {
    const route = routes.get(`-1/${event}`);
    return route
      ? {
          ...path,
          points: route.points,
          ...(path.label && route.word ? { label: { ...path.label, ...route.word } } : {}),
        }
      : path.to === "finish"
        ? { ...path, points: endRoute(path.from, path.to) }
        : path;
  });
  const bottom = Math.max(...[...placed.values()].map((box) => box.y + box.h));
  const strip = base.strip && { ...base.strip, y: bottom + margin };
  return {
    ...base,
    boxes: [...placed.values()],
    edges,
    labels,
    paths,
    ends,
    badges: [],
    choiceColumns: true,
    ...(strip ? { strip } : {}),
    ...(paths.length ? { wireLegend: notTakenLegend(lang) } : {}),
    width,
    height: (strip ? strip.y + strip.h : bottom) + margin,
  };
}

/** Long decision paths share the alternating row order of other linear diagrams. */
function foldedFlow(diagram: DiagramModel, base: Layout): Layout | undefined {
  const path = mainPath(diagram).filter((id) => base.boxes.some((box) => box.id === id));
  const columns = READER_LOOK.state.columns;
  if (
    path.length <= columns ||
    base.regions.length ||
    base.noteCards?.length ||
    diagram.gauge?.length
  )
    return;
  const pad = readerUnit(READER_LOOK.padding);
  const pin = readerUnit(READER_LOOK.flow.branchClearance);
  const sheet = readerUnit(READER_LOOK.width);
  const side = readerUnit(READER_LOOK.parts.wire.gap);
  const colWidth = (sheet - pad * 2 - side * 2) / columns;
  const h = readerUnit(READER_LOOK.parts.box.noteHeight);
  const rise = h + readerUnit(READER_LOOK.state.rowGap) * 2;
  const top = pad + LOOK.label.h;
  const boxes = new Map<string, SceneBox>();
  const at = (id: string, cx: number, cy: number) => {
    const source = base.boxes.find((box) => box.id === id)!;
    const size = readerBoxSize(source.name, source.sub);
    const w = source.shape
      ? textWidth(source.name, TYPE.boxName) + readerUnit(READER_LOOK.flow.foldedChoicePadding)
      : size.w;
    const height = source.shape ? readerUnit(READER_LOOK.flow.decision) : size.h;
    const box: SceneBox = {
      ...source,
      cx,
      cy,
      w,
      h: height,
      x: cx - w / 2,
      y: cy - height / 2,
      ...(source.shape && { centerChoice: true as const }),
    };
    boxes.set(id, box);
    return box;
  };
  path.forEach((id, i) => {
    const { row, col } = foldedSlot(i, columns);
    at(id, pad + side + colWidth * (col + 0.5), top + h / 2 + row * rise);
  });
  const grows = Array.from({ length: columns - 1 }, () => 0);
  for (const edge of base.edges) {
    const a = boxes.get(edge.from);
    const b = boxes.get(edge.to);
    const label = base.labels.find((l) => l.step === edge.step && l.event === edge.event);
    if (!a || !b || !label || a.cy !== b.cy) continue;
    const c = Math.min(
      foldedSlot(path.indexOf(a.id), columns).col,
      foldedSlot(path.indexOf(b.id), columns).col,
    );
    const lane = Math.abs(b.cx - a.cx) - (a.w + b.w) / 2;
    if (label.w > lane)
      grows[c] = Math.max(grows[c]!, captionRoom(label.w, READER_LOOK.type.unit) - lane);
  }
  if (grows.some(Boolean)) {
    for (const [i, id] of path.entries()) {
      const box = boxes.get(id)!;
      const { col } = foldedSlot(i, columns);
      at(id, box.cx + grows.slice(0, col).reduce((sum, n) => sum + n, 0), box.cy);
    }
  }
  const off = base.boxes.filter((box) => !boxes.has(box.id));
  const parents = new Map<string, SceneBox[]>();
  for (const box of off) {
    const incoming = base.paths
      .filter((edge) => edge.to === box.id)
      .flatMap((edge) => boxes.get(edge.from) ?? []);
    if (!incoming.length) return;
    const cx = incoming.reduce((sum, p) => sum + p.cx, 0) / incoming.length;
    const cy =
      Math.max(...incoming.map((p) => p.cy)) + (incoming.length === 1 ? rise * 0.6 : rise * 0.52);
    at(box.id, cx, cy);
    parents.set(box.id, incoming);
  }
  const port = (a: SceneBox, b: SceneBox): Point[] => {
    const sign = b.cx >= a.cx ? 1 : -1;
    if (a.cy === b.cy)
      return [
        [a.cx + (sign * a.w) / 2, a.cy],
        [b.cx - (sign * b.w) / 2, b.cy],
      ];
    const alternatives = [...base.edges, ...base.paths].filter(
      (edge) => edge.from === a.id && (boxes.get(edge.to)?.cy ?? a.cy) > a.cy,
    );
    const shift = alternatives.length > 1 ? (a.cx === b.cx ? pin / 2 : (sign * -pin) / 2) : 0;
    const departure = a.cx + shift;
    if (a.cx === b.cx)
      return [
        [departure, a.y + a.h],
        [b.cx + shift, b.y],
      ];
    const sameParent = parents.get(b.id);
    if (sameParent?.length && sameParent.length > 1)
      return [
        [departure, a.y + a.h],
        [departure, b.cy],
        [b.cx - (sign * b.w) / 2, b.cy],
      ];
    return [
      [departure, a.y + a.h],
      [departure, b.y - pin],
      [b.cx, b.y - pin],
      [b.cx, b.y],
    ];
  };
  const ends: SceneEnd[] = [];
  const pointOf = (from: string, to: string) => {
    const a = boxes.get(from),
      b = boxes.get(to);
    if (a && b) return port(a, b);
    const box = a ?? b;
    if (!box) return [];
    const end = base.ends.find(
      (end) => end.kind === (a ? "finish" : "start") && end.box === box.id,
    );
    const r = end?.r ?? readerUnit(READER_LOOK.parts.wire.head / 2);
    const onRight = Boolean(a && path.indexOf(box.id) < columns);
    const distance = a ? side + r : side;
    const x = onRight ? box.x + box.w + distance : box.x - distance;
    ends.push({
      kind: a ? "finish" : "start",
      x,
      y: box.cy,
      r,
      ghost: false,
      text: end?.text ?? "",
      box: box.id,
      captionBelow: true,
    });
    return a
      ? ([
          [onRight ? box.x + box.w : box.x, box.cy],
          [x + (onRight ? -r : r), box.cy],
        ] as Point[])
      : ([
          [x + r, box.cy],
          [box.x, box.cy],
        ] as Point[]);
  };
  const caption = <T extends Pick<SceneLabel, "text" | "w" | "h" | "family">>(
    label: T,
    points: Point[],
  ): T => {
    const [a, b] = points
      .slice(1)
      .map((end, i) => [points[i]!, end] as const)
      .sort(
        ([p, q], [r, s]) =>
          Math.hypot(s[0] - r[0], s[1] - r[1]) - Math.hypot(q[0] - p[0], q[1] - p[1]),
      )[0]!;
    const vertical = a[0] === b[0];
    return {
      ...label,
      x: vertical ? a[0] + pin / 2 : (a[0] + b[0] - label.w) / 2,
      y: vertical ? (a[1] + b[1] - label.h) / 2 : a[1] - label.h - pin / 2,
    };
  };
  const edges = base.edges.map((edge) => ({
    ...edge,
    sections: undefined,
    points: pointOf(edge.from, edge.to),
  }));
  const paths = base.paths.map((path) => {
    const points = pointOf(path.from, path.to);
    const placed = path.label && points.length ? caption(path.label, points) : undefined;
    if (placed && (parents.get(path.to)?.length ?? 0) > 1) {
      const [point] = points;
      placed.x =
        point![0] < boxes.get(path.to)!.cx ? point![0] - placed.w - pin / 2 : point![0] + pin / 2;
    }
    if (placed) {
      const end = ends.find(
        (mark) =>
          mark.kind === "finish" &&
          mark.text &&
          Math.abs(mark.x - (placed.x + placed.w / 2)) <
            (textWidth(mark.text, TYPE.labelJa) + placed.w) / 2 &&
          mark.y < placed.y + placed.h &&
          mark.y + pin + placed.h > placed.y,
      );
      if (end) placed.y = end.y - placed.h - pin;
    }
    const color = diagram.boxes.find((box) => box.id === path.to)?.color;
    return {
      ...path,
      points,
      label: placed && {
        ...placed,
        color: color === "rose" ? ("rose" as const) : ("slate" as const),
      },
    };
  });
  const labels = base.labels.map((label): SceneLabel => {
    const edge = edges.find((edge) => edge.step === label.step && edge.event === label.event);
    return edge?.points.length
      ? caption({ ...label, color: edge.color === "rose" ? "rose" : "slate" }, edge.points)
      : label;
  });
  const bottom = Math.max(
    ...[...boxes.values()].map((box) => box.y + box.h),
    ...ends.map((end) => end.y + end.r),
  );
  const strip = base.strip && { ...base.strip, y: bottom + pad };
  return {
    ...base,
    boxes: [...boxes.values()],
    paths,
    edges,
    labels,
    strip,
    ends,
    badges: [],
    width: sheet + grows.reduce((sum, n) => sum + n, 0),
    height: (strip ? strip.y + strip.h : bottom) + pad,
    artworkTop: top,
    choiceColumns: true,
  };
}

export function layoutFlow(diagram: DiagramModel, lang: NotationLang): Layout {
  const compact = decisionColumns(diagram);
  if (compact)
    return typography() === READER_LOOK.type && diagram.flowLayout !== "down"
      ? (flowAcross(diagram, compact, lang) ?? compact)
      : compact;
  const { box: B, flow: F, state: T, margin, gap } = LOOK;
  const inset = LOOK.edge.inset;
  const words = FIGURE_TEXT[lang];
  const choices = diagram.flow?.choices ?? [];
  const isChoice = (id: string): boolean => choices.some((c) => c.id === id);
  // 判断も箱の並びに足し、箱と同じく幅を測り色を配る。判断の色は値の表が持つ
  const all: DiagramModel = { ...diagram, boxes: [...diagram.boxes, ...choices.map((c): Box => ({ id: c.id, name: c.name, color: F.choice.color }))] };
  const colors = boxColors(all);
  const steps = edgesOf(diagram);
  const main = mainPath(diagram);
  const off = all.boxes.map((b) => b.id).filter((id) => !main.includes(id));
  const notTaken = (diagram.flow?.paths ?? []).filter((p) => !steps.some(({ edge }) => same(edge, p)));
  const lines: { from: string; to: string; label?: string }[] = [...steps.map(({ edge }) => edge), ...notTaken];
  // 段で辿り着く箱。本筋に無くても、段で横へ分かれた先の箱はここに入る (#3579)
  const reached = new Set(steps.flatMap(({ edge }) => [edge.from, edge.to]));
  /** 本筋を外れて右の列へ入る線。今回は通らない道と、段で横へ分かれる線 */
  const sideLines = [...notTaken, ...steps.map(({ edge }) => edge).filter((e) => !isEnd(e.to) && !main.includes(e.to))];
  /** 本筋に無い箱か */
  const aside = (id: string): boolean => !isEnd(id) && !main.includes(id);

  // 絵柄を持つ箱が 1 つでもある図は、名前を絵柄の下に下げてそろえる (`box/draw.ts` の `boxTextY`)。判断の問いは下げた分だけ中身の真ん中を上げ、ひし形の真ん中に置く
  const nameBase = all.boxes.some((b) => b.icon !== undefined) ? B.nameY : B.nameMid;
  const { size } = TYPE.boxName;
  const { h, pad, minW, lead } = F.choice;
  const hand = currentDesign().surface;
  const choice = hand?.choice;
  const unit = currentDesign().type?.unit ?? 1;
  const arrowLead = hand ? (3 * hand.arrow) / unit : 0;
  const sideSpace = hand ? Math.max(F.side, arrowLead + LOOK.edge.bend + LOOK.label.padX) : F.side;
  const choiceH = choice?.height ?? h;
  /** 問いを `rows` の行で書いた時のひし形の幅。行ごとに、字の四角の角のうち真ん中から遠い角が、ひし形の縁から `pad` 内に収まる幅にする */
  const diamondW = (rows: readonly string[]): number =>
    Math.max(
      choice?.width ?? minW,
      ...rows.map((row, k) => {
        const far = Math.abs((k - (rows.length - 1) / 2) * lead) + size / 2;
        const slope = choice ? 2 * choice.inset : 1;
        return (
          (textWidth(row, TYPE.boxName) + pad * 2) / (1 - (slope * (far * 2 + pad * 2)) / choiceH)
        );
      }),
    );
  /** 判断の問いの行。2 行に折るとひし形が 1 行より細くなる時だけ、細くなる所で 2 行に折る */
  const rowsOf = (question: string): string[] => {
    let best = [question];
    for (const rows of twoRows(question)) if (diamondW(rows) < diamondW(best)) best = rows;
    return best;
  };
  const rows = new Map(choices.map((c) => [c.id, rowsOf(c.name)]));
  /** 箱と判断の大きさ */
  const fitOf = (id: string): BoxFit => {
    const question = rows.get(id);
    if (!question) return shapedSize(all, id, boxWidth(all, id, true), true);
    const w = diamondW(question);
    // 字の四角は基準線から字の大きさの 0.8 上と 0.2 下に在るので、基準線を真ん中から字の大きさの 0.3 下げると字の高さの真ん中が真ん中に来る
    return { w, h: choiceH, at: [w / 2, choiceH / 2 + size * 0.3 - nameBase] };
  };
  const fits = new Map(all.boxes.map((b) => [b.id, fitOf(b.id)]));
  const fit = (id: string): BoxFit => fits.get(id) ?? { w: B.minW, h: B.h };
  // 量の目盛り (#3880)。箱の下に積む目盛りの高さを箱の後ろの間に足し、図の上の帯の目盛りの高さを最初の箱の上に空ける。
  // 箱の下の目盛りは、箱の真ん中から下りる線と線の上の段の番号の丸に掛けないよう、真ん中から `clear` だけ右から始める
  const G = LOOK.gauge;
  const plans = planGauges(diagram, all.boxes.map((b) => b.id), lang, diagram.note === "pop");
  const under = (id: string): number => roomUnder(plans.under.get(id));
  const band = plans.top.length > 0 ? stackHeight(plans.top) + G.band : 0;

  const boxOf = (id: string, x: number, y: number): SceneBox => {
    const source = all.boxes.find((b) => b.id === id);
    const { w, h, at } = fit(id);
    const question = rows.get(id);
    return {
      id,
      name: source?.name ?? id,
      ...(question && question.length > 1 ? { lines: question.map((text, k) => ({ text, dy: (k - (question.length - 1) / 2) * lead })) } : {}),
      ...(source?.sub !== undefined ? { sub: source.sub } : {}),
      ...(source?.icon !== undefined ? { icon: source.icon } : {}),
      color: colors.get(id) ?? "slate",
      x,
      y,
      w,
      h,
      ...(at ? { at } : {}),
      cx: x + w / 2,
      cy: y + h / 2,
      ...(isChoice(id) ? { shape: "diamond" as const } : {}),
      ...(reached.has(id) ? {} : { off: true as const }),
    };
  };

  // 本筋の間の箱を飛ばす線は本筋の左を通り、1 本ごとに外の道を使う
  const index = (id: string): number => main.indexOf(id);
  const skipKeys = [...new Set(lines.filter((l) => index(l.from) >= 0 && index(l.to) >= 0 && index(l.to) !== index(l.from) + 1 && l.from !== l.to).map((l) => `${l.from}>${l.to}`))];
  const leftRoom = skipKeys.length > 0 ? F.skip + (skipKeys.length - 1) * F.lane : 0;
  // 本筋で隣り合う 2 つを結ぶ線に段ごとに違う名前を 3 つ以上付けると、済んだ名前も薄く残るので、名前を線の右に段の順に縦に積む (#4038)。
  // 今の間では線の右と左に 1 つずつしか置けず、3 つ目の名前は線から離れる。積んだ名前が上と下の箱から `gap` 離れて入るまで間を広げる。
  // 名前が 2 つまでの線は、右と左に 1 つずつ置く今の形のままにする
  const stacks = new Map<string, string[]>();
  for (const { edge } of steps) {
    if (edge.label === undefined || index(edge.from) < 0 || index(edge.to) !== index(edge.from) + 1) continue;
    const key = `${edge.from}>${edge.to}`;
    const names = stacks.get(key) ?? [];
    if (!names.includes(edge.label)) names.push(edge.label);
    stacks.set(key, names);
  }
  for (const [key, names] of stacks) if (names.length < 3) stacks.delete(key);
  /** 名前を縦に積んだ高さ。名前の間は `LOOK.label.soft` 空ける */
  const stackH = (names: readonly string[]): number => names.length * LOOK.label.h + (names.length - 1) * LOOK.label.soft;
  /** 本筋で `id` と次の箱の間に足す長さ */
  const roomAfter = (id: string): number => {
    const names = stacks.get(`${id}>${main[index(id) + 1]}`);
    return names ? Math.max(0, stackH(names) + gap * 2 - F.gap) : 0;
  };
  const mainW = Math.max(B.minW, ...main.map((id) => fit(id).w));
  const cx = margin + leftRoom + mainW / 2;
  const startTo = lines.find((l) => l.from === "start")?.to;
  // 始まりの印から最初の箱へ下りる間を、最初の箱の上に空ける
  let y = margin + band + (startTo !== undefined && (startTo === main[0] || !main.includes(startTo)) ? T.start + F.drop : 0);
  const boxes: SceneBox[] = [];
  for (const id of main) {
    boxes.push(boxOf(id, cx - fit(id).w / 2, y));
    y += fit(id).h + under(id) + F.gap + roomAfter(id);
  }
  const byId = new Map(boxes.map((b) => [b.id, b]));
  const mainRight = Math.max(
    cx,
    ...boxes.map((b) => b.x + b.w),
    ...boxes.map((b) =>
      plans.under.has(b.id) ? b.cx + G.clear + widest(plans.under.get(b.id)) : 0,
    ),
  );
  const mainLeft = Math.min(cx, ...boxes.map((b) => b.x));
  const mainBottom = boxes.length > 0 ? Math.max(...boxes.map((b) => b.y + b.h)) : margin;

  // 本筋に無い箱の列。本筋から道を引かれた箱は本筋の右の列、本筋に無い箱からだけ道を引かれた箱はその箱の右の列に置く
  const sourcesOf = (id: string): string[] => sideLines.filter((p) => p.to === id && !isEnd(p.from) && p.from !== id).map((p) => p.from);
  const columnOf = new Map<string, number>();
  for (const id of off) if (sourcesOf(id).some((from) => main.includes(from))) columnOf.set(id, 1);
  for (let changed = true; changed; ) {
    changed = false;
    for (const id of off) {
      if (columnOf.has(id)) continue;
      const near = sourcesOf(id).flatMap((from) => columnOf.get(from) ?? []);
      if (near.length === 0) continue;
      columnOf.set(id, Math.min(...near) + 1);
      changed = true;
    }
  }
  for (const id of off) if (!columnOf.has(id)) columnOf.set(id, 1);
  const columns = Math.max(0, ...columnOf.values());
  let left = mainRight + sideSpace;
  for (let c = 1; c <= columns; c++) {
    const inColumn = off.filter((id) => columnOf.get(id) === c);
    const colW = Math.max(B.minW, ...inColumn.map((id) => fit(id).w));
    // 道を出す箱の真ん中の高さの平均に置きたい高さ。道を引かれない箱は本筋の下へ並べる
    const wanted = inColumn.map((id, k) => {
      const from = sourcesOf(id).flatMap((s) => byId.get(s) ?? []);
      return { id, k, cy: from.length > 0 ? from.reduce((sum, b) => sum + b.cy, 0) / from.length : Number.POSITIVE_INFINITY };
    });
    wanted.sort((a, b) => a.cy - b.cy || a.k - b.k);
    let floor = margin;
    for (const { id, cy } of wanted) {
      const { h } = fit(id);
      const top = Math.max(Number.isFinite(cy) ? cy - h / 2 : mainBottom - h, floor);
      const placed = boxOf(id, left + (colW - fit(id).w) / 2, top);
      boxes.push(placed);
      byId.set(id, placed);
      floor = top + h + under(id) + F.stack;
    }
    // 箱の下の目盛りが列の幅より右へ出る列は、次の列をその分だけ右に置く
    left +=
      Math.max(
        colW,
        ...inColumn.map((id) =>
          plans.under.has(id) ? colW / 2 + G.clear + widest(plans.under.get(id)) : 0,
        ),
      ) + sideSpace;
  }
  const gauges = [...topBand(plans.top, margin, margin), ...boxes.flatMap((b) => { const own = plans.under.get(b.id); return own ? underBox(own, b, b.cx + G.clear) : []; })];

  // 始まりの印は始まりから入る箱の上。本筋の途中の箱へ入る時は、その箱の左に置く
  const ends: SceneEnd[] = [];
  const startBox = startTo === undefined ? undefined : byId.get(startTo);
  if (startBox) {
    const above = startBox === boxes[0] || aside(startBox.id);
    ends.push(above ? { kind: "start", x: startBox.cx, y: startBox.y - F.drop, r: T.start, ghost: false, text: words.start } : { kind: "start", x: startBox.x - F.beside, y: startBox.cy, r: T.start, ghost: false, text: words.start });
  }
  // 終わりの印は終わりへ移る箱の右。右の角から本筋に無い箱へ道を出す箱は、下に置く
  const exitsRight = (id: string): boolean => lines.some((l) => l.from === id && byId.has(l.to) && aside(l.to) && !aside(id));
  for (const box of boxes.filter((b) => lines.some((l) => l.from === b.id && l.to === "finish"))) {
    ends.push(
      exitsRight(box.id)
        ? { kind: "finish", x: box.cx, y: box.y + box.h + under(box.id) + T.below, r: T.end.r, ghost: false, text: words.end, box: box.id }
        : { kind: "finish", x: box.x + box.w + F.beside, y: box.cy, r: T.end.r, ghost: false, text: words.end, box: box.id },
    );
  }
  const finishOf = (id: string): SceneEnd | undefined => ends.find((e) => e.kind === "finish" && e.box === id);

  /** 本筋に無い箱 `to` へ、本筋の箱 `from` から入る所。箱の上の端か下の端か左の端 */
  const entryOf = (from: SceneBox, to: SceneBox): { side: "top" | "bottom" | "left"; x: number } => {
    if (from.cy > to.y + inset * 2 && from.cy < to.y + to.h - inset * 2) return { side: "left", x: to.x };
    const top = from.cy <= to.cy;
    // 同じ側から入る線を、上から入る線は高い所を通る線ほど右、下から入る線は低い所を通る線ほど右に並べる
    const peers = sideLines
      .filter((p) => p.to === to.id)
      .flatMap((p) => byId.get(p.from) ?? [])
      .filter(
        (b) =>
          !aside(b.id) &&
          b.cy <= to.cy === top &&
          !(b.cy > to.y + inset * 2 && b.cy < to.y + to.h - inset * 2),
      )
      .sort((a, b) => (top ? a.cy - b.cy : b.cy - a.cy));
    const k = Math.max(0, peers.indexOf(from));
    const x = peers.length <= 1 ? to.cx : to.x + to.w - F.entry - ((to.w - F.entry * 2) * k) / (peers.length - 1);
    return { side: top ? "top" : "bottom", x };
  };
  /** 間の箱を飛ばす線の通る所の横の位置 */
  const laneX = (from: string, to: string): number => mainLeft - F.skip - Math.max(0, skipKeys.indexOf(`${from}>${to}`)) * F.lane;

  const route = (from: string, to: string): Point[] => {
    if (from === "start") {
      const start = ends.find((e) => e.kind === "start");
      const target = byId.get(to);
      if (!start || !target) return [];
      return Math.abs(start.x - target.cx) < 0.5 ? [[start.x, start.y + start.r], [target.cx, target.y - inset]] : [[start.x + start.r, start.y], [target.x - inset, target.cy]];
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
    if (!aside(from) && !aside(to)) {
      if (index(to) === index(from) + 1) return [[a.cx, a.y + a.h], [b.cx, b.y - inset]];
      const x = laneX(from, to);
      return [[a.x, a.cy], [x, a.cy], [x, b.cy], [b.x - inset, b.cy]];
    }
    if (!aside(from)) {
      if (hand) {
        const peers = [...new Set(sourcesOf(to))]
          .flatMap((id) => byId.get(id) ?? [])
          .sort((p, q) => p.cy - q.cy);
        const rank = peers.indexOf(a);
        const half = Math.min(b.h / 2 - F.entry / 2, arrowLead);
        const targetY =
          peers.length <= 1 ? b.cy : b.cy + ((rank * 2) / (peers.length - 1) - 1) * half;
        const end = b.x - inset;
        if (Math.abs(targetY - a.cy) < 0.5)
          return [
            [a.x + a.w, a.cy],
            [end, targetY],
          ];
        const bend = end - arrowLead - LOOK.edge.bend;
        return [
          [a.x + a.w, a.cy],
          [bend, a.cy],
          [bend, targetY],
          [end, targetY],
        ];
      }
      const entry = entryOf(a, b);
      if (entry.side === "left") return [[a.x + a.w, a.cy], [b.x - inset, a.cy]];
      return [[a.x + a.w, a.cy], [entry.x, a.cy], [entry.x, entry.side === "top" ? b.y - inset : b.y + b.h + inset]];
    }
    if (!aside(to)) return b.cy > a.cy ? [[a.cx, a.y + a.h], [a.cx, b.cy], [b.x + b.w + inset, b.cy]] : [[a.cx, a.y], [a.cx, b.cy], [b.x + b.w + inset, b.cy]];
    if (Math.abs(a.cx - b.cx) < 0.5) return b.cy > a.cy ? [[a.cx, a.y + a.h], [b.cx, b.y - inset]] : [[a.cx, a.y], [b.cx, b.y + b.h + inset]];
    const mid = (a.x + a.w + b.x) / 2;
    return [[a.x + a.w, a.cy], [mid, a.cy], [mid, b.cy], [b.x - inset, b.cy]];
  };

  /** 終わりへ着いた札が留まる所。終わりの印と字に掛からないよう、下に置いた印なら左、右に置いた印なら下に留まる */
  const settleOf = (edge: EdgeEvent): Point | undefined => {
    const end = edge.to === "finish" ? finishOf(edge.from) : undefined;
    if (!end) return undefined;
    const from = byId.get(edge.from);
    return from && Math.abs(end.x - from.cx) < 0.5 ? [end.x - end.r - gap - carrierHalf(edge.carry)[0], end.y] : [end.x, end.y + end.r + gap + LOOK.carrier.tagH / 2];
  };
  /** 始まりの印から出る札は、印の右の字に掛からないよう、印の左で走り出しを待つ */
  const waitOf = (edge: EdgeEvent): Point | undefined => {
    const start = edge.from === "start" ? ends.find((e) => e.kind === "start") : undefined;
    return start ? [start.x - start.r - LOOK.slot.mark - carrierHalf(edge.carry)[0], start.y] : undefined;
  };

  // 運ぶ物を書かない線は封筒でなく段の印の点が走り、点は着くと消えるので、待つ所と留まる所を持たない。書いた運ぶ物 (`carry: coin` と `tag`) は今どおり待って留まる
  const sceneEdges: SceneEdge[] = steps.map(({ step, event, edge }) => {
    const rides = edge.carry.kind === "coin" || edge.carry.kind === "tag";
    const settle = rides ? settleOf(edge) : undefined;
    const wait = rides ? waitOf(edge) : undefined;
    return {
      step,
      event,
      from: edge.from,
      to: edge.to,
      points: route(edge.from, edge.to),
      color: F.on,
      carry: edge.carry,
      ...(settle ? { settle } : {}),
      ...(wait ? { wait } : {}),
    };
  });
  // 同じ 2 つを行きと帰りで結ぶ線は、崩れの検査の下限より広く左右に離す (原本の JSON にだけ書ける)
  const outward = pullApart(sceneEdges, askedSide(diagram));
  const paths: ScenePath[] = notTaken.map((p) => ({ from: p.from, to: p.to, points: route(p.from, p.to) }));

  /** 線の名前と段の番号の色。線そのものは段で動く色で引くが、名前と番号は今どおり着く先の箱の色で出す */
  const nameColor = (e: SceneEdge): ColorKey => colors.get(e.to === "finish" ? e.from : e.to) ?? "slate";
  // 線の名前。段が終わった名前も薄く残るので、段を問わず先に置いた全ての名前と、印に添えた字と段の番号を避ける
  const badgeAt = (edge: SceneEdge, taken: Point[], others: Point[][]): Point =>
    edge.from === edge.to ? loopBadge(edge.points) : badgeOnPath(edge.points, taken, others);
  const labels: SceneLabel[] = [];
  const marks: Rect[] = ends.flatMap((e) =>
    e.text === "" ? [] : [textBox(e.text, ...markText(e), TYPE.regionNote)],
  );
  const badgeRects = [...lineBadges(sceneEdges, diagram.steps.length, badgeAt).values()].map((b) =>
    badgeRect(b.point),
  );
  const others = (own: Point[]): Point[][] =>
    [...sceneEdges.map((o) => o.points), ...paths.map((o) => o.points)].filter(
      (line) => line !== own,
    );
  /** 積む線の名前 `text` の札の左上。線の右の、目盛りの下から次の箱の上までの間の真ん中を中心に、段の順に積む (#4038) */
  const stackBase = (e: SceneEdge, text: string): { x: number; y: number } | undefined => {
    const names = stacks.get(`${e.from}>${e.to}`);
    const from = byId.get(e.from);
    const to = byId.get(e.to);
    if (!names || !from || !to) return undefined;
    const mid = (from.y + from.h + under(e.from) + to.y) / 2;
    return { x: from.cx + LOOK.label.side, y: mid - stackH(names) / 2 + names.indexOf(text) * (LOOK.label.h + LOOK.label.soft) };
  };
  for (const e of sceneEdges) {
    const source = diagram.steps[e.step]?.events[e.event];
    if (source?.type !== "edge" || source.label === undefined) continue;
    const loop = e.from === e.to;
    // 同じ線に同じ名前を置いた段が前に在れば、その名前の所に重ねて名前を 1 つにまとめる。前の段の薄い名前はこの段が始まると消す (#3184)
    const key = lineKey(e);
    const same2 = labels.filter((l) => l.text === source.label && sceneEdges.some((o) => o.step === l.step && o.event === l.event && lineKey(o) === key)).at(-1);
    if (same2) {
      same2.until = e.step;
      labels.push({ x: same2.x, y: same2.y, w: same2.w, h: same2.h, step: e.step, event: e.event, text: same2.text, family: same2.family, color: nameColor(e) });
      continue;
    }
    const w = labelWidth(source.label) + LOOK.label.padX * 2;
    const below = loop ? { side: "below" as const, base: loopLabelBase(e.points, w) } : {};
    const side = source.labelSide ?? (e.to === "finish" ? undefined : outward.get(e));
    // 積む線の名前は積んだ所から置く。側を指示した名前は指示の側に置く
    const stack = side === undefined ? stackBase(e, source.label) : undefined;
    labels.push(
      placeLabel(
        { step: e.step, event: e.event, text: source.label, points: e.points, color: nameColor(e), ...(side ? { side } : loop ? {} : { flip: true }), ...below, ...(stack ? { base: stack } : {}) },
        { hard: [...boxes, ...gauges], soft: [...marks, ...labels], touch: badgeRects, lines: others(e.points) },
      ),
    );
  }
  // 今回は通らない道の名前は、横に通る所の上か下に置く
  const placed: Rect[] = [];
  notTaken.forEach((p, i) => {
    const path = paths[i] as ScenePath;
    if (p.label === undefined || path.points.length === 0) return;
    const style = labelStyle(p.label);
    const rect = placeLabel({ step: -1, event: i, text: p.label, points: path.points, color: "slate", flip: true }, { hard: [...boxes, ...gauges], soft: [...marks, ...labels, ...placed], touch: badgeRects, lines: others(path.points) });
    placed.push(rect);
    path.label = { x: rect.x, y: rect.y, w: rect.w, h: rect.h, text: labelText(p.label), family: style.family };
  });

  const layout: Layout = { kind: "flow", width: 0, height: 0, regions: [], boxes, lifelines: [], edges: sceneEdges, labels, actions: [], badges: [], paths, ends };
  withGauges(layout, gauges);
  // 名前が左か上へ出たら、全体を右か下へ寄せる。始まりの印の左で待つ札と終わりの印の脇に留まる札も、図の中に収める。
  // 目盛りは共通の寄せ方 (`shiftContent`) が知らない欄なので、箱と同じだけここで寄せる
  const seatsBefore = carrierSeats(sceneEdges);
  const lefts = [...boxes.map((b) => b.x), ...labels.map((l) => l.x), ...paths.flatMap((p) => [...p.points.map((q) => q[0]), ...(p.label ? [p.label.x] : [])]), ...sceneEdges.flatMap((e) => e.points.map((q) => q[0])), ...ends.map((e) => e.x - e.r), ...seatsBefore.map((r) => r.x)];
  const tops = [...labels.map((l) => l.y), ...paths.flatMap((p) => (p.label ? [p.label.y] : [])), ...ends.map((e) => e.y - e.r), ...seatsBefore.map((r) => r.y)];
  const shift = Math.max(0, margin - Math.min(...lefts));
  const drop = tops.length > 0 ? Math.max(0, margin - Math.min(...tops)) : 0;
  if (shift > 0 || drop > 0) {
    shiftContent(layout, shift, drop);
    for (const g of gauges) {
      g.x += shift;
      g.y += drop;
    }
  }
  // 札で見せる図の、値を書いた目盛りの内訳の札 (#3896)。寄せた後の目盛りから作る
  const gaugeCards = gaugeNotes(diagram, gauges, lang);
  if (gaugeCards.length > 0) layout.noteCards = gaugeCards;
  const endRight = (e: SceneEnd): number => e.x + (e.text === "" ? e.r : T.text + textWidth(e.text, TYPE.regionNote));
  const seats = carrierSeats(sceneEdges);
  const rights = [
    ...boxes.map((b) => b.x + b.w),
    ...labels.map((l) => l.x + l.w),
    ...ends.map(endRight),
    ...sceneEdges.flatMap((e) => e.points.map((p) => p[0])),
    ...paths.flatMap((p) => [...p.points.map((q) => q[0]), ...(p.label ? [p.label.x + p.label.w] : [])]),
    ...seats.map((r) => r.x + r.w),
    ...gauges.map((g) => g.x + g.w),
  ];
  const bottoms = [
    ...boxes.map((b) => b.y + b.h),
    ...labels.map((l) => l.y + l.h),
    ...ends.map((e) => e.y + e.r),
    ...sceneEdges.flatMap((e) => e.points.map((p) => p[1])),
    ...paths.flatMap((p) => [...p.points.map((q) => q[1]), ...(p.label ? [p.label.y + p.label.h] : [])]),
    ...seats.map((r) => r.y + r.h),
    ...gauges.map((g) => g.y + g.h),
  ];
  const width = Math.max(Math.max(...rights) + margin, stripNeed(diagram) + margin * 2);
  const bottom = Math.max(...bottoms);
  const strip = layoutStrip(diagram, margin, bottom + gap, width - margin * 2);
  layout.width = width;
  layout.height = (strip ? strip.y + strip.h : bottom) + margin;
  if (strip) layout.strip = strip;
  const placedBadges = lineBadges(sceneEdges, diagram.steps.length, badgeAt);
  // 同じ線を通る段の番号は後の段が始まると入れ替え (#3184)、同じ箱の角に来た番号は前の番号の脇に並べる (#3525)
  const lineOf = (step: number): string | undefined => {
    const line = placedBadges.get(step);
    return line ? lineKey(line.edge) : undefined;
  };
  const endParts: Rect[] = layout.ends.flatMap((e) => [{ x: e.x - e.r, y: e.y - e.r, w: e.r * 2, h: e.r * 2 }, ...(e.text === "" ? [] : [textBox(e.text, ...markText(e), TYPE.regionNote)])]);
  layout.badges = besideSameSpot(
    diagram.steps.map((step, s) => {
      const line = placedBadges.get(s);
      if (!line) return cornerBadge(step.events, s, layout);
      return { step: s, x: line.point[0], y: line.point[1], color: nameColor(line.edge) };
    }),
    badgeBlocked(layout, [...endParts, ...gauges]),
    (before, after) => lineOf(before.step) !== undefined && lineOf(before.step) === lineOf(after.step),
  );
  return typography() === READER_LOOK.type && diagram.flowLayout !== "down"
    ? ((choices.length > 0 && !gauges.length && !layout.regions.length
        ? flowAcross(diagram, layout, lang)
        : undefined) ??
        foldedFlow(diagram, layout) ??
        layout)
    : layout;
}
import { captionRoom } from "../../layout/caption-room";
