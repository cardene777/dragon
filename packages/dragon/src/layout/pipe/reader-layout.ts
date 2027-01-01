import { barTile, difference, pillarTile } from "./bar-tile";
import { inColumns, numbersWidth } from "../../blocks/box/numbers";
import {
  operationBoard,
  operationTile,
  operationWire,
  type OperationLink,
} from "../../blocks/box/operation";
import {
  measured,
  pictureTop,
  px,
  type PicturePart,
  type PaperWord,
} from "../../blocks/box/picture";
import type { DetailFacts } from "../../blocks/pop/reader-fields";
import { joinWords } from "../../figure-text";
import type { Point, Rect } from "../scene";
import { READER_LOOK } from "../../look/typography";
import { keyOf, tankToken, writtenToken } from "../../pipe-run";
import { pipeBoxPaint, pipeNumberTints, PIPE_PAPER } from "../../look/pipe-paper";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { simulate } from "../../kinds/pipe/layout";

const letters = /-?\d+(?:\.\d+)?/u;
const grouped = (v: string) =>
  v.replace(letters, (n) => {
    const [whole, fraction] = n.split(".");
    return Number(whole).toLocaleString("en-US") + (fraction === undefined ? "" : "." + fraction);
  });
const port = (b: Rect) => b.x + b.w / 2;
const bottom = (b: Rect) => b.y + b.h;
const right = (b: Rect) => b.x + b.w;
const touches = (a: Rect, b: Rect) =>
  a.x < right(b) && right(a) > b.x && a.y < bottom(b) && bottom(a) > b.y;
const segments = (points: readonly Point[]) =>
  points.slice(1).map((b, i) => [points[i]!, b] as const);

