/**
 * 手書き風の、点で数えるベン図 (`[shape: dots]`)。
 *
 * 重なりごとの数を1つの項目とみなし、点の図と同じ紙と行で見せる。
 */
import { exclusiveOf, regionKey, regionsOf } from "../../blocks/circle/regions";
import type { PartLayout } from "../../blocks/box/picture";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { readerDots } from "../chart/reader-dots";

export function readerVennDots(diagram: DiagramModel, lang: NotationLang): PartLayout {
  const ja = lang === "ja";
  const { sets, unit, unitLabel } = diagram.venn!;
  const order = sets.map((set) => set.id);
  const nameOf = new Map(sets.map((set) => [set.id, set.name]));
  const events = diagram.steps.flatMap((step) => step.events);
  const counts = new Map(
    events.flatMap((event) =>
      event.type === "count" ? [[regionKey(order, event.sets), event.value] as const] : [],
    ),
  );
  const none = events.flatMap((event) => (event.type === "none" ? [event.value] : [])).at(-1);
  const titleOf = (members: readonly string[]): string => {
    const names = members.map((id) => nameOf.get(id)!);
    if (members.length === 1) return ja ? `${names[0]}だけ` : `Only ${names[0]}`;
    if (members.length === order.length && order.length > 2)
      return ja ? `${order.length}つ全部` : `All ${order.length}`;
    return names.join(ja ? "と" : " and ");
  };
  const regions = regionsOf(order).flatMap((members) => {
    const value = exclusiveOf(order, members, (key) => counts.get(key), () => false);
    if (value === undefined || value <= 0) return [];
    const color = members.length === 1 ? sets.find((set) => set.id === members[0])?.color : undefined;
    return [{ id: members.join("&"), name: titleOf(members), value, ...(color ? { color } : {}) }];
  });
  if (none) regions.push({ id: "none", name: ja ? "どれにも入らない" : "In none", value: none, color: "slate" });
  return readerDots(
    {
      ...diagram,
      chart: {
        shape: "dots",
        ...(unit === undefined ? {} : { unit }),
        ...(unitLabel === undefined ? {} : { unitLabel }),
        items: regions.map(({ value: _value, ...item }) => item),
      },
      steps: [
        {
          ...diagram.steps[0]!,
          events: regions.map(({ id, value }) => ({ type: "set" as const, item: id, value })),
        },
      ],
    },
    lang,
  );
}
