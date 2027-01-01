/** ファネル図の、段ごとの数と言葉。どちらのそろえ方で描いても同じ数と言葉を使う */
import { chartUnit } from "../../blocks/chart-set/unit";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { chartTable, declaredColors } from "./reader-values";

const WORDS = {
  ja: {
    left: (n: string) => `${n}が去った`,
    kept: "残った割合",
    all: "始めから終わりまで",
    of: (all: string, last: string) => `${all}のうち${last}`,
    tiny: "0.1%未満",
  },
  en: {
    left: (n: string) => `${n} dropped off`,
    kept: "Kept",
    all: "From start to end",
    of: (all: string, last: string) => `${last} of ${all}`,
    tiny: "under 0.1%",
  },
} satisfies Record<NotationLang, unknown>;

export function funnelValues(diagram: DiagramModel, lang: NotationLang) {
  const say = WORDS[lang];
  const { items, unitLabel = "" } = diagram.chart!;
  const table = chartTable(diagram, lang);
  return {
    say,
    items,
    values: table.rows.at(-1)!,
    colors: declaredColors(items),
    shown: (value: number) => table.text(value) + chartUnit(unitLabel),
    percent: (part: number, whole: number) => {
      const share = (100 * part) / (whole || 1);
      return share > 0 && share < 0.05 ? say.tiny : `${Number(share.toFixed(share < 10 ? 1 : 0))}%`;
    },
  };
}

export type FunnelValues = ReturnType<typeof funnelValues>;
