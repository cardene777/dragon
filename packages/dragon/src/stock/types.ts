/**
 * 物の集まりの図 (`stock`、#4178) の原本の形。宣言は原本の根の `stock` の欄に持ち、ブロックの宣言の欄 (`blocks`) を使わない。
 * 段ごとに起きることは、ほかの図と同じく段 (`steps`) の `events` に、種類の名前を頭に付けた出来事 (`stock-use` など) で持つ。
 * 物は作られて後で 1 度だけ使われ、出来事は物を使う入力と作る物を持つ。行の値をその場で書き換える表を比べるために並べられる
 */

/** 順番の帯。図の上の横の帯で、出来事のチップを届いた順に左から並べる */
export interface StockQueue {
  id: string;
  name: string;
}

/** 表の行。`value` は最初の段の前の値 */
export interface StockRow {
  id: string;
  name: string;
  value: string;
}

/** 2 列の表。`key` は鍵の列の名前、`value` は値の列の名前 */
export interface StockTable {
  id: string;
  name: string;
  key?: string;
  value?: string;
  rows: StockRow[];
}

/** 入れ物。1 つの図に 0 か 1 つ */
export interface StockPool {
  id: string;
  name: string;
  note?: string;
}

/** 規則。書いた順に 1 から番号を付ける */
export interface StockRule {
  id: string;
  name: string;
}

/** 最初の段より前から在る物。`in` は入れ物の名札で、入れ物の外の物は持たない。`amount` は数と単位の字 */
export interface StockItem {
  id: string;
  name: string;
  in?: string;
  amount?: string;
  lock?: string;
  note?: string;
}

/** 出来事。`earlier` はそれより前の履歴を省いた出来事 (`[from: earlier]`) */
export interface StockEventDecl {
  id: string;
  name: string;
  note?: string;
  earlier?: true;
}

/** 物の集まりの図の見え方。`zones` は未使用と使用済みの 2 つの区画 (案B)。書かない図は口に門を立てた入れ物 (案A) */
export type StockLook = "zones";

/** 物の集まりの図の形。`chain` は出来事の連なり */
export type StockShape = "chain" | "legacy";

/** 物の集まりの図の宣言。原本の根の `stock` の欄 */
export interface StockSpec {
  look?: StockLook;
  shape?: StockShape;
  queue?: StockQueue;
  table?: StockTable;
  pool?: StockPool;
  rules?: StockRule[];
  items?: StockItem[];
  events?: StockEventDecl[];
}

/** 入力が出来事の中に現れ、指す物へ参照の線が伸びる */
export interface StockInput {
  type: "stock-input";
  id: string;
  event: string;
  item: string;
  proof?: string;
}

/** 出来事から物へ参照の線だけが伸びる */
export interface StockPoint {
  type: "stock-point";
  event: string;
  items: string[];
}

/** 入力の証明と、指す物の使える条件を✓の線で結ぶ */
export interface StockUnlock {
  type: "stock-unlock";
  input: string;
}

/** 物が門へ滑り、入れ物から出て受け皿に残る */
export interface StockUse {
  type: "stock-use";
  event: string;
  items: string[];
}

/** 新しい物が門から現れて入れ物に入る */
export interface StockMake {
  type: "stock-make";
  event: string;
  id: string;
  name: string;
  amount?: string;
  lock?: string;
}

/** 門が規則を上から確かめる */
export interface StockCheck {
  type: "stock-check";
  event: string;
}

/** `check` の後に書き、その規則を✕にする。`stop` の後の規則は「—」 */
export interface StockFail {
  type: "stock-fail";
  rule: string;
  value?: string;
  stop?: true;
}

/** 出来事に断りの札が付き、入れ物は変わらない */
export interface StockRefuse {
  type: "stock-refuse";
  event: string;
  reason: string;
}

/** 順番の帯の出来事を並べ直す */
export interface StockLine {
  type: "stock-line";
  queue: string;
  events: string[];
}

/** 物か表の行に印を付けて他を薄くする。`unused` は今使われていない全ての物。`sum` は合計の札の名前 */
export interface StockPick {
  type: "stock-pick";
  items?: string[];
  unused?: true;
  sum?: string;
}

/** 入力が指す物の金額の合計から、作った物の金額の合計を引いた式の札を出す */
export interface StockDiff {
  type: "stock-diff";
  event: string;
  name: string;
}

/** 表の行の値をその場で書き換える。`by` は書き換えた出来事 */
export interface StockSet {
  type: "stock-set";
  row: string;
  value: string;
  by?: string;
}

/** 入れ物か表の下の説明を書き換える */
export interface StockNote {
  type: "stock-note";
  target: string;
  text: string;
}

/** 物の集まりの図の段の中で起きること */
export type StockStepEvent =
  | StockInput
  | StockPoint
  | StockUnlock
  | StockUse
  | StockMake
  | StockCheck
  | StockFail
  | StockRefuse
  | StockLine
  | StockPick
  | StockDiff
  | StockSet
  | StockNote;
