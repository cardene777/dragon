/**
 * 部品の対応の図 (`pairs`、#4178) の原本の形。列と部品は原本の根の `pairs` の欄に持ち、ブロックの宣言の欄 (`blocks`) を使わない。
 * 段ごとに起きることは、ほかの図と同じく段 (`steps`) の `events` に、種類の名前を頭に付けた出来事 (`pairs-pair` など) で持つ
 */

/** 列。ちょうど 2 つで、1 つ目が左、2 つ目が右 */
export interface PairsSide {
  id: string;
  name: string;
}

/** 部品。`side` は列の名札で、列ごとに書いた順に上から並ぶ */
export interface PairsPart {
  id: string;
  name: string;
  side: string;
  note?: string;
  icon?: string;
}

/** 部品の対応の図の見え方。`middle` は対の中身を真ん中の列の札に置く (案E)。書かない図は 2 つの列を対の線で結ぶ (案D) */
export type PairsLook = "middle";

/** 部品の対応の図の列と部品。原本の根の `pairs` の欄 */
export interface PairsSpec {
  look?: PairsLook;
  sides: PairsSide[];
  parts: PairsPart[];
}

/** 2 つの部品を対で結ぶ。`text` は対の中身 */
export interface PairsPair {
  type: "pairs-pair";
  left: string;
  right: string;
  text: string;
}

/** 部品の横に例の札の組を出す。前の札に取り消し線を引き、後の札を出す */
export interface PairsExample {
  type: "pairs-example";
  part: string;
  before: string;
  after: string;
}

/** 違う所の帯を対の行の下に出す。`of` は関わる対の左の部品 */
export interface PairsDiffer {
  type: "pairs-differ";
  name: string;
  left: string;
  right: string;
  of?: string;
}

/** 部品の対応の図の段の中で起きること */
export type PairsStepEvent = PairsPair | PairsExample | PairsDiffer;
