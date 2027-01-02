/**
 * `dragon check --layout` の中身 (#3484)。記法から図を描き、崩れを既定の幅と携帯の幅の両方で数えて、知らせる文を作る。
 *
 * 崩れの数え方は `breaks.ts` が持つ。ここは幅ごとに描いて突き合わせ、携帯の幅でだけ出る崩れに幅を付ける。
 * 描いた結果の字どうしの重なり (`overlaps`) も崩れの1つの種類として足す (#3790)。書き出しの命令が知らせる重なりを、崩れを確かめる命令も知らせるため。
 * 列の図と試す図と配管の図は幅で組み方を変えるので、既定の幅で崩れない図も携帯の幅で崩れることがある。
 */
import { capital, FIGURE_TEXT, spaced } from "../figure-text";
import { type ParseOptions, parseNotation } from "../parser";
import type { Diagram } from "../schema";
import { tokenize } from "../tokenize";
import type { UserBlocks } from "../user-blocks";
import { DEFAULT_LANG, type NotationLang } from "../words";
import { diamondPoints, edgesOf, labelText, type Point } from "../layout/scene";
import { WRAP } from "../look/values";
import { userBlockReader } from "../user-blocks";
import { captionObstructions } from "../layout/caption-room";
import { parallelConnections, sameWireEnds, sharesWirePath } from "../layout/architecture/ports";
import { edgeOf } from "../layout/placement-options";
import { numberBounds } from "../blocks/step/image-number";
import {
  type BreakFinder,
  breakKey,
  findBreaks,
  type FrameSide,
  type LayoutBreak,
  type LayoutPart,
} from "./breaks";
import { drawDiagram, drawOverview, type RenderOptions, type Rendered } from "./draw";
import type { Overlap, OverlapSpot } from "./ink";
import { EMPTY_BAND } from "./pipe-breaks";

/**
 * 描いた物から崩れを数える関数 (#3494)。描く処理に渡し、描いた後に呼ばせる。
 * 足した箱のブロックの形の輪郭はここで組む。描く処理が呼ぶので、足したブロックの定義が有効な間に組める。
 * 輪郭は定義を読む処理と一緒に登録した形を測る処理 (`BoxShapes`) が組む。形を持つ箱は定義を読んだ図にしか無いため (#3520)。
 * 手順の図の判断のひし形 (#3561) は、描く部品と同じ頂点 (`diamondPoints`) で組む。
 * 枠線を描く囲みと列と帯もここで組む (#3525)。囲みと列は名前の行で、帯は題で呼び、名前を持たない囲み (時間軸の図の軸の帯) は名前を空にして「枠線」と呼ぶ
 */
export const finder: BreakFinder = (drawn) => {
  const { layout } = drawn;
  // 囲みは図の区画と状態遷移図の脇道。名前の行で呼び、名前を持たない帯 (時間軸の図の軸の帯) は名札で呼ぶ (#3526)
  const regions = layout ? layout.regions.map((r) => ({ ...r, name: r.lines.join(" ") || r.id })) : [];
  const side = layout?.side ? [{ ...layout.side, name: layout.side.title }] : [];
  return findBreaks({
    ...drawn,
    inks: [
      ...drawn.inks,
      ...(layout?.imageNumbers ?? []).map((number) => ({
        text: String(number.value),
        rect: numberBounds(number),
        shown: [[drawn.stills[number.value - 1] ?? 0, Number.POSITIVE_INFINITY]] as [
          number,
          number,
        ][],
        boxed: true,
        badge: true,
      })),
    ],
    groups: [...regions, ...side],
    borders: [
      ...(layout?.regions ?? []).map((r) => ({ name: r.lines.join(" "), rect: r })),
      ...(layout?.strip ? [{ name: layout.strip.title, rect: layout.strip }] : []),
    ],
    outlines: new Map(
      drawn.boxes.flatMap((box): [string, Point[][]][] => {
        // 手順の図の判断はひし形で描く (#3561)
        if (box.shape === "diamond") return [[box.id, [diamondPoints(box)]]];
        const rings = userBlockReader()?.shapes.outline(box.id, box);
        return rings ? [[box.id, rings]] : [];
      }),
    ),
  });
};

/** 崩れを確かめる携帯の幅 (CSS の px)。よく使われる携帯の画面の幅 */
const NARROW_WIDTH = 390;

