import type { Diagram, FieldError } from "../../schema";
import type { NotationLang } from "../../words";
import { CHART_ITEMS_MOST, type ChartItem } from "./block";

/** References depend on declaration order and on the steps, so the schema checks the field types first. */
export function nestingErrors(diagram: Diagram, lang: NotationLang): FieldError[] {
  const chart = diagram.chart;
  if (chart?.shape !== "donut") return [];
  const earlier = new Map<string, ChartItem>();
  const groups = new Map<string | undefined, number>();
  const parents = new Set<string>();
  const errors: FieldError[] = [];
  for (const [index, item] of chart.items.entries()) {
    const count = (groups.get(item.in) ?? 0) + 1;
    groups.set(item.in, count);
    if (count > CHART_ITEMS_MOST)
      errors.push({
        pointer: `/chart/items/${index}/id`,
        message:
          lang === "ja"
            ? `同じ輪の項目は ${CHART_ITEMS_MOST} 個までにする`
            : `Write at most ${CHART_ITEMS_MOST} items at the same level under one parent`,
      });
    if (item.in !== undefined) {
      const parent = earlier.get(item.in);
      if (!parent || parent.in !== undefined)
        errors.push({
          pointer: `/chart/items/${index}/in`,
          message:
            lang === "ja"
              ? `${item.id} の親 ${item.in} は宣言していないか、それ自身が内訳の項目。in には、先に宣言した大きな項目を書く`
              : `The parent ${item.in} of ${item.id} is missing or is itself a part. Write a top-level item declared earlier for in`,
        });
      else parents.add(item.in);
    }
    earlier.set(item.id, item);
  }
  diagram.steps.forEach(({ events }, step) => {
    events.forEach((event, index) => {
      if (event.type === "set" && "item" in event && parents.has(event.item))
        errors.push({
          pointer: `/steps/${step}/events/${index}/item`,
          message:
            lang === "ja"
              ? `${event.item} の値は内訳の値を足した数になる。set は内訳の項目にだけ書く`
              : `The value of ${event.item} is the sum of its parts. Write set lines only for the parts`,
        });
    });
  });
  return errors;
}
