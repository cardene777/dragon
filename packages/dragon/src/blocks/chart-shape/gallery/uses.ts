/** 見本帳の部品の頁で、量の図の見た目の語を使う見本を探す関数 (#3560、`unit` は #3635)。鍵は記法の語で、部品の頁はこの順に語を並べる */
import type { BlockUses } from "../../gallery";

export const uses = {
  "attr:diagram.unit-label": (v) => v.diagram.chart?.unitLabel !== undefined,
  "attr:diagram.pattern": (v) => v.diagram.chart?.pattern !== undefined,
  "attr:diagram.curve": (v) => v.diagram.chart?.curve !== undefined,
  "attr:diagram.tag": (v) => v.diagram.chart?.tag !== undefined,
  "attr:diagram.back": (v) => v.diagram.chart?.back !== undefined,
  "attr:diagram.axis": (v) => v.diagram.chart?.axis !== undefined,
  "attr:diagram.align": (v) => v.diagram.chart?.align !== undefined,
  "attr:diagram.mark": (v) => v.diagram.chart?.mark !== undefined,
  "attr:diagram.form": (v) => v.diagram.chart?.form !== undefined,
  /** 量の図は見た目を必ず書くので、量の図の欄があるかで決める */
  "attr:diagram.shape": (v) => v.diagram.chart !== undefined,
  /** 1 点の件数は点で数える見た目の量の図と集合の重なりの図だけが書く */
  "attr:diagram.unit": (v) => v.diagram.chart?.unit !== undefined || v.diagram.venn?.unit !== undefined,
} satisfies BlockUses;
