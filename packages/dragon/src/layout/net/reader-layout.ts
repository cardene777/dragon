/**
 * 手書き風のネットワーク図。
 *
 * 箱をます目に置き (`reader-seats.ts`)、隣の列へは横向きに出て横向きに入る曲線、同じ列へは縦の線で結ぶ。
 * 線の言葉は、線の真ん中に置いた札に入れる。どの線の言葉かを、近さで当てさせない。
 * 全部の線の言葉が数で始まる図は、札に4段の印を付ける。一番多い数の4分の1ごとに1段。線の太さは変えない。
 * `group`で囲んだ箱は、まとまりごとの色で塗り、右上に色とまとまりの名前を出す。
 */
import {
  edgeEvents,
  iconAt,
  measured,
  picture,
  type PicturePart,
  pictureTop,
  px,
  roleOf,
} from "../../blocks/box/picture";
import type { Point, Rect } from "../scene";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { Box, DiagramModel } from "../../schema";
import { curveOf, seatNet } from "./reader-seats";

const R = READER_LOOK.net;
const P = READER_LOOK.parts.box;
type Link = ReturnType<typeof edgeEvents>[number];

/** まとまりごとの色。書いた色を使い、書いていない物へは、まだ使っていない色を順に配る */
function groupRoles(diagram: DiagramModel) {
  const regions = (diagram.regions ?? []).filter((region) =>
    diagram.boxes.some((box) => box.region === region.id),
  );
  const chosen = new Map(regions.map((region) => [region.id, paintColorOf(region.color)]));
  const used = new Set(chosen.values());
  // まとまりに入らない中心の箱は緑のままなので、緑をまとまりへ配らない
  const rootUsesGreen = diagram.boxes.some((box) => box.main && !box.region);
  const palette = READER_LOOK.mind.branches.filter((role) => !rootUsesGreen || role !== "blue");
  const free = palette.filter((role) => !used.has(role));
  let next = 0;
  return regions.map((region) => {
    const written = chosen.get(region.id);
    if (written) return { id: region.id, name: region.name, role: written, hatched: false };
    const turn = next++;
    // 色を使い切った後は、同じ色に斜線を重ねて見分ける
    return {
      id: region.id,
      name: region.name,
      role: free[turn] ?? palette[(turn - free.length) % palette.length]!,
      hatched: turn >= free.length,
    };
  });
}

const amountOf = (link: Link): number => {
  const amount = Number(link.label?.replaceAll(",", "").match(/\d+(?:\.\d+)?/u)?.[0] ?? 0);
  return Number.isFinite(amount) ? amount : 0;
};

