/**
 * 物の集まりの図 (`stock`) と部品の対応の図 (`pairs`) の検査が共に使う記法と道具 (#4178)。
 *
 * 記法は課題の本文の要件 (MasteryOS の UTXO の教材の図の工程が書いた物) の図 0 から 5 を、書き戻した形の行の並びで書く。
 * 記法の細部と、描いた結果が持つ物 (並べた所の欄と SVG の印) は `docs/design/specs/stock-pairs.md` が持つ。
 * 段ごとに変わる部品は、持ち主ごとのカードの図 (#3846) と同じく段ごとの組 (`data-dg-only` に 0 から数えた段の番号) に描く。
 * 検査は描いた SVG を jsdom で読み、ほかの段の組の中の要素を、その段では見えない物と数える。
 */
import { expect } from "vitest";
import type { Motion } from "./motion-support";
import type { Rect } from "./render-support";

export type Lang = "ja" | "en";
export const LANGS = ["ja", "en"] as const;
export type Point = [number, number];

/** 仮名と漢字 */
export const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;

/** 図 0。その場で書き換える表と、物を使い切って作る入れ物を、同じ支払いで並べる。`table`、`row`、`set [by]`、`pick [sum]`、`note` を使う */
export const FIG0 = [
  "stock 同じ支払いを2つの台帳で書く",
  "",
  "table acct as 口座の残高の表 [key: 持ち主, value: 残高]",
  "  row alice as Alice: 0.8 BTC",
  "  row bob as Bob: 0 BTC",
  "",
  "pool bag as 未使用の出力の束",
  "",
  "item o1 as Aliceの出力 in bag [amount: 0.5 BTC]",
  "item o2 as Aliceの出力 in bag [amount: 0.3 BTC]",
  "",
  "event pay as AliceがBobへ0.6 BTCを払う",
  "",
  "step 同じ持ち物を2通りに書く",
  "  say 左の表はAliceの行に0.8 BTCを書き、右の束はAliceの0.5 BTCと0.3 BTCの出力を持つ。",
  "  pick alice",
  "  pick o1, o2 [sum: Aliceの持ち物]",
  "",
  "step 左は残高を書き換える",
  "  say 左の表はAliceとBobの残高をその場で書き換える。消える行も生まれる行も無い。",
  "  set alice: 0.2 BTC [by: pay]",
  "  set bob: 0.6 BTC [by: pay]",
  "",
  "step 右は出力を使い切って作る",
  "  say 右の束では2つの出力が丸ごと使われ、Bobへの出力とお釣りの出力が現れる。",
  "  use pay: o1, o2",
  "  make pay: o3 as Bobの出力 [amount: 0.6 BTC]",
  "  make pay: o4 as Aliceのお釣り [amount: 0.2 BTC]",
  "",
  "step 結果を並べる",
  "  say 左は数が変わり、右は物が入れ替わった。",
  "  note acct: 数を書き換えた",
  "  note bag: 物を使い切って作った",
  "",
].join("\n");

/** 図 1。入れ物を持たず、出来事は入力と作った物を中に持つ枠になる。`input`、`unlock`、`make`、`diff` を使う */
export const FIG1 = [
  "stock 取引b7c2の部品",
  "",
  "item a1f3_0 as a1f3:0 [amount: 0.5 BTC, lock: Aliceの鍵で使える]",
  "item c9d2_1 as c9d2:1 [amount: 0.3 BTC, lock: Aliceの鍵で使える]",
  "",
  "event b7c2 as 取引b7c2",
  "",
  "step 前の出力",
  "  say 前の取引が作った出力a1f3:0とc9d2:1は、それぞれ金額と使える条件を持つ。",
  "  pick a1f3_0, c9d2_1",
  "",
  "step 入力が前の出力を指す",
  "  say 取引b7c2の入力in0とin1は、使う出力を指す。",
  "  input in0 of b7c2 -> a1f3_0 [proof: Aliceの署名と公開鍵]",
  "  input in1 of b7c2 -> c9d2_1 [proof: Aliceの署名と公開鍵]",
  "",
  "step 証明が条件を満たす",
  "  say 各入力は署名と公開鍵を出し、指す出力の条件を満たす。",
  "  unlock in0",
  "  unlock in1",
  "",
  "step 新しい出力",
  "  say 取引b7c2は、Bobへの0.6 BTCの出力と、Aliceへの0.19 BTCのお釣りの出力を作る。",
  "  make b7c2: b7c2_0 as b7c2:0 [amount: 0.6 BTC, lock: Bobの鍵で使える]",
  "  make b7c2: b7c2_1 as b7c2:1 [amount: 0.19 BTC, lock: Aliceの鍵で使える]",
  "",
  "step 差が手数料になる",
  "  say 入力の合計と出力の合計の差が、手数料になる。",
  "  diff b7c2: 手数料",
  "",
].join("\n");

