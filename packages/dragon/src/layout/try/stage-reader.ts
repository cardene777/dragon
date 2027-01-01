import {
  operationBoard,
  operationTile,
  operationWire,
  type OperationLink,
} from "../../blocks/box/operation";
import { panel } from "../../blocks/box/panel";
import {
  linesAt,
  measured,
  pictureTop,
  px,
  rowsOf,
  type PicturePart,
} from "../../blocks/box/picture";
import type { DetailFacts } from "../../blocks/pop/reader-fields";
import type { Point, Rect } from "../scene";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import {
  pressSteps,
  stageBoards,
  stageEvents,
  startPicks,
  type Board,
  type StageSpec,
} from "../../stage";
import type { NotationLang } from "../../words";
import type { TryLayout } from "../../kinds/try/layout";

const look = READER_LOOK;
const bottom = (r: Rect) => r.y + r.h;
const middle = (r: Rect) => r.x + r.w / 2;

function hasLedger(spec: StageSpec) {
  return (
    spec.groups.some((g) => g.boxes.some((box) => box.rows !== undefined)) ||
    spec.script.some((scene) => scene.lines.some((line) => line.type === "ledger"))
  );
}

const wideLetter = "[\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー]";
const mixedSpacing = new RegExp(
  `(?<=${wideLetter}) +(?=[A-Za-z0-9])|(?<=[A-Za-z0-9]) +(?=${wideLetter})`,
  "gu",
);

