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
  language: "言語",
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
    nav: { home: "概要", catalog: "カタログ", editor: "エディタ", docs: "使い方", "release-notes": "更新履歴" },
    navLabel: "メニュー",
    openMenu: "メニューを開く",
    closeMenu: "メニューを閉じる",
    openEditor: "エディタを開く →",
    toDark: "ダークモードにする",
    toLight: "ライトモードにする",
    home: {
      chip: (n: number) => `${n}種類の図`,
      /** 見出しを強める語の前と、強める語と、後ろ */
      title: ["より自由な", "図", "を"],
      lead: "箱と線を1行ずつ書けば、配置と線の経路は自動で決まります。\n直したい所は、あとから1行で動かせます。",
      readDocs: "使い方を読む",
      demo: { pick: "見本を選ぶ", hint: "箱を押すと、説明と記法の行が表示されます" },
      kinds: {
        eyebrow: "図の種類",
        title: "伝えたいことから選べる",
        lead: (n: number) => `${n}種類の図を、伝えたいことで6つに分けました。`,
        more: "カタログですべて見る →",
      },
      llm: {
        eyebrow: "LLMで書く",
        title: "頼んで書かせて1行で直せる",
        lead: "LLMが書きやすいJSONの形式があります。\n書き間違えても、どこをどう直すかを返すので、LLMが自分で直せます。",
        ask: "依頼文",
        request: "写真を上げてから見られるまでの構成図を描いて。主役は写真を縮める係。",
        answer: "LLMが返すJSON",
        figure: "そのまま図になる",
        tune: "細かく直すための1行",
        words: [
          ["row", "横に並べる順番を決める"],
          ["gap", "箱の間隔を広げる"],
          ["size", "箱の大きさを決める"],
          ["move", "箱を少し動かす"],
          ["pad", "グループの内側に余白を付ける"],
          ["out / in", "線が出る辺と入る辺を選ぶ"],
          ["via", "線の経路を選ぶ"],
          ["side / along", "線の名前の位置を選ぶ"],
        ],
      },
      features: {
        eyebrow: "dragonの特長",
        title: "図だけで話が伝わる",
        items: [
          {
            title: "文章で書ける",
            text: "箱、線、ステップを1行ずつ書くだけです。座標を決めたり、図形を組み合わせたりする必要はありません。",
          },
          {
            title: "押すと説明が開く",
            text: "箱を押すと説明が開き、つながる線が光ります。見る人は、知りたい所から読めます。",
          },
          {
            title: "URLとファイルで共有できる",
            text: "記法はURLに入れて共有できます。CLIを使うと、MP4、GIF、HTML、PNG、SVGにも書き出せます。",
          },
        ],
      },
      steps: {
        eyebrow: "3つの手順",
        title: "1分で書き始められる",
        items: [
          { title: "エディタを開く", text: "ブラウザでエディタを開きます。インストールは要りません。" },
          { title: "記法を書く", text: "箱、線、ステップを1行ずつ書きます。図の種類は最初の行で選びます。" },
          { title: "図を共有する", text: "右に表示された図を確かめて、URLかファイルで共有します。" },
        ],
      },
      closing: { title: "今すぐ書いてみる", lead: "書き始めれば、1分後には図ができています。" },
    },
    // カタログの頁だけが使う字は `catalog/text.ts` が持つ。ここには頁の題が使う部品の名前と、待ちの一言と、塊を読めなかった時の案内だけを置く
    catalog: {
      parts: partTexts("ja"),
      loading: "読み込み中",
      loadFailed: "図を読み込めませんでした",
      pageLoadFailed: "ページを読み込めませんでした",
      reload: "再読み込み",
    },
    screens: {
      catalog: { title: "カタログ" },
      editor: { title: "エディタ", lead: "" },
      docs: { title: "使い方" },
      "release-notes": { title: "更新履歴" },
      embedding: { title: "組み込みの見本" },
      "not-found": { title: "このページは見つかりません" },
    },
    // 更新履歴の頁と見つからない頁と組み込みの見本の頁だけが使う字は、各頁の `text.ts` が持つ (#3880)
  },
  notation: "記法",
  editor: "記法の入力欄",
  /** 帯のエディタのボタンが長い記法をクリップボードに写して開いた時に、空の書く欄に出す字。見本帳の切り出した字に在る字で書く (#3697) */
  pasteHere: "クリップボードの記法をここに貼り付けてください",
  fold: "折りたたむ",
  unfold: "開く",
  split: { shelf: "サイドパネルと記法の欄の境界", code: "記法の欄と図の欄の境界" },
  readable: (part: CountedPart, count: number, steps: number) =>
    `問題ありません (${{ box: `箱${count}個`, branch: `ブランチ${count}本`, row: `印の列${count}本`, lane: `列${count}本`, part: `部品${count}個`, item: `項目${count}個` }[part]}、ステップ${steps}個)`,
  notJson: (message: string) => `JSONとして読み込めません — ${message}`,
  cannotDraw: (message: string) => `図を描けません — ${message}`,
  kept: "エラーがある間は、最後に描けた図を表示しています",
  exportLead: "ターミナルで",
  exportTail: "を実行すると、MP4、GIF、HTML、PNG、SVGを書き出せます",
  /** 図の種類の組 (`kind-groups.ts`) の名前と、その組が答える問い */
  kindGroups: {
    build: { name: "構成", about: "何でできていて、何が流れるか" },
    order: { name: "手順", about: "どの順に進み、どこで分かれるか" },
    link: { name: "関係", about: "何と何が、どう結び付くか" },
    number: { name: "時間と数", about: "いつ、いくつ、どれだけ" },
    compare: { name: "比較", about: "どこが同じで、どこが違うか" },
    part: { name: "範囲と担当", about: "どこを、だれが担当するか" },
  },
  shelf: {
    label: "サイドパネル",
    open: "サイドパネルを開く",
    close: "サイドパネルを閉じる",
    newFile: "新規ファイル",
    tabs: { samples: "見本", parts: "部品", notation: "記法" },
    filter: "絞り込む…",
    filterLabel: "一覧を絞り込む",
    nothing: "当てはまるものがありません",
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
    partsHint: "選ぶと、記法の欄に追加します。宣言の行は最初のステップの前に、ステップの中の行は最後のステップに入ります",
    notationHint: "開いている図の書き方",
  },
  code: {
    file: "ファイル名",
    import: "ファイルを読み込む (.dragonか.json)",
    export: "記法を.dragonファイルに保存する",
  },
  stage: {
    live: "プレビュー",
    fontDown: "説明の文字を小さくする",
    fontUp: "説明の文字を大きくする",
    grid: "グリッドを表示する",
    fullscreen: "全画面で表示する",
    fit: "全体を表示する",
    zoomOut: "縮小する",
    zoomIn: "拡大する",
    zoom: "表示倍率",
    phase: (n: number, total: number, title: string) => `ステップ${n} / ${total} ${title}`,
    /** 今の図を書き出す釦と、書き出す形を選ぶ窓と、書き出せなかった時の文 (#3644) */
    export: "エクスポート",
    exportMenu: "エクスポートする形式",
    exportFailed: (reason: string) => `エクスポートできませんでした: ${reason}`,
    /** 線の描き方の選び口と、描き方ごとの釦の名前 (#3643) */
    line: "線の描き方",
    lineNames: { ruler: "定規", pen: "手描き" },
  },
  notices: {
    line: (line: number) => `${line}行目`,
    count: (n: number) => `エラー${n}件`,
    /** 図を描いたまま出す知らせの数 (#3438) */
    hints: (n: number) => `注意${n}件`,
    goTo: (line: number) => `${line}行目へ移動する`,
  },
  overlaps: {
    count: (n: number) => `文字の重なり${n}件`,
    step: (n: number) => `ステップ${n}`,
    goTo: (n: number) => `ステップ${n}へ移動する`,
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
