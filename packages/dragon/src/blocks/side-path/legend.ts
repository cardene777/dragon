import type { Layout } from "../../layout/scene";
import type { NotationLang } from "../../words";

/** 点線の道の見分け方。図の右上に置く */
export const notTakenLegend = (lang: NotationLang): NonNullable<Layout["wireLegend"]> => [
  { label: lang === "ja" ? "今回通る道" : "Taken this time" },
  { label: lang === "ja" ? "通らない道" : "Not taken", dashed: true },
];
