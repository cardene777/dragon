/**
 * 見本の一覧を絞り込む時に、図の種類に当てる別の呼び名。
 * 画面に出す名前は `text.ts` の `shelf.kinds` が持ち、ここの名前は出さない。同じ種類を別の名で覚えている人が探せるようにする
 */
import type { Diagram } from "@cardenelabs/dragon/light";

export const KIND_ALIASES: Partial<Record<Diagram["kind"], readonly string[]>> = {
  architecture: ["システム構成図", "system diagram"],
  pipe: ["配管図", "配管の図", "送金", "money flow"],
  flow: ["フローチャート", "手順の図", "flowchart"],
  sequence: ["時系列図"],
  git: ["枝分かれの図", "branch"],
  er: ["データベース", "database"],
  tree: ["組織図", "木の図", "org chart"],
  chart: ["棒グラフ", "折れ線グラフ", "円グラフ", "ファネル", "ウォーターフォール", "bar", "line", "pie", "funnel"],
  time: ["年表", "時間軸の図"],
  plan: ["工程表", "スケジュール", "schedule"],
  venn: ["集合"],
  lineup: ["かんばん", "列の図", "kanban"],
  stock: ["在庫", "inventory"],
};
