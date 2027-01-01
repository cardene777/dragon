import { textWidth } from "../measure";
import {
  crossesRect,
  gapBetween,
  type Layout,
  type Point,
  type Rect,
  type SceneRegion,
} from "../scene";
import { currentDesign } from "../../look/design";
import { GRID_PLACEMENT as P } from "../../look/grid-placement";
import { READER_LOOK } from "../../look/typography";
import { numberLook } from "../../blocks/step/image-number";
import { LOOK, TYPE } from "../../look/values";
import type { DiagramModel } from "../../schema";

export function roomForRegionCaptions(layout: Layout, diagram: DiagramModel): Layout {
  if (!layout.regions.length) return layout;
  const membership = new Map(diagram.boxes.map(({ id, region }) => [id, region]));
  const inset = P.caption.wall / (currentDesign().type?.unit ?? 1);
  let width = layout.width;
  const regions = layout.regions.map((region) => {
    if (region.walls) return region;
    const right = region.x + region.w;
    const enclosed = layout.labels.filter((label) => {
      if (
        label.x >= right ||
        label.x + label.w <= region.x ||
        label.y < region.y ||
        label.y + label.h > region.y + region.h
      )
        return false;
      const edge = layout.edges.find((e) => e.step === label.step && e.event === label.event);
      return (
        edge && membership.get(edge.from) === region.id && membership.get(edge.to) === region.id
      );
    });
    const needed = Math.max(
      right,
      ...enclosed.map((label) => {
        const inkRight = label.x + label.w - LOOK.label.padX;
        return inkRight < right ? right : inkRight + inset;
      }),
    );
    if (
      needed === right ||
      layout.regions.some(
        (other) =>
          other !== region &&
          right <= other.x &&
          needed + inset > other.x &&
          region.y < other.y + other.h &&
          other.y < region.y + region.h,
      )
    )
      return region;
    const members = layout.boxes.filter((box) => membership.get(box.id) === region.id);
    const center = region.x + region.w / 2;
    const left = region.x - (needed - right);
    const centeredColumn =
      members.length > 0 && members.every((box) => Math.abs(box.cx - center) <= 0.01);
    const canExpandLeft =
      left >= 0 &&
      !layout.regions.some(
        (other) =>
          other !== region &&
          other.x + other.w <= region.x &&
          other.x + other.w + inset > left &&
          region.y < other.y + other.h &&
          other.y < region.y + region.h,
      );
    const x = centeredColumn && canExpandLeft ? left : region.x;
    width = Math.max(width, needed + inset);
    return { ...region, x, w: needed - x };
  });
  return regions.some((region, i) => region !== layout.regions[i])
    ? { ...layout, regions, width }
    : layout;
}

