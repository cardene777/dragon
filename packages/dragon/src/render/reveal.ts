import type { Layout, Point } from "../layout/scene";
import { type DiagramModel } from "../schema";
import { currentDesign } from "../look/design";
import { EASE } from "../look/values";
import type { EdgeTime, Span, Timeline } from "../timeline";
import type { Frame, Playback } from "./motion";
import type { Ctx } from "./parts";
import { r1 } from "./round";

export interface Arrival {
  step: number;
  event: number;
  from?: string;
  to?: string;
  stageFrom?: string;
  stageTo?: string;
  branch?: string;
  opens?: true;
  departAt?: number;
  arrivesAt?: number;
}
export interface RevealWave {
  start: number;
  end: number;
  events: Arrival[];
}
export interface Reveal {
  waves: RevealWave[];
  restore: number;
}

export const atEvent = (
  plan: Reveal | undefined,
  step: number,
  event: number,
): RevealWave | undefined =>
  plan?.waves.find((wave) => wave.events.some((ref) => ref.step === step && ref.event === event));

export function nativePlayback(timeline: Timeline): Playback | undefined {
  const look = currentDesign().reveal;
  const still = timeline.stills.at(-1);
  if (!look || timeline.reveal || !still) return undefined;
  const beats = Math.max(timeline.steps.length, timeline.edges.length);
  const duration = Math.max(
    look.shortest,
    Math.min(look.longest, look.lead + beats * (look.move + look.gap) + look.restore),
  );
  return { still, duration, restore: look.restore };
}

/** The player and SVG report the same seconds when native events are played once. */
export function playbackTimeline(timeline: Timeline, playback: Playback): Timeline {
  const { still, duration } = playback;
  const at = (time: number) => Math.min(1, time / still) * duration;
  const span = <T extends Span>(time: T): T => ({
    ...time,
    start: at(time.start),
    end: at(time.end),
  });
  const keys = (frames: [number, number][]): [number, number][] =>
    frames.filter(([time]) => time <= still).map(([time, value]) => [at(time), value]);
  return {
    handPlayback: true,
    total: duration,
    last: duration,
    steps: timeline.steps.map(span),
    edges: timeline.edges.map((time) => ({ ...span(time), drawn: at(time.drawn) })),
    carriers: timeline.carriers.map((time) => ({
      ...span(time),
      depart: at(time.depart),
      arrive: at(time.arrive),
    })),
    labels: timeline.labels.map((time) => ({
      ...span(time),
      ...(time.after ? { after: span(time.after) } : {}),
      ...(time.again ? { again: span(time.again) } : {}),
    })),
    badges: timeline.badges.map((badge) => ({ ...badge, appears: at(badge.appears) })),
    events: timeline.events.map((event) => ({ ...event, at: at(event.at) })),
    stills: timeline.stills.map(at),
    ...(timeline.whole ? { whole: span(timeline.whole) } : {}),
    ...(timeline.states
      ? {
          states: timeline.states.map((state) => ({
            ...state,
            lit: state.lit.map(span),
            ...(state.done === undefined ? {} : { done: at(state.done) }),
          })),
        }
      : {}),
    ...(timeline.marks
      ? {
          marks: timeline.marks.map((mark) => ({
            ...mark,
            depart: at(mark.depart),
            arrive: at(mark.arrive),
          })),
        }
      : {}),
    ...(timeline.needle ? { needle: keys(timeline.needle) } : {}),
    ...(timeline.units
      ? { units: timeline.units.map((unit) => ({ ...unit, passed: at(unit.passed) })) }
      : {}),
    ...(timeline.meters
      ? { meters: timeline.meters.map((meter) => ({ ...meter, keys: keys(meter.keys) })) }
      : {}),
    ...(timeline.tasks
      ? { tasks: timeline.tasks.map((task) => ({ ...task, keys: keys(task.keys) })) }
      : {}),
  };
}

