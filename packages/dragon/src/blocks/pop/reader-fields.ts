import { erChanges } from "../../layout/er/reader-change";
import { apply } from "../numeric-tile/formula";
import { TASK_STATE_WORDS, taskState } from "../task/state";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { dateAt, displayDate } from "../scale/calendar";
import { CHART_NONE, CHART_NONE_NAME } from "../chart-item/read";
import type { ChartItem } from "../chart-item/block";

export type DetailField = { name: string; value: string };
export type DetailFacts = {
  id: string;
  name: string;
  qualifiedName?: string;
  container?: string;
  note?: string;
  fields?: DetailField[];
  fieldsHeading?: string;
  linked?: string[];
  /** 表の全部の項目。`note` は書いた説明か、番号の意味 */
  columns?: { id: string; name: string; value: string; note?: string }[];
  /** この項目から出る結びと、つながる行の数の文 */
  links?: { to: string; text: string }[];
  neighbors?: { heading: string; ids: string[] }[];
  peers?: string[];
  heading?: string;
  related?: { heading: string; rows: { id: string; label: string }[] }[];
  path?: string[];
  tracePath?: string[];
  stageHeading?: string;
  relationRows?: "amounts" | "off";
  stages?: { step: number; name: string; number?: number }[];
};

import { chartUnit } from "../chart-set/unit";

const number = (value: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value);
const pct = (a: number, b: number) => (b ? number((a / b) * 100) + "%" : "—");
const numeric = (value: string) =>
  Number(
    value
      .replaceAll(",", "")
      .match(/^[+−-]?\d+(?:\.\d+)?/u)?.[0]
      ?.replace("−", "-"),
  );

