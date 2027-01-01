/**
 * 頁の言葉。日本語と英語の 2 つを持ち、上の帯の切り替えで替える (#2995、#3030、#3032、#3033)。
 *
 * 記法の語 (`時系列図` や `帯`) は見本の file が持ち、ここには持たない。
 * 部品の名前はブロックの見本帳の分が持ち、書き出した一覧 (`catalog/blocks.gen.ts`) から全てのブロックの分を引く。ブロックの名前を手で並べない (#3345、#3350)。
 * 編集画面の棚の部品の名前は、棚の部品を組み立てる処理と一緒に後から読む棚の雛形 (`editor/shelf-items.ts`) が持つ (#4162)。
 *
 * この file は最初に読む script に入るので、最初の画面と、後から読む塊が届く前と届かない時に出す字だけを持つ (#3565)。
 * カタログの頁だけが使う字 (図の種類の説明と、一覧と検索と拡大の字) は `catalog/text.ts` が、
 * 編集画面の棚の記法の早見は `docs/guide.ts` が持ち、どちらも後から読む塊に入る。
 * 英語の字は `english.ts` が持ち、英語で開いた時と英語に替えた時に読む英語の塊に入る (#3646)。
 * 頁は英語の塊が届くまで英語で描かない。開く言葉は `openLang`、替える言葉は `langChanger` が、届いてから描く側へ渡す。
 * 図の種類を足す時は、名前をここと `english.ts` の `shelf.kinds` に、説明を `catalog/text.ts` の `kinds` に、早見を `docs/guide.ts` に書く。
 */
import { BLOCK_TEXT } from "./catalog/blocks.gen";
import type { FirstScreenKey } from "./examples";
import { laterChunk, whenReady } from "./site/later";

export type Lang = "ja" | "en";

/** 見本帳の一覧の部品の名前。鍵はブロックの名前。説明は部品の頁だけが読み、ここには持たない (#3531) */
type PartTexts = { readonly [K in keyof typeof BLOCK_TEXT]: (typeof BLOCK_TEXT)[K][Lang] };

/** 全てのブロックの、見本帳の一覧の名前 */
export const partTexts = (lang: Lang): PartTexts => Object.fromEntries(Object.entries(BLOCK_TEXT).map(([name, text]) => [name, text[lang]])) as PartTexts;

/** 状態の欄で数える図の部品 (#3261)。量の図は項目を数える (#3560) */
export type CountedPart = "box" | "branch" | "row" | "lane" | "part" | "item";