/**
 * 既定の幅と幅 `NARROW_WIDTH` で描いた崩れを突き合わせる。`render` は幅を受け取って描き、崩れを返す。
 * 両方の幅で出る崩れは幅を持たず、携帯の幅でだけ出る崩れは幅を持つ。既定の幅の崩れを先に、携帯の幅でだけ出る崩れを後に並べる
 */
export function checkLayout(render: (width: number | undefined) => LayoutBreak[]): LayoutBreak[] {
  const wide = render(undefined);
  const narrow = render(NARROW_WIDTH);
  const known = new Set(wide.map(breakKey));
  return [...wide, ...narrow.filter((b) => !known.has(breakKey(b))).map((b) => ({ ...b, width: NARROW_WIDTH }))];
}

/** 重なる字の呼び方。段の番号の丸は段の番号で、図の部品は部品の種類で、ほかの字は字そのもので呼ぶ。書き出しの命令の文 (`describeOverlap`) と同じ呼び方 */
const spotPart = (spot: OverlapSpot): LayoutPart =>
  spot.badge
    ? { kind: "badge", step: Number(spot.text) }
    : (spot.part ?? { kind: "text", text: spot.text });

/**
 * 描いた結果の重なり `overlaps` のうち、字どうしの重なりを崩れ (`texts-overlap`) にする (#3790)。段は 1 から数える。
 * 線が札を持たない字を横切る重なりは、崩れの `line-crosses-text` が既に数えるので足さない。
 * 同じ 2 つの字が続く段にわたって重なる時は、ほかの崩れと同じく最初に見える段の 1 件にする
 */
function textOverlapBreaks(overlaps: readonly Overlap[]): LayoutBreak[] {
  const lastStep = new Map<string, number>();
  return overlaps.flatMap((overlap): LayoutBreak[] => {
    if (overlap.kind !== "texts") return [];
    const parts: [LayoutPart, LayoutPart] = [spotPart(overlap.spots[0]), spotPart(overlap.spots[1])];
    const key = JSON.stringify(parts);
    const step = overlap.step + 1;
    const last = lastStep.get(key);
    lastStep.set(key, step);
    return last === step - 1 ? [] : [{ kind: "texts-overlap", step, parts }];
  });
}

export function overviewBreaks(drawn: Rendered, handwritten = true, authored = false): LayoutBreak[] {
  const { diagram, layout } = drawn;
  const hits = captionObstructions(layout);
  const parallel =
    handwritten && diagram.kind === "architecture"
      ? parallelConnections(edgesOf(diagram), ({ edge }) => edge)
      : [];
  const crowded: LayoutBreak[] = [];
  for (const { edge, step, event } of parallel) {
    if (edge.label === undefined) continue;
    const route = layout.edges.find((line) => line.step === step && line.event === event);
    const caption = layout.labels.find((label) => label.step === step && label.event === event);
    const shared =
      route &&
      layout.edges.some(
        (other) =>
          other !== route &&
          other.from === route.from &&
          other.to === route.to &&
          sharesWirePath(route.points, other.points),
      );
    if (caption && route && !shared && !hits.some(({ label }) => label === caption)) continue;
    const name = (id: string) => layout.boxes.find((box) => box.id === id)?.name ?? id;
    crowded.push({
      kind: "parallel-label-room",
      step: step + 1,
      event,
      parts: [
        { kind: "text", text: labelText(edge.label) },
        { kind: "line", from: name(edge.from), to: name(edge.to), step: step + 1 },
      ],
    });
  }
  if (handwritten && diagram.kind === "architecture") {
    const specified = layout.edges.flatMap((route) => {
      const edge = edgeOf(diagram, route.step, route.event);
      return edge && route.from !== route.to && (edge.out || edge.in) ? [{ route, edge }] : [];
    });
    const name = (id: string) => layout.boxes.find((box) => box.id === id)?.name ?? id;
    for (const [i, first] of specified.entries()) {
      for (const second of specified.slice(i + 1)) {
        if (!sameWireEnds(first.route, second.route) ||
          !sharesWirePath(first.route.points, second.route.points)) continue;
        const part = ({ route, edge }: typeof first): LayoutPart => ({
          kind: "line",
          from: name(route.from),
          to: name(route.to),
          step: route.step + 1,
          ...(edge.label ? { label: labelText(edge.label) } : {}),
        });
        crowded.push({
          kind: "lines-close",
          step: second.route.step + 1,
          event: second.route.event,
          parts: [part(first), part(second)],
        });
      }
    }
  }
  if (authored) return crowded;
  const captions: LayoutBreak[] = hits
    .filter(
      ({ label }) =>
        !crowded.some(({ step, event }) => step === label.step + 1 && event === label.event),
    )
    .map(({ label, obstacle, fix }) => ({
      kind: "caption-room",
      step: label.step + 1,
      event: label.event,
      parts: [
        { kind: "text", text: label.text },
        { kind: "text", text: obstacle },
      ],
      placementHint: fix,
    }));
  return [...(drawn.breaks ?? []), ...textOverlapBreaks(drawn.overlaps), ...captions, ...crowded];
}

