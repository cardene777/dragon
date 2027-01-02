import { paintBoxColor } from "../../look/color-role";
import { READER_LOOK, typography } from "../../look/typography";
import { readerBoxSize, readerUnit } from "../../blocks/box/reader";
import { currentDesign } from "../../look/design";
/**
 * 時系列図の置き場所。
 *
 * 生存線の頭の箱を上に横 1 列に並べ、段で起きる線と処理を起きる順に 1 行ずつ下へ積む。
 * 生存線の間は、箱の幅と、その間を走る線の名前が収まる幅を取る。中身の帯は一番下に置く。
 */
import { LOOK, TYPE } from "../../look/values";
import type { DiagramModel } from "../../schema";
import { DEFAULT_LANG, type NotationLang } from "../../words";
import { exactWidth, textWidth } from "../../layout/measure";
import {
  carrierHalf,
  badgeBlocked,
  carrierSeats,
  badgeRect,
  besideSameSpot,
  boxColors,
  cornerBadge,
  boxWidth,
  edgeColor,
  labelText,
  labelWidth,
  type Layout,
  lineBadges,
  layoutStrip,
  type Point,
  placeLabel,
  type SceneAction,
  type SceneBadge,
  type SceneBox,
  type SceneEdge,
  type SceneLabel,
  type SceneLifeline,
  type BoxFit,
  shapedSize,
  shiftContent,
  stripNeed,
} from "../../layout/scene";