const JA = {
  title: "dragon — 文章で書くと、動く図になる",
  tagline: "文章で書くと、動く図になる",
  language: "言葉",
  palette: "色味",
  paletteNames: {
    handwritten: "手書き風",
    clear: "澄んだ色",
    paper: "紙と墨",
    night: "夜の計器",
    arcade: "アーケードの画面",
    sea: "紺と生成り",
  } as Record<string, string>,
  site: {
    nav: { home: "概要", catalog: "カタログ", editor: "編集画面", docs: "使い方", "release-notes": "更新履歴" },
    navLabel: "行き先",
    openMenu: "行き先を開く",
    closeMenu: "行き先を閉じる",
    openEditor: "編集画面を開く →",
    toDark: "暗い表示にする",
    toLight: "明るい表示にする",
    home: {
      chip: (n: number) => `${n}種類の図`,
      /** 見出しを強める語の前と、強める語と、後ろ */
      title: ["より自由な", "図", "を"],
      lead: "箱と線を1行ずつ書けば、並べ方と線の通り道は自動で決まる。\n直したい所は、あとから1行で動かせる。",
      readDocs: "使い方を読む",
      demo: { pick: "見本を選ぶ", hint: "箱を押すと、説明と書いた行が出る" },
      kinds: {
        eyebrow: "図の種類",
        title: "見せたい事から選べる",
        lead: (n: number) => `${n}種類の図を、見せたい事で6つに分けた。`,
        more: "カタログで全部見る →",
      },
      llm: {
        eyebrow: "LLMと書く",
        title: "頼んで書かせて1行で直す",
        lead: "LLMが書きやすいJSONの形を持つ。\n書き間違えた時は、どこをどう直すかを返すので、LLMが自分で直せる。",
        ask: "頼む",
        request: "写真を上げてから見られるまでの構成図を描いて。主役は小さくする係。",
        answer: "LLMが返すJSON",
        figure: "そのまま図になる",
        tune: "細かく直す時に足す1行",
        words: [
          ["row", "横に並べる順を決める"],
          ["gap", "箱の間を広げる"],
          ["size", "箱の大きさを決める"],
          ["move", "箱を少し動かす"],
          ["pad", "囲みの内側を空ける"],
          ["out / in", "線が出る辺と入る辺を選ぶ"],
          ["via", "線の通り道を選ぶ"],
          ["side / along", "線の名前の場所を選ぶ"],
        ],
      },
      features: {
        eyebrow: "なぜdragonか",
        title: "図のままで話が伝わる",
        items: [
          {
            title: "文章で書ける",
            text: "箱と線と段を1行ずつ書くだけ。座標も図の部品も組まない。",
          },
          {
            title: "押すと説明が開く",
            text: "箱を押すと説明が開き、つながる線が光る。見る人は、知りたい所から読める。",
          },
          {
            title: "URLとファイルで渡せる",
            text: "書いた記法はURLに載せて共有できる。CLIでMP4、GIF、HTML、PNG、SVGにも書き出せる。",
          },
        ],
      },
      steps: {
        eyebrow: "3つの手順",
        title: "1分で書き始められる",
        items: [
          { title: "編集画面を開く", text: "ブラウザで編集画面を開く。導入作業は要らない。" },
          { title: "記法を書く", text: "箱と線と段を1行ずつ書く。最初の行で図の種類を選ぶ。" },
          { title: "図を渡す", text: "右に出た図を確かめて、URLかファイルで渡す。" },
        ],
      },
      closing: { title: "今すぐ書いてみる", lead: "記法を1つ書けば、1分後には図が手に入る。" },
    },
    // カタログの頁だけが使う字は `catalog/text.ts` が持つ。ここには頁の題が使う部品の名前と、待ちの一言と、塊を読めなかった時の案内だけを置く
    catalog: {
      parts: partTexts("ja"),
      loading: "読み込み中",
      loadFailed: "図を読み込めませんでした",
      pageLoadFailed: "ページを読み込めませんでした",
      reload: "読み直す",
    },
    screens: {
      catalog: { title: "カタログ" },
      editor: { title: "編集画面", lead: "" },
      docs: { title: "使い方" },
      "release-notes": { title: "更新履歴" },
      embedding: { title: "組み込みの見本" },
      "not-found": { title: "このページは見つかりません" },
    },
    // 更新履歴の頁と見つからない頁と組み込みの見本の頁だけが使う字は、各頁の `text.ts` が持つ (#3880)
  },
  notation: "記法",
  editor: "図の記法を書く欄",
  /** 帯のエディタのボタンが長い記法をクリップボードに写して開いた時に、空の書く欄に出す字。見本帳の切り出した字に在る字で書く (#3697) */
  pasteHere: "クリップボードの記法をここに入れてください",
  fold: "畳む",
  unfold: "開く",
  split: { shelf: "棚と記法の欄の境目", code: "記法の欄と図の欄の境目" },
  readable: (part: CountedPart, count: number, steps: number) =>
    `読めています — ${{ box: `箱${count}つ`, branch: `枝${count}本`, row: `印の列${count}本`, lane: `列${count}本`, part: `部品${count}つ`, item: `項目${count}つ` }[part]}、段${steps}`,
  notJson: (message: string) => `JSONとして読めない — ${message}`,
  cannotDraw: (message: string) => `描けない — ${message}`,
  kept: "誤りがあるあいだは、最後に描けた図を出しています",
  exportLead: "同じ図を書き出す",
  exportTail: "でMP4、GIF、HTML、PNG、SVG",
  /** 図の種類の組 (`kind-groups.ts`) の名前と、その組が答える問い */
  kindGroups: {
    build: { name: "つくり", about: "何でできていて、何が流れるか" },
    order: { name: "手順", about: "どの順に進み、どこで分かれるか" },
    link: { name: "つながり", about: "何と何が、どう結び付くか" },
    number: { name: "時間と数", about: "いつ、いくつ、どれだけ" },
    compare: { name: "比べる", about: "どこが同じで、どこが違うか" },
    part: { name: "部分と持ち場", about: "どこを、だれが受け持つか" },
  },
  shelf: {
    label: "棚",
    open: "棚を開く",
    close: "棚を閉じる",
    newFile: "新規ファイル",
    tabs: { samples: "見本", parts: "部品", notation: "記法" },
    filter: "絞り込む…",
    filterLabel: "一覧を絞り込む",
    nothing: "当てはまる物が無い",
    kinds: {
      architecture: "構成図",
      pipe: "お金の流れ図",
      layers: "レイヤー図",
      flow: "フロー図",
      sequence: "シーケンス図",
      state: "状態遷移図",
      steps: "ステップ図",
      cycle: "循環図",
      git: "Gitのブランチ図",
      er: "ER図",
      mind: "マインドマップ",
      tree: "ツリー図",
      match: "対応図",
      net: "ネットワーク図",
      chart: "グラフ",
      time: "タイムライン",
      plan: "ガントチャート",
      sankey: "サンキー図",
      sum: "計算式の図",
      scale: "ゲージ",
      heat: "ヒートマップ",
      stat: "数字のカード",
      judge: "判定表",
      matrix: "4象限マトリクス",
      compare: "ビフォーアフター図",
      table: "比較表",
      venn: "ベン図",
      pairs: "対比図",
      lineup: "担当表",
      cards: "受け渡し図",
      nest: "入れ子図",
      parts: "分解図",
      stock: "割り当て図",
      try: "シミュレーション図",
      checkout: "購入を試す図",
    },
    partsHint: "押すと書く欄に足す。宣言の行は最初の段の前、段の中の行は最後の段に入る",
    notationHint: "いま開いている図の書き方",
  },
  code: {
    file: "書類名",
    import: "ファイルを取り込む (.dragonか.json)",
    export: "今の記法を.dragonのファイルに書き出す",
  },
  stage: {
    live: "プレビュー",
    fontDown: "語りの字を小さくする",
    fontUp: "語りの字を大きくする",
    grid: "格子を出す",
    fullscreen: "全画面で見る",
    fit: "全体に合わせる",
    zoomOut: "縮小する",
    zoomIn: "拡大する",
    zoom: "表示の倍率",
    phase: (n: number, total: number, title: string) => `段${n} / ${total} ${title}`,
    /** 今の図を書き出す釦と、書き出す形を選ぶ窓と、書き出せなかった時の文 (#3644) */
    export: "書き出す",
    exportMenu: "書き出す形",
    exportFailed: (reason: string) => `書き出せない: ${reason}`,
    /** 線の描き方の選び口と、描き方ごとの釦の名前 (#3643) */
    line: "線の描き方",
    lineNames: { ruler: "定規", pen: "手描き" },
  },
  notices: {
    line: (line: number) => `${line}行目`,
    count: (n: number) => `誤り${n}件`,
    /** 図を描いたまま出す知らせの数 (#3438) */
    hints: (n: number) => `知らせ${n}件`,
    goTo: (line: number) => `${line}行目へ移る`,
  },
  overlaps: {
    count: (n: number) => `字の重なり${n}件`,
    step: (n: number) => `段${n}`,
    goTo: (n: number) => `段${n}へ移る`,
  },
} as const;