/** 読めた図 `diagram` の崩れ。描けない図は描く処理の断りを投げる */
export function diagramBreaks(
  diagram: Diagram,
  lang: NotationLang = DEFAULT_LANG,
  blocks?: UserBlocks,
  widths?: readonly (number | undefined)[],
  overview = false,
  appearance?: Pick<RenderOptions, "design" | "line">,
): LayoutBreak[] {
  // 図の頭に書かずに渡した定義 (`dragon check --blocks`、#3508) も描く処理に渡す
  const atWidth = (width: number | undefined): LayoutBreak[] => {
    const drawn = (overview ? drawOverview : drawDiagram)(diagram, {
      ...appearance,
      lang,
      findBreaks: finder,
      ...(width === undefined ? {} : { width }),
      ...(blocks === undefined ? {} : { blocks }),
    });
    return overview
      ? overviewBreaks(drawn)
      : [...(drawn.breaks ?? []), ...textOverlapBreaks(drawn.overlaps)];
  };
  return widths === undefined
    ? overview
      ? atWidth(undefined)
      : checkLayout(atWidth)
    : widths.flatMap((width) =>
        atWidth(width).map((b) => (width === undefined ? b : { ...b, width })),
      );
}

/**
 * 記法 `text` の崩れ。記法に誤りがあれば描かずに空を返す (誤りは `parseNotation` か `dragon check` が出す)。
 * 崩れは描いた時に記録した字と線から数える。手描きの線 (#3643) は描き終えた形を描き替えるだけなので、線の描き方は崩れを変えない
 */
export function checkLayoutText(
  text: string,
  options: ParseOptions & Pick<RenderOptions, "design" | "line"> = {},
): LayoutBreak[] {
  const parsed = parseNotation(text, options);
  return parsed.ok
    ? diagramBreaks(
        parsed.diagram,
        options.lang ?? DEFAULT_LANG,
        options.blocks,
        undefined,
        false,
        {
          design: options.design,
          line: options.line,
        },
      )
    : [];
}

/** 記法 `text` の段を始める `step` の行の番号 (1 から数える) を段の順に */
export const stepLines = (text: string): number[] => tokenize(text).flatMap((line) => (line.text.split(/\s/u)[0] === "step" ? [line.line] : []));

/**
 * 描いた図の崩れの種類ごとの文 (#3484)。運ぶ物の枠と図の枠の端の呼び方、丸が箱の形から浮く、枠か字が箱の形からはみ出す、
 * 2 つの丸が近すぎる、2 本の線が並んで近すぎる、部品が図の枠の端からはみ出す (#3515)、線の名前か流れた量の札が線から離れる (#3528)。
 * 囲みの呼び方と、線が箱か囲みの枠に沿って近すぎる文と、字が枠に接する文も持つ (#3526)。
 * 時間軸の図の針と時刻の目盛りの線と時間軸の囲みの呼び方と、部品が時間軸の囲みの枠に掛かる文も持つ (#3527)。
 * 囲みと列と帯の枠線の呼び方と、番号の丸が枠線に乗る文も持つ (#3525)。線の名前が枠線をまたぐ崩れも同じ文で知らせる (#3554)。
 * 配管の図の弁と計器と管の呼び方、札が部品に重なる、管が箱の縁の後ろを通る、2 本の管が重なって通る (#3523)。
 * ドーナツの輪の内側の呼び方も持ち、輪の真ん中の段の名前が収まらない崩れは図の枠からのはみ出しと同じ文で知らせる (#3560)。
 * 列の図の札に押した印と時間軸の範囲の囲みの呼び方と、針と囲みが字を横切る文も持つ (#3631)。印が字に重なる崩れは札が重なる文で知らせる。
 * 字どうしの重なり (#3790) は、書き出しの命令と同じ文 (`FIGURE_TEXT` の `textsOverlap`) で知らせるので、この表に置かない。
 * 崩れを探す処理だけが読むので、描くだけの頁が最初に読む字の表 (`FIGURE_TEXT`) に置かない。置くと見本帳が最初に読む量の上限を超える (#3515)。
 * 線の呼び方と崩れの幅は、字の重なりの文と同じ表に残す
 */
