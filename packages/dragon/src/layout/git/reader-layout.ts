/**
 * 手書き風の枝分かれの図の並べ方。
 *
 * 枝ごとに横いっぱいの帯を敷き、左の区画に名前を置いて、commit を積んだ順に等しい間で左から右へ置く。
 * 帯の高さは、丸の上の札と、線の道と、丸と、丸の下の札が収まる分を取る。
 */
import { readerBoxSize, readerUnit } from "../../blocks/box/reader";
import { textWidth } from "../measure";
import { layoutStrip, type Point, type SceneBox } from "../scene";
import { paintBoxColor } from "../../look/color-role";
import { currentDesign } from "../../look/design";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import { DEFAULT_LANG, type NotationLang } from "../../words";
import type { GitLane, GitLayout, GitLink, GitPlaced, Walked } from "../../kinds/git/layout";
import { lowerRow, portsOf, type Route, routesOf, rowOf, type Side } from "./reader-routes";
import { gitType, placeRows, textBlocks, type TextBlock } from "./reader-texts";

const G = READER_LOOK.git;

/** 写しの線の見分け方。図の右上に置く */
const copyLegend = (lang: NotationLang): NonNullable<GitLayout["wireLegend"]> => [
  { label: lang === "ja" ? "次のコミット" : "Next commit" },
  { label: lang === "ja" ? "コピーしたコミット" : "Copied commit", dashed: true },
];