/** Keep the timing of established parts while sharing the handwritten box emphasis. */
export function nativeObjectReveal(
  layout: Layout,
  timeline: Timeline,
  playback: Playback | undefined,
  precise = false,
): Reveal | undefined {
  if (!playback || !layout.boxes.length || !layout.edges.length) return undefined;
  const waves: RevealWave[] = [];
  for (const time of [...timeline.edges].sort((a, b) => a.start - b.start)) {
    const route = layout.edges.find((edge) => edge.step === time.step && edge.event === time.event);
    if (!route) continue;
    const event = {
      step: time.step,
      event: time.event,
      from: route.from,
      to: route.to,
      ...(precise ? { departAt: time.start, arrivesAt: time.drawn } : {}),
    };
    const current = waves.at(-1);
    if (current && time.start < current.end - 0.005) {
      current.events.push(event);
      current.end = Math.max(current.end, time.drawn);
    } else {
      waves.push({ start: time.start, end: time.drawn, events: [event] });
    }
  }
  if (!waves.length) return undefined;
  return {
    waves,
    restore: Math.max(
      waves.at(-1)!.end,
      playback.still * (1 - playback.restore / playback.duration),
    ),
  };
}

/** Keep authored steps. Within a parallel step, consumers wait for all producers. */
export function revealTimeline(model: DiagramModel, layout: Layout, timeline: Timeline): Timeline {
  const look = currentDesign().reveal;
  if (!look || !layout.reveal) return timeline;
  const dependencies = new Map(layout.edges.map((edge) => [`${edge.step}:${edge.event}`, edge]));
  const rounds: { step: number; events: Arrival[] }[] = [];
  for (const [step, original] of model.steps.entries()) {
    let todo: Arrival[] = original.events.flatMap<Arrival>((event, index) => {
      if (event.type === "edge") {
        const route = dependencies.get(`${step}:${index}`);
        return [
          {
            step,
            event: index,
            from: event.from,
            to: event.to,
            ...(route?.stageFrom ? { stageFrom: route.stageFrom } : {}),
            ...(route?.stageTo ? { stageTo: route.stageTo } : {}),
          },
        ];
      }
      if (event.type === "commit")
        return [{ step, event: index, to: event.id, branch: event.branch }];
      if (event.type === "branch")
        return [
          {
            step,
            event: index,
            from: event.from,
            to: event.branch,
            branch: event.branch,
            opens: true,
          },
        ];
      return [];
    });
    if (!todo.length && layout.receipts?.some((receipt) => receipt.step === step)) {
      const owner = layout.receipts.find((receipt) => receipt.step === step)!.owner;
      todo = [{ step, event: -1, from: owner }];
    }
    while (todo.length) {
      const destinations = new Set(todo.map((move) => move.stageTo ?? move.to));
      const [first, second] = todo;
      const forkAndRecord =
        first?.opens && second && second.branch === first.branch && !second.opens;
      let events =
        layout.reveal === "serial"
          ? todo.slice(0, forkAndRecord ? 2 : 1)
          : todo.filter((move) => !destinations.has(move.stageFrom ?? move.from));
      if (!events.length) events = todo.slice(0, 1);
      if (layout.reveal === "ordered") {
        const origin = events[0]!.stageFrom ?? events[0]!.from;
        events =
          origin === undefined
            ? events.slice(0, 1)
            : (events.length === 1 && destinations.has(origin) ? todo : events).filter(
                (move) => (move.stageFrom ?? move.from) === origin,
              );
      }
      rounds.push({ step, events });
      todo = todo.filter((event) => !events.includes(event));
    }
    if (!rounds.some((round) => round.step === step)) rounds.push({ step, events: [] });
  }
  if (!rounds.length) return timeline;
  const hold = layout.revealHold ?? look.hold;
  const receiptWait =
    look.receipt.lead + look.receipt.paper + look.receipt.hold + look.receipt.exit;
  const receiptSteps = new Set(layout.receipts?.map((receipt) => receipt.step));
  const receiptTime = receiptSteps.size * receiptWait;
  const window =
    (layout.revealLimit ?? look.longest) - look.lead - hold - look.restore - receiptTime;
  const available = receiptTime
    ? Math.max(rounds.length * (look.minimum + look.minGap), window)
    : window;
  const gap = Math.min(
    look.gap,
    Math.max(
      look.minGap,
      (available - rounds.length * look.minimum) / Math.max(1, rounds.length - 1),
    ),
  );
  const duration = Math.min(look.move, (available - (rounds.length - 1) * gap) / rounds.length);
  if (duration < look.minimum - 0.001) return timeline;
  let now = look.lead;
  const waves: RevealWave[] = rounds.map((round, index) => {
    const weight = Math.max(
      1,
      ...round.events.map(
        (event) => dependencies.get(`${event.step}:${event.event}`)?.revealWeight ?? 1,
      ),
    );
    const move = Math.min(layout.revealMaxMove ?? duration, duration * weight);
    const wave = { start: now, end: now + move, events: round.events };
    const lastOfStep = rounds[index + 1]?.step !== round.step;
    now = wave.end + gap + (lastOfStep && receiptSteps.has(round.step) ? receiptWait : 0);
    return wave;
  });
  const end = waves.at(-1)!.end;
  const total = Math.max(
    look.shortest,
    end + hold + look.restore + (receiptSteps.has(rounds.at(-1)!.step) ? receiptWait : 0),
  );
  const reveal = { waves, restore: total - look.restore };
  const steps = model.steps.map((_, i) => {
    const first = rounds.findIndex((round) => round.step === i);
    return {
      start: i === 0 ? 0 : waves[first]!.start,
      end:
        i === model.steps.length - 1
          ? total
          : waves[rounds.findIndex((round) => round.step === i + 1)]!.start,
    };
  });
  const remap = (edge: EdgeTime): EdgeTime => {
    const wave = atEvent(reveal, edge.step, edge.event);
    const span = steps[edge.step]!;
    return {
      ...edge,
      start: wave?.start ?? span.start,
      drawn: wave?.end ?? span.end,
      end: span.end,
    };
  };
  const edges = timeline.edges.map(remap);
  return {
    ...timeline,
    steps,
    total,
    last: total,
    reveal,
    edges,
    carriers: [],
    marks: [],
    labels: timeline.labels.map((label) => ({
      ...label,
      start: atEvent(reveal, label.step, label.event)?.start ?? steps[label.step]!.start,
      end: total,
    })),
    badges: timeline.badges.map((badge) => ({ ...badge, appears: steps[badge.step]!.start })),
    events: timeline.events.map((event) => ({
      ...event,
      at:
        atEvent(reveal, event.step, event.event)?.end ??
        edges.filter((edge) => edge.step === event.step && edge.event < event.event).at(-1)
          ?.drawn ??
        steps[event.step]!.start,
    })),
    stills: steps.map((span, i) => (i === steps.length - 1 ? total : span.end - 0.005)),
  };
}