interface BreakText {
  slotOf: (box: string) => string;
  groupOf: (name: string) => string;
  frameEdge: (side: FrameSide) => string;
  floatsOff: (badge: string, box: string) => string;
  sticksOut: (part: string, box: string) => string;
  tooClose: (a: string, b: string) => string;
  runClose: (a: string, b: string) => string;
  outOfFrame: (part: string, edge: string) => string;
  needle: string;
  ticks: string;
  axisPanel: string;
  reachesEdge: (part: string, panel: string) => string;
  borderOf: (name: string) => string;
  onBorder: (badge: string, border: string) => string;
  offLine: (text: string, line: string) => string;
  onLine: (text: string, line: string) => string;
  valveOf: (from: string, to: string | undefined) => string;
  gaugeOf: (box: string) => string;
  pipeOf: (from: string, to: string, step: number) => string;
  covers: (chip: string, part: string) => string;
  behindBox: (pipe: string, box: string) => string;
  merged: (a: string, b: string) => string;
  nearBorder: (line: string, part: string) => string;
  behindLine: (line: string, box: string) => string;
  touchesBorder: (text: string, box: string) => string;
  ring: string;
  stampOf: (text: string) => string;
  spanOf: (text: string) => string;
  crosses: (part: string, text: string) => string;
  tankOf: (name: string) => string;
  flowOf: (name: string) => string;
  overlaps: (a: string, b: string) => string;
  overText: (line: string, text: string) => string;
  emptyBand: (a: string, b: string) => string;
  roomOf: (chars: number) => string;
  wrappedNarrow: (text: string, room: string) => string;
}

