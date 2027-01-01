import {
  operationBoard,
  operationLength,
  operationTile,
  operationWire,
  type OperationLink,
} from "../../blocks/box/operation";
import {
  linesAt,
  measured,
  pictureTop,
  px,
  rowsOf,
  type PicturePart,
} from "../../blocks/box/picture";
import { panel, panelRoom } from "../../blocks/box/panel";
import type { DetailFacts } from "../../blocks/pop/reader-fields";
import type { Rect } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import { askFields, fromsOf } from "../../try-state";
import type { NotationLang } from "../../words";
import type { TryLayout } from "../../kinds/try/layout";

export function tryReader(diagram: DiagramModel, model: TryLayout, lang: NotationLang) {
  const spec = diagram.try;
  const state = model.states.at(-1);
  const all = spec?.parts ?? [];
  const routes = all.filter((part) => part.type === "route");
  const ask = all.find((part) => part.type === "ask");
  const press = all.filter((part) => part.type === "press");
  if (!spec || !state || !routes.length || !ask) return undefined;
  const word = (ja: string, en: string) => (lang === "ja" ? ja : en);
  const checks = new Map((spec.checks ?? []).map((check) => [check.node, check]));
  const destinations = all.filter(
    (part) => part.type === "queue" || part.type === "chain" || part.type === "log",
  );
  const groups = destinations.filter(
    (part) =>
      part.type !== "log" ||
      !checks.size ||
      !Array.from(checks.values()).some((c) => c.into === part.id),
  );
  const op = READER_LOOK.operation;
  const pad = px(READER_LOOK.padding);
  const inset = px(READER_LOOK.parts.box.padding);
  const widest = px(op.columnGap);
  const frame = READER_LOOK.panel;
  const head = px(frame.head);
  const foot = px(frame.foot);
  const chipH = px(frame.row);
  const chipGap = px(frame.rowGap);
  const pitch = px(op.minHeight + op.branchGap);
  const tileH = px(op.minHeight);
  const sides = (spec.sides ?? []).map(row => row.filter(id => groups.some(group => group.id === id))).filter(row => row.length);
  const groupCols = sides.length ? Math.max(1, ...sides.map(row => row.length)) : Math.min(groups.length, 2);
  const groupGap = Math.max(widest, ...press.map(action => measured(action.id, "edge") + px(op.wireSpace + op.clearance)));
  const names = routes.flatMap((route) => route.paths.flat());
  const fields = askFields(all);
  const caption = (node: string) => {
    const c = checks.get(node);
    if (!c) return undefined;
    const after = { ">=": "以上", "<=": "以下", "==": "ちょうど", "!=": "以外", ">": "より多い", "<": "より少ない" };
    const sign = { ">=": "≥", "<=": "≤", "==": "=", "!=": "≠", ">": ">", "<": "<" };
    return lang === "ja"
      ? c.field + " " + c.value + after[c.op]
      : c.field + " " + sign[c.op] + " " + c.value;
  };
  const desired = operationLength(
    [...new Set(names)].map((name) => ({ name, sub: caption(name) })),
    op.item,
  );
  const boxes = new Map<string, Rect>();
  const parts: PicturePart[] = [];
  const links: OperationLink[] = [];
  const facts: DetailFacts[] = [];
  const nodes = new Map<string, { col: number; row: number }>();
  routes.forEach((route, index) => {
    const most = Math.max(...route.paths.map((path) => path.length));
    route.paths.forEach((path, row) => {
      path.forEach((id, col) => {
        if (!nodes.has(id))
          nodes.set(id, {
            col: id === route.to ? most - 1 : col,
            row: index + (id === route.from || id === route.to ? 0 : row),
          });
      });
    });
  });
  const cols = Math.max(...[...nodes.values()].map((n) => n.col)) + 1;
  const itemsIn = (group: (typeof groups)[number]) => [
    ...new Set(
      group.type === "queue"
        ? (state.queues[group.id] ?? [])
        : group.type === "chain"
          ? (state.chains[group.id] ?? []).flatMap(entry => entry.items)
          : (state.logs?.[group.id] ?? []).flatMap(entry => entry.items),
    ),
  ];
  const countLabel = (count: number) => String(count) + (spec.unit ?? word("件", ""));
  const groupMin = Math.max(0, ...groups.map(group =>
    panelRoom({ id: group.id, name: group.id, side: countLabel(itemsIn(group).length) }),
  ));
  const iconOf = (id: string) => diagram.boxes.find((box) => box.id === id)?.icon;
  // 名前が1行に収まる幅を先に取り、足りない分は列の間を縮める。それでも足りない図は横へ広げる
  const need = Math.max(
    ...[...nodes.keys()].map(
      (id) => panelRoom({ id, name: id, icon: iconOf(id) }) + px(READER_LOOK.parts.box.gap),
    ),
  );
  const room = px(READER_LOOK.width) - pad * 2 - Math.max(0, groupCols - 1) * groupGap;
  const fit = (between: number) =>
    Math.min(
      desired,
      (room - cols * between) / (cols + groupCols),
      (room - cols * between - groupCols * groupMin) / cols,
    );
  const gap = Math.max(
    px(op.narrow),
    Math.min(widest, (room - groupCols * groupMin - cols * need) / cols),
  );
  const width = Math.max(fit(gap), Math.min(need, desired));
  const groupWidth = groupCols ? Math.max(width, groupMin) : 0;
  const reader = diagram.steps.flatMap(step => step.events).filter(event => event.type === "ask").at(-1)?.values[0];
  const rows = [...sides, ...groups.filter(group => !sides.some(row => row.includes(group.id))).map(group => [group.id])];
  const groupRows = sides.length ? rows : Array.from({length: Math.ceil(groups.length / 2)}, (_, i) => groups.slice(i * 2, i * 2 + 2).map(group => group.id));
  const groupOf = (id: string) => groups.find((group) => group.id === id)!;
  const highOf = (id: string) =>
    head + foot * 2 + Math.max(1, itemsIn(groupOf(id)).length) * (chipH + chipGap) - chipGap;
  const highest = groupRows.map((row) => Math.max(...row.map(highOf)));
  // 1段目の箱と、続く列の箱の真ん中を同じ高さにそろえる
  const axis = pictureTop() + Math.max(tileH, highest[0] ?? 0) / 2;
  const top = axis - tileH / 2;
  const stopBase = top + (Math.max(...[...nodes.values()].map((n) => n.row)) + 1) * pitch;
  const stopped = Object.values(state.logs ?? {}).flatMap((entries) =>
    entries.filter((entry) => entry.node),
  );
  for (const [id, { row, col }] of nodes) {
    const check = checks.get(id);
    const rect = { x: pad + col * (width + gap), y: top + row * pitch, w: width, h: tileH };
    boxes.set(id, rect);
    parts.push(
      ...operationTile(
        { id, name: id, sub: caption(id), icon: iconOf(id) },
        rect,
        {
          role: check ? "amber" : undefined,
          round: check ? op.roleRadius : undefined,
          center: !iconOf(id),
        },
      ),
    );
    facts.push({
      id,
      name: id,
      heading: check ? word("説明", "About") : undefined,
      fields: check
        ? [{ name: word("通過条件", "Passes when"), value: caption(id) ?? "" }]
        : undefined,
      fieldsHeading: word("通過条件", "Passes when"),
      related: check
        ? [
            {
              heading: word("停止した物", "Stopped here"),
              rows: stopped
                .filter((e) => e.node === id)
                .flatMap((e) =>
                  e.items.map((item) => ({
                    id: item + "-stopped-" + e.number,
                    label: e.error ?? check.no,
                  })),
                ),
            },
          ]
        : undefined,
    });
  }
  // 線の説明に出す段。名前を渡すとその物を入れた段、渡さない時は最初に物を入れた段
  const askedAt = (name?: string) =>
    Math.max(
      0,
      diagram.steps.findIndex((step) =>
        step.events.some((e) => e.type === "ask" && (name === undefined || e.values[0] === name)),
      ),
    );
  const pressedAt = (id: string) =>
    Math.max(
      0,
      diagram.steps.findIndex((step) => step.events.some((e) => e.type === "press" && e.press === id)),
    );
  const connect = (from: string, to: string, step: number, label?: string, red = false) => {
    const a = boxes.get(from),
      b = boxes.get(to);
    if (!a || !b || links.some((link) => link.from === from && link.to === to)) return;
    const ax = a.x + a.w,
      ay = a.y + a.h / 2;
    const bx = b.x,
      by = b.y + b.h / 2;
    const mid = (ax + bx) / 2;
    const tx = a.x + a.w / 2;
    const points: OperationLink["points"] = red
      ? [
          [tx, a.y + a.h],
          [tx, b.y],
        ]
      : Math.abs(by - ay) < 0.1
        ? [
            [ax, ay],
            [bx, by],
          ]
        : [
            [ax, ay],
            [mid, ay],
            [mid, by],
            [bx, by],
          ];
    const link = { from, to, points, label, step, event: links.length };
    links.push(link);
    parts.unshift(operationWire(link, 0, { stopped: red }));
  };
  for (const route of routes)
    for (const path of route.paths) path.slice(1).forEach((id, i) => connect(path[i]!, id, askedAt()));
  const tripOf = new Map<string, string[]>();
  for (const moment of model.moments)
    for (const trip of moment.state.trips) tripOf.set(trip.item, trip.path);
  const record = (id: string, y: number, x: number, w: number, failed?: string, key = id, stoppedAt?: string) => {
    const info = state.items[id] ?? [id];
    const values = info.slice(1).map((v, i) => v ? fields[i + 1] + " " + v : "").filter(Boolean).join("　");
    const lines = rowsOf(failed, "note", w - inset * 2).length + 1;
    const line = px(READER_LOOK.type.name + READER_LOOK.parts.box.gap);
    const rect = { x, y, w, h: failed ? Math.max(tileH, lines * line + inset * 2) : chipH };
    const shown =
      !failed &&
      !!values &&
      w >= measured(info[0] ?? id, "name") + measured(values, "note") + inset * 3;
    boxes.set(key, rect);
    parts.push(
      ...operationTile({ id: key, name: info[0] ?? id, sub: failed }, rect, {
        role: failed ? "rose" : reader === info[0] ? "blue" : undefined,
        center: !shown,
      }).map((part) => {
        if (failed) return part;
        const band = {
          ...part,
          weight: 0,
          radius: frame.radius,
          tone: part.role ? ("role" as const) : ("sand" as const),
        };
        return !shown ? band : {...band, words: [...(part.words ?? []), ...linesAt([values], x + w - inset, y + rect.h / 2, "note", "end")]};
      }),
    );
    const path = tripOf.get(id) ?? [];
    facts.push({
      id: key,
      name: info[0] ?? id,
      note: failed,
      ...(failed ? {heading: word("停止理由", "Reason")} : {}),
      relationRows: "off",
      fields: info.slice(1).map((value, i) => ({ name: fields[i + 1] ?? "", value })),
      linked: path,
      tracePath: stoppedAt ? [...path, key] : path,
      neighbors: [...(stoppedAt ? [{heading: word("停止箇所", "Stopped at"), ids:[stoppedAt]}] : []), { heading: word("通過経路", "Route taken"), ids: path.filter((node) => node !== stoppedAt) }],
    });
    return rect.h;
  };
  let bottom = stopBase - px(op.branchGap);
  const stacked = new Map<string, number>();
  for (const failure of stopped) {
    const node = failure.node!;
    const b = boxes.get(node);
    if (!b) continue;
    for (const id of failure.items) {
      const y = stacked.get(node) ?? stopBase;
      const key = id + "-stopped-" + failure.number;
      const h = record(id, y, b.x, b.w, failure.error, key, node);
      stacked.set(node, y + h + inset);
      bottom = Math.max(bottom, y + h);
      connect(node, key, askedAt(state.items[id]?.[0]), word("停止", "Stops"), true);
    }
  }
  const groupX = pad + cols * (width + gap);
  let line = axis;
  for (const [row, ids] of groupRows.entries()) {
    if (row) line += highest[row - 1]! / 2 + widest + highest[row]! / 2;
    for (const [i, id] of ids.entries()) {
      const group = groupOf(id);
      const items = itemsIn(group);
      const high = highOf(id);
      const rect = {
        x: groupX + i * (groupWidth + groupGap),
        y: line - high / 2,
        w: groupWidth,
        h: high,
      };
      boxes.set(group.id, rect);
      parts.push(
        ...panel({ id: group.id, name: group.id, side: countLabel(items.length) }, rect),
      );
      const members = items.map((item, j) => {
        const key = group.id + "-" + item + "-" + j;
        const y = rect.y + head + foot + j * (chipH + chipGap);
        record(item, y, rect.x + inset, groupWidth - inset * 2, undefined, key);
        return key;
      });
      facts.push({
        id: group.id,
        name: group.id,
        linked: members,
        neighbors: [{ heading: word("中身", "Contents"), ids: members }],
      });
      bottom = Math.max(bottom, rect.y + high);
    }
  }
  for (const route of routes)
    for (const group of groups.filter(
      (p) => p.type === "queue" && (ask.into === p.id || ask.choices?.[ask.into]?.includes(p.id)),
    ))
      connect(route.to, group.id, askedAt());
  for (const action of press) {
    for (const from of fromsOf(action)) {
      const a = boxes.get(from);
      const b = boxes.get(action.into);
      if (!a || !b) continue;
      if (b.x > a.x) connect(from, action.into, pressedAt(action.id), action.id);
      else {
        const points: OperationLink["points"] = [
          [a.x + a.w / 2, a.y + a.h],
          [b.x + b.w / 2, b.y],
        ];
        if (Math.abs(points[0]![0] - points[1]![0]) > 0.1) continue;
        const link = {
          from,
          to: action.into,
          points,
          label: action.id,
          step: pressedAt(action.id),
          event: links.length,
        };
        links.push(link);
        parts.unshift(operationWire(link, 0));
      }
    }
  }
  const board = operationBoard(
    diagram,
    Math.max(px(READER_LOOK.width), groupX + groupCols * groupWidth + (groupCols - 1) * groupGap + pad),
    bottom + pad,
    parts,
    diagram.steps.length,
    facts,
    links,
  );
  const latest = groups.some((group) =>
    itemsIn(group).some((id) => reader !== undefined && state.items[id]?.[0] === reader),
  );
  return latest
    ? {
        ...board,
        wireLegend: [
          { label: word("最後に来た" + (fields[0] ?? "物"), "Latest " + (fields[0] ?? "item")), swatch: "blue" as const },
        ],
      }
    : board;
}
