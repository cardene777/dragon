import {
  centeredBox,
  edgeEvents,
  measured,
  picture,
  pictureTop,
  prominent,
  px,
  roleOf,
  type PicturePart,
} from "../../blocks/box/picture";
import type { Point, Rect } from "../../layout/scene";
import { PICTURE } from "../../look/picture";
import type { Box, DiagramModel } from "../../schema";
import { READER_LOOK, typography } from "../../look/typography";
import { iconAt } from "../../blocks/box/picture";

import { readerMatch } from "../../layout/match/reader-layout";

type Link = ReturnType<typeof edgeEvents>[number];

/** Minimize crossings exactly for small columns, with a stable ordering for tied costs. */
function ordered(candidates: Box[], source: Box[], links: Link[]): Box[] {
  const indices = new Map(source.map((box, index) => [box.id, index]));
  const origins = candidates.map((box) =>
    links.flatMap((link) =>
      link.to === box.id && indices.has(link.from) ? [indices.get(link.from)!] : [],
    ),
  );
  if (candidates.length > 10)
    return candidates
      .map((box, i) => ({
        box,
        mean: origins[i]!.reduce((s, n) => s + n, 0) / (origins[i]!.length || 1),
      }))
      .sort((a, b) => a.mean - b.mean)
      .map((row) => row.box);
  const cost = origins.map((a) =>
    origins.map((b) => a.reduce((total, i) => total + b.filter((j) => i > j).length, 0)),
  );
  const n = 1 << candidates.length;
  const dp = Array.from({ length: n }, () => ({ total: Infinity, row: [] as number[] }));
  dp[0]!.total = 0;
  for (let mask = 0; mask < n; mask++) {
    const base = dp[mask]!;
    for (let i = 0; i < candidates.length; i++) {
      if (mask & (1 << i)) continue;
      const key = mask | (1 << i);
      const value = base.total + base.row.reduce((sum, j) => sum + cost[j]![i]!, 0);
      if (value < dp[key]!.total) dp[key] = { total: value, row: [...base.row, i] };
    }
  }
  return dp[n - 1]!.row.map((i) => candidates[i]!);
}

