/**
 * 手書き風のベン図。
 *
 * 白い紙の上に円を重ね、重なりごとに別の形として塗る。2つの重なりは2つの色を混ぜた色、全部が重なる所は斜線を入れる。
 * 数は重なりの中で一番広く空く所に書き、入らない細い所だけ外へ引き出す。
 */
import {
  linesAt,
  measured,
  type PartLayout,
  picture,
  type PicturePart,
  pictureTop,
  px,
  rowsOf,
  type TextKind,
} from "../../blocks/box/picture";
import { chartUnit } from "../../blocks/chart-set/unit";
import { exclusiveOf, regionKey, regionsOf, vennNumber } from "../../blocks/circle/regions";
import type { Point, Rect } from "../scene";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { ColorKey } from "../../look/values";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { overlapDistance } from "../../kinds/venn/layout";

type Circle = { id: string; cx: number; cy: number; r: number };

const WORDS = {
  ja: { both: "両方", all: "全部", none: (n: string) => `どれにも入らない ${n}` },
  en: { both: "Both", all: "All", none: (n: string) => `In none ${n}` },
} satisfies Record<NotationLang, unknown>;

/** 混ぜると別の色の名前になる組。ほかの組は2つの塗りを半分ずつ混ぜる */
const MIXED: Partial<Record<string, ColorKey>> = {
  "amber+green": "blue",
  "green+rose": "violet",
};
const mixed = (a: ColorKey, b: ColorKey) => MIXED[[a, b].sort().join("+")];
const blend = (a: ColorKey, b: ColorKey) => {
  const known = mixed(a, b);
  return known
    ? `var(--face-${known})`
    : `color-mix(in srgb,var(--face-${a}) 50%,var(--face-${b}))`;
};

/** 円 `members` の全部に入り、ほかの円のどれにも入らない所の輪郭。円の弧を継いで作る */
export function regionPath(circles: readonly Circle[], members: readonly string[]): string {
  const inside = (c: Circle, [x, y]: Point) => Math.hypot(x - c.cx, y - c.cy) < c.r;
  const on = (c: Circle, angle: number): Point => [
    c.cx + c.r * Math.cos(angle),
    c.cy + c.r * Math.sin(angle),
  ];
  type Arc = { from: Point; to: Point; circle: Circle; large: boolean; sweep: 0 | 1 };
  const arcs: Arc[] = [];
  for (const circle of circles) {
    const others = circles.filter((other) => other !== circle);
    const cuts = others
      .flatMap((other) => {
        const d = Math.hypot(other.cx - circle.cx, other.cy - circle.cy);
        // 接するだけの円は、交わらない円として扱う
        const least = px(READER_LOOK.rings.touch);
        if (d >= circle.r + other.r - least || d <= Math.abs(circle.r - other.r) + least) return [];
        const middle = Math.atan2(other.cy - circle.cy, other.cx - circle.cx);
        const half = Math.acos((d * d + circle.r ** 2 - other.r ** 2) / (2 * d * circle.r));
        return [middle - half, middle + half];
      })
      .map((angle) => (angle + Math.PI * 4) % (Math.PI * 2))
      .sort((a, b) => a - b);
    if (!cuts.length) cuts.push(0, Math.PI);
    const own = members.includes(circle.id);
    cuts.forEach((start, i) => {
      const end = cuts[i + 1] ?? cuts[0]! + Math.PI * 2;
      const middle = on(circle, (start + end) / 2);
      if (others.some((other) => inside(other, middle) !== members.includes(other.id))) return;
      const [from, to] = [on(circle, start), on(circle, end)];
      const large = end - start > Math.PI;
      arcs.push(
        own
          ? { from, to, circle, large, sweep: 1 }
          : { from: to, to: from, circle, large, sweep: 0 },
      );
    });
  }
  let path = "";
  while (arcs.length) {
    const first = arcs.shift()!;
    let last = first;
    path += `M${first.from.join(" ")}`;
    for (;;) {
      const { circle, large, sweep, to } = last;
      path += `A${circle.r} ${circle.r} 0 ${large ? 1 : 0} ${sweep} ${to.join(" ")}`;
      const next = arcs.findIndex(
        ({ from }) => Math.hypot(from[0] - to[0], from[1] - to[1]) < 0.01,
      );
      if (next < 0) break;
      last = arcs.splice(next, 1)[0]!;
    }
    path += "Z";
  }
  return path;
}