/** 図 2。入れ物と、口に立つ門。段 2 で使い、段 3 で作り、段 4 で数える */
export const FIG2 = [
  "stock 取引がUTXOの集合を変える",
  "",
  "pool utxo as UTXOの集合 [note: 台帳の今の状態]",
  "",
  "item a1f3_0 as a1f3:0 in utxo [amount: 0.5 BTC, lock: Aliceの鍵]",
  "item c9d2_1 as c9d2:1 in utxo [amount: 0.3 BTC, lock: Aliceの鍵]",
  "item t9e41_0 as 9e41:0 in utxo [amount: 0.4 BTC, lock: Carolの鍵]",
  "",
  "event b7c2 as 取引b7c2",
  "",
  "step 今の状態",
  "  say 集合の中の3つの出力が、台帳の今の状態になる。",
  "",
  "step 入力の出力を取り除く",
  "  say 取引b7c2は、入力が指すa1f3:0とc9d2:1を集合から取り除く。",
  "  use b7c2: a1f3_0, c9d2_1",
  "",
  "step 新しい出力を加える",
  "  say 取引b7c2が作った2つの出力が集合に加わる。取引に関わらない9e41:0は残り続ける。",
  "  make b7c2: b7c2_0 as b7c2:0 [amount: 0.6 BTC, lock: Bobの鍵]",
  "  make b7c2: b7c2_1 as b7c2:1 [amount: 0.19 BTC, lock: Aliceの鍵]",
  "",
  "step Aliceの持ち物を数える",
  "  say Aliceの持ち物は、Aliceの鍵で使える出力を拾って足した0.19 BTCになる。",
  "  pick b7c2_1 [sum: Aliceの鍵で使える出力の合計]",
  "",
].join("\n");

/** 図 2 を、未使用と使用済みの 2 つの区画で描く */
export const ZONES = FIG2.replace(
  "stock 取引がUTXOの集合を変える\n",
  "stock 取引がUTXOの集合を変える [look: zones]\n",
);

/** 図 3。出来事の連なり (`[shape: chain]`)。前の履歴を省いた出来事 (`[from: earlier]`) と `pick unused` を使う */
export const FIG3 = [
  "stock 出力が取引を連ねる [shape: chain]",
  "",
  "pool utxo as UTXOの集合",
  "",
  "event a1f3 as 取引a1f3 [from: earlier]",
  "event c9d2 as 取引c9d2 [from: earlier]",
  "event t9e41 as 取引9e41 [from: earlier]",
  "event b7c2 as 取引b7c2",
  "event f6a7 as 取引f6a7",
  "",
  "step 前の取引が出力を出す",
  "  say 前の取引a1f3とc9d2と9e41が、それぞれ出力を出す。",
  "  make a1f3: a1f3_0 as a1f3:0 [amount: 0.5 BTC, lock: Aliceの鍵]",
  "  make c9d2: c9d2_1 as c9d2:1 [amount: 0.3 BTC, lock: Aliceの鍵]",
  "  make t9e41: t9e41_0 as 9e41:0 [amount: 0.4 BTC, lock: Carolの鍵]",
  "",
  "step 取引b7c2が出力を受けて出す",
  "  say 取引b7c2はa1f3:0とc9d2:1を入力として受け、新しい出力を2本出す。",
  "  use b7c2: a1f3_0, c9d2_1",
  "  make b7c2: b7c2_0 as b7c2:0 [amount: 0.6 BTC, lock: Bobの鍵]",
  "  make b7c2: b7c2_1 as b7c2:1 [amount: 0.19 BTC, lock: Aliceの鍵]",
  "",
  "step Bobがb7c2:0を使う",
  "  say Bobは後の取引f6a7でb7c2:0を使い、新しい出力が出る。",
  "  use f6a7: b7c2_0",
  "  make f6a7: f6a7_0 as f6a7:0",
  "",
  "step 端の出力が集合になる",
  "  say まだどの取引にも入っていない端の出力の全部が、集合の中身と1つずつ一致する。",
  "  pick unused",
  "",
].join("\n");