/** 記法の呼び出しが列を決め、送金先が枝の高さを決める。戻りは列を作らない。 */
export function pipeReader(diagram: DiagramModel, lang: NotationLang) {
  const word = (ja: string, en: string) => (lang === "ja" ? ja : en);
  const op = READER_LOOK.operation;
  const place = diagram.layout === "across" ? "across" : "down";
  const numbers = diagram.numbers?.place ?? "side";
  const tints = pipeNumberTints(diagram.numbers);
  const P = {
    ...op.pipe,
    ...PIPE_PAPER.labels,
    fieldRow: numbers === "under" ? PIPE_PAPER.numberRows.under : PIPE_PAPER.numberRows.regular,
  };
  const { calls, flows, checks, returns, snaps, tokens } = simulate(diagram, new Set());
  const funds = (from: string, to: string) => flows.some((f) => f.from === from && f.to === to);
  let parties = diagram.boxes.filter((box) => !tokens.has(box.id));
  if (!parties.length) parties = diagram.boxes;
  if (!parties.length) return;
  const known = new Set(parties.map((box) => box.id));
  const requests = calls.filter(
    (call) => known.has(call.from) && known.has(call.to) && !funds(call.from, call.to),
  );
  const moves = flows.filter((flow) => known.has(flow.from) && known.has(flow.to));
  const moved = new Map<string, Set<string>>();
  for (const flow of moves) {
    const next = moved.get(flow.from) ?? new Set<string>();
    next.add(flow.to);
    moved.set(flow.from, next);
  }
  const hubs = new Map([...moved].filter(([, destinations]) => destinations.size > 3));
  const cols = new Map<string, number>();
  const requestIncoming = new Set(requests.map((c) => c.to));
  for (const call of requests) {
    const from = cols.get(call.from) ?? 0;
    cols.set(call.from, from);
    if (!cols.has(call.to)) cols.set(call.to, from + 1);
  }
  if (!cols.size) cols.set(moves[0]?.from ?? parties[0]!.id, 0);
  for (const [owner, items] of hubs) {
    const at = cols.get(owner) ?? 0;
    cols.set(owner, at);
    for (const item of items) if (!requestIncoming.has(item)) cols.set(item, at + 1);
  }
  const most = Math.max(1, ...cols.values());
  for (const move of moves) {
    const at = cols.get(move.from);
    if (at === undefined) continue;
    if (!cols.has(move.to)) cols.set(move.to, hubs.size || at >= most + 1 ? at : at + 1);
  }
  for (const box of parties)
    if (!cols.has(box.id)) cols.set(box.id, Math.max(0, ...cols.values()) + 1);
  const order = new Map<number, string[]>();
  for (const id of cols.keys()) {
    const at = cols.get(id)!;
    const owned = order.get(at) ?? [];
    owned.push(id);
    order.set(at, owned);
  }

  const initial = new Map(
    (diagram.pipe?.holds ?? []).flatMap((hold) =>
      "token" in hold
        ? [[keyOf(hold.box, tankToken(hold.token, hold.tokenId)), hold.amount] as const]
        : [],
    ),
  );
  const last = snaps.at(-1);
  const replayNumbers = (before: string, values: (string | undefined)[]) => {
    const replayValues: NonNullable<PaperWord["replayValues"]> = [
      { step: -1, text: grouped(before) },
    ];
    const replayDiffs: { step: number; value: string }[] = [];
    let previous = before;
    for (const [step, amount] of values.entries()) {
      if (amount === undefined || amount === previous) continue;
      if (
        amount &&
        previous &&
        Number.isFinite(Number(amount)) &&
        Number.isFinite(Number(previous)) &&
        Number(amount) !== Number(previous)
      )
        replayDiffs.push({ step, value: difference(previous, amount, grouped) });
      const text = grouped(amount);
      if (text !== replayValues.at(-1)?.text) replayValues.push({ step, text, atEnd: true });
      previous = amount;
    }
    return { replayValues, replayDiffs };
  };
  const balances = new Map(
    parties.map((box) => [
      box.id,
      [...(last?.balances ?? [])]
        .filter(([key]) => key.startsWith(box.id + "|"))
        .map(([key, amount]) => {
          const before = initial.get(key) ?? "0";
          return {
            name: writtenToken(key.slice(box.id.length + 1)),
            changed: before !== amount,
            value: grouped(amount),
            ...(before !== amount
              ? { before: grouped(before), diff: difference(before, amount, grouped) }
              : {}),
            ...replayNumbers(
              before,
              snaps.map((snap) => snap.balances.get(key) ?? "0"),
            ),
          };
        }),
    ]),
  );
  const answer = (call: (typeof calls)[number]) => {
    const value = returns.find((r) => r.call === call.index)?.value;
    return value && value !== "true" ? value : undefined;
  };
  const asked = (call: (typeof calls)[number]) =>
    call.label ?? diagram.steps[call.step]?.title ?? "";
  const asks =
    (place === "down" || place === "across") && hubs.size
      ? parties
          .map((box) => box.id)
          .filter(
            (id) =>
              requests.some((call) => call.to === id && hubs.has(call.from)) &&
              !requests.some((call) => call.from === id) &&
              !moves.some((move) => move.from === id || move.to === id),
          )
      : [];
  for (const id of asks) {
    const written = [...(last?.values ?? [])].filter(([key]) => key.startsWith(id + "|"));
    const first = (key: string) => {
      const [box, name] = [key.slice(0, key.indexOf("|")), key.slice(key.indexOf("|") + 1)];
      const hold = (diagram.pipe?.holds ?? []).find(
        (hold) => hold.box === box && "name" in hold && hold.name === name,
      );
      return hold && "value" in hold ? String(hold.value) : undefined;
    };
    if (!balances.get(id)!.length)
      balances.set(
        id,
        written.length
          ? written.map(([key, value]) => {
              const before = first(key);
              const numeric =
                before !== undefined &&
                before !== value &&
                !isNaN(Number(before)) &&
                !isNaN(Number(value));
              return {
                name: key.slice(id.length + 1),
                changed: before !== value,
                value: grouped(value),
                ...(numeric
                  ? { before: grouped(before), diff: difference(before, value, grouped) }
                  : {}),
                ...replayNumbers(
                  before ?? "",
                  snaps.map((snap) => snap.values.get(key)),
                ),
              };
            })
          : requests
              .filter((call) => call.to === id)
              .map((call) => ({
                name: asked(call),
                changed: false,
                value: grouped(answer(call) ?? ""),
                replayValues: [],
                replayDiffs: [],
              })),
      );
  }
  const rolled = new Set(
    snaps.flatMap((snap) =>
      [...snap.states]
        .filter(([key, state]) => key.startsWith("f") && state === "rolled")
        .map(([key]) => Number(key.slice(1))),
    ),
  );
  const names = new Map(diagram.boxes.map((box) => [box.id, box.name]));
  const labelOf = (flow: (typeof flows)[number], withResult = true) =>
    joinWords(grouped(flow.amount), names.get(flow.token) ?? flow.token) +
    (withResult && rolled.has(flow.id) ? word("　元に戻った", " (reverted)") : "");
  const labelWidth = (value: string) =>
    (measured(value, "edge") * P.label) / op.pipe.label + px(2 * P.labelPad);
  const pad = px(READER_LOOK.padding);
  const clearance = px(op.clearance);
  const numberRoom = px(READER_LOOK.parts.number.diameter + READER_LOOK.parts.number.gap);
  const rows = new Map<string, Rect>();
  const boxLook = READER_LOOK.parts.box;
  const iconBoxes = new Set(parties.filter((box) => box.icon).map((box) => box.id));
  const iconHeadingRoom = px(2 * boxLook.padding + boxLook.icon + 2 * boxLook.gap);
  const glyphInset = px(boxLook.icon * P.glyphBearing + boxLook.glyph / 2);
  const boxWidth = (id: string) =>
    Math.max(
      px(op.item * 0.76),
      measured(names.get(id), "name") +
        (iconBoxes.has(id) ? Math.max(px(P.labelPad * 5), iconHeadingRoom) : px(P.labelPad * 5)),
      ...(inColumns(numbers)
        ? [numbersWidth(balances.get(id)!, numbers) + px(2 * boxLook.padding)]
        : balances
            .get(id)!
            .map((b) => measured(b.name, "note") + measured(b.value, "note") + px(P.labelPad * 4))),
    );
  const widths = [...order]
    .sort(([a], [b]) => a - b)
    .map(([, ids]) => Math.max(px(op.item * 0.76), ...ids.map(boxWidth)));
  const spaces = widths.slice(1).map((_, col) =>
    Math.max(
      px(P.routeGap),
      ...moves.flatMap((move) => {
        const a = cols.get(move.from)!;
        const b = cols.get(move.to)!;
        return Math.abs(a - b) === 1 && Math.min(a, b) === col
          ? [labelWidth(labelOf(move)) + numberRoom + px(P.neck)]
          : [];
      }),
    ),
  );
  const rails = moves.filter((move) => Math.abs(cols.get(move.from)! - cols.get(move.to)!) > 1);
  const top =
    pictureTop() +
    px(rails.length ? P.railPitch * Math.max(0, rails.length - 1) + P.above : P.port);
  let canvas = Math.max(
    px(READER_LOOK.width),
    widths.reduce((a, b) => a + b, 0) + spaces.reduce((a, b) => a + b, 0) + pad * 2,
  );
  const total = widths.reduce((a, b) => a + b, 0) + spaces.reduce((a, b) => a + b, 0);
  const slack = Math.max(0, (canvas - total - 2 * pad) / Math.max(1, spaces.length));
  for (let i = 0; i < spaces.length; i++) spaces[i] = spaces[i]! + slack;
  let x = pad;
  widths.forEach((width, col) => {
    let y = top;
    for (const id of order.get(col) ?? []) {
      const box = { x, y, w: width, h: px(P.heading + balances.get(id)!.length * P.fieldRow) };
      rows.set(id, box);
      const vertical = moves.some((move) => move.from === id && cols.get(move.to) === col);
      y += box.h + px(vertical ? P.neck + P.labelHeight : P.stack);
    }
    x += width + (spaces[col] ?? 0);
  });
  for (const [id, children] of hubs) {
    const box = rows.get(id)!;
    box.h = Math.max(
      box.h,
      ...[...children].flatMap((child) =>
        rows.has(child) ? [bottom(rows.get(child)!) - box.y] : [],
      ),
    );
  }

  const pairKey = (a: string, b: string) => [a, b].sort().join("|");
  const [hubId, hubKids] = [...hubs][0] ?? [];
  const hubCol = hubId === undefined ? 0 : cols.get(hubId)!;
  const side = hubId === undefined ? [] : (order.get(hubCol + 1) ?? []);
  const kids = side.filter((id) => hubKids!.has(id));
  const bar =
    place === "down" &&
    hubId !== undefined &&
    hubCol > 0 &&
    kids.length > 0 &&
    asks.length <= kids.length;
  const across = place === "across" && hubId !== undefined && kids.length > 0 && hubCol > 0;
  if (bar) {
    canvas = px(READER_LOOK.width);
    for (const id of [...cols.keys()]) {
      if (id === hubId || asks.includes(id)) continue;
      const pair = [...requests, ...moves].filter(
        (e) => pairKey(e.from, e.to) === pairKey(id, hubId),
      );
      const need = pair.reduce(
        (sum, e) => sum + ("amount" in e ? labelWidth(labelOf(e)) : numberRoom * 1.6) + px(14),
        -px(14),
      );
      const box = rows.get(id)!;
      box.w = Math.max(box.w, need);
    }
    for (const id of kids) rows.get(id)!.w = Math.max(...kids.map((kid) => rows.get(kid)!.w));
    const lead = [...cols].flatMap(([id, col]) => (col < hubCol ? [id] : []));
    let at = pad;
    lead.forEach((id, i) => {
      const box = rows.get(id)!;
      box.y = pictureTop() + px(6);
      box.x = i === lead.length - 1 ? canvas - pad - box.w : at;
      at = right(box) + px(110);
    });
    const neck = px(104);
    const hub = rows.get(hubId)!;
    hub.x = pad;
    hub.y = Math.max(...lead.map((id) => bottom(rows.get(id)!))) + neck;
    hub.w = canvas - 2 * pad;
    hub.h = px(62);
    const w = rows.get(kids[0]!)!.w;
    const step = (canvas - 2 * pad - w) / Math.max(1, kids.length - 1);
    kids.forEach((id, i) => {
      const box = rows.get(id)!;
      box.x = pad + step * i;
      box.y = bottom(hub) + neck;
    });
    for (const id of side) {
      if (kids.includes(id)) continue;
      const from = moves.find((move) => move.to === id)?.from;
      const above = from === undefined ? undefined : rows.get(from);
      const box = rows.get(id)!;
      if (above) {
        box.x = above.x;
        box.w = above.w;
        box.y = bottom(above) + px(98);
      }
    }
    const under = Math.max(...kids.map((id) => bottom(rows.get(id)!))) + px(98);
    asks.forEach((id, i) => {
      const box = rows.get(id)!;
      const kid = rows.get(kids[i]!)!;
      box.x = kid.x;
      box.w = kid.w;
      box.y = under;
    });
  }
  if (across) {
    const chain = Array.from({ length: hubCol }, (_, col) => order.get(col)!);
    const reach = (left: string[], rightIds: string[]) =>
      Math.max(
        px(50),
        ...moves
          .filter(
            (e) =>
              (left.includes(e.from) && rightIds.includes(e.to)) ||
              (left.includes(e.to) && rightIds.includes(e.from)),
          )
          .map((e) => labelWidth(labelOf(e)) + numberRoom + px(38)),
      );
    const heads = chain.map((ids) => ids[0]!);
    const line = [...heads, hubId, kids[0]!];
    for (const id of cols.keys()) rows.get(id)!.w = boxWidth(id);
    const kidWidth = Math.max(...kids.map((id) => rows.get(id)!.w));
    for (const id of side) if (!asks.includes(id)) rows.get(id)!.w = kidWidth;
    rows.get(hubId)!.w = measured(names.get(hubId), "name") + px(2 * boxLook.padding + 8);
    const gaps = line.slice(1).map((id, i) => reach([line[i]!], id === kids[0] ? kids : [id]));
    const used =
      line.reduce((sum, id) => sum + rows.get(id)!.w, 0) + gaps.reduce((a, b) => a + b, 0);
    canvas = Math.max(px(READER_LOOK.width), used + 2 * pad);
    const spare = (canvas - 2 * pad - used) / gaps.length;
    let at = pad;
    line.forEach((id, i) => {
      rows.get(id)!.x = at;
      at = right(rows.get(id)!) + (gaps[i] ?? 0) + spare;
    });
    chain.forEach((ids) => {
      const head = rows.get(ids[0]!)!;
      head.y = top;
      let y = bottom(head) + px(64);
      for (const id of ids.slice(1)) {
        const box = rows.get(id)!;
        box.x = head.x + head.w / 2 - box.w / 2;
        box.y = y;
        y = bottom(box) + px(64);
      }
    });
    const hub = rows.get(hubId)!;
    let y = top;
    for (const id of kids) {
      const box = rows.get(id)!;
      box.x = rows.get(kids[0]!)!.x;
      box.y = y;
      y = bottom(box) + px(22);
    }
    for (const id of side) {
      if (kids.includes(id) || asks.includes(id)) continue;
      const from = moves.find((move) => move.to === id)?.from;
      const box = rows.get(id)!;
      if (from === undefined) continue;
      box.x = rows.get(from)!.x;
      box.y = bottom(rows.get(from)!) + px(64);
    }
    const near = chain.at(-1)!;
    const axis = rows.get(near[0]!)!;
    const testing = checks.filter((check) => near.includes(check.party));
    const tested = testing.length;
    const askWidth = Math.max(
      ...[...asks, ...near.slice(1)].map((id) => rows.get(id)!.w),
      ...testing.map(
        ({ check }) =>
          measured(`✓ ${check.left} ≥ ${check.right}`, "name") +
          px(READER_LOOK.parts.box.padding * 2 + op.clearance * 2),
      ),
    );
    for (const id of near.slice(1)) {
      const box = rows.get(id)!;
      box.w = askWidth;
      box.x = axis.x + axis.w / 2 - askWidth / 2;
    }
    y = bottom(rows.get(near.at(-1)!)!) + tested * px(P.heading + 24) + px(28);
    for (const id of asks) {
      const box = rows.get(id)!;
      box.w = askWidth;
      box.x = axis.x + axis.w / 2 - askWidth / 2;
      box.y = y;
      y = bottom(box) + px(20);
    }
    hub.y = top;
    hub.h = Math.max(...[...kids, ...asks].map((id) => bottom(rows.get(id)!))) - top;
  }
  const between = new Map<string, number>();
  for (const event of [...requests, ...moves]) {
    const key = pairKey(event.from, event.to);
    between.set(key, (between.get(key) ?? 0) + 1);
  }
  const parts: PicturePart[] = [];
  const facts: DetailFacts[] = [];
  const links: OperationLink[] = [];
  const seats = [...rows.values()];
  const labelSeats: Rect[] = [];
  let floor = Math.max(...seats.map(bottom));
  for (const box of parties) {
    const rect = rows.get(box.id)!;
    const values = balances.get(box.id)!;
    const hub = hubs.has(box.id);
    const paint = pipeBoxPaint(box);
    if (hub && across) parts.push(...pillarTile(box, rect, values, paint));
    else if (hub && bar) parts.push(...barTile(box, rect, values, glyphInset, paint));
    else
      parts.push(
        ...operationTile(box, rect, {
          rows: values,
          ...(hub ? { centerRowsTo: bottom(rect) } : {}),
          header: P.heading,
          numbers,
          tints,
          paint,
          fieldHeight: P.fieldRow,
          glyphInset,
          focus: hub || box.main,
          role: hub || box.main ? "blue" : undefined,
        }),
      );
    facts.push({
      id: box.id,
      name: box.name,
      note: box.sub,
      ...(asks.includes(box.id) ? { fieldHeading: word("値", "Value") } : {}),
      fields: numbers
        ? values.map((v) => ({
            name: v.name,
            value: v.before ? v.before + " → " + v.value : v.value,
          }))
        : values,
      stages: [],
      relationRows: "amounts",
      stageHeading: word("順番", "Order"),
    });
  }
  const sequence = [
    ...requests.map((event) => ({ type: "request" as const, event })),
    ...moves.map((event) => ({ type: "amount" as const, event })),
    ...checks
      .filter(
        (check) =>
          known.has(check.party) && check.check.op !== "==" && !/^\d+$/u.test(check.check.left),
      )
      .map((event) => ({ type: "check" as const, event })),
  ].sort((a, b) => a.event.step - b.event.step || a.event.event - b.event.event);
  const pairLanes = new Map<string, number>();
  const departures = new Map<string, Set<number>>();
  let rail = 0;
  for (const [i, item] of sequence.entries()) {
    const number = i + 1;
    if (item.type !== "check") {
      const event = item.event;
      const amount = item.type === "amount" ? labelOf(item.event, false) : undefined;
      const undone =
        item.type === "amount" && rolled.has(item.event.id)
          ? word("（元に戻った）", " (reverted)")
          : "";
      for (const fact of facts) {
        if (fact.id !== event.from && fact.id !== event.to) continue;
        const sending = fact.id === event.from;
        const peer = names.get(sending ? event.to : event.from);
        const name = amount
          ? lang === "ja"
            ? amount + "を" + peer + (sending ? "へ" : "から") + undone
            : amount + (sending ? " to " : " from ") + peer + undone
          : item.type === "request"
            ? (item.event.label ?? diagram.steps[event.step]!.title)
            : "";
        fact.stages?.push({ number, step: event.step, name });
      }
    }
    if (item.type === "check") {
      const check = item.event;
      const a = rows.get(check.party)!;
      const sign = { ">=": "≥", "<=": "≤", "==": "=", "!=": "≠", ">": ">", "<": "<" };
      const value = check.check.left + " " + sign[check.check.op] + " " + check.check.right;
      const id = "check-" + number;
      facts
        .find((fact) => fact.id === check.party)
        ?.stages?.push({ number, step: check.step, name: value });
      const width = Math.max(
        a.w,
        measured("✓ " + value, "name") + px(READER_LOOK.parts.box.padding * 2 + op.clearance * 2),
      );
      let y = bottom(a) + px(P.neck);
      const middle = a.x + a.w / 2 - width / 2;
      const rect = {
        x: Math.max(pad, Math.min(middle, canvas - width - pad)),
        y,
        w: width,
        h: px(P.heading),
      };
      if (bar) {
        const next = [...rows.values()].find((peer) => peer.y === a.y && peer.x > a.x);
        if (next && next.x - right(a) > width) {
          rect.x = (right(a) + next.x - width) / 2;
          rect.y = y = a.y + px(P.heading / 2 + 30);
        }
      }
      if (across) {
        const ids = (order.get(cols.get(check.party)!) ?? []).filter((id) => !asks.includes(id));
        rect.y = y = Math.max(...ids.map((id) => bottom(rows.get(id)!))) + px(24);
      }
      while ([...seats, ...labelSeats].some((seat) => touches(seat, rect))) {
        y += px(P.heading);
        rect.y = y;
      }
      seats.push(rect);
      floor = Math.max(floor, bottom(rect));
      parts.push(
        ...operationTile({ id, name: (check.ok ? "✓ " : "× ") + value }, rect, {
          role: check.ok ? "green" : "rose",
          number,
          center: true,
          beat: check.step,
        }).map((part) => ({ ...part, detailOwner: check.party })),
      );
      facts.push({ id, name: value, note: diagram.steps[check.step]?.body, linked: [check.party] });
      continue;
    }
    const event = item.event;
    const a = rows.get(event.from)!,
      b = rows.get(event.to)!;
    const colA = cols.get(event.from)!,
      colB = cols.get(event.to)!;
    const forward = colB > colA;
    const pair = [event.from, event.to].sort().join("|");
    const lane = pairLanes.get(pair) ?? 0;
    pairLanes.set(pair, lane + 1);
    const fanA = hubs.has(event.from);
    const fanB = hubs.has(event.to);
    const paired = moves.some((move) => move.from === event.to && move.to === event.from);
    const off = paired ? px(P.port + P.parallel * lane - P.heading / 2) : px(P.port * lane);
    const railY = top - px(P.above + P.railPitch * rail);
    let points: Point[];
    let badgeSide = -1;
    const pairs = between.get(pair) ?? 1;
    const upright = bar && a.y !== b.y;
    const asking = bar && event.from === hubId && asks.includes(event.to);
    if (asking) {
      const i = asks.indexOf(event.to);
      const gapX = (right(rows.get(kids[i]!)!) + rows.get(kids[i + 1]!)!.x) / 2;
      const turn = b.y - px(40);
      points = [
        [gapX, bottom(a)],
        [gapX, turn],
        [port(b), turn],
        [port(b), b.y],
      ];
    } else if (upright) {
      const inner = a.w < b.w ? a : b;
      const labels = [...requests, ...moves]
        .filter((e) => pairKey(e.from, e.to) === pair)
        .sort((u, v) => u.step - v.step || u.event - v.event)
        .map((e) => ("amount" in e ? labelWidth(labelOf(e)) : numberRoom * 1.6));
      const total = labels.reduce((n, w) => n + w, 0) + px(14) * (labels.length - 1);
      const before = labels.slice(0, lane).reduce((n, w) => n + w + px(14), 0);
      const x = inner.x + inner.w / 2 - total / 2 + before + labels[lane]! / 2;
      points =
        a.y < b.y
          ? [
              [x, bottom(a)],
              [x, b.y],
            ]
          : [
              [x, a.y],
              [x, bottom(b)],
            ];
    } else if (
      across &&
      Math.abs(colA - colB) <= 1 &&
      (event.from === hubId || event.to === hubId)
    ) {
      const peerId = event.from === hubId ? event.to : event.from;
      const peer = rows.get(peerId)!;
      const y =
        kids.includes(peerId) || asks.includes(peerId)
          ? peer.y + peer.h / 2 + (lane - (pairs - 1) / 2) * px(42)
          : peer.y + px(P.heading / 2) + lane * px(36);
      points =
        a.x < b.x
          ? [
              [right(a), y],
              [b.x, y],
            ]
          : [
              [a.x, y],
              [right(b), y],
            ];
    } else if (bar && colA === colB) {
      const y = a.y + px(P.heading / 2);
      points =
        a.x < b.x
          ? [
              [right(a), y],
              [b.x, y],
            ]
          : [
              [a.x, y],
              [right(b), y],
            ];
    } else if (colA === colB) {
      const goesDown = a.y < b.y;
      points = [
        [port(a), goesDown ? bottom(a) : a.y],
        [port(b), goesDown ? b.y : bottom(b)],
      ];
    } else if (Math.abs(colA - colB) > 1 && item.type === "amount") {
      rail++;
      // 列の下の段の箱へは、上の箱を通らず、箱の列の外側を回る
      const outside = (box: Rect, id: string, tip: number): Point[] => {
        const first = order.get(cols.get(id)!)?.[0];
        if (first === id || first === undefined) return [[port(box), box.y - tip]];
        const away = cols.get(id)! === widths.length - 1 || colA < colB === (id === event.to);
        const edge = away ? right(box) : box.x;
        const lead = px(P.outside) * (away ? 1 : -1);
        const y = box.y + px(P.heading / 2);
        return [
          [edge + lead, y],
          [edge + (tip ? (tip * lead) / Math.abs(lead) : 0), y],
        ];
      };
      const start = outside(a, event.from, 0).reverse();
      const end = outside(b, event.to, clearance / 2);
      points = [...start, [start.at(-1)![0], railY], [end[0]![0], railY], ...end];
    } else {
      const ay = a.y + px(P.heading / 2);
      const by = b.y + px(P.heading / 2);
      const startX = forward ? right(a) : a.x;
      const key = `${event.from}:${startX}`;
      const used = departures.get(key) ?? new Set<number>();
      let startY = (fanA ? by : ay) + off;
      if (!fanA && !fanB && used.has(startY)) {
        const step = px(P.labelHeight / 2 + P.wire);
        const direction = Math.sign(by - ay) || 1;
        const low = a.y + clearance / 2;
        const high = bottom(a) - clearance / 2;
        const primary =
          direction > 0 ? Math.min(startY + step, high) : Math.max(startY - step, low);
        const secondary =
          direction > 0 ? Math.max(startY - step, low) : Math.min(startY + step, high);
        const next = [primary, secondary].find((y) => y >= low && y <= high && !used.has(y));
        if (next !== undefined) {
          badgeSide = Math.sign(next - startY);
          startY = next;
        }
      }
      used.add(startY);
      departures.set(key, used);
      const start: Point = [startX, startY];
      const end: Point = [
        forward ? b.x - clearance / 2 : right(b) + clearance / 2,
        (fanB ? ay : by) + off,
      ];
      const middle = (start[0] + end[0]) / 2;
      points =
        Math.abs(start[1] - end[1]) < 0.1
          ? [start, end]
          : [start, [middle, start[1]], [middle, end[1]], end];
    }
    const label = item.type === "amount" ? labelOf(item.event) : undefined;
    const revert = item.type === "amount" && rolled.has(item.event.id);
    const associated =
      item.type === "amount"
        ? calls
            .filter(
              (c) =>
                (c.from === event.from && c.to === event.to) ||
                (c.step === event.step && c.event <= event.event && tokens.has(c.to)),
            )
            .at(-1)
        : item.event;
    const call = associated?.label?.trim();
    const link: OperationLink = {
      from: event.from,
      to: event.to,
      points,
      label,
      movement: item.type === "amount" ? "money" : "request",
      step: event.step,
      event: event.event,
      description: diagram.steps[event.step]?.body,
      code: call && /^[\p{L}_$][\p{L}\p{N}_$.]*(?:\([^\n]*\))$/u.test(call) ? call : undefined,
    };
    const key = "edge:part:" + links.length;
    links.push(link);
    const wire = operationWire({ ...link, label: undefined }, event.step, {
      bold: item.type === "amount",
      dashed: revert,
      role: label ? (revert ? "rose" : "blue") : undefined,
    });
    if (label) wire.wire!.width = P.wire;
    wire.wire!.detail = key;
    const arrival = points.at(-1)!;
    wire.wire!.penEnd =
      across || upright || (bar && colA === colB)
        ? arrival
        : [
            colA === colB || (Math.abs(colA - colB) > 1 && item.type === "amount")
              ? arrival[0]
              : forward
                ? b.x
                : right(b),
            Math.abs(colA - colB) > 1 && item.type === "amount" ? b.y : arrival[1],
          ];
    const rollback =
      item.type === "amount"
        ? snaps.findIndex((snap) => snap.states.get("f" + item.event.id) === "rolled")
        : -1;
    wire.replay = { step: rollback < 0 ? event.step : rollback };
    if (rollback > event.step)
      parts.unshift({
        ...wire,
        id: wire.id + "-before-rollback",
        replayOnly: true,
        role: "blue",
        replay: { step: event.step, until: rollback },
        wire: { ...wire.wire!, dashed: false },
      });
    parts.unshift(wire);
    const candidates = segments(points).sort(
      ([a, b], [c, d]) =>
        (Math.abs(b[0] - a[0]) > 1 ? -1 : 1) - (Math.abs(d[0] - c[0]) > 1 ? -1 : 1) ||
        Math.hypot(d[0] - c[0], d[1] - c[1]) - Math.hypot(b[0] - a[0], b[1] - a[1]),
    );
    const tw = label ? labelWidth(label) : 0;
    const th = px(P.labelHeight);
    const labelSize = tw + numberRoom;
    let chosen: { x: number; y: number; rect: Rect } | undefined;
    for (const [start, end] of candidates) {
      const pillOnShaft = label && start[0] === end[0];
      for (const t of [0.5, 0.4, 0.6, 0.28, 0.72]) {
        const x = start[0] + (end[0] - start[0]) * t;
        const lineY = start[1] + (end[1] - start[1]) * t;
        const y = label || upright ? lineY : lineY + badgeSide * px(P.port);
        const aside = upright && !label;
        const left = aside
          ? x - numberRoom - px(4)
          : pillOnShaft
            ? x - tw / 2 - numberRoom
            : x - labelSize / 2;
        const rect = { x: left, y: y - th / 2, w: labelSize, h: th };
        if (
          rect.x >= clearance &&
          right(rect) <= canvas - clearance &&
          ![...seats, ...labelSeats].some((seat) => touches(seat, rect))
        ) {
          chosen = { x, y, rect };
          break;
        }
      }
      if (chosen) break;
    }
    if (!chosen && !label && candidates[0]) {
      const [a, b] = candidates[0];
      const x = (a[0] + b[0]) / 2;
      const y = (a[1] + b[1]) / 2 + badgeSide * px(P.port);
      chosen = { x, y, rect: { x: x - numberRoom / 2, y: y - th / 2, w: numberRoom, h: th } };
    }
    if (upright) {
      const at = Math.min(points[0]![1], points[1]![1]);
      const y = at + px(asking ? 50 : 68);
      const w = Math.max(tw, numberRoom);
      chosen = { x: points[0]![0], y, rect: { x: points[0]![0] - w / 2, y: y - th / 2, w, h: th } };
    }
    if (chosen) {
      const { y: cy, rect } = chosen;
      labelSeats.push(rect);
      const h = th;
      const badge = upright
        ? { x: points[0]![0], y: cy - px(label ? 34 : 16), number, main: Boolean(label) }
        : { x: rect.x + numberRoom / 3, y: cy, number, main: Boolean(label) };
      const x = upright ? rect.x : rect.x + numberRoom;
      const words: PaperWord[] = label
        ? [
            {
              text: label,
              x: x + tw / 2,
              cy,
              style: "edge",
              size: px(P.label),
              align: "middle",
            },
          ]
        : [];
      const labelPart: PicturePart = {
        id: "label-" + number,
        beat: event.step,
        replayActivity: [rollback > event.step ? rollback : event.step],
        badge,
        role: label ? (revert ? "rose" : "blue") : undefined,
        ...(label
          ? {
              box: { x, y: cy - h / 2, w: tw, h },
              radius: P.labelHeight / 2,
              tone: "role" as const,
            }
          : {}),
        words,
        touch: rect,
        edgeTarget: key,
      };
      if (rollback > event.step && item.type === "amount" && labelPart.box) {
        const pending = labelOf(item.event, false);
        const width = labelWidth(pending);
        parts.push({
          ...labelPart,
          id: labelPart.id + "-before-rollback",
          replayOnly: true,
          role: "blue",
          replay: { step: event.step, until: rollback },
          box: { ...labelPart.box, x: x + (tw - width) / 2, w: width },
          words: words.map((word) => ({ ...word, text: pending })),
        });
        labelPart.replay = { step: rollback };
      }
      parts.push(labelPart);
    }
  }
  const wireLegend = [
    ...(moves.some((flow) => !rolled.has(flow.id))
      ? [{ label: word("お金の動き", "Money movement"), color: "blue" as const, width: P.wire }]
      : []),
    ...(moves.some((flow) => rolled.has(flow.id))
      ? [
          {
            label: word("元に戻ったお金", "Reverted money"),
            color: "rose" as const,
            dashed: true as const,
            width: P.wire,
          },
        ]
      : []),
    ...(requests.length ? [{ label: word("頼む", "Request") }] : []),
  ];
  const short: number[] = [];
  const participants = new Map<string, number[]>();
  for (const [step] of diagram.steps.entries()) {
    const visible = links.filter((link) => link.step === step);
    if (!visible.length) short.push(step);
    const touches = visible.length ? visible : calls.filter((call) => call.step === step);
    for (const id of new Set(touches.flatMap((link) => [link.from, link.to]))) {
      const list = participants.get(id) ?? [];
      list.push(step);
      participants.set(id, list);
    }
  }
  for (const part of parts) {
    const id = part.detailId ?? part.id;
    const owner = part.activationOwner ?? id;
    if (known.has(owner)) part.replayActivity = participants.get(owner) ?? [];
  }
  const rightRail = Math.max(0, ...links.flatMap(({ points }) => points.map(([x]) => x)));
  const width = Math.max(canvas, rightRail + pad);
  return {
    ...operationBoard(diagram, width, floor + pad, parts, diagram.steps.length, facts, links),
    wireLegend,
    replayShortSteps: short,
  };
}