/** 幅 `w` と高さ `h` の字が、一番余裕を持って入る所と、その余裕 */
function widest(
  circles: readonly Circle[],
  members: readonly string[],
  w: number,
  h: number,
  step: number,
): { at: Point; room: number } {
  const own = circles.filter((circle) => members.includes(circle.id));
  const others = circles.filter((circle) => !members.includes(circle.id));
  let best = { at: [own[0]!.cx, own[0]!.cy] as Point, room: -Infinity };
  const small = own.reduce((a, b) => (a.r < b.r ? a : b));
  for (let y = small.cy - small.r; y <= small.cy + small.r; y += step)
    for (let x = small.cx - small.r; x <= small.cx + small.r; x += step) {
      const room = Math.min(
        ...own.map((c) => c.r - Math.hypot(Math.abs(x - c.cx) + w / 2, Math.abs(y - c.cy) + h / 2)),
        ...others.map(
          (c) =>
            Math.hypot(
              Math.max(0, Math.abs(x - c.cx) - w / 2),
              Math.max(0, Math.abs(y - c.cy) - h / 2),
            ) - c.r,
        ),
      );
      if (room > best.room + 1e-6) best = { at: [x, y], room };
    }
  return best;
}

export function readerVenn(diagram: DiagramModel, lang: NotationLang): PartLayout {
  const R = READER_LOOK.rings;
  const say = WORDS[lang];
  const { sets, unitLabel = "" } = diagram.venn!;
  const order = sets.map((set) => set.id);
  const events = diagram.steps.flatMap((step) => step.events);
  const counts = new Map(
    events.flatMap((event) =>
      event.type === "count" ? [[regionKey(order, event.sets), event.value] as const] : [],
    ),
  );
  const none = events.flatMap((event) => (event.type === "none" ? [event.value] : [])).at(-1);
  const said = (value: number) => vennNumber(value) + chartUnit(unitLabel);

  const declared = sets.map((set) => paintColorOf(set.color));
  const free = R.colors.filter((color) => !declared.includes(color));
  const colors = declared.map((color) => color ?? free.shift() ?? "slate");

  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const inset = px(R.inset);

  // 2つの時は、円と重なりの広さを数に比べる。3つの時は、どの重なりも読めるよう同じ大きさで並べる
  const circles: Circle[] = [];
  const most = Math.max(1, ...order.map((id) => counts.get(id) ?? 0));
  if (sets.length === 2) {
    const radii = order.map((id) =>
      Math.max(px(R.least), px(R.radius) * Math.sqrt((counts.get(id) ?? 0) / most)),
    );
    const smaller = Math.max(1, Math.min(...order.map((id) => counts.get(id) ?? 0)));
    const shared = counts.get(order.join("&")) ?? 0;
    const far = overlapDistance(radii[0]!, radii[1]!, shared / smaller);
    // 片方が全部入る時は、小さい円を大きい円の内側へ離して置く
    const distance =
      shared >= smaller ? Math.max(0, far - px(R.within)) : shared > 0 ? far : far + px(R.apart);
    const wide = radii[0]! + distance + radii[1]!;
    const cy = top + inset + Math.max(...radii);
    const start = (w - Math.max(wide, radii[0]! * 2)) / 2 + radii[0]!;
    circles.push({ id: order[0]!, cx: start, cy, r: radii[0]! });
    circles.push({ id: order[1]!, cx: start + distance, cy, r: radii[1]! });
  } else {
    const r = px(R.radius);
    const side = r * R.spread;
    const cy = top + inset + r;
    circles.push({ id: order[0]!, cx: w / 2 - side / 2, cy, r });
    circles.push({ id: order[1]!, cx: w / 2 + side / 2, cy, r });
    circles.push({ id: order[2]!, cx: w / 2, cy: cy + (side * Math.sqrt(3)) / 2, r });
  }
  const low = Math.max(...circles.map((c) => c.cy + c.r));
  const chipH = px(R.chip);
  const bottom = low + inset;

  const parts: PicturePart[] = [
    {
      id: "panel",
      beat: 0,
      tone: "paper",
      weight: 0,
      radius: R.panel,
      box: { x: pad, y: top, w: w - pad * 2, h: bottom - top },
    },
  ];
  const taken: Rect[] = [];
  const vacant = (box: Rect) =>
    taken.every(
      (t) => box.x + box.w < t.x || t.x + t.w < box.x || box.y + box.h < t.y || t.y + t.h < box.y,
    );

  // 円の名前と全部の数は、円の外の横に置く
  const labels: PicturePart[] = circles.map((circle, i) => {
    const total = counts.get(circle.id);
    const onLeft = i === 0;
    const lines = [
      ...rowsOf(sets[i]!.name, "name", px(R.name)),
      ...(total === undefined ? [] : [said(total)]),
    ];
    const wide = Math.max(...lines.map((line) => measured(line, "name")));
    const dy = i === 2 ? circle.r * R.lowName : 0;
    const cy = circle.cy + dy;
    // その高さで一番外に在る円の縁から離す
    const edges = circles.flatMap((c) => {
      const reach = c.r ** 2 - (cy - c.cy) ** 2;
      return reach > 0 ? [c.cx + (onLeft ? -1 : 1) * Math.sqrt(reach)] : [];
    });
    const x = onLeft ? Math.min(...edges) - px(R.nameGap) : Math.max(...edges) + px(R.nameGap);
    const tall = lines.length * px(R.line);
    taken.push({ x: onLeft ? x - wide : x, y: cy - tall / 2, w: wide, h: tall });
    return {
      id: "name-" + circle.id,
      detailId: circle.id,
      beat: i,
      words: linesAt(lines, x, cy, "name", onLeft ? "end" : undefined),
    };
  });

  const numbers: PicturePart[] = [];
  const rings: PicturePart[] = [];
  const beats = regionsOf(order).length;
  regionsOf(order).forEach((members, k) => {
    const key = members.join("&");
    const path = regionPath(circles, members);
    if (!path) return;
    const all = members.length === sets.length;
    const own = members.map((id) => colors[order.indexOf(id)]!);
    const box = { x: pad, y: top, w: w - pad * 2, h: bottom - top };
    parts.push({
      id: "region-" + key,
      detailId: key,
      beat: k,
      weight: 0,
      box,
      area: path,
      ...(members.length === 1
        ? { role: own[0]!, tone: "role" as const }
        : all && sets.length > 2
          ? { tone: "paper" as const, quantity: "face" as const }
          : all
            ? {
                role: mixed(own[0]!, own[1]!) ?? "slate",
                tone: "role" as const,
                quantity: "face" as const,
              }
            : { tone: "paper" as const, face: blend(own[0]!, own[1]!) }),
    });
    if (members.length > 1)
      rings.push({
        id: "picked-" + key,
        detailId: key,
        beat: k,
        tone: "outline",
        weight: READER_LOOK.parts.box.focus,
        selectionOutline: "on-select",
        box,
        area: path,
      });
    const value = exclusiveOf(
      order,
      members,
      (id) => counts.get(id),
      () => false,
    );
    if (value === undefined) return;
    const text = vennNumber(value);
    const note = all ? (sets.length === 2 ? say.both : say.all) : undefined;
    const fit = (["large", "name"] as TextKind[])
      .map((style) => {
        const high = px(style === "large" ? READER_LOOK.type.large : READER_LOOK.type.name);
        const wide = Math.max(measured(text, style), measured(note, "note"));
        const tall = high + (note ? px(R.noteLine) : 0);
        return { style, tall, high, ...widest(circles, members, wide, tall, px(R.step)) };
      })
      .find(({ room }) => room >= px(R.clear));
    if (fit) {
      const [x, y] = fit.at;
      numbers.push({
        id: "number-" + key,
        detailId: key,
        beat: k,
        words: [
          { text, x, cy: y - fit.tall / 2 + fit.high / 2, style: fit.style, align: "middle" },
          ...(note
            ? linesAt([note], x, y + fit.tall / 2 - px(R.noteLine / 2), "note", "middle")
            : []),
        ],
      });
      return;
    }
    // 細くて入らない所は、厚みの在る向きを選んで、円の外の空いた所へ引き出す
    const wide = measured(text, "name");
    const tall = px(R.line);
    const owner = circles.find((circle) => circle.id === members[0])!;
    const within = (p: Point) =>
      circles.every(
        (c) => Math.hypot(p[0] - c.cx, p[1] - c.cy) < c.r === members.includes(c.id),
      );
    const covered = (p: Point) =>
      circles.some((c) => Math.hypot(p[0] - c.cx, p[1] - c.cy) < c.r);
    const pulls = Array.from({ length: R.turns }, (_, turn) => {
      const angle = (turn / R.turns) * Math.PI * 2;
      const u: Point = [Math.cos(angle), Math.sin(angle)];
      const on = (t: number): Point => [owner.cx + u[0] * t, owner.cy + u[1] * t];
      const steps = Array.from({ length: Math.ceil(owner.r / px(1)) }, (_, t) => t * px(1));
      const own = steps.filter((t) => within(on(t)));
      if (!own.length) return undefined;
      const thick = own.at(-1)! - own[0]!;
      const start = (own[0]! + own.at(-1)!) / 2;
      let out = start;
      while (covered(on(out))) out += px(1);
      const end = on(out + px(R.pull));
      const x = u[0] < -0.3 ? end[0] - wide - px(4) : u[0] > 0.3 ? end[0] + px(4) : end[0] - wide / 2;
      const y = Math.abs(u[0]) > 0.3 ? end[1] - tall / 2 : u[1] < 0 ? end[1] - tall : end[1];
      const spot = { x, y, w: wide, h: tall };
      const held =
        x > pad && x + wide < w - pad && y > top && y + tall < bottom && vacant(spot);
      return { start: on(start), end, spot, score: thick - (out - start) / 2 - (held ? 0 : 1e4) };
    }).filter((pull) => pull !== undefined);
    if (!pulls.length) return;
    const { start, end, spot } = pulls.reduce((a, b) => (a.score >= b.score ? a : b));
    taken.push(spot);
    numbers.push({
      id: "pull-" + key,
      detailId: key,
      beat: k,
      wire: { points: [start, end], ink: true, width: R.leader },
    });
    numbers.push({
      id: "number-" + key,
      detailId: key,
      beat: k,
      words: linesAt([text], spot.x + wide / 2, spot.y + tall / 2, "name", "middle"),
    });
  });
  const outlines: PicturePart[] = circles.map((circle, i) => {
    const { cx, cy, r } = circle;
    return {
      id: "circle-" + circle.id,
      detailId: circle.id,
      beat: i,
      tone: "outline",
      weight: READER_LOOK.parts.box.stroke,
      box: { x: cx - r, y: cy - r, w: r * 2, h: r * 2 },
      area: `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`,
    };
  });
  if (none !== undefined) {
    const text = say.none(said(none));
    parts.push({
      id: "none",
      beat: beats,
      words: linesAt([text], pad + px(R.edge), bottom - chipH / 2 - px(R.edge / 2), "name"),
    });
  }
  return picture(
    diagram,
    w,
    bottom + pad,
    [...parts, ...outlines, ...rings, ...labels, ...numbers],
    beats + 1,
  );
}