export function layoutSequence(
  diagram: DiagramModel,
  lang: NotationLang = DEFAULT_LANG,
  _image?: boolean,
  _detailOverview?: boolean,
  compactPaper?: number,
): Layout {
  const design = currentDesign();
  const reader = typography() === READER_LOOK.type;
  const pending = new Map<string, number>();
  const simple =
    design.composition?.sequence &&
    diagram.view !== "follow" &&
    !diagram.strip &&
    diagram.steps.every((step) =>
      step.events.every(
        (event) =>
          event.type === "edge" && (event.carry.kind === "none" || event.carry.kind === "envelope"),
      ),
    );
  const unit = design.type?.unit ?? 1;
  const { box: B, sequence: Q, label: L, margin: standardMargin, gap } = LOOK;
  const compact = compactPaper === undefined ? undefined : READER_LOOK.sequence.compact;
  const margin = reader
    ? readerUnit(compact?.margin ?? READER_LOOK.padding)
    : simple
      ? design.composition!.sequence.margin / unit
      : standardMargin;
  const colors = boxColors(diagram);
  const listed = diagram.sequence?.lifelines ?? [];
  const order = [...listed, ...diagram.boxes.map((b) => b.id).filter((id) => !listed.includes(id))];
  const column = new Map(order.map((id, i) => [id, i]));
  const labelColumn = (a: number, b: number) =>
    Math.floor((Math.min(a, b) + Math.max(a, b) - 1) / 2);
  // 形を持つ頭の箱は、中身が形の内に収まる大きさにする (#3520)。頭の箱の行の高さは最も高い箱の高さ
  const fits = order.map((id) => {
    const box = diagram.boxes.find((box) => box.id === id);
    if (reader && box && !box.block) {
      const size = readerBoxSize(box.name, box.sub, compact?.box);
      return { ...size, w: Math.max(size.w, readerUnit(compact?.box ?? READER_LOOK.sequence.box)) };
    }
    const w =
      simple && box
        ? Math.max(
            design.composition!.sequence.box / unit,
            Math.max(textWidth(box.name, TYPE.boxName), textWidth(box.sub ?? "", TYPE.boxSub)) +
              design.box.padX,
          )
        : boxWidth(diagram, id, false);
    const fit = shapedSize(diagram, id, w, false);
    if (!simple || box?.block || box?.sub) return fit;
    return { ...fit, h: design.composition!.iconBox.height / unit };
  });
  if (simple) {
    const w = Math.max(design.composition!.sequence.box / unit, ...fits.map((fit) => fit.w));
    for (const fit of fits) fit.w = w;
  }
  if (reader && fits.length > 1) {
    // 箱が多い図は、紙に入る幅まで箱を同じ幅で縮める。名前は切らない
    const seat = readerUnit(compact?.gap ?? READER_LOOK.sequence.boxGap);
    const room =
      readerUnit(compactPaper ?? READER_LOOK.width) - margin * 2 - seat * (fits.length - 1);
    const plain = order.map((id) => diagram.boxes.find((box) => box.id === id));
    const natural = Math.max(
      ...plain.map((box, i) =>
        box && !box.block ? readerBoxSize(box.name, box.sub, compact?.box).w : fits[i]!.w,
      ),
    );
    const w = Math.max(
      natural,
      Math.min(room / fits.length, readerUnit(compact?.box ?? READER_LOOK.sequence.box)),
    );
    fits.forEach((fit, i) => {
      if (plain[i] && !plain[i].block) fit.w = w;
    });
  }
  const widths = fits.map((fit) => fit.w);
  const headH = Math.max(simple ? 0 : B.h, ...fits.map((fit) => fit.h));

  // 生存線の間。隣の箱どうしの隙間を取り、名前のある線が走る間は名前が収まるまで広げる
  const gapBetweenActors = reader
    ? readerUnit(compact?.gap ?? READER_LOOK.sequence.boxGap)
    : simple
      ? design.composition!.sequence.gap / unit
      : Q.columnGap;
  const spacing = widths
    .slice(1)
    .map((w, i) => (widths[i] as number) / 2 + w / 2 + gapBetweenActors);
  if ((simple || reader) && spacing.length) {
    const step =
      ((compactPaper ?? (reader ? READER_LOOK.width : design.composition!.sequence.width)) / unit -
        margin * 2 -
        widths[0]!) /
      spacing.length;
    spacing.forEach((w, i) => {
      spacing[i] = Math.max(w, step);
    });
  }
  const needs: { from: number; to: number; need: number }[] = [];
  for (const step of diagram.steps) {
    for (const event of step.events) {
      if (event.type !== "edge" || event.label === undefined) continue;
      const a = column.get(event.from) ?? 0;
      const b = column.get(event.to) ?? 0;
      const w = labelWidth(event.label) + L.padX * 2;
      if (a === b) {
        // 自分へ戻る線の右に、番号と名前が収まる幅を取る。
        const caption = reader ? numberRoom() + messageWidth(event.label) + L.padX * 2 : w;
        if (a < spacing.length)
          needs.push({ from: a, to: a + 1, need: Q.selfW + L.side + caption + Q.labelRoom });
      } else if (reader) {
        // 番号と名前の組を、矢印の中央に書く
        const need =
          numberRoom() +
          messageWidth(event.label) +
          readerUnit(compact?.labelRoom ?? READER_LOOK.sequence.labelRoom) * 2;
        needs.push({ from: Math.min(a, b), to: Math.max(a, b), need });
      } else if (simple) {
        const i = labelColumn(a, b);
        needs.push({ from: i, to: i + 1, need: w + Q.labelRoom * 2 });
      } else {
        needs.push({ from: Math.min(a, b), to: Math.max(a, b), need: w + Q.labelRoom * 2 });
      }
    }
  }
  needs.sort((x, y) => x.to - x.from - (y.to - y.from));
  for (const { from, to, need } of needs) {
    let have = 0;
    for (let i = from; i < to; i++) have += spacing[i] ?? 0;
    if (have >= need) continue;
    const add = (need - have) / (to - from);
    for (let i = from; i < to; i++) spacing[i] = (spacing[i] ?? 0) + add;
  }
  const xs: number[] = [];
  order.forEach((_, i) => xs.push(i === 0 ? margin + (widths[0] as number) / 2 : (xs[i - 1] as number) + (spacing[i - 1] as number)));

  const boxes: SceneBox[] = order.map((id, i) => {
    const source = diagram.boxes.find((b) => b.id === id);
    const fit = fits[i] as BoxFit;
    const { w, h } = fit;
    const cx = xs[i] as number;
    // 頭の箱は下の縁を揃え、どの箱の下からも生存線を隙間なく引く
    const y = margin + headH - h;
    return {
      id,
      name: source?.name ?? id,
      ...(source?.sub !== undefined ? { sub: source.sub } : {}),
      ...(source?.icon !== undefined ? { icon: source.icon } : {}),
      color: simple ? (paintBoxColor(source) ?? "slate") : (colors.get(id) ?? "slate"),
      x: cx - w / 2,
      y,
      ...fit,
      cx,
      cy: y + h / 2,
    };
  });
  const headBottom = margin + headH;

  /** 処理の札は生存線の番号の右。紙から出る時だけ左 */
  const besideLife = (x: number, w: number) => {
    const off = readerUnit(READER_LOOK.parts.number.diameter / 2 + READER_LOOK.parts.number.gap);
    return x + off + w > readerUnit(READER_LOOK.width) - margin ? x - off - w : x + off;
  };

  // 行を積む。線は上か下に名前を、処理は札を持つので、行ごとに上下に要る高さが違う
  const edges: SceneEdge[] = [];
  const actions: SceneAction[] = [];
  const requests: Parameters<typeof placeLabel>[0][] = [];
  let y = headBottom + (reader ? readerUnit(READER_LOOK.sequence.firstRow) : Q.firstRow);
  let below = 0;
  let first = true;
  let afterAction = false;
  let lowered = false;
  diagram.steps.forEach((step, s) => {
    step.events.forEach((event, e) => {
      if (event.type !== "edge" && event.type !== "action") return;
      let above: number;
      let under: number;
      if (event.type === "edge") {
        const side = event.labelSide ?? "above";
        const self = event.from === event.to;
        const named = event.label !== undefined;
        above = named && side === "above" ? Q.labelOffset + L.h / 2 : gap;
        under = self ? Q.selfH + gap : named && side === "below" ? Q.labelOffset + L.h / 2 : gap;
      } else {
        above = LOOK.action.h / 2;
        under = LOOK.action.h / 2;
      }
      const regular = design.composition?.sequence;
      const pitch = Math.max(Q.minPitch, below + Q.rowGap + above);
      y = reader
        ? first
          ? y
          : y +
            Math.max(
              readerUnit(
                event.type === "action"
                  ? READER_LOOK.sequence.beforeAction
                  : afterAction
                    ? READER_LOOK.sequence.afterAction
                    : READER_LOOK.sequence.row,
              ),
              event.type === "edge" && event.from === event.to ? below + above : 0,
            ) +
            (lowered && !(event.type === "edge" && event.labelSide === "below")
              ? readerUnit(READER_LOOK.sequence.lowered)
              : 0)
        : first
          ? y + above
          : y +
            (regular && event.type === "edge"
              ? Math.max(pitch, regular.messages / unit)
              : pitch + (e === 0 && s > 0 ? Q.stepGap : 0));
      first = false;
      afterAction = event.type === "action";
      below = under;
      lowered = event.type === "edge" && event.label !== undefined && event.labelSide === "below";

      if (event.type === "edge") {
        const xf = xs[column.get(event.from) ?? 0] as number;
        const xt = xs[column.get(event.to) ?? 0] as number;
        const dir = Math.sign(xt - xf) || 1;
        const points: Point[] =
          xf === xt
            ? [
                [xf, y],
                [xf + Q.selfW, y],
                [xf + Q.selfW, y + Q.selfH],
                [xf + LOOK.edge.inset, y + Q.selfH],
              ]
            : [
                [xf, y],
                [xt - (simple || reader ? 0 : dir * LOOK.edge.inset), y],
              ];
        const color = simple ? "slate" : edgeColor(event, colors);
        // 運ぶ物は着いた生存線の向こう側に留まって矢印の先を隠さず、出る生存線の手前側で走り出しを待って段の番号を隠さない (#3176)
        const seats: Pick<SceneEdge, "settle" | "wait"> = {};
        if (!simple && event.carry.kind !== "none") {
          const reach = LOOK.slot.lifeline + carrierHalf(event.carry)[0];
          const [p0, p1] = points as [Point, Point];
          const [q0, q1] = points.slice(-2) as [Point, Point];
          const out = Math.sign(p1[0] - p0[0]) || 1;
          const into = Math.sign(q1[0] - q0[0]) || -1;
          seats.wait = [xf - out * reach, p0[1]];
          seats.settle = [xt + into * reach, q1[1]];
        }
        const back = event.to + "->" + event.from;
        const forth = event.from + "->" + event.to;
        const self = Boolean(design.composition) && event.from === event.to;
        const waiting = self ? 0 : (pending.get(back) ?? 0);
        const response = !self && (event.reply || (!event.send && waiting > 0));
        if (response && waiting) pending.set(back, waiting - 1);
        if (!self && !response) pending.set(forth, (pending.get(forth) ?? 0) + 1);
        edges.push({
          step: s,
          event: e,
          from: event.from,
          to: event.to,
          points,
          color,
          carry: event.carry,
          ...(!self && (event.reply || (!event.send && (reader ? waiting > 0 : simple && dir < 0)))
            ? { dashed: true }
            : {}),
          ...(event.op !== undefined ? { op: event.op } : {}),
          ...seats,
        });
        if (event.label !== undefined) {
          const a = column.get(event.from) ?? 0;
          const b = column.get(event.to) ?? 0;
          const i = labelColumn(a, b);
          const labelPoints: Point[] =
            simple && a !== b
              ? [
                  [xs[i]!, y],
                  [xs[i + 1]!, y],
                ]
              : points;
          requests.push({
            step: s,
            event: e,
            text: event.label,
            points: labelPoints,
            color,
            ...(event.labelSide ? { side: event.labelSide } : xf === xt ? { side: "right" as const } : {}),
            offset: Q.labelOffset,
          });
        }
      } else {
        // 札は生存線の上の番号の丸を隠さないよう、丸の右に出す (#3017)
        const x = xs[column.get(event.box) ?? 0] as number;
        const w = textWidth(event.label, TYPE.action) + LOOK.action.padX * 2;
        actions.push({
          step: s,
          event: e,
          box: event.box,
          text: event.label,
          color: colors.get(event.box) ?? "slate",
          x: reader ? besideLife(x, w) : x + LOOK.badge.r + 4,
          y: y - LOOK.action.h / 2,
          w,
          h: LOOK.action.h,
        });
      }
    });
  });
  const bottom = reader
    ? (first ? headBottom : y) +
      readerUnit(READER_LOOK.sequence.tail + (lowered ? READER_LOOK.sequence.lowered : 0))
    : (first ? headBottom : y + below) + Q.tail;
  const pen = design.composition?.sequence;
  const lifelines = order.map((id, i): SceneLifeline => ({
    id,
    x: xs[i] as number,
    y1: headBottom,
    y2: bottom,
    ...(pen
      ? {
          pen: {
            ink: pen.lifeInk,
            width: (reader ? READER_LOOK.sequence.life : pen.lifeStroke) / unit,
          },
        }
      : {}),
  }));

  // 線の名前は、同じ時刻に見えている段の番号 (その段とそれより前の段の番号) も避ける (#3175)
  const early = lineBadges(edges, diagram.steps.length);
  const labels: SceneLabel[] = [];
  for (const request of requests) {
    const seen = [...early].filter(([s]) => s <= request.step).map(([, b]) => badgeRect(b.point));
    const soft = [...labels.filter((l) => l.step === request.step), ...actions];
    const label = placeLabel(request, { hard: boxes, soft, touch: seen });
    const edge = edges.find((e) => e.step === request.step && e.event === request.event);
    if (reader && edge && edge.from === edge.to) {
      const width = messageWidth(label.text) + LOOK.label.padX * 2;
      if (request.side === "right") label.x += numberRoom();
      else if (request.side === "left") label.x += label.w - width;
      else label.x += (label.w - width + numberRoom()) / 2;
      label.w = width;
      label.size = readerUnit(READER_LOOK.parts.wire.type);
      label.numbered = true;
    } else if (reader && edge) {
      const middle = (edge.points[0]![0] + edge.points.at(-1)![0]) / 2;
      label.size = readerUnit(READER_LOOK.parts.wire.type);
      label.numbered = true;
      label.w = messageWidth(label.text) + LOOK.label.padX * 2;
      label.x = middle + numberRoom() / 2 - label.w / 2;
      const offset = readerUnit(READER_LOOK.parts.wire.labelOffset);
      label.y =
        request.side === "below"
          ? edge.points[0]![1] + offset
          : edge.points[0]![1] - label.h - offset;
      // 矢印の途中に在る生存線は、番号と言葉の所だけ空ける
      const half = (numberRoom() + messageWidth(label.text)) / 2;
      const spare = readerUnit(READER_LOOK.sequence.lifeGap);
      const tall = readerUnit(
        READER_LOOK.parts.number.diameter / 2 + READER_LOOK.sequence.lifeGap / 3,
      );
      for (const line of lifelines) {
        if (Math.abs(line.x - middle) >= half + spare) continue;
        line.gaps = [
          ...(line.gaps ?? []),
          [label.y + label.h / 2 - tall, label.y + label.h / 2 + tall],
        ];
      }
    }
    labels.push(label);
  }

  const layout: Layout = {
    kind: "sequence",
    ...(reader && edges.some((edge) => edge.dashed) ? { wireLegend: replyLegend(lang) } : {}),
    ...(simple ? { compact: true, reveal: "serial" } : {}),
    width: 0,
    height: 0,
    regions: [],
    boxes,
    lifelines,
    edges,
    labels,
    actions,
    badges: [],
    paths: [],
    ends: [],
  };

  // 図の幅。名前が左に出たら全体を右へ寄せ、右端は一番右の物に余白を足した所。
  // 運ぶ物は着いた生存線の向こう側と出る生存線の手前側に留まり、端の箱では箱の外側に出るので、留まる所も数える (#3515)
  const lefts = [...boxes.map((b) => b.x), ...labels.map((l) => l.x), ...actions.map((a) => a.x), ...carrierSeats(edges).map((r) => r.x)];
  const shift = Math.max(0, margin - Math.min(...lefts));
  if (shift > 0) shiftContent(layout, shift, 0);
  const rights = [
    ...boxes.map((b) => b.x + b.w),
    ...labels.map((l) => l.x + l.w),
    ...actions.map((a) => a.x + a.w),
    ...edges.flatMap((edge) => edge.points.map((p) => p[0])),
    ...carrierSeats(edges).map((r) => r.x + r.w),
  ];
  const width = Math.max(Math.max(...rights) + margin, stripNeed(diagram) + margin * 2);
  const strip = layoutStrip(diagram, margin, bottom + gap, width - margin * 2);
  layout.width = width;
  layout.height = (strip ? strip.y + strip.h : bottom) + margin;
  if (strip) layout.strip = strip;
  layout.badges = badges(diagram, layout);
  return layout;
}