export function placeRegionHeadings(diagram: DiagramModel, layout: Layout): Layout {
  const design = currentDesign();
  const grid = design.composition?.architecture.grid;
  if (!grid || !layout.regions.length) return layout;
  const unit = design.type?.unit ?? 1;
  const xPad = P.headings.left / unit;
  const yPad = P.headings.top / unit;
  const gap = P.headings.lineGap / unit;
  const membership = new Map(diagram.boxes.map((box) => [box.id, box.region]));
  const stacked = [...layout.regions].sort((a, b) => a.y - b.y);
  const separated = stacked.every(
    (region, i) => !i || region.y >= stacked[i - 1]!.y + stacked[i - 1]!.h,
  );
  const outsideBands =
    separated &&
    stacked.length >= P.externalGroupThreshold &&
    diagram.boxes.some((box) => !box.region);
  const wireSpace =
    (outsideBands ? P.headings.wireGap + P.headings.lineGap / 2 : P.caption.wall) / unit;
  const blocked = (rect: Rect) =>
    layout.edges.some((edge) => crossesRect(edge.points, rect, -wireSpace)) ||
    layout.boxes.some((box) => gapBetween(box, rect) < gap);
  const crowded = (rect: Rect) =>
    blocked(rect) || layout.labels.some((label) => gapBetween(label, rect) < gap);
  const fullBands = stacked.every(
    (band) => Math.abs(band.x - stacked[0]!.x) < 1 && Math.abs(band.w - stacked[0]!.w) < 1,
  );
  if (separated && fullBands && stacked.length >= 2 && !diagram.placement?.rows?.length) {
    const regions = layout.regions.map((region) => {
      const inside = (id: string) => membership.get(id) === region.id;
      const members = layout.boxes.filter((box) => inside(box.id));
      if (!members.length || region.walls) return region;
      const terminal = region === stacked.at(-1);
      if (!terminal && new Set(members.map(({ cy }) => cy)).size > 1) return region;
      const internal = layout.edges.filter((edge) => inside(edge.from) && inside(edge.to));
      const bottom = Math.max(
        ...members.map((box) => box.y + box.h),
        ...internal.flatMap((edge) => edge.points.map((point) => point[1])),
        ...layout.labels
          .filter((label) =>
            internal.some((edge) => label.step === edge.step && label.event === edge.event),
          )
          .map((label) => label.y + label.h),
      );
      const outer = Math.min(...stacked.filter((next) => next.y > region.y).map((next) => next.y));
      const passage = layout.edges.some((edge) =>
        edge.points.some(
          ([, y], i) =>
            i > 0 &&
            Math.min(y, edge.points[i - 1]![1]) < region.y + region.h &&
            Math.max(y, edge.points[i - 1]![1]) >= outer,
        ),
      );
      const needed = passage
        ? Math.min(
            bottom + grid.panelPad / unit,
            outer -
              Math.max(
                P.caption.rowCorridor / unit,
                LOOK.label.h + (P.caption.numberWall * 2) / unit,
              ),
          )
        : bottom + grid.panelPad / unit;
      const height = Math.max(bottom, needed) - region.y;
      return region.h - height > (grid.panelPad * (terminal ? 2 : 1)) / unit
        ? { ...region, h: height }
        : region;
    });
    if (regions.some((region, i) => region.h < layout.regions[i]!.h)) {
      const scale = Math.min(unit, READER_LOOK.width / layout.width);
      layout = compactRegionGaps({ ...layout, regions }, P.caption.rowCorridor / scale, scale);
    }
  }
  const records = layout.regions.map((region) => ({
    region,
    boxTop: Math.min(
      ...layout.boxes.filter((box) => membership.get(box.id) === region.id).map((box) => box.y),
    ),
  }));
  if (!records.some(({ region }) => region.compactHeading || region.noteBelow)) return layout;
  const heading = (region: SceneRegion, top: number, x = region.x + xPad) => {
    const name = {
      ...TYPE.regionName,
      size: region.compactHeading ? P.text.headingName / unit : grid.headingName,
    };
    const detail = {
      ...TYPE.regionNote,
      size: region.compactHeading ? P.text.headingNote / unit : grid.headingNote,
    };
    const icon = region.icon
      ? region.compactHeading
        ? P.text.headingIcon / unit
        : LOOK.region.icon
      : 0;
    const line = Math.max(icon, name.size, detail.size) + gap;
    const width =
      textWidth(region.lines.join(" "), name) + (icon ? icon + grid.labelGap / unit : 0);
    const noteWidth = region.note ? textWidth(region.note, detail) : 0;
    const header = { x, y: top + yPad, w: width, h: line };
    const note = { x: header.x + width + grid.labelGap / unit, y: header.y, w: noteWidth, h: line };
    const fits = (rect: Rect) => rect.x + rect.w <= region.x + region.w - xPad && !crowded(rect);
    return { header, line, noteWidth, inline: !region.note || fits(note), fits };
  };
  const needsTwo = new Set(
    records.flatMap(({ region, boxTop }) =>
      Number.isFinite(boxTop) && !heading(region, region.y).inline ? [boxTop] : [],
    ),
  );
  const regions = records.map(({ region, boxTop }) => {
    const top = needsTwo.has(boxTop)
      ? Math.min(region.y, boxTop - P.headings.twoLines / unit)
      : region.y;
    const left = region.x + xPad;
    const initial = heading(region, top);
    const slots = [left, region.x + region.w - xPad - initial.header.w];
    const findSlot = outsideBands && blocked(initial.header);
    if (findSlot)
      for (const { points } of layout.edges)
        for (const [x] of points) slots.push(x + wireSpace, x - wireSpace - initial.header.w);
    const clear = findSlot
      ? slots
          .sort((a, b) => a - b)
          .find((x) => {
            const header = { ...initial.header, x };
            return x >= left && x + header.w <= region.x + region.w - xPad && !blocked(header);
          })
      : undefined;
    const updated = clear === undefined ? initial : heading(region, top, clear);
    const beneath = { ...updated.header, y: updated.header.y + updated.line, w: updated.noteWidth };
    const noteBelow = Boolean(region.note && !updated.inline && updated.fits(beneath));
    const height = region.y + region.h - top;
    const shift = top - region.y;
    const showNote = updated.inline || noteBelow;
    return {
      ...region,
      y: top,
      h: height,
      inlineHeading: true,
      ...(region.walls &&
        shift && {
          walls: region.walls.map((path) =>
            path.map(([x, y]): [number, number] => [
              x,
              Math.abs(y - region.y) < 0.001 ? y + shift : y,
            ]),
          ),
        }),
      note: showNote ? region.note : undefined,
      noteBelow,
      headingLineHeight: updated.line,
      header: {
        ...updated.header,
        w: noteBelow
          ? Math.max(updated.header.w, updated.noteWidth)
          : updated.inline && region.note
            ? updated.header.w + grid.labelGap / unit + updated.noteWidth
            : updated.header.w,
        h: updated.line * (noteBelow ? 2 : 1),
      },
    };
  });
  return { ...layout, regions };
}