/** 図 4。順番の帯、規則、`point`、`line`、`check`、`fail [stop]`、`refuse` を使う */
export const FIG4 = [
  "stock 同じ出力を使う2つの取引",
  "",
  "queue order as 取引の順番",
  "",
  "pool utxo as UTXOの集合",
  "",
  "rule r1 as 入力が集合に在る",
  "rule r2 as 署名が出力の条件を満たす",
  "rule r3 as 出力の合計が入力の合計を超えない",
  "",
  "item a1f3_0 as a1f3:0 in utxo [amount: 0.5 BTC, lock: Aliceの鍵]",
  "item c9d2_1 as c9d2:1 in utxo [amount: 0.3 BTC, lock: Aliceの鍵]",
  "",
  "event t1 as T1 取引b7c2 [note: Bobへ0.6 BTC]",
  "event t2 as T2 取引d4e5 [note: Carolへ払う]",
  "",
  "step 2つの取引が届く",
  "  say T1とT2は、どちらも同じa1f3:0を指して届く。",
  "  point t1: a1f3_0, c9d2_1",
  "  point t2: a1f3_0",
  "",
  "step 順番が付く",
  "  say 参加者は、T1が先、T2が後の順番に合意する。",
  "  line order: t1, t2",
  "",
  "step T1を照合する",
  "  say T1は3つの規則を全て通り、a1f3:0とc9d2:1が集合から消えて新しい出力が加わる。",
  "  check t1",
  "  use t1: a1f3_0, c9d2_1",
  "  make t1: b7c2_0 as b7c2:0 [amount: 0.6 BTC, lock: Bobの鍵]",
  "  make t1: b7c2_1 as b7c2:1 [amount: 0.19 BTC, lock: Aliceの鍵]",
  "",
  "step T2を照合する",
  "  say a1f3:0はもう集合に無いので、T2は1つ目の規則で止まり、二重支払いとして断られる。",
  "  check t2",
  "  fail r1: a1f3:0が集合に無い [stop]",
  "  refuse t2: 二重支払い",
  "",
].join("\n");

/** 物の集まりの図の、読んで書き戻す記法の全て */
export const STOCK_TEXTS: readonly (readonly [string, string])[] = [
  ["図0", FIG0],
  ["図1", FIG1],
  ["図2", FIG2],
  ["図2の区画の見え方", ZONES],
  ["図3", FIG3],
  ["図4", FIG4],
];

/** 図 5。2 つの仕組みの部品を対で結び、例の札の組を添え、違う所を 2 つ出す */
export const PAIRS = [
  "pairs UTXOの部品とDamlの部品",
  "",
  "side utxo as UTXO(Bitcoin)",
  "side daml as Daml(Canton)",
  "",
  "part out as 出力 in utxo",
  "part lock as 使える条件 in utxo [note: pubkey script]",
  "part spend as 入力として使うこと in utxo",
  "part uset as UTXOの集合 in utxo",
  "part urule as 使用済みの出力を断る規則 in utxo",
  "part contract as 契約 in daml",
  "part party as signatoryとcontroller in daml",
  "part exercise as 消費するchoiceの実行 in daml",
  "part acs as active contract set in daml",
  "part crule as 消費された契約を使えない規則 in daml",
  "",
  "step 出力と契約",
  "  say 出力は1度だけ使え、契約は作られた後に変えられずアーカイブだけができる。",
  "  pair out = contract: 作られた後は変わらず、使うと消える",
  "",
  "step 条件と当事者",
  "  say 出力の条件を満たせる者がその出力を使え、Damlではcontrollerがchoiceを実行する。",
  "  pair lock = party: 誰が動かせるかを決める",
  "",
  "step 使うことと消費するchoice",
  "  say 入力として使うことは、消費するchoiceの実行と同じ形で、使った物が消え新しい物が作られる。",
  "  pair spend = exercise: 使った物は消え、同じ取引で新しい物が作られる",
  "  example exercise: AliceのIOU -> BobのIOU",
  "",
  "step 集合とactive contract set",
  "  say まだ使われていない出力の集まりは、今有効な契約の集まりと同じ形になる。",
  "  pair uset = acs: 台帳で今有効な物の集まり",
  "",
  "step 規則と規則",
  "  say 使用済みの出力を使う取引を断る規則は、消費された契約を使えない規則と同じ形になる。",
  "  pair urule = crule: 使い終えた物を使わせない",
  "",
  "step 違う所1 物の中身",
  "  say 出力は金額と条件付きのpubkey scriptを持ち、契約のdataはtemplateが決める。",
  "  differ 物の中身 [left: 金額と条件付きのpubkey script, right: templateが決めるdata, of: out]",
  "",
  "step 違う所2 誰が状態を持つか",
  "  say Bitcoinのfull nodeは検証したブロックチェーンを持ち、Cantonの参加者のnodeは関わるdataだけを持つ。",
  "  differ 誰が状態を持つか [left: full nodeは検証したブロックチェーンを持つ, right: 参加者のnodeは関わる当事者のdataだけを持つ, of: uset]",
  "",
].join("\n");

