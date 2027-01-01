import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { placementsOf } from "../../layout/matrix/placements";
import { exclusiveOf, regionKey } from "../circle/regions";
import { formatCardAmount as groupedAmount } from "../card/amount";
import { cardMoves, cardTransfers, currentCards } from "../card/transfer";
import type { DetailKind } from "./block";
import type { DetailFacts } from "./reader-fields";

export const cellId = (row: string, column: string) => row + "." + column;
/** 行の鍵。同じ名前の行が2つ以上在る時だけ、書いた順の番号を付けて分ける */
export const rowKeys = (rows: readonly { name: string }[]): string[] =>
  rows.map((row, i) =>
    rows.some((other, k) => k !== i && other.name === row.name) ? `${row.name}#${i + 1}` : row.name,
  );
export const pairId = (left: string, right: string) => left + "=" + right;

export function comparisonFacts(
  diagram: DiagramModel,
  headings: DetailKind["headings"],
  lang: NotationLang,
): Map<string, DetailFacts> {
  const facts = new Map<string, DetailFacts>();
  const w = (ja: string, en: string) => (lang === "ja" ? ja : en);
  const events = diagram.steps.flatMap((s) => s.events);
  const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
  const n = (value: number, unit = "") => number.format(value) + unit;
  const names = new Map(diagram.boxes.map((box) => [box.id, box.name]));
  const group = (heading: string, ids: string[]) => ({ heading, ids });
  const field = (name: string, value: string) => ({ name, value });
  const add = (id: string, name: string, data: Omit<DetailFacts, "id" | "name">) =>
    facts.set(id, { id, name, ...data });

  if (diagram.judge) {
    const judge = diagram.judge;
    const keys = rowKeys(judge.cases);
    const pass = judge.pass ?? w("通す", "Pass");
    const block = judge.block ?? w("止める", "Block");
    for (const rule of judge.rules)
      add(rule.id, rule.name, {
        heading: w("条件", "Condition"),
        note: rule.note,
        related: [
          {
            heading: w("未達の対象", "Unmet by"),
            rows: judge.cases.flatMap(
              (row, i) =>
                row.fails
                  ?.filter((fail) => fail.rule === rule.id)
                  .map((fail) => ({ id: keys[i]!, label: fail.value ?? block })) ?? [],
            ),
          },
        ],
        linked: keys.map((key) => cellId(key, rule.id)),
      });
    for (const [order, row] of judge.cases.entries()) {
      const key = keys[order]!;
      const fails = row.fails ?? [];
      const stopAt = judge.rules.findIndex((r) =>
        fails.some((fail) => fail.rule === r.id && fail.stop),
      );
      const checked = judge.rules.slice(0, stopAt < 0 ? undefined : stopAt + 1);
      add(key, row.name, {
        note: row.note,
        fields: [field(judge.resultLabel ?? w("結果", "Result"), fails.length ? block : pass)],
        related: [
          {
            heading: w("未達の条件", "Unmet conditions"),
            rows: fails.map((fail) => ({ id: fail.rule, label: fail.value ?? block })),
          },
        ],
        linked: judge.rules.map((r) => cellId(key, r.id)),
        path: checked.map((r) => cellId(key, r.id)),
      });
      for (const [i, rule] of judge.rules.entries()) {
        const fail = fails.find((f) => f.rule === rule.id);
        const result =
          stopAt >= 0 && i > stopAt
            ? w("未確認", "Not checked")
            : (fail?.value ?? (fail ? block : pass));
        add(cellId(key, rule.id), row.name + " " + rule.name, {
          linked: [rule.id, key],
          fields: [field(rule.name, result)],
        });
      }
    }
  }

  if (diagram.matrix) {
    const placements = new Map(placementsOf(diagram).map((move) => [move.item, move.area]));
    for (const box of diagram.boxes) {
      const items = [...placements].filter(([, area]) => area === box.id).map(([id]) => id);
      add(box.id, box.name, {
        heading: w("説明", "About"),
        linked: items,
        neighbors: [group(w("中身", "Contents"), items)],
      });
    }
    for (const item of diagram.matrix.items) {
      const area = placements.get(item.id);
      const spot = diagram.boxes.findIndex((box) => box.id === area);
      add(item.id, item.name, {
        linked: area ? [area] : [],
        neighbors: area ? [group(w("区画", "Quadrant"), [area])] : [],
        fields:
          spot < 0
            ? []
            : diagram.matrix.axes.map((axis, i) => {
                const high = i === 0 ? spot % 2 === 1 : spot < 2;
                return field(
                  axis.name,
                  high !== !!axis.reverse
                    ? (axis.to ?? w("多い", "High"))
                    : (axis.from ?? w("少ない", "Low")),
                );
              }),
      });
    }
  }
  if (diagram.columns) {
    const columns = diagram.columns;
    const rows = [
      ...new Map(events.filter((e) => e.type === "grid-row").map((e) => [e.name, e])).values(),
    ];
    const paired = headings === "beforeAfter";
    for (const [i, column] of columns.entries())
      add(column.id, column.name, {
        note: column.sub,
        linked: rows.map((row) => cellId(row.name, column.id)),
        fields: rows.flatMap((row) =>
          row.cells[i] === undefined ? [] : [field(row.name, row.cells[i])],
        ),
      });
    for (const row of rows) {
      const left = row.cells[0]?.match(/^([\d,.]+)(.*)$/u);
      const right = row.cells[1]?.match(/^([\d,.]+)(.*)$/u);
      const fields = row.cells.map((value, i) =>
        field(columns[i]?.name ?? "", groupedAmount(value)),
      );
      if (paired && left && right && left[2] === right[2]) {
        const from = Number(left[1]!.replaceAll(",", ""));
        const to = Number(right[1]!.replaceAll(",", ""));
        if (Number.isFinite(from) && Number.isFinite(to) && from !== to) {
          const fraction =
            to > 0 && Number.isInteger(from / to)
              ? w(`（${from / to}分の1）`, ` (1/${from / to})`)
              : "";
          fields.push(
            field(
              w("差", "Difference"),
              n(Math.abs(to - from), left[2]) +
                (lang === "ja"
                  ? (from > to ? "減った" : "増えた") + fraction
                  : (from > to ? " less" : " more") + fraction),
            ),
          );
        }
      }
      const linked = columns.map((col) => cellId(row.name, col.id));
      add(row.name, row.name, {
        fields,
        linked,
        ...(paired ? {} : { heading: w("比較内容", "Comparison") }),
      });
      for (const [i, value] of row.cells.entries()) {
        const column = columns[i];
        if (column)
          add(cellId(row.name, column.id), row.name + " " + column.name, {
            fields: paired ? fields : [field(row.name, value)],
            linked: paired ? [...linked, row.name] : [row.name, column.id],
          });
      }
    }
  }

  if (diagram.venn) {
    const { sets, unitLabel = "" } = diagram.venn;
    const order = sets.map((set) => set.id);
    const counts = new Map(
      events.filter((e) => e.type === "count").map((e) => [regionKey(order, e.sets), e.value]),
    );
    for (const set of sets) {
      const total = counts.get(set.id);
      if (total === undefined) continue;
      const own = exclusiveOf(
        order,
        [set.id],
        (key) => counts.get(key),
        () => false,
      );
      add(set.id, set.name, {
        linked: [...counts.keys()].filter(
          (key) => key.includes("&") && key.split("&").includes(set.id),
        ),
        fields: [
          field(w("合計", "Total"), n(total, unitLabel)),
          ...(own === undefined
            ? []
            : [
                field(w("単独", "Only here"), n(own, unitLabel)),
                field(w("重複", "In overlaps"), n(total - own, unitLabel)),
              ]),
        ],
      });
    }
    for (const [key, value] of counts) {
      const ids = key.split("&");
      if (ids.length < 2) continue;
      const name = ids.length === 2 ? w("両方", "Both") : w("すべて", "All");
      add(key, name, {
        heading: w("共通項", "Shared items"),
        linked: ids,
        fields: [
          field(w("値", "Count"), n(value, unitLabel)),
          ...ids.flatMap((id) => {
            const count = counts.get(id);
            return count
              ? [field(sets.find((s) => s.id === id)?.name ?? id, n((100 * value) / count, "%"))]
              : [];
          }),
        ],
      });
    }
  }
  if (diagram.lineup) {
    const current = new Map<string, string[]>();
    const stages = new Map<string, { step: number; name: string; lane: string }[]>();
    diagram.steps.forEach((step, i) => {
      for (const event of step.events) {
        if (event.type !== "line" || !("box" in event)) continue;
        current.set(event.box, event.items);
        for (const id of event.items) {
          const path = stages.get(id) ?? [];
          if (path.at(-1)?.lane !== event.box)
            path.push({ step: i, name: names.get(event.box) ?? event.box, lane: event.box });
          stages.set(id, path);
        }
      }
    });
    for (const box of diagram.boxes) {
      const ids = current.get(box.id) ?? [];
      add(box.id, box.name, {
        linked: ids,
        neighbors: [group(diagram.steps.length > 1 ? w("中身", "Contents") : w("担当", "Assigned"), ids)],
      });
    }
    for (const item of diagram.lineup.items) {
      const location = [...current].filter(([, ids]) => ids.includes(item.id)).map(([id]) => id);
      add(item.id, item.label ?? item.id, {
        note: item.note,
        heading: w("説明", "About"),
        linked: location,
        neighbors: [
          group(
            diagram.steps.length > 1 ? w("現在の列", "Current column") : w("持ち場", "Station"),
            location,
          ),
        ],
        stages:
          diagram.steps.length > 2 && (stages.get(item.id)?.length ?? 0) > 1
            ? stages.get(item.id)?.map((stage, i) => ({ ...stage, number: i + 1 }))
            : undefined,
      });
    }
  }

  if (diagram.cards) {
    const cards = [...diagram.cards.items, ...events.filter((e) => e.type === "card")];
    const transfers = cardTransfers(diagram);
    const moves = cardMoves(diagram);
    const held = currentCards(diagram);
    for (const box of diagram.boxes) {
      const owned = [...held.values()].filter((card) => card.in.includes(box.id));
      const passed = moves.filter((move) => move.from === box.id && !owned.some((c) => c.id === move.id));
      const gone = cards.filter((card) => card.in.includes(box.id) && !held.has(card.id));
      add(box.id, box.name, {
        heading: w("役割", "Role"),
        relationRows: "off",
        linked: [...owned, ...gone].map((card) => card.id),
        neighbors: [
          group(w("保有中", "Holds now"), owned.map((card) => card.id)),
          group(w("引き渡し済み", "Handed over"), [
            ...new Set([...passed.map((move) => move.id), ...gone.map((card) => card.id)]),
          ]),
        ],
      });
    }
    /** 札の持ち主。受け渡しの相手は、札の名前ではなく人や場所の名前で出す */
    const holders = (ids: string[]) => [
      ...new Set(ids.flatMap((id) => cards.find((card) => card.id === id)?.in ?? [])),
    ];
    for (const card of cards) {
      const from = transfers.filter((t) => t.to === card.id).map((t) => t.from);
      const to = transfers.filter((t) => t.from === card.id).map((t) => t.to);
      const own = moves.filter((move) => move.id === card.id);
      const seat = held.get(card.id)?.in;
      add(card.id, card.name, {
        relationRows: "off",
        linked: [...new Set([...(seat ?? card.in), ...own.flatMap((m) => [m.from, m.to]), ...from, ...to])],
        fields: card.amount ? [field(w("数量", "Amount"), groupedAmount(card.amount))] : [],
        fieldsHeading: w("数量", "Amount"),
        neighbors: [
          group(w("現在の保有者", "Current holder"), seat ?? []),
          group(w("以前の保有者", "Previous holders"), [
            ...new Set(seat ? own.map((move) => move.from) : card.in),
          ]),
          group(w("受取元", "From"), holders(from)),
          group(w("送り先", "To"), holders(to)),
        ],
      });
    }
  }

  for (const [i, box] of diagram.boxes.entries()) {
    if (headings === "layers") {
      const above = diagram.boxes[i - 1]?.id;
      const below = diagram.boxes[i + 1]?.id;
      add(box.id, box.name, {
        note: box.sub,
        linked: [above, below].filter((id): id is string => !!id),
        neighbors: [
          group(w("上位層", "Upper layer"), above ? [above] : []),
          group(w("下位層", "Lower layer"), below ? [below] : []),
        ],
      });
    }
    if (headings === "ranges") {
      const within = diagram.boxes
        .filter((child) => child.parent === box.id)
        .map((child) => child.id);
      add(box.id, box.name, {
        note: box.sub,
        linked: [...within, ...(box.parent ? [box.parent] : [])],
        fields: box.amount ? [field(w("値", "Amount"), groupedAmount(box.amount))] : [],
        neighbors: [
          group(w("外側の範囲", "Outer range"), box.parent ? [box.parent] : []),
          group(w("内側の範囲", "Inner ranges"), within),
        ],
      });
    }
  }

  for (const part of events.filter((e) => e.type === "annotation")) {
    const taken = Array.from(diagram.annotation ?? "")
      .slice(part.from - 1, part.to)
      .join("");
    add(part.name, part.name, {
      fields: [field(w("元の文字", "Source"), taken), field(w("意味", "Meaning"), part.sub)],
    });
  }

  if (diagram.pairs) {
    const pairs = events.filter((e) => e.type === "pairs-pair");
    const differences = events.filter((e) => e.type === "pairs-differ");
    for (const part of diagram.pairs.parts) {
      const joins = pairs.filter((e) => e.left === part.id || e.right === part.id);
      const peers = joins.map((e) => (e.left === part.id ? e.right : e.left));
      const differs = differences.filter((d) => joins.some((e) => e.left === d.of));
      add(part.id, part.name, {
        note: part.note,
        linked: [
          ...peers,
          ...joins.map((e) => pairId(e.left, e.right)),
          ...differs.map((e) => e.name),
        ],
        neighbors: [group(w("対応項目", "Equivalent items"), peers)],
        fields: differs.map((e) => field(e.name, e.left + " ／ " + e.right)),
      });
    }
    for (const e of pairs)
      add(pairId(e.left, e.right), e.text, {
        linked: [e.left, e.right],
        neighbors: [group(w("共通点", "About"), [e.left, e.right])],
      });
    for (const e of differences)
      add(e.name, e.name, {
        fields: [
          field(diagram.pairs.sides[0]?.name ?? "", e.left),
          field(diagram.pairs.sides[1]?.name ?? "", e.right),
        ],
      });
  }
  return facts;
}
