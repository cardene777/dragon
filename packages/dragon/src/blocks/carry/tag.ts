import { along, pathLength, type Point, type Rect, type SceneEdge } from "../../layout/scene";
import { currentDesign } from "../../look/design";
import { READER_LOOK } from "../../look/typography";
import { LOOK } from "../../look/values";
import type { Ctx } from "../../render/parts";
import { r1 } from "../../render/round";

export function tagShift(ctx: Ctx, edge: SceneEdge, half: Point): Point {
  const label = ctx.cargoArtwork?.labels.find(
    (item) => item.step === edge.step && item.event === edge.event,
  );
  const [a, b] = edge.points.slice(-2);
  if (!a || !b) return [0, 0];
  const gap = READER_LOOK.operation.clearance / (currentDesign().type?.unit ?? 1);
  const vertical =
    label?.side === "left" ||
    label?.side === "right" ||
    (!label?.side && Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]));
  if (vertical) {
    const left =
      label?.side === "left" ||
      (!label?.side && label !== undefined && label.x + label.w / 2 < a[0]);
    return [(left ? 1 : -1) * (half[0] + gap), 0];
  }
  const below =
    label?.side === "below" ||
    (!label?.side && label !== undefined && label.y + label.h / 2 > a[1]);
  return [0, (below ? -1 : 1) * (half[1] + gap)];
}

export function clipTag(ctx: Ctx, key: string, markup: string): string {
  const art = ctx.cargoArtwork;
  if (!art?.boxes.length) return markup;
  const id = `dg-tag-boxes-${ctx.id}-${key}`;
  const paper = `x="0" y="0" width="${art.width}" height="${art.height}"`;
  const radius = currentDesign().box.radius;
  const covers = art.boxes
    .map(
      ({ x, y, w, h }) =>
        `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${radius}" fill="black"/>`,
    )
    .join("");
  return `<mask id="${id}" maskUnits="userSpaceOnUse" ${paper}><rect ${paper} fill="white"/>${covers}</mask><g mask="url(#${id})">${markup}</g>`;
}

/** A tag is a rigid piece of paper. Find a clear track alongside the arc, without masking it. */
export function freeTagTrack(
  ctx: Ctx,
  points: Point[],
  half: Point,
  outward: Point,
): { shift: Point; from: string; to: string } | undefined {
  const artwork = ctx.cargoArtwork;
  if (!artwork || points.length < 2) return;
  const gap = READER_LOOK.operation.clearance / (currentDesign().type?.unit ?? 1);
  const [w, h] = half;
  const angle = Math.atan2(outward[1], outward[0]);
  const lengths = [0];
  for (const [i, [x, y]] of points.slice(1).entries()) {
    const [a, b] = points[i]!;
    lengths.push(lengths[i]! + Math.hypot(x - a, y - b));
  }
  const total = lengths.at(-1)!;
  if (!total) return;
  const obstacles: readonly Rect[] = ctx.cargoObstacles
    ? [...artwork.boxes, ...ctx.cargoObstacles, ...artwork.labels]
    : artwork.boxes;
  const clear = ([x, y]: Point) =>
    x >= w + gap &&
    y >= h + gap &&
    x <= artwork.width - w - gap &&
    y <= artwork.height - h - gap &&
    obstacles.every(
      (box) =>
        x + w + gap <= box.x ||
        x - w - gap >= box.x + box.w ||
        y + h + gap <= box.y ||
        y - h - gap >= box.y + box.h,
    );
  let best: { shift: Point; start: number; finish: number; score: number } | undefined;
  const radius = Math.hypot(w, h) + gap;
  for (const turn of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8]) {
    const theta = angle + (turn * Math.PI) / 8;
    const ux = Math.cos(theta);
    const uy = Math.sin(theta);
    const offset = Math.min(w / Math.abs(ux), h / Math.abs(uy)) + gap;
    for (let d = offset; d <= offset + 2 * radius; d += gap) {
      const shift: Point = [d * ux, d * uy];
      let start = 0;
      for (let i = 0; i <= points.length; i++) {
        const point = points[i];
        if (point && clear([point[0] + shift[0], point[1] + shift[1]])) continue;
        const finish = i - 1;
        if (finish > start) {
          const missing = total - lengths[finish]! + lengths[start]!;
          const score = 4 * missing + d + (Math.abs(turn) * gap) / 2;
          if (!best || score < best.score) best = { shift, start, finish, score };
        }
        start = i + 1;
      }
    }
  }
  if (!best) return;
  const percentage = (index: number) => `${(100 * lengths[index]!) / total}%`;
  return { shift: best.shift, from: percentage(best.start), to: percentage(best.finish) };
}

/** A straight leg can cross a clear gap even when both ends touch a box. */
export function exportTagTrack(ctx: Ctx, edge: SceneEdge, points: Point[], half: Point) {
  const length = pathLength(points);
  if (!length) return;
  const count = LOOK.carrier.samples;
  const samples = points.flatMap((point, i) => {
    const next = points[i + 1];
    if (!next) return [point];
    const span = Math.hypot(next[0] - point[0], next[1] - point[1]);
    const n = Math.max(1, Math.ceil((count * span) / length));
    return Array.from({ length: n }, (_, j) => along([point, next], (span * j) / n));
  });
  const end = points.at(-1)!;
  const gap = READER_LOOK.operation.clearance / (currentDesign().type?.unit ?? 1);
  const atLifeline = ctx.cargoArtwork?.lifelines.some(
    (line) => Math.abs(line.x - end[0]) < gap && end[1] >= line.y1 && end[1] <= line.y2,
  );
  // The tag at the end of a message sits left of the receiver's lifeline.
  const offset = atLifeline ? -(half[0] + gap) : 0;
  const shifted = offset ? samples.map(([x, y]): Point => [x + offset, y]) : samples;
  const track = freeTagTrack(ctx, shifted, half, tagShift(ctx, edge, half));
  if (!track) return;
  const [x, y] = track.shift;
  return { ...track, shift: [x + offset, y] as Point };
}