export function readerFacts(diagram: DiagramModel, lang: NotationLang, distribution = false) {
  const w = (ja: string, en: string) => (lang === "ja" ? ja : en);
  const field = (name: string, en: string, value: string | number): DetailField => ({
    name: w(name, en),
    value: typeof value === "number" ? number(value) : value,
  });
  const rank = (value: number, all: number[]) => {
    const position = 1 + all.filter((n) => n > value).length;
    return field("順位", "Rank", w(`${position}位`, `#${position} by count`));
  };
  const items = new Map<string, DetailFacts>();
  const steps = diagram.steps.flatMap((step) => step.events);
  const latest = [...steps].reverse();
  const tables = diagram.er?.tables ?? [];
  const tableOf = (ref: string) => ref.slice(0, ref.indexOf("."));
  const isSingle = (table: (typeof tables)[number], row: (typeof table.fields)[number]) =>
    Boolean(row.key) && table.fields.filter((one) => one.key).length === 1;
  const nameOf = (id: string) => tables.find((one) => one.id === id)?.name ?? id;
  const written = new Map(diagram.about?.map(({ id, text }) => [id, text]));
  const sentence = (one: string, other: string, single: boolean) =>
    w(
      `${nameOf(one)}の1行に、${nameOf(other)}は${single ? "1行だけ" : "何行も"}つながる。`,
      `One ${nameOf(one)} row links to ${single ? "one" : "many"} ${nameOf(other)} ${single ? "row" : "rows"}.`,
    );
  /** 項目 `ref` を指す、ほかの表の項目。指す側も1行だけかを持つ */
  const pointing = (ref: string) =>
    tables.flatMap((other) =>
      other.fields.flatMap((row) =>
        row.ref === ref
          ? [
              {
                table: other.id,
                field: other.id + "." + row.name,
                single: isSingle(other, row),
              },
            ]
          : [],
      ),
    );
  const count = (single: boolean) => (single ? w("1行だけ", "One row") : w("何行も", "Many rows"));
  const changes = erChanges(diagram);
  for (const table of tables) {
    const rows = table.fields.map((row) => {
      const id = table.id + "." + row.name;
      const changed = changes.get(id);
      const value = changed?.after ?? row.value;
      items.set(id, {
        id,
        name: row.name,
        qualifiedName: w(table.name + "の" + row.name, table.name + " " + row.name),
        container: table.id,
        ...(row.ref
          ? {
              note: w(
                `${nameOf(tableOf(row.ref))}の表の${row.ref.slice(row.ref.indexOf(".") + 1)}と同じ番号。`,
                `Same number as ${nameOf(tableOf(row.ref))} ${row.ref.slice(row.ref.indexOf(".") + 1)}.`,
              ),
            }
          : row.key
            ? { note: w("この表の行を1つに決める番号。", "Picks one row of this table.") }
            : {}),
        fields: [
          field("値", "Value", value),
          ...(changed && changed.before !== changed.after
            ? [field("前の値", "Before", changed.before)]
            : []),
          ...(changed?.formula ? [field("計算", "Calculation", changed.formula)] : []),
        ],
        relationRows: "off",
        links: [
          ...(row.ref
            ? [{ to: row.ref, text: sentence(tableOf(row.ref), table.id, isSingle(table, row)) }]
            : []),
          ...pointing(id).map((one) => ({
            to: one.field,
            text: sentence(table.id, one.table, one.single),
          })),
        ],
        neighbors: [
          {
            heading: w("関連する項目", "Related fields"),
            ids: [...(row.ref ? [row.ref] : []), ...pointing(id).map((one) => one.field)],
          },
        ],
      });
      return id;
    });
    const alone = !table.fields.some((row) => row.ref) && !rows.some((id) => pointing(id).length);
    items.set(table.id, {
      id: table.id,
      name: table.name,
      ...(alone ? { note: w("ほかの表とはつながらない。", "Not linked to another table.") } : {}),
      linked: rows,
      columns: rows.map((id) => {
        const { name, fields, note: standard } = items.get(id)!;
        const note = written.get(id) ?? standard;
        return { id, name, value: fields?.[0]?.value ?? "", ...(note ? { note } : {}) };
      }),
      related: [
        {
          heading: w("関連する表", "Related tables"),
          rows: [
            ...table.fields.flatMap((row) =>
              row.ref ? [{ id: tableOf(row.ref), label: count(true) }] : [],
            ),
            ...rows.flatMap((id) =>
              pointing(id).map((one) => ({ id: one.table, label: count(one.single) })),
            ),
          ],
        },
      ],
    });
  }
  // 木の箱。書いた値か、下から上がって来た物を持つ
  const grown = steps.filter((e) => e.type === "leaf" || e.type === "node");
  const inTree = new Set(grown.map((e) => e.id));
  for (const box of grown) {
    const arrived = latest.find(
      (e) =>
        e.type === "edge" &&
        e.to === box.id &&
        e.carry.kind === "tag" &&
        box.type === "node" &&
        (box.children?.includes(e.from) ||
          grown.some(
            (child) => child.type === "node" && child.id === e.from && child.parent === box.id,
          )),
    );
    const winner =
      box.hash === undefined && arrived?.type === "edge" && arrived.carry.kind === "tag"
        ? arrived.carry.text
        : undefined;
    items.set(box.id, {
      id: box.id,
      name: box.name ?? box.id,
      ...(box.note ? { note: box.note } : {}),
      ...(box.hash === undefined ? {} : { fields: [field("値", "Value", box.hash)] }),
      ...(winner !== undefined && inTree.has(winner)
        ? { neighbors: [{ heading: w("勝者", "Winner"), ids: [winner] }] }
        : {}),
    });
  }
  if (diagram.time) {
    const { scale, tasks = [], points = [] } = diagram.time;
    const at = (offset: number) =>
      scale.calendar
        ? displayDate(dateAt(scale.calendar, offset), lang)
        : number((scale.from ?? 0) + offset) + (lang === "ja" ? scale.unit : " " + scale.unit);
    const today = scale.calendar ? latest.find((event) => event.type === "now")?.to : undefined;
    const progress = (from: number, to: number, start: boolean) => {
      const state = taskState({ from, to }, today);
      if (!state) return [];
      const days = state === "doing" ? to - today! : state === "next" ? from - today! : 0;
      const rest =
        days === 0
          ? ""
          : state === "next" && start
            ? w(` (${days}日後に開始)`, ` (starts in ${days} days)`)
            : w(` (あと${days}日)`, ` (${days} days left)`);
      return [field("状況", "Progress", TASK_STATE_WORDS[lang][state] + rest)];
    };
    for (const task of tasks)
      items.set(task.id, {
        id: task.id,
        name: task.name,
        fields: [
          field("開始", "Start", at(task.from)),
          field("終了", "End", at(task.to)),
          field(
            scale.calendar ? "日数" : "長さ",
            "Duration",
            number(task.to - task.from + 1) +
              (scale.calendar
                ? w("日", " days")
                : w(scale.unit.replace(/目$/u, ""), " " + scale.unit)),
          ),
          ...progress(task.from, task.to, true),
        ],
        peers: tasks
          .filter((other) => other !== task && other.from <= task.to && other.to >= task.from)
          .map((other) => other.id),
      });
    for (const point of points)
      items.set(point.id, {
        id: point.id,
        name: point.name ?? point.id,
        fields: [
          field(scale.calendar ? "日付" : "時点", scale.calendar ? "Date" : "Time", at(point.at)),
          ...progress(point.at, point.at, false),
        ],
      });
  }
  if (diagram.chart) {
    const { items: declared, shape, unitLabel = "" } = diagram.chart;
    const isBar = shape === "bar" || shape === "column";
    const chartValues = new Map<string, { name: string; value: number }[]>();
    for (const step of diagram.steps)
      for (const event of step.events)
        if (event.type === "set" && "item" in event) {
          const values = chartValues.get(event.item) ?? [];
          values.push({ name: step.title, value: event.value });
          chartValues.set(event.item, values);
        }
    const columns: readonly ChartItem[] =
      shape === "dots" && chartValues.has(CHART_NONE)
        ? [...declared, { id: CHART_NONE, name: CHART_NONE_NAME[lang] }]
        : declared;
    const own = (id: string) => chartValues.get(id)?.at(-1)?.value ?? 0;
    const parts = new Map<string, number>();
    for (const item of columns)
      if (item.in !== undefined) parts.set(item.in, (parts.get(item.in) ?? 0) + own(item.id));
    const values = columns.map(({ id }) => parts.get(id) ?? own(id));
    const total = columns.reduce(
      (sum, item, i) => (item.in === undefined ? sum + values[i]! : sum),
      0,
    );
    const max = Math.max(...values);
    const withUnit = (value: number) => number(value) + chartUnit(unitLabel);
    for (const [i, item] of columns.entries()) {
      const value = values[i]!;
      if (item.in !== undefined) {
        const parent = columns.find(({ id }) => id === item.in)?.name ?? item.in;
        items.set(item.id, {
          id: item.id,
          name: item.name,
          fields: [
            field("値", "Count", withUnit(value)),
            field("割合", "Share", pct(value, total)),
            field(
              parent + "の中の割合",
              "Share within " + parent,
              pct(value, parts.get(item.in) ?? 0),
            ),
          ],
        });
        continue;
      }
      const prev = values[i - 1];
      const data = chartValues.get(item.id) ?? [];
      const peak = Math.max(...data.map((d) => d.value));
      const fields =
        isBar && diagram.steps.length > 1
          ? data.map((d) => field(d.name, d.name, withUnit(d.value)))
          : shape === "line"
            ? data.map((d) =>
                field(d.name, d.name, withUnit(d.value) + (d.value === peak ? " ★" : "")),
              )
            : shape === "waterfall"
              ? i === 0 || i === values.length - 1
                ? [field("値", "Value", withUnit(value))]
                : [
                    field(
                      value < 0 ? "減少" : "増加",
                      value < 0 ? "Decrease" : "Increase",
                      withUnit(Math.abs(value)),
                    ),
                    field(
                      "累計",
                      "Running total",
                      withUnit(values.slice(0, i + 1).reduce((a, b) => a + b, 0)),
                    ),
                  ]
              : shape === "funnel"
                ? [
                    field("値", "Count", withUnit(value)),
                    ...(prev === undefined
                      ? []
                      : [
                          field("通過率", "Retained", pct(value, prev)),
                          field("減少数", "Decrease", withUnit(prev - value)),
                        ]),
                  ]
                : [
                    ...(unitLabel === "%"
                      ? [field("割合", "Share", withUnit(value))]
                      : [
                          ...(shape === "donut" ? [] : [field("値", "Count", withUnit(value))]),
                          field("割合", "Share", pct(value, total)),
                        ]),
                    ...(isBar
                      ? value === max
                        ? []
                        : [field("最大との差", "From highest", withUnit(max - value))]
                      : [rank(value, values)]),
                  ];
      items.set(item.id, { id: item.id, name: item.name, fields });
    }
  }
  if (diagram.valueScale) {
    const { bands, unit = "" } = diagram.valueScale;
    const now = latest.find((e) => e.type === "scale-reading")?.value;
    for (const [i, b] of bands.entries()) {
      const here =
        now !== undefined &&
        now >= b.from &&
        (now < b.to || (i === bands.length - 1 && now === b.to));
      items.set(b.name, {
        id: b.name,
        name: b.name,
        fields: [
          field("範囲", "Range", number(b.from) + " – " + number(b.to) + unit),
          ...(now === undefined
            ? []
            : [
                field(
                  "現在値",
                  "Current value",
                  here ? number(now) + unit : w("範囲の外", "Outside this range"),
                ),
              ]),
          ...(here && i < bands.length - 1
            ? [field("次の範囲まで", "To next range", number(b.to - now) + unit)]
            : []),
        ],
      });
    }
  }
  if (diagram.density) {
    const axes = diagram.density;
    const given = steps.filter((e) => e.type === "density-value");
    const cells = [...new Map(given.map((e) => [e.row + "." + e.column, e])).values()];
    const labels = new Map(axes.map((a) => [a.id, a.name]));
    for (const c of cells) {
      const id = c.row + "." + c.column;
      const row = cells.filter((e) => e.row === c.row);
      const average = row.reduce((s, e) => s + e.value, 0) / row.length;
      items.set(id, {
        id,
        name: [labels.get(c.row), labels.get(c.column)].join(" "),
        linked: [
          c.row,
          c.column,
          ...cells
            .filter((e) => e.row === c.row || e.column === c.column)
            .map((e) => e.row + "." + e.column),
        ],
        fields: [
          field("値", "Count", c.value),
          rank(
            c.value,
            cells.map((e) => e.value),
          ),
          field(
            "行平均との差",
            "From row average",
            (c.value > average ? "+" : "") + number(c.value - average),
          ),
        ],
      });
    }
    for (const axis of axes) {
      const own = cells
        .filter((e) => e.row === axis.id || e.column === axis.id)
        .sort((a, b) => b.value - a.value);
      if (!own.length) continue;
      const nameOf = (c: (typeof own)[number]) =>
        (labels.get(c.row === axis.id ? c.column : c.row) ?? "") + " " + number(c.value);
      items.set(axis.id, {
        id: axis.id,
        name: axis.name,
        linked: own.map((e) => e.row + "." + e.column),
        fields: [
          field("最大", "Maximum", nameOf(own[0]!)),
          field("最小", "Minimum", nameOf(own.at(-1)!)),
        ],
      });
    }
  }
  const terms = steps.filter((e) => e.type === "numeric-tile");
  let sum = 0;
  const expression: string[] = [];
  for (const t of terms) {
    const value = numeric(t.value);
    sum = !expression.length || t.op === "=" ? value : apply(sum, t.op, value);
    expression.push(...(expression.length ? [t.op ?? "+"] : []), t.value);
    const calculation = terms.some((term) => term.op !== undefined);
    items.set(t.id, {
      id: t.id,
      name: t.name,
      note: t.sub,
      fields: calculation
        ? [
            field("計算式", "Expression", expression.join(" ")),
            ...(Number.isFinite(sum) && sum !== value
              ? [
                  field(
                    "累計",
                    "Running total",
                    number(sum) + (t.value.match(/[^\d.,]+$/u)?.[0] ?? ""),
                  ),
                ]
              : []),
          ]
        : [
            field("値", "Value", t.value),
            ...(t.past ? [field("これまで", "So far", t.past.map(number).join(" → "))] : []),
          ],
    });
  }
  const wires = steps.filter((e) => e.type === "edge");
  for (const box of distribution ? diagram.boxes : []) {
    const links = wires.filter((e) => e.to === box.id);
    const amount = (xs: typeof links) =>
      xs.reduce((n, e) => n + (e.label ? numeric(e.label) || 0 : 0), 0);
    const outgoing = wires.filter((e) => e.from === box.id);
    const from = links[0]?.from;
    const compared = from ? wires.filter((e) => e.from === from) : [];
    const value = amount(links.length ? links : outgoing);
    items.set(box.id, {
      id: box.id,
      name: box.name,
      fields: [
        field("値", "Count", value),
        ...(from ? [field("割合", "Share", pct(value, amount(compared)))] : []),
      ],
    });
  }
  return items;
}