/** 図 5 を、対の中身を真ん中の列に置く見え方で描く */
export const MIDDLE = PAIRS.replace(
  "pairs UTXOの部品とDamlの部品\n",
  "pairs UTXOの部品とDamlの部品 [look: middle]\n",
);

/** 図 5 の対。左の部品、右の部品、中身の文。結ぶ段の順 */
export const PAIR_ROWS = [
  ["out", "contract", "作られた後は変わらず、使うと消える"],
  ["lock", "party", "誰が動かせるかを決める"],
  ["spend", "exercise", "使った物は消え、同じ取引で新しい物が作られる"],
  ["uset", "acs", "台帳で今有効な物の集まり"],
  ["urule", "crule", "使い終えた物を使わせない"],
] as const;

/** UTXO の題から離れた、SQL と NoSQL の用語の対応。3 段 */
export const SMALL_PAIRS = [
  "pairs SQLとNoSQLの用語",
  "",
  "side sql as SQL",
  "side nosql as NoSQL",
  "",
  "part table as 表 in sql",
  "part row as 行 in sql",
  "part column as 列 in sql",
  "part collection as collection in nosql",
  "part document as document in nosql",
  "part field as field in nosql",
  "",
  "step 表とcollection",
  "  say どちらも同じ種類の記録を集めた物。",
  "  pair table = collection: 同じ種類の記録の集まり",
  "",
  "step 行とdocument",
  "  say どちらも1件の記録。",
  "  pair row = document: 1件の記録",
  "",
  "step 列とfield",
  "  say どちらも記録の中の1つの値。",
  "  pair column = field: 記録の中の1つの値",
  "",
].join("\n");

/** 記法の行の、注釈と空の行を除いた並び。行の終わりの空白は落とす */
export const codeLines = (text: string): string[] =>
  text
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim() !== "" && !line.trimStart().startsWith("//"));

/** 記法の最初の行 (注釈と空の行を除く) の頭の語 */
export const headWord = (text: string): string =>
  codeLines(text)[0]?.trim().split(/[\s[]/u)[0] ?? "";

/** 空白を全て外した字。描いた字が tspan に分かれても、空白の入り方に依らずに比べる */
export const flat = (text: string | null | undefined): string => (text ?? "").replace(/\s+/gu, "");

/** `text` の中で、行頭と行末の空白を除いた字が `line` の行の番号 (1 から)。`nth` 番目 (0 から)。無ければ -1 */
export const lineOf = (text: string, line: string, nth = 0): number =>
  text.split("\n").flatMap((l, i) => (l.trim() === line ? [i + 1] : []))[nth] ?? -1;

/** `text` の行 `no` (1 から) の中の、`nth` 番目 (0 から) の `word` が始まる列 (1 から)。無ければ 0 */
export function columnOf(text: string, no: number, word: string, nth = 0): number {
  const line = text.split("\n")[no - 1] ?? "";
  let at = -1;
  for (let k = 0; k <= nth; k++) {
    at = line.indexOf(word, at + 1);
    if (at < 0) return 0;
  }
  return at + 1;
}

/** 段 `step` (0 から) で見える要素か。自分か上の要素が、ほかの段の組 (`data-dg-only`) に入っていれば見えない */
export function shownAt(el: Element, step: number): boolean {
  for (let e: Element | null = el; e; e = e.parentElement) {
    const only = e.getAttribute("data-dg-only");
    if (only !== null && only !== String(step)) return false;
  }
  return true;
}

/** `root` の中で、段 `step` に見える `selector` の要素 */
export const allAt = (root: ParentNode, selector: string, step: number): Element[] =>
  [...root.querySelectorAll(selector)].filter((el) => shownAt(el, step));

/** 段 `step` に見える `selector` の要素が 1 つだけ在ることを確かめて返す */
export function oneAt(
  root: ParentNode,
  selector: string,
  step: number,
  what: string,
): Element | undefined {
  const found = allAt(root, selector, step);
  expect(found.length, `段${step + 1}に見える${what} (${selector}) の数`).toBe(1);
  return found[0];
}

/** 要素の中の、段 `step` に見える字。空白を全て外す */
export function textAt(el: Element | null | undefined, step: number): string {
  if (!el) return "";
  const parts: string[] = [];
  const walk = (node: Node): void => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) {
        if (child.parentElement && shownAt(child.parentElement, step))
          parts.push(child.textContent ?? "");
      } else if (child.nodeType === 1) walk(child);
    }
  };
  walk(el);
  return flat(parts.join(""));
}