/** A source lights on departure. A destination keeps its earlier opacity until arrival. */
export function revealObject(
  ctx: Ctx,
  markup: string,
  ids: readonly string[],
  center?: Point,
  initial = false,
  backing?: string,
): string {
  const frames = objectInkFrames(ctx, ids, center, initial);
  if (!frames.length) return markup;
  const origin = center ? `transform-origin:${r1(center[0])}px ${r1(center[1])}px;` : "";
  if (backing) {
    // Blend the original paint with solid paper inside the same moving outline.
    const track = (property: "transform" | "opacity"): Frame[] =>
      frames.map(([time, props, ease]) => [
        time,
        props[property] === undefined ? {} : { [property]: props[property] },
        ease,
      ]);
    const ink = `<g class="dg-a" data-reveal="object" style="${ctx.m.kf(track("opacity"))}">${markup}</g>`;
    const motion = center ? ` class="dg-a" style="${origin}${ctx.m.kf(track("transform"))}"` : "";
    return `<g data-box-motion=""${motion}>${backing}${ink}</g>`;
  }
  return `<g class="dg-a" data-reveal="object" style="${origin}${ctx.m.kf(frames)}">${markup}</g>`;
}

export function revealRegion(
  ctx: Ctx,
  markup: string,
  ids: readonly string[],
  stayLit = false,
): string {
  const look = currentDesign().reveal;
  if (!stayLit || !look || !ctx.t.reveal) return revealObject(ctx, markup, ids);
  const at = ctx.t.reveal.waves.flatMap((wave) =>
    wave.events.flatMap((event) => {
      const entries: number[] = [];
      if (event.from && ids.includes(event.from)) entries.push(event.departAt ?? wave.start);
      if (event.to && ids.includes(event.to)) entries.push(event.arrivesAt ?? wave.end);
      return entries;
    }),
  );
  const first = Math.min(ctx.t.reveal.restore, ...at);
  const ink = ctx.m.kf([
    [0, { opacity: look.faint }],
    [first, { opacity: look.faint }],
    [first + look.arrive, { opacity: 1 }],
    [ctx.m.finish, { opacity: 1 }],
  ]);
  return `<g class="dg-a" data-reveal="region" style="${ink}">${markup}</g>`;
}

