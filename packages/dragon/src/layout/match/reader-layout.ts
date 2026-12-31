/**
 * 手書き風の対応図。左の物を、右の行き先へ線で結ぶ。
 *
 * 行き先ごとに色を配り、線と左の箱の縁を行き先の色にする。同じ行き先へ入る線は1か所に集めて、矢印を1つだけ描く。
 * 左右の順は、線の交わりが減る時だけ書いた順から入れ替える。行き先の箱は、入って来る線の真ん中の高さに置く。
 */
import {
  edgeEvents,
  iconAt,
  measured,
  picture,
  type PicturePart,
  pictureTop,
  px,
} from "../../blocks/box/picture";
import type { Point, Rect } from "../scene";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { ColorKey } from "../../look/values";
import type { Box, DiagramModel } from "../../schema";

const R = READER_LOOK.match;
type Link = ReturnType<typeof edgeEvents>[number];

const crossings = (left: readonly Box[], right: readonly Box[], links: readonly Link[]): number => {
  const from = new Map(left.map((box, i) => [box.id, i]));
  const to = new Map(right.map((box, i) => [box.id, i]));
  let count = 0;
  links.forEach((a, i) => {
    for (const b of links.slice(i + 1))
      if ((from.get(a.from)! - from.get(b.from)!) * (to.get(a.to)! - to.get(b.to)!) < 0) count++;
  });
  return count;
};

/** 相手の並びの真ん中の順に並べる。相手の無い物は元の所に残す */
function byPartner(
  boxes: readonly Box[],
  partners: readonly Box[],
  partnerOf: (id: string) => string[],
): Box[] {
  const at = new Map(partners.map((box, i) => [box.id, i]));
  const scale = partners.length / Math.max(1, boxes.length);
  const key = new Map(
    boxes.map((box, i) => {
      const seats = partnerOf(box.id).flatMap((id) => at.get(id) ?? []);
      return [
        box.id,
        seats.length ? seats.reduce((sum, seat) => sum + seat, 0) / seats.length : i * scale,
      ];
    }),
  );
  return [...boxes].sort((a, b) => key.get(a.id)! - key.get(b.id)!);
}

/** 書いた順から始めて、交わりが減る入れ替えだけを採る */
export function untangled(left: Box[], right: Box[], links: readonly Link[]): [Box[], Box[]] {
  const targets = (id: string) => links.flatMap((l) => (l.from === id ? [l.to] : []));
  const sources = (id: string) => links.flatMap((l) => (l.to === id ? [l.from] : []));
  let best: [Box[], Box[]] = [left, right];
  let cost = crossings(left, right, links);
  let now = best;
  // 右の行き先の順を先に直し、残る時だけ左を動かす
  for (let pass = 0; cost && pass < R.passes; pass++) {
    const next: [Box[], Box[]] =
      pass % 2
        ? [byPartner(now[0], now[1], targets), now[1]]
        : [now[0], byPartner(now[1], now[0], sources)];
    const value = crossings(...next, links);
    if (value < cost) [best, cost] = [next, value];
    now = next;
  }
  return best;
}

/** 望む高さ (`wanted`) の近くに、間 (`gap`) を空けて上から並べる */
function settle(wanted: readonly number[], heights: readonly number[], gap: number): number[] {
  const tops = wanted.map((y, i) => y - heights[i]! / 2);
  for (let pass = 0; pass < 60; pass++) {
    let moved = false;
    for (let i = 1; i < tops.length; i++) {
      const short = tops[i - 1]! + heights[i - 1]! + gap - tops[i]!;
      if (short > 0.01) {
        tops[i - 1]! -= short / 2;
        tops[i]! += short / 2;
        moved = true;
      }
    }
    if (!moved) break;
  }
  for (let i = 1; i < tops.length; i++)
    tops[i] = Math.max(tops[i]!, tops[i - 1]! + heights[i - 1]! + gap);
  return tops;
}