/** 字の値の型を、字の並び 1 つ 1 つから字の並び全般へ広げる。表の鍵と、関数の引数と、組の長さはそのまま残す */
type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends object
      ? { readonly [K in keyof T]: Widen<T[K]> }
      : T;

/** 頁の言葉の表の形。日本語の表から作り、英語の表 (`english.ts`) もこの形に合わせる */
export type Text = Widen<typeof JA>;

/** 英語の塊の中身。英語の画面の字と、最初の画面の見本の英語の記法 */
export interface English {
  text: Text;
  examples: Readonly<Record<FirstScreenKey, string>>;
}

/** 英語の塊 (#3646)。英語で開いた時と英語に替えた時に読み、届いた後は頁を移っても持ち続ける */
export const LATER_ENGLISH = laterChunk(() => import("./english").then((loaded): English => ({ text: loaded.EN_TEXT, examples: loaded.EN_FIRST_EXAMPLES })));

/**
 * 頁の言葉の表。英語の表は英語の塊が届いてから読め、届く前に読むと断る。
 * 届く前に日本語の字で代えて描かないよう、頁は `openLang` と `langChanger` が渡した言葉だけで描く
 */
export const TEXT: Readonly<Record<Lang, Text>> = {
  ja: JA,
  get en(): Text {
    const english = LATER_ENGLISH.state();
    if (english.status !== "ready")
      throw new Error("英語の字がまだ届いていない。英語で描く前にwhenTextを待つ");
    return english.value.text;
  },
};

/** 言葉の字が届くのを待つ。日本語は最初に読む script が持つので待たない。英語は英語の塊を読み、読めなかった時は断る */
export const whenText = (lang: Lang): Promise<void> =>
  lang === "ja" ? Promise.resolve() : whenReady(LATER_ENGLISH).then(() => undefined);

/** 端末の言語が日本語なら日本語、それ以外は英語で開く */
export function deviceLang(languages: readonly string[]): Lang {
  return languages[0]?.toLowerCase().startsWith("ja") ? "ja" : "en";
}

/**
 * 頁を開く言葉。`lang` の字が届くまで返さず、頁はこの言葉が返ってから描く。
 * 日本語は待たずに返す。英語の字を読めなかった時は、描けないまま止めず日本語で開く
 */
export async function openLang(lang: Lang, wait: (lang: Lang) => Promise<void> = whenText): Promise<Lang> {
  if (lang === "ja") return lang;
  try {
    await wait(lang);
    return lang;
  } catch {
    return "ja";
  }
}

/**
 * 頁の言葉を替える口を作る。替える先の字が届いてから `apply` に渡し、届くまでは今の言葉のまま描く。
 * 待つ間に別の言葉を頼まれたら、前の頼みは届いても渡さない。字を読めなかった時は替えない
 */
export function langChanger(apply: (lang: Lang) => void, wait: (lang: Lang) => Promise<void> = whenText): (next: Lang) => void {
  let asked: Lang | undefined;
  return (next) => {
    asked = next;
    wait(next).then(
      () => {
        if (asked === next) apply(next);
      },
      () => undefined,
    );
  };
}