export function objectInkFrames(
  ctx: Ctx,
  ids: readonly string[],
  center?: Point,
  initial = false,
): Frame[] {
  const plan = ctx.t.reveal ?? ctx.objectReveal;
  const look = currentDesign().reveal;
  if (!plan || !look) return [];
  const chosen = new Set(ids);
  const size = (n: number) => ({ transform: `scale(${n})` });
  const frames: Frame[] = [[0, { opacity: look.faint, ...(center ? size(1) : {}) }]];
  let previous: number = look.faint;
  for (const [index, wave] of plan.waves.entries()) {
    const next = plan.waves[index + 1];
    const departure = wave.events.find((event) => event.from && chosen.has(event.from));
    const arriving = wave.events.find((event) => event.to && chosen.has(event.to));
    const departAt = departure?.departAt ?? wave.start;
    const arrivesAt = arriving?.arrivesAt ?? wave.end;
    const rise = Math.min(
      look.arrive,
      next ? Math.max(0.01, next.start - arrivesAt - 0.004) : look.arrive,
    );
    const destination = arriving !== undefined;
    const source =
      departure !== undefined &&
      !(arriving?.departAt !== undefined && arriving.departAt < departAt && arrivesAt >= departAt);
    if (source || (initial && index === 0)) {
      frames.push([departAt - 0.002, { opacity: previous }], [departAt, { opacity: look.full }]);
      previous = look.full;
    }
    if (destination && !source) {
      frames.push(
        [arrivesAt, { opacity: previous }, EASE.out],
        [arrivesAt + rise, { opacity: look.full }],
      );
      const contacts = center
        ? ctx.arrivalRoutes?.filter((edge) => chosen.has(edge.to))
        : undefined;
      const arrival = contacts?.find((edge) => atEvent(plan, edge.step, edge.event) === wave);
      const contact = arrival?.points.at(-1);
      const side = (points: Point[]) => {
        const [x, y] = points.at(-1)!;
        const [a, b] = points.at(-2)!;
        return Math.abs(x - a) >= Math.abs(y - b) ? `x${Math.sign(x - a)}` : `y${Math.sign(y - b)}`;
      };
      const multipleSides =
        arrival && contacts?.some((edge) => side(edge.points) !== side(arrival.points));
      const peak =
        center && contact
          ? {
              transform: `translate(${r1((contact[0] - center[0]) * (1 - look.scale))}px,${r1((contact[1] - center[1]) * (1 - look.scale))}px) scale(${look.scale})`,
            }
          : size(look.scale);
      if (center && !multipleSides)
        frames.push(
          [arrivesAt, size(1), EASE.out],
          [arrivesAt + rise, peak, EASE.inOut],
          [arrivesAt + rise * 2, size(1)],
        );
      previous = look.full;
    }
    const nextActive = next?.events.some(
      (event) => (event.from && chosen.has(event.from)) || (event.to && chosen.has(event.to)),
    );
    if (
      next &&
      !nextActive &&
      previous === look.full &&
      (source || destination || (initial && index === 0))
    ) {
      frames.push(
        [next.start - 0.002, { opacity: look.full }],
        [next.start, { opacity: look.done }],
      );
      previous = look.done;
    }
  }
  frames.push(
    [plan.restore, { opacity: previous }, EASE.inOut],
    [ctx.objectReveal ? (ctx.t.stills.at(-1) ?? ctx.m.total) : ctx.m.total, { opacity: look.full }],
  );
  return frames;
}