/** 段 `step` の止め絵の時刻 */
export const still = (motion: Motion, step: number): number =>
  motion.rendered.timeline.stills[step] ?? Number.NaN;

/**
 * 段 `step` の止め絵の時刻に見える濃さ (0 から 1)。自分と上の要素の `opacity` の属性と、style と keyframes の `opacity` を掛ける。
 * class だけで書いた CSS の `opacity` は読まない
 */
export function shade(motion: Motion, el: Element, step: number): number {
  let o = motion.opacity(el, still(motion, step));
  for (let e: Element | null = el; e; e = e.parentElement) {
    const attr = e.getAttribute("opacity");
    if (attr !== null) o *= Number(attr);
  }
  return o;
}

/** 自分か中の要素が動く (style の `animation-name` を持つ) か */
export const animated = (el: Element): boolean =>
  [el, ...el.querySelectorAll("*")].some((part) =>
    /animation-name:/u.test(part.getAttribute("style") ?? ""),
  );

const escaped = (word: string): string => word.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/** 自分か中の要素の線が点線か。`stroke-dasharray` の属性、style、SVG の `<style>` の class の規則のどれかで点線にする */
export function dashed(el: Element, svg: string): boolean {
  return [el, ...el.querySelectorAll("*")].some((part) => {
    if (
      part.hasAttribute("stroke-dasharray") ||
      /stroke-dasharray/u.test(part.getAttribute("style") ?? "")
    )
      return true;
    const classes = (part.getAttribute("class") ?? "").split(/\s+/u).filter((c) => c !== "");
    return classes.some((c) =>
      new RegExp(`\\.${escaped(c)}(?![\\w-])[^{}]*\\{[^}]*stroke-dasharray`, "u").test(svg),
    );
  });
}

export const centerOf = (r: Rect): Point => [r.x + r.w / 2, r.y + r.h / 2];

/** `r` が `outer` の中に在るか。`pad` だけ外へはみ出しても中と数える */
export const inside = (r: Rect, outer: Rect, pad = 0.5): boolean =>
  r.x >= outer.x - pad &&
  r.y >= outer.y - pad &&
  r.x + r.w <= outer.x + outer.w + pad &&
  r.y + r.h <= outer.y + outer.h + pad;

/** 点 `p` が `r` を `pad` だけ広げた中に在るか */
export const near = (p: Point | undefined, r: Rect, pad = 4): boolean =>
  p !== undefined &&
  p[0] >= r.x - pad &&
  p[0] <= r.x + r.w + pad &&
  p[1] >= r.y - pad &&
  p[1] <= r.y + r.h + pad;

/** 四角を比べる字。小数 1 桁で丸める */
export const rectKey = (r: Rect | undefined): string =>
  r ? [r.x, r.y, r.w, r.h].map((v) => v.toFixed(1)).join(",") : "";

/** 2 つの四角が横の幅で重なるか */
export const overlapX = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w;

/** 2 つの四角が縦の幅で重なるか */
export const overlapY = (a: Rect, b: Rect): boolean => a.y < b.y + b.h && b.y < a.y + a.h;

/** 四角が幅 `width` の枠の中に在るか */
export const withinWidth = (r: Rect, width: number): boolean =>
  r.x >= -0.5 && r.x + r.w <= width + 0.5;