export function readerGit(
  diagram: DiagramModel,
  walked: Walked,
  lang: NotationLang = DEFAULT_LANG,
): GitLayout {
  const px = readerUnit;
  const margin = px(READER_LOOK.padding);
  const r = px(G.radius);
  const type = gitType();
  const colorOf = (id: string) => G.color[rowOf(walked, id) % G.color.length]!;
  const notes = new Map(diagram.git?.branches.map((branch) => [branch.id, branch.note]));
  const routes = routesOf(walked);
  const { shift, busy } = portsOf(walked, routes);
  const names = Math.max(
    ...walked.branches.map((id) =>
      Math.max(textWidth(id, type.lane), textWidth(notes.get(id) ?? "", type.laneNote)),
    ),
  );
  const head = px(G.lane.inset * 2 + G.lane.icon) + names;
  const left = margin + head + px(G.lane.near);
  const right = px(READER_LOOK.width) - margin - px(G.lane.near);
  /** 丸の真ん中から、丸と札の左の端と右の端まで */
  const reach = ({ w, beside }: TextBlock): [number, number] =>
    beside ? [r, px(G.port / 2 + G.card.beside) + w] : [Math.max(r, w / 2), Math.max(r, w / 2)];
  const spread = (list: TextBlock[]) => {
    const ends = list.map(reach);
    const pitch = Math.max(
      0,
      ...ends.slice(1).map((end, i) => ends[i]![1] + end[0] + px(G.card.near)),
    );
    const [start, end] = [ends[0]?.[0] ?? r, ends.at(-1)?.[1] ?? r];
    return { pitch, start, end, w: start + pitch * (list.length - 1) + end };
  };
  // 一言が1行のまま紙に収まる時はそのまま、収まらない時は収まる所まで1行の幅を縮めて折る
  let blocks = textBlocks(walked, busy, colorOf);
  for (let room = 168; spread(blocks).w > right - left && room >= G.card.room; room -= 6)
    blocks = textBlocks(walked, busy, colorOf, px(room));
  const seats = spread(blocks);
  const first = left + seats.start;
  const pitch = Math.max(
    seats.pitch,
    (right - seats.end - first) / Math.max(1, walked.made.length - 1),
  );
  const width = Math.max(
    px(READER_LOOK.width),
    first + pitch * (walked.made.length - 1) + seats.end + px(G.lane.near) + margin,
  );

  const deep = (row: number, side: Side): number =>
    Math.max(
      0,
      ...walked.made.flatMap((c, i) => {
        const block = blocks[i]!;
        return rowOf(walked, c.branch) === row && block.side === side && block.h > 0
          ? [block.h - px(G.card.sink)]
          : [];
      }),
    );
  const channels = walked.branches.map((_, row) =>
    routes.filter((route) => route.way === "channel" && lowerRow(walked, route) === row),
  );
  const lines: number[] = [];
  const bands: { y: number; h: number }[] = [];
  for (const row of walked.branches.keys()) {
    const above = bands.at(-1);
    const y = above ? above.y + above.h + px(G.lane.gap) : px(G.head);
    const over = px(G.lane.padding + G.channel * channels[row]!.length) + deep(row, -1) + r;
    const h = over + r + deep(row, 1) + px(G.lane.padding);
    const spare = Math.max(0, px(G.lane.height) - h);
    bands.push({ y, h: h + spare });
    lines.push(y + spare / 2 + over);
  }
  const lineOf = (branch: string): number => lines[rowOf(walked, branch)] ?? 0;

  const lanes: GitLane[] = walked.branches.map((id, row) => {
    const note = notes.get(id);
    return {
      id,
      x: margin,
      w: width - margin * 2,
      ...bands[row]!,
      line: lines[row]!,
      head,
      tagBase: 0,
      color: colorOf(id),
      ...(note === undefined ? {} : { note }),
    };
  });

  const commits: GitPlaced[] = walked.made.map((c, i) => {
    const block = blocks[i]!;
    const cx = first + i * pitch;
    const cy = lineOf(c.branch);
    const card = {
      x: block.beside ? cx + px(G.port / 2 + G.card.beside) : cx - block.w / 2,
      y: block.side === 1 ? cy + r - px(G.card.sink) : cy - r + px(G.card.sink) - block.h,
      w: block.w,
      h: block.h,
    };
    const { pills, text } = placeRows(block, card);
    return {
      id: c.id,
      branch: c.branch,
      step: c.step,
      event: c.event,
      parents: c.parents,
      cx,
      cy,
      r,
      color: colorOf(c.branch),
      last: i === walked.made.length - 1,
      ...(c.copy === undefined ? {} : { copy: c.copy }),
      ...(c.hash === undefined ? {} : { hash: c.hash }),
      ...(c.note === undefined ? {} : { note: c.note }),
      ...(c.orphan ? { orphan: c.orphan.step, orphanEvent: c.orphan.event } : {}),
      ...(block.h ? { card } : {}),
      ...(pills.length ? { pills } : {}),
      ...(block.rows.length ? { text } : {}),
    };
  });
  const seat = new Map(commits.map((c) => [c.id, c]));

  /** 丸の縁の点。真ん中から `dx` 横の、上か下の縁 */
  const rim = (c: GitPlaced, side: Side | 0, dx = 0): Point => [
    c.cx + dx,
    c.cy + side * Math.sqrt(Math.max(0, r * r - dx * dx)),
  ];
  const pathOf = (route: Route, i: number, a: GitPlaced, b: GitPlaced): Point[] => {
    const from = rim(a, route.out, shift.get(`${i}:out`));
    const end = rim(b, route.into, shift.get(`${i}:into`));
    if (route.way === "fork") return [from, [from[0], b.cy], [b.cx - r, b.cy]];
    if (route.way === "along") return [[a.cx + r, a.cy], [end[0], a.cy], end];
    const row = lowerRow(walked, route);
    const y = lines[row]! - r - deep(row, -1) - px(G.channel) * (channels[row]!.indexOf(route) + 1);
    return [from, [from[0], y], [end[0], y], end];
  };
  const links: GitLink[] = walked.links.flatMap((link): GitLink[] => {
    const a = seat.get(link.from);
    const b = seat.get(link.to);
    if (!a || !b) return [];
    const i = routes.findIndex((route) => route.link === link);
    const route = routes[i];
    if (!route) {
      const points: Point[] = [
        [a.cx + r, a.cy],
        [b.cx - r, b.cy],
      ];
      return [{ ...link, points, color: b.color }];
    }
    const color = route.way === "fork" ? b.color : a.color;
    return [{ ...link, points: pathOf(route, i, a, b), tip: true, color }];
  });

  let bottom = Math.max(...lanes.map((lane) => lane.y + lane.h));
  let x = left;
  const top = bottom + margin;
  const boxes: SceneBox[] = diagram.boxes.map((box) => {
    const { w, h } = readerBoxSize(box.name, box.sub);
    const placed = { x, y: top, w, h, cx: x + w / 2, cy: top + h / 2 };
    x += w + margin;
    bottom = Math.max(bottom, top + h);
    return { ...box, ...placed, color: paintBoxColor(box) ?? "slate" };
  });
  const strip = layoutStrip(diagram, margin, bottom + margin, width - margin * 2);
  return {
    kind: "git",
    reveal: "serial",
    // 段の数だけ伸ばす。足りないと、描く処理が手書き風の線を使わない
    revealLimit: Math.max(
      currentDesign().reveal?.orderedLimit ?? 15,
      1.3 * diagram.steps.reduce((sum, one) => sum + Math.max(1, one.events.length), 0) + 1.4,
    ),
    width,
    // 題の下の間は、一番上の帯の縁から測る
    artworkTop: lanes[0]?.y ?? 0,
    height: (strip ? strip.y + strip.h : bottom) + margin,
    lanes,
    commits,
    links,
    refs: walked.refs,
    moves: [],
    tags: [],
    boxes,
    edges: [],
    labels: [],
    lifelines: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
    regions: [],
    ...(links.some((link) => link.kind === "copy") ? { wireLegend: copyLegend(lang) } : {}),
    ...(strip ? { strip } : {}),
  };
}