/** One opacity track for a part, independent of its geometry or value track. */
export function phaseFrames(
  begin: number,
  done: number | undefined,
  restore: number,
  finish: number,
  initial: number = currentDesign().reveal!.faint,
): Frame[] {
  const look = currentDesign().reveal!;
  const frames: Frame[] = [[0, { opacity: initial }]];
  const active = Math.min(restore, Math.max(0, begin));
  if (active > 0) frames.push([Math.max(0, active - 0.002), { opacity: initial }]);
  frames.push([active, { opacity: look.full }]);
  const rest = done !== undefined && done > active && done < restore;
  if (rest) frames.push([done - 0.002, { opacity: look.full }], [done, { opacity: look.done }]);
  frames.push([Math.max(active, restore), { opacity: rest ? look.done : look.full }, EASE.inOut]);
  frames.push([finish, { opacity: look.full }]);
  return frames;
}

export function partInk(ctx: Ctx, begin: number, done?: number, initial?: number): string {
  const restore = ctx.t.reveal?.restore ?? ctx.m.restoring;
  return ctx.m.kf(phaseFrames(begin, done, restore, ctx.m.finish, initial));
}

/** Parts with repeated work keep their completed ink between activity windows. */
export function activityInk(ctx: Ctx, windows: readonly [number, number][]): string {
  const look = currentDesign().reveal!;
  const end = ctx.m.restoring;
  const merged: [number, number][] = [];
  for (const [from, to] of [...windows].sort(([a], [b]) => a - b)) {
    if (from >= end || to <= from) continue;
    const previous = merged.at(-1);
    if (previous && previous[1] + look.activityHandoff * ctx.m.clockScale >= from)
      previous[1] = Math.max(previous[1], to);
    else merged.push([from, to]);
  }
  const frames: Frame[] = [[0, { opacity: look.faint }, "step-end"]];
  let rest: number = look.faint;
  for (const [from, to] of merged) {
    frames.push([from, { opacity: look.full }, "step-end"]);
    rest = look.full;
    if (to < end) {
      frames.push([to, { opacity: look.done }, "step-end"]);
      rest = look.done;
    }
  }
  frames.push([end, { opacity: rest }, EASE.inOut], [ctx.m.finish, { opacity: look.full }]);
  return ctx.m.kf(frames);
}

