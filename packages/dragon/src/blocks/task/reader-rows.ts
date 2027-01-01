/** 手書き風の予定の図の行。升、作業、節目、囲んだ期間、節目どうしの間の順に並べる */
import { paintColorOf } from "../../look/color-role";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";

export type Row = {
  id: string;
  name: string;
  from: number;
  to: number;
  color?: ReturnType<typeof paintColorOf>;
  text?: string;
  point: boolean;
  /** 作業と節目のほかの行。`cells` は目盛りごとの升、`span` は囲んだ期間、`gap` は節目から節目までの線 */
  other?: "cells" | "span" | "gap";
  boxed?: boolean;
};

const cellRows = (diagram: DiagramModel): Row[] =>
  diagram.time!.rows.map((row) => ({
    id: row.id,
    name: row.name ?? row.id,
    from: 0,
    to: diagram.time!.scale.count - 1,
    color: paintColorOf(row.color),
    point: false,
    other: "cells",
  }));

/** 囲んだ期間と、節目どうしを結んだ線 */
function laterRows(diagram: DiagramModel, lang: NotationLang): Row[] {
  const places = new Map((diagram.time!.points ?? []).map((point) => [point.id, point]));
  const out = new Map<string, Row>();
  for (const event of diagram.steps.flatMap((step) => step.events)) {
    if (event.type === "span")
      out.set(`span ${event.text}`, {
        id: `span-${event.from}-${event.to}`,
        name: event.text,
        from: event.from,
        to: event.to,
        color: paintColorOf(event.color),
        point: false,
        other: "span",
        boxed: event.shape === "box",
      });
    if (event.type !== "edge") continue;
    const a = places.get(event.from);
    const b = places.get(event.to);
    if (!a || !b) continue;
    const [from, to] = [a.name ?? a.id, b.name ?? b.id];
    out.set(`gap ${from} ${to}`, {
      id: `gap-${from}-${to}`,
      name: lang === "ja" ? `${from}から${to}まで` : `${from} to ${to}`,
      from: a.at,
      to: b.at,
      text: event.label,
      point: false,
      other: "gap",
    });
  }
  return [...out.values()];
}

/** 作業は書いた順のまま、節目は、その日か後に始まって後まで続く最初の作業の前へ入れる */
function rowsInOrder(diagram: DiagramModel): Row[] {
  const { tasks = [], points = [] } = diagram.time!;
  const latest = diagram.steps.flatMap((step) => step.events).reverse();
  const rows: Row[] = tasks.map((task) => ({
    ...task,
    color: paintColorOf(task.color),
    point: false,
  }));
  for (const point of [...points].sort((a, b) => a.at - b.at)) {
    const note = latest.find((e) => e.type === "swap" && e.box === point.id);
    const said = note?.type === "swap" ? note : undefined;
    const next = rows.findIndex(
      (other) => !other.point && other.from >= point.at && other.to > point.at,
    );
    rows.splice(next < 0 ? rows.length : next, 0, {
      id: point.id,
      name: point.name ?? point.id,
      from: point.at,
      to: point.at,
      color: paintColorOf(said?.color) ?? paintColorOf(point.color),
      text: said?.text,
      point: true,
    });
  }
  return rows;
}

export const scheduleRows = (diagram: DiagramModel, lang: NotationLang): Row[] => [
  ...cellRows(diagram),
  ...rowsInOrder(diagram),
  ...laterRows(diagram, lang),
];