function compactRegionGaps(layout: Layout, gap: number, scale: number): Layout {
  const bands = [...layout.regions].sort((a, b) => a.y - b.y);
  const corridors = bands.slice(1).map((region, i) => {
    const previous = bands[i]!;
    const top = previous.y + previous.h;
    const crossesBand = layout.edges.some((edge) =>
      edge.points.some(
        ([, y], i) =>
          i > 0 &&
          Math.min(y, edge.points[i - 1]![1]) <= top &&
          Math.max(y, edge.points[i - 1]![1]) >= region.y,
      ),
    );
    const reserve = crossesBand
      ? Math.max(gap, LOOK.label.h + (P.caption.numberWall * 2) / scale)
      : gap;
    return { top, bottom: region.y, remove: Math.max(0, region.y - top - reserve) };
  });
  const y = (at: number) => {
    let moved = 0;
    for (const { top, bottom, remove } of corridors) {
      if (at <= top) break;
      moved += at >= bottom ? remove : ((at - top) / (bottom - top)) * remove;
    }
    return at - moved;
  };
  const rect = <T extends Rect>(part: T): T => ({
    ...part,
    y: y(part.y + part.h / 2) - part.h / 2,
  });
  const point = ([x, at]: Point): Point => [x, y(at)];
  const packed: Layout = {
    ...layout,
    fitReceiptsOnPaper: true,
    height: y(layout.height),
    boxes: layout.boxes.map((box) => ({
      ...rect(box),
      cy: y(box.cy),
      ...(box.slot ? { slot: rect(box.slot) } : {}),
    })),
    regions: layout.regions.map((region) => ({ ...rect(region), header: rect(region.header) })),
    edges: layout.edges.map((edge) => ({
      ...edge,
      points: edge.points.map(point),
      ...(edge.sections ? { sections: edge.sections.map((section) => section.map(point)) } : {}),
      ...(edge.settle ? { settle: point(edge.settle) } : {}),
      ...(edge.wait ? { wait: point(edge.wait) } : {}),
    })),
    labels: layout.labels.map(rect),
    ...(layout.imageNumbers
      ? {
          imageNumbers: layout.imageNumbers.map((number) => {
            const edge = number.edge;
            return {
              ...number,
              at: point(number.at),
              ...(edge ? { edge: { ...edge, leg: [point(edge.leg[0]), point(edge.leg[1])] } } : {}),
            };
          }),
        }
      : {}),
    badges: layout.badges.map((badge) => ({ ...badge, y: y(badge.y) })),
    actions: layout.actions.map(rect),
    ...(layout.receipts
      ? {
          receipts: layout.receipts.map((receipt) => ({
            ...rect(receipt),
            leader: [point(receipt.leader[0]), point(receipt.leader[1])],
          })),
        }
      : {}),
  };
  const bottom = Math.max(
    ...[...packed.boxes, ...packed.regions, ...packed.labels].map((part) => part.y + part.h),
    ...packed.edges.flatMap((edge) => edge.points.map(([, at]) => at)),
    ...(packed.imageNumbers ?? []).map(({ at }) => at[1] + numberLook().radius),
  );
  packed.height = bottom + READER_LOOK.padding / scale;
  return packed;
}