const BREAK_TEXT: Record<NotationLang, BreakText> = {
  ja: {
    slotOf: (box) => `「${box}」の運ぶものの枠`,
    groupOf: (name) => `囲み「${name}」`,
    frameEdge: (side) => `図の枠の${{ left: "左端", right: "右端", top: "上端", bottom: "下端" }[side]}`,
    floatsOff: (badge, box) => `${spaced(badge)}が${box}の形から離れて浮く`,
    sticksOut: (part, box) => `${spaced(part)}が${box}の形からはみ出す`,
    tooClose: (a, b) => `${spaced(a)}と${spaced(b)}が近すぎる`,
    runClose: (a, b) => `${spaced(a)}と${spaced(b)}が並んで近すぎる`,
    outOfFrame: (part, edge) => `${spaced(part)}が${edge}からはみ出す`,
    needle: "針",
    ticks: "時刻の目盛りの線",
    axisPanel: "時間軸の囲み",
    reachesEdge: (part, panel) => `${spaced(part)}が${panel}の枠に掛かる`,
    borderOf: (name) => (name === "" ? "枠線" : `「${name}」の枠線`),
    onBorder: (badge, border) => `${spaced(badge)}が${border}に乗る`,
    offLine: (text, line) => `${spaced(text)}が${line}から離れて描かれる`,
    onLine: (text, line) => `${spaced(text)}が${line}に乗る`,
    valveOf: (from, to) => (to === undefined ? `「${from}」の開閉の印` : `管 ${from} → ${to} の開閉の印`),
    gaugeOf: (box) => `「${box}」のメーター`,
    pipeOf: (from, to, step) => `管 ${from} → ${to} (ステップ${step})`,
    covers: (chip, part) => `${spaced(chip)}が${spaced(part)}に重なる`,
    behindBox: (pipe, box) => `${spaced(pipe)}が${box}の縁の後ろを通る`,
    merged: (a, b) => `${spaced(a)}と${spaced(b)}が重なって通る`,
    nearBorder: (line, part) => `${spaced(line)}が${part}の枠に沿って近すぎる`,
    behindLine: (line, box) => `${spaced(line)}が${box}の裏を通る`,
    touchesBorder: (text, box) => `${spaced(text)}が${box}の枠に接する`,
    ring: "ドーナツの輪の内側",
    stampOf: (text) => `印「${text}」`,
    spanOf: (text) => `範囲の囲み「${text}」`,
    crosses: (part, text) => `${spaced(part)}が${spaced(text)}を横切る`,
    tankOf: (name) => `残高「${name}」`,
    flowOf: (name) => `値の管「${name}」`,
    overlaps: (a, b) => `${spaced(a)}と${spaced(b)}が重なる`,
    overText: (line, text) => `${spaced(line)}が${spaced(text)}の上を通る`,
    emptyBand: (a, b) => `${spaced(a)}と${spaced(b)}の間に、何も描かない余白が高さ${EMPTY_BAND}px以上空く`,
    roomOf: (chars) => `${chars}文字の幅`,
    wrappedNarrow: (text, room) => `${spaced(text)}を${room}で折り、1行に${WRAP.least}文字入らない`,
  },
  en: {
    slotOf: (box) => `the carry slot of "${box}"`,
    groupOf: (name) => `the group "${name}"`,
    frameEdge: (side) => `the ${side} edge of the diagram frame`,
    floatsOff: (badge, box) => capital(`${badge} floats away from the shape of ${box}`),
    sticksOut: (part, box) => capital(`${part} sticks out of the shape of ${box}`),
    tooClose: (a, b) => capital(`${a} and ${b} are too close`),
    runClose: (a, b) => capital(`${a} and ${b} run too close side by side`),
    outOfFrame: (part, edge) => capital(`${part} sticks out of ${edge}`),
    needle: "the needle",
    ticks: "the line of time tick marks",
    axisPanel: "the time axis panel",
    reachesEdge: (part, panel) => capital(`${part} reaches the edge of ${panel}`),
    borderOf: (name) => (name === "" ? "a border" : `the border of "${name}"`),
    onBorder: (badge, border) => capital(`${badge} sits on ${border}`),
    offLine: (text, line) => capital(`${text} is drawn away from ${line}`),
    onLine: (text, line) => capital(`${text} sits on ${line}`),
    valveOf: (from, to) =>
      to === undefined ? `the valve of "${from}"` : `the valve on the pipe ${from} → ${to}`,
    gaugeOf: (box) => `the gauge of "${box}"`,
    pipeOf: (from, to, step) => `the pipe ${from} → ${to} (step ${step})`,
    covers: (chip, part) => capital(`${chip} covers ${part}`),
    behindBox: (pipe, box) => capital(`${pipe} runs behind the edge of ${box}`),
    merged: (a, b) => capital(`${a} and ${b} run on top of each other`),
    nearBorder: (line, part) => capital(`${line} runs too close along the border of ${part}`),
    behindLine: (line, box) => capital(`${line} runs behind ${box}`),
    touchesBorder: (text, box) => capital(`${text} touches the border of ${box}`),
    ring: "the inside of the donut ring",
    stampOf: (text) => `the stamp "${text}"`,
    spanOf: (text) => `the span frame "${text}"`,
    crosses: (part, text) => capital(`${part} crosses ${text}`),
    tankOf: (name) => `the tank "${name}"`,
    flowOf: (name) => `the value pipe "${name}"`,
    overlaps: (a, b) => capital(`${a} and ${b} overlap`),
    overText: (line, text) => capital(`${line} runs over ${text}`),
    emptyBand: (a, b) => capital(`an empty band of ${EMPTY_BAND}px or more is left between ${a} and ${b}`),
    roomOf: (chars) => `a width of ${chars} characters`,
    wrappedNarrow: (text, room) => capital(`${text} is wrapped at ${room}, too narrow for ${WRAP.least} characters a line`),
  },
};