export function stageReader(diagram: DiagramModel, base: TryLayout, lang: NotationLang) {
  const spec = diagram.try?.stage;
  const stage = base.stage;
  if (!spec || !stage || (!stage.inspect && !hasLedger(spec))) return undefined;
  if (stage.inspect && stage.inspect.geom.kind !== "circuit") return undefined;
  const current = stage.states.at(-1);
  const preview = !current || current.waiting;
  const shown = preview ? pressSteps(spec, startPicks(spec), 1, lang) : diagram.steps;
  const result = preview ? stageBoards(spec, shown, lang).at(-1)! : current;
  const at = (step: number) => (preview ? 0 : Math.max(0, step));
  const last = at(shown.length - 1);
  const reading = (text?: string) =>
    lang === "ja" && !stage.inspect ? text?.replace(mixedSpacing, "") : text;
  const width = px(look.width);
  const pad = px(look.padding);
  const gap = px(look.operation.gap);
  const inset = px(look.parts.box.padding);
  const h = px(look.parts.box.noteHeight);
  const head = px(look.panel.head);
  const row = px(look.panel.row);
  const top = pictureTop();
  const parts: PicturePart[] = [];
  const facts: DetailFacts[] = [];
  const links: OperationLink[] = [];
  const group = (id: string, name: string, box: Rect, note?: string) => {
    parts.push({
      id,
      box,
      beat: 0,
      touch: { ...box, h: head },
      tone: "outline",
      weight: look.operation.groupStroke,
      words: [
        ...linesAt([name], box.x + inset, box.y + head / 2, "name"),
        ...linesAt(
          note ? [note] : [],
          box.x + inset * 2 + measured(name, "name"),
          box.y + head / 2,
          "note",
        ),
      ],
    });
    facts.push({ id, name, note });
  };
  const connect = (
    from: string,
    to: string,
    points: Point[],
    step: number,
    label?: string,
    number?: number,
    labelAt?: Point,
  ) => {
    const link = { from, to, points, step: at(step), event: links.length, label };
    links.push(link);
    parts.push(
      operationWire(link, at(step), {
        number,
        labelAt,
        ...(number === undefined ? {} : { centerNumberLabel: true }),
      }),
    );
  };
  let end = top;
  if (stage.inspect) {
    const { inspect, from, at: target, to } = stage.inspect;
    const marks = result.inspect;
    const left = from ? px(look.parts.box.minWidth) + gap : 0;
    const right = to ? px(look.parts.box.minWidth) + gap : 0;
    const box = { x: pad + left, y: top, w: width - 2 * pad - left - right, h: head + h + inset };
    const failed = marks?.tests.indexOf("ng") ?? -1;
    const reason = rowsOf(inspect.tests[failed]?.why, "note", box.w - 2 * inset);
    if (reason.length) box.h += row * reason.length;
    group(target.id, target.name, box, target.over);
    const targetFact = facts.at(-1)!;
    targetFact.note = target.note;
    const count = inspect.tests.length;
    const tileW = (box.w - 2 * inset - gap * (count - 1)) / Math.max(1, count);
    const y = box.y + head;
    inspect.tests.forEach((test, i) => {
      const id = target.id + "/" + i;
      const tile = { x: box.x + inset + i * (tileW + gap), y, w: tileW, h };
      const mark = failed < 0 || i <= failed ? marks?.tests[i] : undefined;
      const beat = at(
        shown.findIndex((step) =>
          stageEvents(step).some((event) => event.type === "probe" && event.n === i),
        ),
      );
      const overlays = operationTile({ id, name: test.name }, tile, {
        center: true,
        beat,
        number: i + 1,
        ...(mark === "ng" ? { role: "rose" as const } : {}),
      });
      parts.push(...overlays.map((part) => (mark ? part : { ...part, dashed: true })));
      if (mark)
        parts.push({
          id: id + "/mark",
          detailId: id,
          beat,
          role: paintColorOf(mark === "ok" ? "blue" : "rose"),
          mark: { type: mark === "ok" ? "pass" : "fail", x: middle(tile), y: bottom(tile) - inset },
        });
      facts.push({ id, name: test.name, note: test.text, container: target.id });
    });
    if (reason.length)
      parts.push({
        id: "failure",
        detailId: target.id,
        beat: last,
        words: linesAt(reason, box.x + inset, y + h + (row * reason.length) / 2, "note").map(
          (word) => ({ ...word, tint: "rose" }),
        ),
      });
    const wireY = y + h / 2;
    if (from) {
      parts.push(...operationTile(from, { x: pad, y, w: left - gap, h }, { center: true }));
      facts.push({ id: from.id, name: from.name, note: from.note });
      connect(
        from.id,
        target.id,
        [
          [box.x - gap, wireY],
          [box.x, wireY],
        ],
        0,
      );
    }
    if (to) {
      const x = box.x + box.w + gap;
      parts.push(
        ...operationTile(
          { ...to, sub: result.inspect?.verdict?.word ?? to.note },
          { x, y, w: right - gap, h },
          { center: true, textLeading: look.operation.titleRow },
        ),
      );
      facts.push({ id: to.id, name: to.name, note: to.note });
      connect(
        target.id,
        to.id,
        [
          [x - gap, wireY],
          [x, wireY],
        ],
        shown.length - 1,
      );
    }
    end = bottom(box);
  } else {
    const seats = new Map<string, Rect>();
    const bandByBox = new Map<string, number>();
    const ledgerBeats = new Map<string, Map<string, number>>();
    let round = 0;
    shown.forEach((step, i) => {
      for (const event of stageEvents(step)) {
        if (event.type === "round") round = i;
        if (event.type !== "ledger") continue;
        for (const id of event.at) {
          const entries = ledgerBeats.get(id) ?? new Map<string, number>();
          entries.set(event.text, at(i));
          ledgerBeats.set(id, entries);
        }
      }
    });
    const bands = [
      ...(spec.boxes?.length ? [{ name: "", boxes: spec.boxes }] : []),
      ...spec.groups,
    ];
    const passes = shown.flatMap((step, i) =>
      i < round
        ? []
        : stageEvents(step).flatMap((event) =>
            event.type === "pass" ? [{ ...event, step: i }] : [],
          ),
    );
    bands.forEach((band, index) => band.boxes.forEach((box) => bandByBox.set(box.id, index)));
    const gapOf = (a: string, b: string) => Math.min(bandByBox.get(a) ?? 0, bandByBox.get(b) ?? 0);
    const routeGap = px(look.operation.branchGap);
    const captionGap = px(look.operation.fieldRow + look.operation.clearance);
    const portGap = px(look.allot.port);
    bands.forEach((band, index) => {
      const id = "group/" + index;
      const bandW = width - 2 * pad;
      const tileW =
        (bandW - 2 * inset - gap * (band.boxes.length - 1)) / Math.max(1, band.boxes.length);
      const tileH = Math.max(
        h,
        ...band.boxes.map((item) => {
          const b = result.boxes[item.id];
          return (
            head +
            inset +
            row * ((b?.rows.length ?? 0) + Number(Boolean(b?.status)) + Number(Boolean(item.note)))
          );
        }),
      );
      const sole = band.boxes.length === 1 ? band.boxes[0] : undefined;
      const enclosed =
        !!band.name &&
        (!sole || band.name !== (result.boxes[sole.id]?.name ?? sole.name ?? sole.id));
      const topRoom = enclosed ? head : 0;
      const footRoom = enclosed ? inset : 0;
      if (enclosed)
        group(id, band.name, { x: pad, y: end, w: bandW, h: topRoom + tileH + footRoom });
      band.boxes.forEach((item, col) => {
        const state = result.boxes[item.id];
        const name = state?.name ?? item.name ?? item.id;
        const box = { x: pad + inset + col * (tileW + gap), y: end + topRoom, w: tileW, h: tileH };
        seats.set(item.id, box);
        parts.push(
          ...panel({ id: item.id, name, side: item.over }, box).map((part) => ({
            ...part,
            detailParent: id,
          })),
        );
        let y = box.y + head + row / 2;
        const entry = (
          text: string,
          key: string,
          beat: number,
          tint?: Board["boxes"][string]["color"],
        ) => {
          parts.push({
            id: item.id + "/" + key,
            detailId: item.id,
            beat,
            words: linesAt(
              rowsOf(reading(text), "note", box.w - 2 * inset),
              box.x + inset,
              y,
              "note",
            ).map((word) => ({ ...word, tint })),
          });
          y += row;
        };
        if (item.note) entry(item.note, "note", 0);
        state?.rows.forEach((line, i) =>
          entry(line.text, String(i), ledgerBeats.get(item.id)?.get(line.text) ?? 0),
        );
        if (state?.status) entry(state.status, "status", last, state.color);
        facts.push({ id: item.id, name, note: item.note, container: id });
      });
      const routes = passes.filter((pass) =>
        pass.to.some((to) => gapOf(pass.from, to) === index),
      ).length;
      end +=
        topRoom +
        tileH +
        footRoom +
        (index < bands.length - 1 ? routeGap + Math.max(gap, routes * captionGap) : 0);
    });
    const routes = passes.flatMap((pass) =>
      pass.to.flatMap((to, branch) => {
        const a = seats.get(pass.from);
        const b = seats.get(to);
        if (!a || !b) return [];
        const lane = gapOf(pass.from, to);
        const neighbors = passes.filter((item) =>
          item.to.some((dest) => gapOf(item.from, dest) === lane),
        );
        const index = neighbors.indexOf(pass);
        const down = a.y < b.y;
        const fromY = down ? bottom(a) : a.y;
        const toY = down ? b.y : bottom(b);
        const route = (fromY + toY) / 2 + (index - (neighbors.length - 1) / 2) * captionGap;
        const port = (id: string, seat: Rect) => {
          const attached = neighbors.filter((item) => item.from === id || item.to.includes(id));
          return middle(seat) + (attached.indexOf(pass) - (attached.length - 1) / 2) * portGap;
        };
        const x1 = port(pass.from, a);
        const x2 = port(to, b);
        const points: Point[] =
          x1 === x2
            ? [
                [x1, fromY],
                [x2, toY],
              ]
            : [
                [x1, fromY],
                [x1, route],
                [x2, route],
                [x2, toY],
              ];
        return [{ pass, to, branch, route, x1, x2, points }];
      }),
    );
    routes.forEach(({ pass, to, branch, route, x1, x2, points }) => {
      const message = branch === 0 ? reading(pass.label) : undefined;
      const target = (x1 + x2) / 2;
      const radius = px(look.parts.number.diameter + look.parts.number.gap) / 2;
      const half = measured(message, "edge") / 2 + radius;
      const offset = px(look.operation.clearance);
      const vertical = points.length === 2;
      const labelY = route - (vertical ? 0 : offset * 2);
      const crossings = routes
        .flatMap((other) =>
          other.points.slice(1).flatMap(([x, y], i) => {
            const [beforeX, beforeY] = other.points[i]!;
            return x === beforeX &&
              Math.min(y, beforeY) < labelY + offset &&
              Math.max(y, beforeY) > labelY - px(look.type.edge)
              ? [x]
              : [];
          }),
        )
        .sort((a, b) => a - b);
      const bounds = [pad, ...crossings, width - pad];
      const slots = bounds.slice(1).flatMap((right, i) => {
        const left = bounds[i]! + half + offset;
        const end = right - half - offset;
        return left <= end ? [Math.max(left, Math.min(end, target))] : [];
      });
      slots.sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
      connect(
        pass.from,
        to,
        points,
        pass.step,
        message,
        branch === 0 ? pass.step - round + 1 : undefined,
        vertical ? undefined : [slots[0] ?? target, route],
      );
    });
  }
  if (result.answer) {
    const y = end + pad;
    const box = { x: pad, y, w: width - 2 * pad, h: 0 };
    const title = rowsOf(reading(result.answer.text), "name", box.w - 2 * inset);
    const note = rowsOf(reading(result.answer.say), "note", box.w - 2 * inset);
    const line = px(look.operation.fieldRow);
    box.h = (title.length + note.length) * line + 2 * inset;
    parts.push({
      id: "answer",
      beat: last,
      box,
      tone: "paper",
      weight: look.parts.box.stroke,
      words: [
        ...linesAt(title, box.x + inset, y + inset + (title.length * line) / 2, "name"),
        ...linesAt(
          note,
          box.x + inset,
          y + inset + title.length * line + (note.length * line) / 2,
          "note",
        ),
      ],
    });
    end = bottom(box);
  }
  return operationBoard(diagram, width, end + pad, parts, diagram.steps.length, facts, links);
}