export function layout(diagram: DiagramModel) {
  const read = typography() === READER_LOOK.type;
  if (read) return readerMatch(diagram);
  const look = READER_LOOK.compact;
  const L = PICTURE.match;
  const margin = px(PICTURE.margin);
  const [leftId, rightId] = (diagram.regions ?? []).map((r) => r.id);
  const declared = leftId !== undefined && rightId !== undefined;
  const links = edgeEvents(diagram);
  const targetIds = new Set(links.map((link) => link.to));
  const a = diagram.boxes.filter((box) =>
    declared ? box.region === leftId : !targetIds.has(box.id),
  );
  const b = ordered(
    diagram.boxes.filter((box) => (declared ? box.region === rightId : targetIds.has(box.id))),
    a,
    links,
  );
  const w = Math.max(
    px(read ? look.column : L.width),
    ...diagram.boxes.map(
      (box) =>
        Math.max(measured(box.name, "name"), measured(box.sub, "note")) + px(PICTURE.pad * 2),
    ),
  );
  const middle = read
    ? Math.max(px(READER_LOOK.parts.wire.gap), px(READER_LOOK.width - 4 * PICTURE.margin) - 2 * w)
    : px(PICTURE.width - 2 * PICTURE.margin - 2 * L.width);
  const height = (box: Box) =>
    px(
      read
        ? look.list + (box.sub ? L.noteRoom : 0)
        : L.height + (box.sub ? L.noteRoom : 0) + (box.icon ? L.iconRoom : 0),
    );
  const gap = px(read ? look.rowGap : L.gap);
  const sum = (boxes: Box[]) =>
    Math.max(0, boxes.reduce((total, box) => total + height(box) + gap, 0) - gap);
  const size = Math.max(sum(a), sum(b));
  const places = new Map<string, Rect>();
  const boxOf = new Map(diagram.boxes.map((box) => [box.id, box]));
  const uses = new Map<string, number[]>();
  const parts: PicturePart[] = [];
  const top = pictureTop() + (read ? px(look.heading + look.rowGap) : 0);
  const startX = margin + (read ? px(PICTURE.margin) : 0);
  for (const [column, boxes] of [a, b].entries()) {
    let y = top + (size - sum(boxes)) / 2;
    const x = startX + column * (w + middle);
    const group = diagram.regions?.[column];
    if (read && group)
      parts.push({
        id: "heading-" + group.id,
        beat: 0,
        tone: "selected",
        role: "blue",
        square: true,
        box: { x, y: pictureTop(), w, h: px(look.heading) },
        weight: 0,
        words: [
          {
            text: group.name,
            x: x + px(READER_LOOK.parts.box.padding),
            cy: pictureTop() + px(look.heading / 2),
            style: "note",
          },
        ],
      });
    for (const box of boxes) {
      const h = height(box);
      places.set(box.id, { x, y, w, h });
      y += h + gap;
    }
  }
  const valid = links.filter((link) => places.has(link.from) && places.has(link.to));
  valid.forEach((link, i) => {
    const from = places.get(link.from)!,
      to = places.get(link.to)!;
    const incoming = valid.filter((e) => e.to === link.to);
    const port = read ? (incoming.indexOf(link) - (incoming.length - 1) / 2) * px(look.port) : 0;
    const start: Point = [from.x + w, from.y + from.h / 2],
      end: Point = [to.x, to.y + to.h / 2 + port];
    const neck = (end[0] - start[0]) / 2;
    const pen = `M ${start[0]} ${start[1]} C ${start[0] + neck} ${start[1]} ${end[0] - neck} ${end[1]} ${end[0]} ${end[1]}`;
    const target = boxOf.get(link.to)!;
    uses.set(link.from, [...(uses.get(link.from) ?? []), i * 2]);
    uses.set(link.to, [...(uses.get(link.to) ?? []), i * 2 + 1]);
    parts.push({
      id: `link-${i}`,
      beat: i * 2,
      role: roleOf(target),
      wire: {
        points: [start, [end[0] - neck, end[1]], end],
        path: pen,
        arrow: true,
        ink: true,
        ...(read ? { detail: link.from + ">" + link.to } : {}),
        width: read ? READER_LOOK.parts.wire.stroke : prominent(target) ? L.focusWire : L.wire,
      },
    });
  });
  for (const [id, box] of places) {
    const node = boxOf.get(id)!;
    const events = uses.get(id);
    const y = box.y + box.h / 2,
      x = box.x + px(READER_LOOK.parts.box.padding);
    const tx = x + (node.icon ? px(READER_LOOK.parts.box.icon + READER_LOOK.parts.box.gap) : 0);
    parts.push({
      id,
      beat: events?.[0] ?? 0,
      activities: events,
      box,
      role: roleOf(node),
      tone: roleOf(node) ? "role" : "paper",
      weight: read
        ? node.main
          ? READER_LOOK.parts.box.focus
          : READER_LOOK.parts.box.stroke
        : prominent(node)
          ? PICTURE.primary
          : PICTURE.stroke,
      ...(read
        ? {
            glyph: iconAt(node, x + px(READER_LOOK.parts.box.icon / 2), y),
            words: [
              {
                text: node.name,
                x: tx,
                cy: y - (node.sub ? px(READER_LOOK.type.note / 2) : 0),
                style: "name",
              },
              ...(node.sub
                ? [
                    {
                      text: node.sub,
                      x: tx,
                      cy: y + px(READER_LOOK.type.note / 2),
                      style: "note" as const,
                    },
                  ]
                : []),
            ],
          }
        : centeredBox(node, box)),
    });
  }
  return picture(
    diagram,
    2 * startX + 2 * w + middle,
    top + size + margin,
    parts,
    Math.max(1, 2 * valid.length),
  );
}