/** 崩れを知らせる文。段の番号は文に含めない (命令の行が頭に段を書く) */
export function describeBreak(b: LayoutBreak, lang: NotationLang = DEFAULT_LANG): string {
  const t = FIGURE_TEXT[lang];
  const w = BREAK_TEXT[lang];
  const name = (part: LayoutPart): string => {
    switch (part.kind) {
      case "badge":
        return t.badgeName(String(part.step));
      case "box":
        return t.quoted(part.name);
      case "group":
        return w.groupOf(part.name);
      case "slot":
        return w.slotOf(part.box);
      case "text":
        return t.quoted(part.text);
      case "line":
        return t.lineOf(part.from, part.to, part.step) + (part.label ? ` ${t.quoted(part.label)}` : "");
      case "icon":
        return t.iconOf(part.box);
      case "coin":
        return t.coin;
      case "envelope":
        return t.envelope;
      case "frame":
        return w.frameEdge(part.side);
      case "needle":
        return w.needle;
      case "ticks":
        return w.ticks;
      case "panel":
        return w.axisPanel;
      case "valve":
        return w.valveOf(part.from, part.to);
      case "gauge":
        return w.gaugeOf(part.box);
      case "pipe":
        return w.pipeOf(part.from, part.to, part.step);
      case "border":
        return w.borderOf(part.name);
      case "ring":
        return w.ring;
      case "stamp":
        return w.stampOf(part.text);
      case "span":
        return w.spanOf(part.text);
      case "tank":
        return w.tankOf(part.name);
      case "flow":
        return w.flowOf(part.name);
      case "room":
        return w.roomOf(part.chars);
    }
  };
  const [a, b2] = b.parts;
  if (b.kind === "parallel-label-room")
    return lang === "ja"
      ? `${name(b2)}と名前${name(a)}をほかの線と分けて描く場所が足りない。`
      : `There is not enough room to separate ${name(b2)} and its label ${name(a)} from the other lines.`;
  if (b.kind === "caption-room")
    return lang === "ja"
      ? `${w.overlaps(name(a), name(b2))}。 ${b.placementHint}で調整する`
      : `${w.overlaps(name(a), name(b2))}. Adjust with ${b.placementHint}.`;
  const said =
    b.kind === "badge-off-shape"
      ? w.floatsOff(name(a), name(b2))
      : b.kind === "slot-outside-shape" || b.kind === "text-outside-shape"
        ? w.sticksOut(name(a), name(b2))
        : b.kind === "badges-close" || b.kind === "valve-near-pipe"
          ? w.tooClose(name(a), name(b2))
          : b.kind === "part-outside-frame" || b.kind === "title-outside-ring"
            ? w.outOfFrame(name(a), name(b2))
            : b.kind === "panel-edge"
              ? w.reachesEdge(name(a), name(b2))
              : b.kind === "label-off-line"
                ? w.offLine(name(a), name(b2))
                : b.kind === "label-on-line"
                  ? w.onLine(name(a), name(b2))
                : b.kind === "line-crosses-text" && a.kind === "line"
                  ? t.lineCrosses(a.from, a.to, name(b2))
                  : b.kind === "line-crosses-text"
                    ? w.crosses(name(a), name(b2))
                  : b.kind === "chip-over-part"
                    ? w.covers(name(a), name(b2))
                    : b.kind === "pipe-behind-box"
                      ? w.behindBox(name(a), name(b2))
                      : b.kind === "pipes-merged"
                        ? w.merged(name(a), name(b2))
                        : b.kind === "line-near-border"
                          ? w.nearBorder(name(a), name(b2))
                          : b.kind === "line-behind-box"
                            ? w.behindLine(name(a), name(b2))
                            : b.kind === "text-touches-border"
                              ? w.touchesBorder(name(a), name(b2))
                              : b.kind === "badge-on-frame" || b.kind === "label-on-frame"
                                ? w.onBorder(name(a), name(b2))
                                : b.kind === "parts-overlap"
                                  ? w.overlaps(name(a), name(b2))
                                  : b.kind === "line-over-text"
                                    ? w.overText(name(a), name(b2))
                                    : b.kind === "empty-band"
                                      ? w.emptyBand(name(a), name(b2))
                                      : b.kind === "texts-overlap"
                                        ? t.textsOverlap(name(a), name(b2))
                                        : b.kind === "text-wrapped-narrow"
                                          ? w.wrappedNarrow(name(a), name(b2))
                                          : w.runClose(name(a), name(b2));
  return b.width === undefined ? said : `${said} ${t.atWidth(b.width)}`;
}