export function partReveal(
  ctx: Ctx,
  kind: string,
  markup: string,
  begin: number,
  done?: number,
  initial?: number,
): string {
  if (!ctx.paper) return markup;
  const restore = ctx.t.reveal?.restore ?? ctx.m.restoring;
  const active = Math.min(restore, Math.max(0, begin));
  if (ctx.pagePlayback && ["wire", "tip", "arrival", "path"].includes(kind)) {
    if (active === restore)
      return `<g class="dg-a" data-reveal="${kind}" style="${unusedWireInk(ctx)}">${markup}</g>`;
    initial ??= 0;
  }
  const completed = done !== undefined && done > active && done < restore ? done : "";
  return `<g class="dg-a" data-reveal="${kind}" data-phase-start="${active}" data-phase-done="${completed}" data-phase-restore="${restore}" data-phase-clock="${ctx.m.clockScale}" style="${partInk(ctx, begin, done, initial)}">${markup}</g>`;
}

export function unusedWireInk(ctx: Ctx): string {
  const restore = ctx.t.reveal?.restore ?? ctx.m.restoring;
  const look = currentDesign().reveal!;
  return ctx.m.kf([
    [0, { opacity: 0 }, "step-end"],
    [restore, { opacity: look.faint }, EASE.inOut],
    [ctx.m.finish, { opacity: look.full }],
  ]);
}

/** Alternate values of the same part have disjoint visibility windows. */
export function sceneInk(ctx: Ctx, ranges: readonly [number, number][]): string {
  const frames: Frame[] = [[0, { opacity: 0 }, "step-end"]];
  for (const [from, to] of ranges) {
    frames.push([from, { opacity: 1 }, "step-end"]);
    if (to < ctx.m.finish) frames.push([to, { opacity: 0 }, "step-end"]);
  }
  return ctx.m.kf(frames);
}

/** The line is visible at rest. On departure the same path is drawn from its origin. */
export function penInk(ctx: Ctx, start: number, end: number, done?: number): string {
  const restore = ctx.t.reveal?.restore ?? ctx.m.restoring;
  return ctx.m.kf([
    ...phaseFrames(start, done, restore, ctx.m.finish, ctx.pagePlayback ? 0 : undefined),
    [0, { "stroke-dashoffset": 0 }],
    [Math.max(0, start - 0.002), { "stroke-dashoffset": 0 }],
    [start, { "stroke-dashoffset": 1 }, EASE.inOut],
    [end, { "stroke-dashoffset": 0 }],
    [ctx.m.finish, { "stroke-dashoffset": 0 }],
  ]);
}

/** A single painted path. The mask gives the undrawn part its waiting opacity. */
export function penMask(
  ctx: Ctx,
  id: string,
  d: string,
  start: number,
  end: number,
  width: number,
  attributes = "",
  easing: string = EASE.inOut,
  groundInk: number = ctx.pagePlayback ? 0 : currentDesign().reveal!.faint,
): string {
  const { m } = ctx;
  if (end <= start) return "";
  const area = 'x="-100%" y="-100%" width="300%" height="300%"';
  const ground = m.kf([
    [0, { opacity: 1 }, "step-end"],
    [start, { opacity: groundInk }, "step-end"],
    [end, { opacity: 1 }],
  ]);
  const trace = m.kf([
    [0, { "stroke-dashoffset": 1 }],
    [start, { "stroke-dashoffset": 1 }, easing],
    [end, { "stroke-dashoffset": 0 }],
  ]);
  return `<mask id="${id}" maskUnits="userSpaceOnUse" ${area}><rect class="dg-a" ${area} fill="white" style="${ground}"/><path class="dg-a"${attributes} fill="none" stroke="white" stroke-width="${width}" pathLength="1" stroke-dasharray="1 1" d="${d}" style="${trace}"/></mask>`;
}

export function revealInk(
  ctx: Ctx,
  wave: RevealWave,
  start = wave.start,
  alpha: number = currentDesign().reveal!.faint,
  lineEnd?: number,
): string {
  const plan = ctx.t.reveal!;
  const next = plan.waves[plan.waves.indexOf(wave) + 1];
  return lineEnd === undefined
    ? ctx.m.kf(phaseFrames(start, next?.start, plan.restore, ctx.m.finish, alpha))
    : penInk(ctx, start, lineEnd, next?.start);
}