export function readerMatch(diagram: DiagramModel) {
  const [leftId, rightId] = (diagram.regions ?? []).map((region) => region.id);
  const declared = leftId !== undefined && rightId !== undefined;
  const events = edgeEvents(diagram);
  const targets = new Set(events.map((link) => link.to));
  const isRight = (box: Box) => (declared ? box.region === rightId : targets.has(box.id));
  const links = events.filter(
    (link) =>
      diagram.boxes.some((box) => box.id === link.from && !isRight(box)) &&
      diagram.boxes.some((box) => box.id === link.to && isRight(box)),
  );
  const [left, right] = untangled(
    diagram.boxes.filter((box) => !isRight(box)),
    diagram.boxes.filter(isRight),
    links,
  );

  // 行き先ごとの色。書いた色を先に使い、残りを書いた順に配る
  const palette = READER_LOOK.mind.branches;
  const own = new Set(right.flatMap((box) => paintColorOf(box.color) ?? []));
  const free = palette.filter((color) => !own.has(color));
  const deal = free.length ? free : palette;
  let dealt = 0;
  const colors = new Map<string, ColorKey>(
    diagram.boxes
      .filter(isRight)
      .map((box) => [box.id, paintColorOf(box.color) ?? deal[dealt++ % deal.length]!]),
  );
  const rimOf = (box: Box): ColorKey | undefined => {
    const mine = new Set(links.flatMap((l) => (l.from === box.id ? [colors.get(l.to)!] : [])));
    return paintColorOf(box.color) ?? (mine.size === 1 ? [...mine][0] : undefined);
  };

  const P = READER_LOOK.parts.box;
  const lead = (box: Box) => (box.icon ? px(P.icon + R.iconGap) : 0);
  const widthOf = (box: Box) =>
    lead(box) + Math.max(measured(box.name, "name"), measured(box.sub, "note")) + px(P.padding * 2);
  const heading = (i: number) => measured(diagram.regions?.[i]?.name, "name") + px(P.padding * 2);
  const w = Math.max(
    px(R.width),
    ...diagram.boxes.map(widthOf),
    ...(declared ? [heading(0), heading(1)] : []),
  );
  const room = px(READER_LOOK.width - READER_LOOK.padding * 2);
  const middle = Math.min(px(R.widest), Math.max(px(R.least), room - 2 * w));
  const width = Math.max(px(READER_LOOK.width), 2 * w + middle + px(READER_LOOK.padding * 2));
  const x0 = (width - 2 * w - middle) / 2;
  const x1 = x0 + w + middle;
  const noted = diagram.boxes.some((box) => box.sub);
  const h = px(noted ? R.noteHeight : R.height);
  const top = pictureTop();
  const first = top + (declared ? px(R.heading + R.headingGap) : 0);

  // 同じ行き先の物どうしを近く、違う行き先の物どうしを遠く置く
  const goal = (box: Box) => links.flatMap((l) => (l.from === box.id ? [l.to] : [])).join();
  const places = new Map<string, Rect>();
  let y = first;
  left.forEach((box, i) => {
    if (i) y += h + px(goal(box) === goal(left[i - 1]!) ? R.gap : R.groupGap);
    places.set(box.id, { x: x0, y, w, h });
  });
  const middleOf = (id: string) => places.get(id)!.y + h / 2;
  const leftBottom = left.length ? y + h : first;
  const wanted = right.map((box, i) => {
    const from = links.flatMap((l) => (l.to === box.id ? [middleOf(l.from)] : []));
    return from.length
      ? from.reduce((sum, at) => sum + at, 0) / from.length
      : first + ((leftBottom - first) * (i + 0.5)) / right.length;
  });
  const tops = settle(
    wanted,
    right.map(() => h),
    px(R.groupGap),
  );
  const shift = Math.max(0, first - Math.min(...tops, first));
  right.forEach((box, i) => places.set(box.id, { x: x1, y: tops[i]! + shift, w, h }));
  const bottom = Math.max(leftBottom, ...[...places.values()].map((at) => at.y + at.h));

  const parts: PicturePart[] = [];
  for (const [i, x] of [x0, x1].entries()) {
    const region = declared ? diagram.regions?.[i] : undefined;
    if (!region) continue;
    const cy = top + px(R.heading / 2);
    parts.push({
      id: "heading-" + region.id,
      beat: 0,
      tone: "selected",
      role: "blue",
      square: true,
      box: { x, y: top, w, h: px(R.heading) },
      weight: 0,
      words: [{ text: region.name, x: x + w / 2, cy, style: "name", align: "middle" }],
    });
  }
  const uses = new Map<string, number[]>();
  links.forEach((link, i) => {
    const from = places.get(link.from)!;
    const to = places.get(link.to)!;
    const start: Point = [from.x + w, from.y + h / 2];
    const end: Point = [to.x, to.y + h / 2];
    const neck = (end[0] - start[0]) / 2;
    uses.set(link.from, [...(uses.get(link.from) ?? []), i * 2]);
    uses.set(link.to, [...(uses.get(link.to) ?? []), i * 2 + 1]);
    parts.push({
      id: `link-${i}`,
      beat: i * 2,
      role: colors.get(link.to)!,
      wire: {
        points: [start, [end[0] - neck, end[1]], end],
        path: `M ${start[0]} ${start[1]} C ${start[0] + neck} ${start[1]} ${end[0] - neck} ${end[1]} ${end[0]} ${end[1]}`,
        arrow: true,
        detail: link.from + ">" + link.to,
        width: R.wire,
      },
    });
  });
  for (const box of [...left, ...right]) {
    const place = places.get(box.id)!;
    const fill = colors.get(box.id);
    const rim = fill ?? rimOf(box);
    const cy = place.y + h / 2;
    const x = place.x + px(P.padding);
    parts.push({
      id: box.id,
      beat: uses.get(box.id)?.[0] ?? 0,
      activities: uses.get(box.id),
      box: place,
      ...(fill ? { role: fill, tone: "role" as const } : { tone: "paper" as const }),
      ...(rim && !fill ? { rim } : {}),
      weight: box.main ? P.focus : P.stroke,
      glyph: iconAt(box, x + px(P.icon / 2), cy),
      words: [
        {
          text: box.name,
          x: x + lead(box),
          cy: cy - (box.sub ? px(R.nameRise) : 0),
          style: "name",
        },
        ...(box.sub
          ? [{ text: box.sub, x: x + lead(box), cy: cy + px(R.noteDrop), style: "note" as const }]
          : []),
      ],
    });
  }
  return {
    ...picture(
      diagram,
      width,
      bottom + px(READER_LOOK.padding),
      parts,
      Math.max(1, 2 * links.length),
    ),
    sharedWireEnds: true as const,
  };
}
