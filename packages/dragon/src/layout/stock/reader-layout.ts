import { formatCardAmount } from "../../blocks/card/amount";
import {
  operationBoard,
  operationTile,
  operationWire,
  type OperationLink,
} from "../../blocks/box/operation";
import { panel, panelRoom } from "../../blocks/box/panel";
import { linesAt, measured, pictureTop, px, type PicturePart } from "../../blocks/box/picture";
import type { DetailFacts } from "../../blocks/pop/reader-fields";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { StockSpec } from "../../stock/types";
import type { NotationLang } from "../../words";
import type { Story } from "../../kinds/stock/layout";

export function stockReader(
  diagram: DiagramModel,
  spec: StockSpec,
  story: Story,
  lang: NotationLang,
) {
  const pool = spec.pool;
  if (!pool || !spec.events?.length) return undefined;
  const w = (ja: string, en: string) => (lang === "ja" ? ja : en);
  const items = [...story.lives.values()];
  const rules = spec.rules ?? [];
  const pending = new Map(spec.events.map((e) => [e.id, e]));
  const ordered = diagram.steps.flatMap((step) =>
    step.events.flatMap((event) => (event.type === "stock-line" ? event.events : [])),
  );
  const declared = [...new Set([...ordered, ...pending.keys()])].flatMap((id) => {
    const event = pending.get(id);
    return event ? [event] : [];
  });
  const names = new Map(declared.map((event) => [event.id, event.name]));
  const op = READER_LOOK.operation;
  const amount = (value?: string) => (value === undefined ? undefined : formatCardAmount(value));
  const remain = w("残り", "Remaining ") + items.filter((item) => item.used === undefined).length;
  const pad = px(READER_LOOK.padding);
  const inset = px(READER_LOOK.parts.box.padding);
  const frame = READER_LOOK.panel;
  const look = READER_LOOK.allot;
  const top = pictureTop();
  const itemH = px(op.minHeight);
  const poolHead = { id: pool.id, name: pool.name, side: remain };
  const subOf = (item: (typeof items)[number]) =>
    [
      amount(item.amount),
      item.lock ??
        (item.usedBy
          ? w(names.get(item.usedBy) + "が使用", "Used by " + names.get(item.usedBy))
          : ""),
    ]
      .filter(Boolean)
      .join("　");
  const least = {
    item: Math.max(
      px(op.item),
      panelRoom(poolHead) - inset * 2,
      ...items.map(
        (item) => Math.max(measured(item.name, "name"), measured(subOf(item), "note")) + inset * 2,
      ),
    ),
    event: Math.max(
      px(op.card),
      ...declared.map((event) => measured(event.name, "name") + inset * 2),
    ),
    rule: rules.length
      ? Math.max(
          px(op.card),
          ...rules.map((rule) => measured(rule.name, "edge")),
          ...story.marks.map((mark) => measured(mark.value, "edge")),
        ) +
        inset * 2 +
        px(look.mark)
      : 0,
    result: Math.max(
      px(op.result),
      ...story.refusals.map((r) => measured(r.reason, "note") + inset * 2),
    ),
  };
  // 列の間を同じ幅にし、余った分は箱を広げて使う
  const columns = rules.length ? 4 : 3;
  const gap = Math.max(
    px(look.gap),
    ...items.map((item) => measured(amount(item.amount), "edge") + px(look.trunk) + inset * 2),
  );
  const spare = Math.max(
    0,
    px(READER_LOOK.width) -
      2 * pad -
      inset * 2 -
      least.item -
      least.event -
      least.rule -
      least.result -
      gap * (columns - 1),
  );
  const itemW = least.item + spare / columns;
  const eventW = least.event + spare / columns;
  const ruleW = rules.length ? least.rule + spare / columns : 0;
  const resultW = least.result + spare / columns;
  const eventX = pad + itemW + inset * 2 + gap;
  const ruleX = eventX + eventW + gap;
  const resultX = rules.length ? ruleX + ruleW + gap : ruleX;
  const ruleH = Math.max(itemH, rules.length * px(look.row));
  const rowH = rules.length ? ruleH : itemH;
  const base = top + px(frame.head + frame.foot) + (rowH - itemH) / 2;
  const itemPitch = itemH + px(look.itemGap);
  const poolH = base - top + items.length * itemPitch - px(look.itemGap) + px(frame.foot);
  // 使う物が何段かに分かれる出来事は、その真ん中の高さに置く
  const rowOf = new Map(items.map((item, i) => [item.id, i]));
  const centers: number[] = [];
  for (const event of declared) {
    const used = items.filter((item) => item.usedBy === event.id).map((item) => rowOf.get(item.id)!);
    const middle = used.length
      ? base + (used.reduce((sum, row) => sum + row, 0) / used.length) * itemPitch + itemH / 2
      : base + itemH / 2;
    const last = centers.at(-1);
    centers.push(last === undefined ? middle : Math.max(middle, last + rowH + px(op.rowGap)));
  }
  const poolBox = { x: pad, y: top, w: itemW + inset * 2, h: poolH };
  const end = Math.max(top + poolH, ...centers.map((cy) => cy + rowH / 2));
  const parts: PicturePart[] = panel(poolHead, poolBox, {
    side: {
      replayValues: [
        {
          step: -1,
          text:
            w("残り", "Remaining ") + items.filter((item) => item.pooled && item.made < 0).length,
        },
        ...story.pool.map((seats, step) => ({
          step,
          text: w("残り", "Remaining ") + seats.filter(Boolean).length,
        })),
      ],
    },
  });
  const facts: DetailFacts[] = [
    {
      id: pool.id,
      name: pool.name,
      note: pool.note,
      linked: items.map((item) => item.id),
      relationRows: "off",
      neighbors: [{ heading: w("中身", "Contents"), ids: items.map((item) => item.id) }],
    },
  ];
  const links: OperationLink[] = [];
  const rectOf = new Map(
    items.map((item, i) => [
      item.id,
      {
        x: pad + inset,
        y: base + i * itemPitch,
        w: itemW,
        h: itemH,
      },
    ]),
  );
  items.forEach((item) => {
    const user = item.usedBy;
    const maker = item.madeBy;
    const sub = subOf(item);
    const tiles = operationTile({ ...item, sub }, rectOf.get(item.id)!, {
      beat: Math.max(0, item.made),
      role: maker ? "blue" : undefined,
    });
    parts.push(
      ...tiles.map((part) =>
        user
          ? {
              ...part,
              dashed: true,
              tone: "paper" as const,
              role: undefined,
              words: part.words?.map((word) => ({
                ...word,
                faint: true,
                strike: word.style === "name",
              })),
              replay: item.used === undefined ? undefined : { step: item.used, after: true },
            }
          : item.used !== undefined || item.made >= 0
            ? { ...part, replay: { step: item.used ?? item.made, after: true } }
            : part,
      ),
    );
    if (item.used !== undefined) {
      const initialSub = [amount(item.amount), item.lock].filter(Boolean).join("　");
      const fresh = operationTile({ ...item, sub: initialSub }, rectOf.get(item.id)!, {
        role: maker ? "blue" : undefined,
        });
      parts.push(
        ...fresh.map((part) => ({
          ...part,
          id: part.id + "-before-use",
          replayOnly: true as const,
          replay: {
            step: Math.max(0, item.made),
            after: item.made >= 0,
            until: item.used,
            untilAfter: true,
          },
        })),
      );
    }
    facts.push({
      id: item.id,
      name: item.name,
      relationRows: "off",
      fields: [
        item.amount ? { name: w("数量", "Amount"), value: amount(item.amount) ?? "" } : undefined,
        item.lock ? { name: w("条件", "Condition"), value: item.lock } : undefined,
      ].flatMap((f) => (f ? [f] : [])),
      fieldsHeading: item.lock ? w("内容", "Details") : w("数量", "Amount"),
      neighbors: [
        ...story.refusals.flatMap((refusal) =>
          story.refs.some((ref) => ref.event === refusal.event && ref.item === item.id)
            ? [{ heading: w("割り当て不可", "Unavailable to"), ids: [refusal.event] }]
            : [],
        ),
        ...(user ? [{ heading: w("使用先", "Used by"), ids: [user] }] : []),
        ...(maker ? [{ heading: w("作成元", "Created by"), ids: [maker] }] : []),
      ],
    });
  });
  declared.forEach((event, i) => {
    const cy = centers[i]!;
    const y = cy - itemH / 2;
    const beat = Math.max(0, story.first.get(event.id) ?? i);
    const stop = story.refusals.filter((r) => r.event === event.id).at(-1);
    const at = diagram.steps.reduce(
      (last, step, i) =>
        step.events.some((e) => e.type === "stock-check" && e.event === event.id) ? i : last,
      -1,
    );
    const resultStep = Math.max(
      at,
      stop?.step ?? -1,
      ...items.flatMap((item) =>
        item.usedBy === event.id ? [item.used ?? -1] : item.madeBy === event.id ? [item.made] : [],
      ),
      beat,
    );
    const rank = diagram.steps.findIndex((step) =>
      step.events.some((entry) => entry.type === "stock-line" && entry.events.includes(event.id)),
    );

    const declaredMarks = at >= 0 ? story.marks.filter((m) => m.step === at) : [];
    const result = stop ? w("通らない", "Rejected") : w("通った", "Passed");
    const resultId = event.id + "-result";
    const rect = { x: eventX, y, w: eventW, h: itemH };
    parts.push(
      ...operationTile({ ...event, sub: event.note, icon: "package" }, rect, {
        beat,
        number: i + 1,
      }).map((part) =>
        part.badge
          ? {
              ...part,
              badge: { ...part.badge, main: true, ...(rank >= 0 ? { replayStep: rank } : {}) },
            }
          : part,
      ),
    );
    parts.push(
      ...operationTile(
        { id: resultId, name: result, sub: stop?.reason },
        { ...rect, x: resultX, w: resultW },
        { beat, role: stop ? "rose" : "green", center: true },
      ).map((part) => ({ ...part, replay: { step: resultStep, fraction: op.stage.result } })),
    );
    facts.push({
      id: resultId,
      name: result,
      note: stop?.reason,
      heading: stop ? w("理由", "Reason") : undefined,
      relationRows: "off",
      linked: [event.id],
      neighbors: [{ heading: w("判定の対象", "Result of"), ids: [event.id] }],
    });
    const inputs = new Set(story.given.get(event.id) ?? []);
    for (const ref of story.refs) if (ref.event === event.id) inputs.add(ref.item);
    for (const item of items) if (item.usedBy === event.id) inputs.add(item.id);
    const verdict = declaredMarks.map((m) => ({
      name: rules.find((rule) => rule.id === m.rule)?.name ?? m.rule,
      value: w(
        m.mark === "pass" ? "通った" : m.mark === "fail" ? (m.value ?? "通らない") : "未確認",
        m.mark === "pass" ? "Passed" : m.mark === "fail" ? (m.value ?? "Failed") : "Skipped",
      ),
    }));
    facts.push({
      id: event.id,
      name: event.name,
      note: event.note,
      heading: w("内容", "Details"),
      linked: [resultId, ...inputs],
      relationRows: "off",
      neighbors: [{ heading: w("使用する物", "Uses"), ids: [...inputs] }],
      fields: verdict,
      fieldsHeading: w("判定結果", "Rule results"),
      // 規則の表から結果へ続く線も、一緒に光らせる
      tracePath: rules.length ? [rules.at(-1)!.id, resultId] : undefined,
    });
    if (rules.length) {
      const sheet = { x: ruleX, y: cy - ruleH / 2, w: ruleW, h: ruleH };
      const each = ruleH / rules.length;
      const markX = ruleX + inset + px(READER_LOOK.parts.box.icon / 2);
      parts.push({
        id: event.id + "-rules",
        detailId: event.id,
        beat,
        box: sheet,
        tone: "paper",
        weight: READER_LOOK.parts.box.stroke,
      });
      rules.forEach((rule, j) => {
        const mark = declaredMarks.find((m) => m.rule === rule.id);
        const rowTop = sheet.y + j * each;
        const row = rowTop + each / 2;
        const answer = mark && mark.mark !== "skip" ? mark.mark : undefined;
        if (j)
          parts.push({
            id: event.id + "-" + rule.id + "-rule",
            detailId: event.id,
            beat,
            wire: {
              points: [
                [sheet.x, rowTop],
                [sheet.x + sheet.w, rowTop],
              ],
              quiet: true,
              width: op.groupStroke,
            },
          });
        parts.push({
          id: event.id + "-" + rule.id,
          detailId: rule.id,
          relatedTo: event.id,
          beat,
          replay: { step: resultStep, fraction: op.stage.check },
          touch: { x: sheet.x, y: rowTop, w: sheet.w, h: each },
          role: answer && (answer === "fail" ? "rose" : "green"),
          ...(answer ? { mark: { type: answer, x: markX, y: row } } : {}),
          words: [
            ...(answer ? [] : linesAt(["―"], markX, row, "edge", "middle")),
            ...linesAt([mark?.value ?? rule.name], ruleX + inset + px(look.mark), row, "edge"),
          ].map((word) => (answer ? word : { ...word, faint: true })),
        });
      });
    }
    const join = (
      from: string,
      to: string,
      points: OperationLink["points"],
      label?: string,
      failed = false,
      strong = false,
    ) => {
      const link = { from, to, points, label, step: Math.max(0, resultStep), event: links.length };
      links.push(link);
      const wire = operationWire(link, beat, {
        dashed: failed,
        stopped: failed,
      });
      // 線の名前は、使う線なら出た所の、断られた線と戻る線なら着く所の、横の線の真ん中に乗せる
      if (wire.wire?.label) {
        const [head, tail] = strong
          ? [points[0]!, points[1]!]
          : [points.at(-2)!, points.at(-1)!];
        const start = strong ? Math.max(head[0], poolBox.x + poolBox.w) : head[0];
        wire.wire.label = {
          ...wire.wire.label,
          x: (start + tail[0]) / 2,
          cy: tail[1] - px(op.clearance * 2),
          align: "middle",
        };
      }
      wire.wire!.detail = "edge:part:" + (links.length - 1);
      wire.replay = { step: resultStep };
      parts.push(wire);
    };
    if (rules.length) {
      join(event.id, rules[0]!.id, [
        [eventX + eventW, cy],
        [ruleX, cy],
      ]);
      join(rules.at(-1)!.id, resultId, [
        [ruleX + ruleW, cy],
        [resultX, cy],
      ]);
    } else {
      join(event.id, resultId, [
        [eventX + eventW, cy],
        [resultX, cy],
      ]);
    }
    [...inputs].forEach((id, j) => {
      const item = rectOf.get(id);
      if (!item) return;
      const iy = item.y + item.h / 2;
      const x = eventX - px(look.trunk);
      const side = poolBox.x + poolBox.w + inset * (j + 1);
      const tip = eventX - px(READER_LOOK.parts.wire.tipGap);
      const lowest = rowOf.get(id) === items.length - 1;
      const points: OperationLink["points"] = stop
        ? lowest
          ? [
              [item.x + item.w / 2, item.y + item.h],
              [item.x + item.w / 2, cy],
              [tip, cy],
            ]
          : [
              [item.x + item.w, iy + px(look.port)],
              [side, iy + px(look.port)],
              [side, cy],
              [tip, cy],
            ]
        : Math.abs(iy - cy) < 0.1
          ? [
              [item.x + item.w, iy],
              [eventX - px(READER_LOOK.parts.wire.tipGap), cy],
            ]
          : [
              [item.x + item.w, iy],
              [x, iy],
              [x, cy],
              [eventX - px(READER_LOOK.parts.wire.tipGap), cy],
            ];
      const life = story.lives.get(id);
      join(
        id,
        event.id,
        points,
        stop ? w("残り0", "None remaining") : amount(life?.amount),
        Boolean(stop),
        life?.usedBy === event.id,
      );
    });
    const made = items.filter((item) => item.madeBy === event.id);
    for (const [j, created] of made.entries()) {
      const to = rectOf.get(created.id)!;
      const under = to.y + to.h / 2;
      const rail = resultX + resultW / 2 + px((j - (made.length - 1) / 2) * op.clearance * 3);
      join(
        resultId,
        created.id,
        [
          [rail, y + itemH],
          [rail, under],
          [to.x + to.w + px(READER_LOOK.parts.wire.tipGap), under],
        ],
        j === 0 ? w("追加", "Added") : undefined,
      );
    }
  });
  for (const rule of rules) {
    const failures = story.marks.filter((m) => m.rule === rule.id && m.mark === "fail");
    facts.push({
      id: rule.id,
      name: rule.name,
      relationRows: "off",
      neighbors: [
        {
          heading: w("判定の対象", "Checked for"),
          ids: declared
            .filter((event) =>
              story.marks.some((m) => {
                const action = diagram.steps[m.step]?.events[m.at];
                return (
                  m.rule === rule.id &&
                  m.mark !== "skip" &&
                  action?.type === "stock-check" &&
                  action.event === event.id
                );
              }),
            )
            .map((event) => event.id),
        },
      ],
      related: [
        {
          heading: w("未達の対象", "Unmet by"),
          rows: failures.flatMap((mark) => {
            const action = diagram.steps[mark.step]?.events[mark.at];
            return action?.type === "stock-check"
              ? [{ id: action.event, label: mark.value ?? rule.name }]
              : [];
          }),
        },
      ],
    });
  }
  const spent = items.some((item) => item.used !== undefined);
  const added = items.some((item) => item.madeBy);
  const board = operationBoard(
    diagram,
    Math.max(px(READER_LOOK.width), resultX + resultW + pad),
    Math.max(end, ...links.flatMap((link) => link.points.map(([, y]) => y))) + pad,
    parts,
    diagram.steps.length,
    facts,
    links,
  );
  return {
    ...board,
    wireLegend: [
      ...(added ? [{ label: w("追加した物", "Added"), swatch: "blue" as const }] : []),
      ...(spent
        ? [{ label: w("使用済み", "Used"), swatch: "paper" as const, dashed: true as const }]
        : []),
    ],
  };
}