export function readerNet(diagram: DiagramModel) {
  const ids = new Set(diagram.boxes.map((box) => box.id));
  const links = edgeEvents(diagram).filter(
    ({ from, to }) => from !== to && ids.has(from) && ids.has(to),
  );
  const keyOf = new Map(
    diagram.steps.flatMap((step, s) =>
      step.events.map((event, e) => [event as unknown, `edge:${s}:${e}`] as const),
    ),
  );
  const degree = (id: string) => links.filter((l) => l.from === id || l.to === id).length;
  const root =
    diagram.boxes.find((box) => box.main) ??
    [...diagram.boxes].sort((a, b) => degree(b.id) - degree(a.id))[0]!;
  const counted = links.length > 0 && links.every((l) => /^[+−-]?\d/u.test(l.label?.trim() ?? ""));
  const most = Math.max(0, ...links.map(amountOf)) || 1;
  const L = R.level;
  /** 数の札に付ける段の印の幅。どの線にも数が在る図だけに付ける */
  const levelW = counted ? px(L.count * (L.bar + L.gap) - L.gap + L.clear) : 0;

  // 箱の大きさ。中心の箱は絵を上に、ほかの箱は絵を名前の左に置く
  const above = (box: Box) => box.main === true && box.icon !== undefined;
  const lead = (box: Box) => (box.icon && !above(box) ? px(P.icon + R.iconGap) : 0);
  const inside = (box: Box) =>
    Math.max(lead(box) + measured(box.name, "name"), measured(box.sub, "note"));
  const w = Math.max(px(R.width), ...diagram.boxes.map((box) => inside(box) + px(P.padding * 2)));
  // 中心のほかは高さをそろえる。1つでも2行目が在れば、全部をその高さにする
  const noted = diagram.boxes.some((box) => !box.main && box.sub);
  const heightOf = (box: Box) =>
    px(
      (above(box) ? R.rootHeight : R.height) +
        ((box.main ? box.sub || (noted && !above(box)) : noted) ? R.noteRoom : 0),
    );
  const plate = (link: Link) =>
    link.label ? measured(link.label, "edge") + px(R.chip.pad * 2) : 0;
  const chip = (link: Link) => (link.label ? plate(link) + levelW : 0);

  const room = px(READER_LOOK.width - READER_LOOK.padding * 2);
  // 段の印は札の両脇の余白に収め、印の分で箱の並びを変えない
  const between = Math.max(px(R.columnGap), ...links.map((l) => plate(l) + px(R.chip.clear * 2)));
  const gapOf = (cols: number) =>
    Math.max(between, Math.min(px(R.widest), (room - cols * w) / Math.max(1, cols - 1)));
  const tall = Math.max(...diagram.boxes.map(heightOf));
  const count = Math.min(3, diagram.boxes.length);
  const wider = diagram.boxes.length > R.many && 4 * w + 3 * between <= room;
  const seats = seatNet(
    diagram.boxes.map((box) => box.id),
    links.map((l) => ({ from: l.from, to: l.to, weight: counted ? amountOf(l) / most : 0 })),
    root.id,
    {
      w,
      h: tall,
      gapX: gapOf(wider ? 4 : count),
      gapY: px(R.rowGap),
      chip: { w: Math.max(0, ...links.map(plate)), h: px(R.chip.height) },
      cols: wider ? [4, 3] : [count],
    },
  );
  const usedCols = [...new Set([...seats.values()].map((seat) => seat.col))].sort((a, b) => a - b);
  const gapX = gapOf(usedCols.length);
  const whole = usedCols.length * w + (usedCols.length - 1) * gapX;
  const width = Math.max(px(READER_LOOK.width), whole + px(READER_LOOK.padding * 2));
  const x0 = (width - whole) / 2;
  const top = pictureTop();
  const places = new Map<string, Rect>();
  for (const box of diagram.boxes) {
    const { col, row } = seats.get(box.id)!;
    const h = heightOf(box);
    places.set(box.id, {
      x: x0 + usedCols.indexOf(col) * (w + gapX),
      y: top + row * (tall + px(R.rowGap)) + (tall - h) / 2,
      w,
      h,
    });
  }

  // 同じ辺から出る線は、相手の高さの順に間を空けて並べる
  const ends = new Map<string, { link: Link; other: Rect }[]>();
  const sideOf = (a: Rect, b: Rect): "left" | "right" | "up" | "down" =>
    Math.abs(a.x - b.x) < 1 ? (b.y > a.y ? "down" : "up") : b.x > a.x ? "right" : "left";
  for (const link of links)
    for (const [me, you] of [
      [link.from, link.to],
      [link.to, link.from],
    ] as const) {
      const a = places.get(me)!;
      const b = places.get(you)!;
      const key = `${me}|${sideOf(a, b)}`;
      ends.set(key, [...(ends.get(key) ?? []), { link, other: b }]);
    }
  const port = (me: string, you: string, link: Link): Point => {
    const a = places.get(me)!;
    const side = sideOf(a, places.get(you)!);
    const flat = side === "left" || side === "right";
    const line = [...ends.get(`${me}|${side}`)!].sort((p, q) =>
      flat ? p.other.y - q.other.y : p.other.x - q.other.x,
    );
    const step = Math.min(
      px(R.port),
      ((flat ? a.h : a.w) / 2 - px(R.corner)) / Math.max(1, line.length - 1),
    );
    // 真向かいの相手への線は辺の真ん中から出して真っすぐにし、ほかの線をその両側へ並べる
    const ahead = line.findIndex(({ other }) =>
      flat
        ? Math.abs(other.y + other.h / 2 - a.y - a.h / 2) < 1
        : Math.abs(other.x + other.w / 2 - a.x - a.w / 2) < 1,
    );
    const middle = ahead < 0 ? (line.length - 1) / 2 : ahead;
    const shift = (line.findIndex((one) => one.link === link) - middle) * step;
    return side === "left"
      ? [a.x, a.y + a.h / 2 + shift]
      : side === "right"
        ? [a.x + a.w, a.y + a.h / 2 + shift]
        : [a.x + a.w / 2 + shift, side === "up" ? a.y : a.y + a.h];
  };

  const groups = groupRoles(diagram);
  const groupOf = new Map(groups.map((group) => [group.id, group]));
  const parts: PicturePart[] = [];
  const chips: PicturePart[] = [];
  const touches = new Map<string, number[]>();
  const ordered = [...links].sort(
    (a, b) =>
      Number(b.from === root.id || b.to === root.id) -
        Number(a.from === root.id || a.to === root.id) || amountOf(b) - amountOf(a),
  );
  const wires = ordered.map((link) => {
    const flat = Math.abs(places.get(link.from)!.x - places.get(link.to)!.x) >= 1;
    const points: [Point, Point] = [port(link.from, link.to, link), port(link.to, link.from, link)];
    const curve = curveOf(...points, flat);
    return { link, points, curve, line: Array.from({ length: 33 }, (_, i) => curve.at(i / 32)) };
  });
  const set: Rect[] = [];
  /** 札は線の真ん中に置き、箱かほかの札か線に重なる時だけ、線に沿ってずらす */
  const chipAt = ({ link, curve }: (typeof wires)[number]): Rect => {
    const wide = chip(link);
    const high = px(R.chip.height);
    const tries = R.chip.slide.map((t): Rect => {
      const [x, y] = curve.at(t);
      return { x: x - wide / 2, y: y - high / 2, w: wide, h: high };
    });
    const free = (at: Rect) =>
      [...places.values(), ...set].every(
        (other) =>
          at.x > other.x + other.w ||
          at.x + at.w < other.x ||
          at.y > other.y + other.h ||
          at.y + at.h < other.y,
      ) &&
      wires.every(
        (other) =>
          other.link === link ||
          !other.line.some(([x, y]) => x > at.x && x < at.x + at.w && y > at.y && y < at.y + at.h),
      );
    return tries.find(free) ?? tries[0]!;
  };
  wires.forEach((wire, i) => {
    const { link, points, curve } = wire;
    for (const id of [link.from, link.to]) touches.set(id, [...(touches.get(id) ?? []), i + 1]);
    const detail = link.from + ">" + link.to;
    parts.push({
      id: `link-${i}`,
      beat: i,
      wire: { points, path: curve.path, ink: true, detail, width: READER_LOOK.parts.wire.stroke },
    });
    if (link.label === undefined) return;
    const box = chipAt(wire);
    set.push(box);
    chips.push({
      id: `word-${i}`,
      beat: i,
      edgeTarget: keyOf.get(link),
      box,
      tone: "paper",
      weight: R.chip.stroke,
      radius: px(R.chip.radius),
      words: [
        {
          text: link.label,
          x: box.x + (box.w + levelW) / 2,
          cy: box.y + box.h / 2,
          style: "edge",
          align: "middle",
        },
      ],
    });
    if (!counted) return;
    const share = (amountOf(link) / most) * L.count;
    const reached = Math.max(1, Math.ceil(share - Number.EPSILON * L.count));
    for (let step = 0; step < L.count; step++) {
      const h = px(L.least + L.rise * step);
      chips.push({
        id: `level-${i}-${step}`,
        beat: i,
        edgeTarget: keyOf.get(link),
        tone: "selected",
        face:
          step < reached ? "var(--ink)" : `color-mix(in srgb,var(--ink) ${L.rest}%,var(--surf))`,
        weight: 0,
        radius: L.radius,
        box: {
          x: box.x + px(R.chip.pad + step * (L.bar + L.gap)),
          y: box.y + box.h / 2 + px(L.least + L.rise * (L.count - 1)) / 2 - h,
          w: px(L.bar),
          h,
        },
      });
    }
  });
  for (const box of diagram.boxes) {
    const place = places.get(box.id)!;
    const list = touches.get(box.id);
    const cx = place.x + w / 2;
    const cy = place.y + place.h / 2;
    const group = box.color === undefined && box.region ? groupOf.get(box.region) : undefined;
    const role = group ? group.role : roleOf(box);
    const rise = box.sub ? px(R.noteRoom / 2) : 0;
    const nameY = above(box) ? cy + px(P.icon / 2) - rise : cy - rise;
    const wide = lead(box) + measured(box.name, "name");
    parts.push({
      id: box.id,
      beat: box === root ? 0 : (list?.[0] ?? 0),
      activities: box === root ? [0, ...(list ?? [])] : list,
      box: place,
      ...(role ? { role, tone: "role" as const } : { tone: "paper" as const }),
      ...(group?.hatched ? { quantity: "face" as const } : {}),
      weight: box.main ? P.focus : P.stroke,
      glyph: above(box)
        ? iconAt(box, cx, nameY - px(P.icon / 2 + R.nameRoom))
        : iconAt(box, cx - wide / 2 + px(P.icon / 2), nameY),
      words: [
        { text: box.name, x: cx + lead(box) / 2, cy: nameY, style: "name", align: "middle" },
        ...(box.sub
          ? [
              {
                text: box.sub,
                x: cx,
                cy: nameY + px(R.noteRoom),
                style: "note" as const,
                align: "middle" as const,
              },
            ]
          : []),
      ],
    });
  }
  const bottom = Math.max(...[...places.values()].map((at) => at.y + at.h));
  const made = picture(
    diagram,
    width,
    bottom + px(READER_LOOK.padding),
    [...parts, ...chips],
    links.length + 1,
  );
  const groupLegend = groups.map(({ name, role, hatched }) => ({
    label: name,
    swatch: role,
    ...(hatched ? { hatched: true as const } : {}),
  }));
  return groupLegend.length ? { ...made, wireLegend: groupLegend } : made;
}