/** 言葉の左に置く番号の丸と、丸と言葉の間 */
const numberRoom = () =>
  readerUnit(READER_LOOK.parts.number.diameter + READER_LOOK.parts.number.gap);

const messageWidth = (text: string) =>
  exactWidth(labelText(text), readerUnit(READER_LOOK.parts.wire.type));

/** 線の見分け方。図の右上に置く */
const replyLegend = (lang: NotationLang): NonNullable<Layout["wireLegend"]> => [
  { label: lang === "ja" ? "送る" : "Send" },
  { label: lang === "ja" ? "返事" : "Reply", dashed: true },
];

/**
 * 段の番号。その段の最初の線の始まりに置き、線が無ければ処理する箱の生存線の上、無ければ書き換わる箱の角。
 * 処理の札はその段の終わりに消えるので、札に付けると止め絵で丸だけが浮く (#3017)。
 */
function badges(diagram: DiagramModel, layout: Layout): SceneBadge[] {
  const lines = lineBadges(layout.edges, diagram.steps.length);
  const placed = diagram.steps.map((step, s): SceneBadge => {
    const line = lines.get(s);
    if (line) return { step: s, x: line.point[0], y: line.point[1], color: line.edge.color };
    const action = layout.actions.find((a) => a.step === s);
    const lifeline = action && layout.lifelines.find((l) => l.id === action.box);
    if (action && lifeline) return { step: s, x: lifeline.x, y: action.y + action.h / 2, color: action.color };
    return cornerBadge(step.events, s, layout);
  });
  // 同じ箱の角に来た番号は前の番号の脇に並べる (#3525)。時系列図の線は段ごとに行が分かれるので、線の番号は同じ所に来ない
  return besideSameSpot(placed, badgeBlocked(layout));
}
