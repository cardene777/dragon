/**
 * 使い方の頁の言葉 (#3034)。日本語と英語を必ず両方持つ。
 *
 * 目次の並びと短い表は `guide.ts` が、節の見出しと画面の字は `words.ts` が持つ。この file は、表の下に置く長い決まりを持つ。
 * 本文の中の `` ` `` で囲んだ語は `<code>` で出す。
 * 節の記法の例は `examples/` の file が持ち、頁と検査 (`lib/site-pages.test.ts`) が同じ file を読む。
 * 書き出しの節の命令は package の README と同じ物を、設定は命令の使い方の表示と同じ物を出す (検査が突き合わせる)。
 * ブロックの段落はブロックの見本帳の分 (`gallery/docs.ts`) が持ち、書き出した一覧 (`catalog/blocks-docs.gen.ts`) から、
 * 段落の `section` の節の中に、ブロックの並び (`rank`) の順に置く。ブロックの名前を手で並べない (#3345、#3341、#3350)。
 */
import { BLOCK_ORDER } from "../catalog/blocks.gen";
import { BLOCK_DOCS } from "../catalog/blocks-docs.gen";
import type { Lang } from "../text";

/** 長い決まりを持つ節。目次の並びは `guide.ts` の `CHAPTERS` が決める */
export const SECTIONS = [
  "short",
  "boxes",
  "edges",
  "regions",
  "state",
  "git",
  "time",
  "tree",
  "lineup",
  "try",
  "chart",
  "flow",
  "cycle",
  "mind",
  "er",
  "matrix",
  "venn",
  "sankey",
  "cards",
  "pipe",
  "extend",
  "steps",
  "strip",
  "carry",
  "json",
  "html",
  "place",
  "embed",
  "export",
  "line",
  "migrate",
] as const;
export type SectionId = (typeof SECTIONS)[number];

/** その節に置くブロックの段落。段落の `section` がその節のブロックを、ブロックの並びの順に */
function blockParagraphs(section: SectionId, lang: Lang): string[] {
  return BLOCK_ORDER.flatMap((name) => {
    const docs:
      | ({ readonly section: string } & Readonly<Record<Lang, readonly string[]>>)
      | { readonly none: string } = BLOCK_DOCS[name];
    return "none" in docs || docs.section !== section ? [] : [...docs[lang]];
  });
}

/**
 * 節の本文の段落ごとに、その後ろへ図を描かない囲みで出す命令か code (言葉で替わらない)。`null` の段落は囲みを持たない。
 * 頁に置く節の code は package の README の頁に置く節の例と同じ物 (検査が突き合わせる)
 */
export const COMMANDS: Partial<Record<SectionId, readonly (string | null)[]>> = {
  // ブロックを足す節の code は package の README の足し方の節と同じ形 (#3407)
  extend: [
    null,
    null,
    [
      '<link rel="dragon-blocks" href="bridge.dragon">',
      "",
      '<pre class="dragon">',
      "architecture Across the bridge",
      "",
      "box eth as Ethereum",
      "+bridge cc as CCIP",
      "box base as Base [icon: +key]",
      "",
      "step Hand over",
      "  say The bridge hands the token over.",
      "  cc +relay base: hand over",
      "</pre>",
    ].join("\n"),
    [
      'import { parseNotation, readBlocks, renderDiagram } from "@cardenelabs/dragon";',
      "",
      '// Pass notation text, or JSON shaped as { "format": 1, "blocks": [...] }',
      "const read = readBlocks(definition);",
      "if (read.ok) {",
      "  const parsed = parseNotation(notation, { blocks: read.blocks });",
      "  if (parsed.ok) renderDiagram(parsed.diagram, { blocks: read.blocks });",
      "}",
    ].join("\n"),
  ],
  place: [
    [
      'import "@cardenelabs/dragon/fonts";',
      'import { mountDiagram, parseNotation } from "@cardenelabs/dragon";',
      "",
      'const source = await (await fetch("login.dragon")).text();',
      "const parsed = parseNotation(source);",
      'if (!parsed.ok) throw new Error(parsed.errors.map((e) => `${e.line}: ${e.message}`).join("\\n"));',
      "",
      'const host = document.getElementById("figure");',
      'if (host === null) throw new Error("#figure not found");',
      "const player = mountDiagram(host, parsed.diagram);",
    ].join("\n"),
    null,
    null,
  ],
  // 組み込みの節の code は package の README の組み込みの節と同じ物 (#3701、検査が突き合わせる)
  embed: [
    null,
    [
      "<script",
      '  type="module"',
      '  src="https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@0.97/dist/cdn/dragon.js"',
      "></script>",
      "",
      '<pre class="dragon" data-header>',
      "sequence Take an order",
      "box shop as Shop",
      "box api as Order API",
      "step Place the order",
      "  shop -> api: Send the order",
      "</pre>",
    ].join("\n"),
    // 押した箱のidを読むコード (#3795)。README の組み込みの節と同じく、scriptの1行の入口のコードの次に置く (#3868)
    [
      "<script>",
      '  document.addEventListener("click", (event) => {',
      '    const node = event.target.closest("[data-node]");',
      '    if (node) showNote(node.getAttribute("data-node"));',
      "  });",
      "</script>",
    ].join("\n"),
    [
      'import { mountDragon } from "@cardenelabs/dragon/embed";',
      "",
      'const source = await (await fetch("order.dragon")).text();',
      'const host = document.getElementById("figure");',
      'if (host === null) throw new Error("#figure not found");',
      "const embed = mountDragon(host, source, {",
      '  lang: "en",',
      '  look: { colors: { accent: "#2563eb" }, radius: "6px", frame: { border: "1px solid #e5e7eb" } },',
      "  buttons: [",
      '    "code",',
      '    "copy",',
      '    "export",',
      '    { id: "log", label: "Log", onClick: (placed) => console.log(placed.source) },',
      "  ],",
      "});",
      'host.addEventListener("dragon-export", (event) => console.log(event.detail.format));',
    ].join("\n"),
    [
      '<script type="module">',
      '  import { defineDragonElement } from "@cardenelabs/dragon/embed";',
      "  defineDragonElement();",
      "</script>",
      "",
      "<dragon-diagram>",
      "  sequence Take an order",
      "  box shop as Shop",
      "  box api as Order API",
      "  step Place the order",
      "    shop -> api: Send the order",
      "</dragon-diagram>",
    ].join("\n"),
    [
      "<iframe",
      '  id="figure"',
      '  title="Take an order"',
      '  allow="clipboard-write"',
      '  style="width: 100%; height: 560px; border: 0"',
      "></iframe>",
      "",
      '<script type="module">',
      '  import { embedUrl } from "@cardenelabs/dragon";',
      "",
      '  const source = await (await fetch("order.dragon")).text();',
      '  const frame = document.getElementById("figure");',
      '  frame.src = await embedUrl(source, { lang: "en" });',
      '  addEventListener("message", (event) => {',
      '    if (event.source !== frame.contentWindow || event.data?.source !== "dragon") return;',
      "    console.log(event.data.type, event.data.detail);",
      "  });",
      "</script>",
    ].join("\n"),
    null,
  ],
  export: [
    "npm install @cardenelabs/dragon",
    "pnpm add -D playwright-core\npnpm exec playwright-core install chromium",
    "dragon export login.dragon --out out",
    "dragon redraw out/login.html --out refreshed",
  ],
};

interface DocsText {
  /** 節の長い決まり。早見 (`guide.ts`) の下に置く */
  text: Record<SectionId, readonly string[]>;
  /** 箱の節から、使える絵柄を全て並べた部品「絵」の頁へ移る案内 (#3172) */
  iconLink: string;
  /** 組み込みの節の囲みのコピーのボタンと、写した後の字 (#3701) */
  copy: { label: string; done: string; failed: string };
  /** 書き出しの設定の表。`palettes` は色味の名前の並び、`fallback` は既定の色味 */
  options: {
    head: readonly [string, string];
    rows: (palettes: string, fallback: string) => readonly (readonly [string, string])[];
  };
  /** 決まりの節に番号付きで並べる dragon記法の決まり。日本語は repo の README と同じ文 (検査が突き合わせる) */
  rules: readonly [string, string, string, string];
  /**
   * 前の形から書き直す節の対応表。左が前の形、右が新しい形で、右の欄の `` ` `` で囲んだ字はどれも 1 行の形。
   * 日本語の表は `CHANGELOG.ja.md` と、英語の表は `CHANGELOG.md` と同じ物で、英語の表は前の英語の語の形を左に置く (検査が突き合わせる)
   */
  migration: { head: readonly [string, string]; rows: readonly (readonly [string, string])[] };
}

export const DOCS: Record<Lang, DocsText> = {
  ja: {
    iconLink: "使える絵柄を部品「絵」のページで全て見る →",
    copy: { label: "コピー", done: "コピーしました", failed: "コピーできませんでした" },
    text: {
      short: [
        "シーケンス図と構成図と状態遷移図は、箱の宣言と段を省いて書ける。最初の行は図の種類の語だけでよく、箱どうしを`->`で結ぶ行を並べると、線1本が1段になり、書いた順に光る。",
        "`box`の行を1つも書かない図は、線に出た名前を出た順に箱にする。`say`を書かない段は線の名前を段の本文にし、名前の無い線は箱の名前を「→」で結んだ字を出す。",
        "1字だけ違う名前の箱が出ると、書き間違いかもしれないと、図を描いたまま知らせる。箱に添え書きや色を付ける時と、段に題と本文を付ける時は`box`と`step`の行を書く。`box`を1つでも書いた図は、宣言の無い名前を誤りにする。",
      ],
      boxes: [...blockParagraphs("boxes", "ja")],
      edges: [...blockParagraphs("edges", "ja")],
      regions: [...blockParagraphs("regions", "ja")],
      state: [
        "1つの物が状態を移る様子を段ごとに追う時は、最初の行を`state <題>`にする。箱が状態になり、線は状態から状態への移り変わりになる。札が乗っている状態は光り、札が出た状態には済んだ印が残る。",
        ...blockParagraphs("state", "ja"),
      ],
      git: [
        "gitの枝にcommitを積み、取り込むまでを段ごとに追う時は、最初の行を`git <題>`にする。枝は`branch <枝> [note: <添え書き>]`の行で上から順に宣言し、枝ごとに帯が並ぶ。箱は無くてもよい。",
        ...blockParagraphs("git", "ja"),
      ],
      time: [
        ...blockParagraphs("time", "ja"),
        "段の中では`now -> <目盛り>`で針を進める。針は目盛り1つを決まった速さで進み、過ぎた目盛りの印がその時に出るので、秒数は書かない。`mark <列> <範囲> [color: <色>]`は印の色を変え、`span <範囲>: <字>`は軸の下に範囲の括弧を出し、`[shape: box]`を付けると印の列を囲む枠になる。節目の状態は`note`で書き換え、節目どうしにも線を引ける。",
        "中身の帯の欄の名前の後ろに`[meter: <割合>]`を付けると物差しになり、その割合の所に線を引く。`set <欄>: <割合>`を書いた段で、針と一緒に値まで満ちる。",
      ],
      tree: [
        "組織図、サイトのページ、Merkle木など、親から子へ枝分かれする物を描く。組織図では親から書き、子を`node <id> as <名前> in <親>`でつなぐ。",
        ...blockParagraphs("tree", "ja"),
        "親子の箱どうしに`<子> -> <親> [tag: <値>]`の線を書くと、運ぶ物は木の線の上を走り、通った木の線はその色で残る。木の線を運ぶ物が通った段から後は、運ぶ物を送るか受けた箱だけを濃く出す。ツリー図では`group`を書けず、`box`で宣言した箱は木の右に並ぶ。",
      ],
      lineup: [
        ...blockParagraphs("lineup", "ja"),
        "列に並ぶチップが段ごとに入れ替わる様子を追う時は、最初の行を`lineup <題>`にする。既定はボードの見た目で、`box <名札> as <名前>`の行が書いた順に左から淡い色の縦の帯になり、`item <名札>, <名札> [color: <色>, note: <説明>]`で宣言したチップが帯の中に札として上から積まれる。段の中の`line <列>: <チップ>, <チップ>`はその列のチップを書いた順に並べ、ほかの列に居たチップは滑って移る。`:`の後ろに何も書かない`line <列>:`は列を空にする。帯の見出しには名前と札の数が並び、`note <列>: <字>`は名前の下に値の札を出す。`pick`と`seal`と`open`と`stamp`は列を選び、封をし、封を外し、札を押す。",
        "`box 作業中 [limit: 3]`のように箱に上限を書くと、札の数を`2/3`の形で出し、見出しの下に上限の数の目盛りを並べて札の数だけ塗る。チップが前の列へ戻る段は差し戻しになり、戻りの線と「差し戻し」の札を引き、元の列に抜けた跡を点線で残す。駅をつなぐ流れとして見せる時は、最初の行に`[shape: stations]`を足して`lineup <題> [shape: stations]`にする。箱は1本の線の上の駅になり、札は駅の下に積まれ、上限を書いた駅は空いた席を点線の受け口で示す。流れの線は`seal`と`open`と`pick`と`stamp`を描かないので、書くと断る。携帯の幅では、ボードは帯を上から積み、流れの線は線を縦に引く。",
        "1件の頼みや取引が層を下りていく流れは、最初の行に`[shape: layers]`を足して`lineup <題> [shape: layers]`にする。箱は書いた順に上から横の帯になり、帯の左に層の名前と`note`の説明と層の番号が並ぶ。段の中の`line <層>: <チップ>`はチップの居る層を書き、チップの居る帯を最も濃く、通った帯を薄く光らせる。`note <層>: <字>`はその層の印で、層でした事や掛かった時間を書く。層は8つまで書け、層の間に矢印は描かない。層の見た目は`[order: none]`と`role`と`seal`と`open`と`pick`と`stamp`を描かないので、書くと断る。",
        "層を階段にする時は、`[shape: layers]`の代わりに`[shape: stairs]`を書いて`lineup <題> [shape: stairs]`にする。層は下の層ほど同じ幅だけ右へずれ、行は層の見た目と同じに書く。`box <名札> as <名前> [time: <長さ>]`はその層で掛かった時間で、全ての箱に書くかどの箱にも書かない。時間の掛からない層は`0s`と書ける。`time`を書いた図は階段の右に経った時間の目盛りを置き、数字を0から切りのよい間隔で、箱に書いた中で一番大きい単位で並べる。目盛りの針は段ごとに、チップが下りた層までに経った時間の所へ進み、`1分3秒`のような札を添える。携帯の幅では目盛りを図の下に横向きで置く。",
      ],
      try: [
        '読み手が値を打ち込み、ボタンを押して動かせる図にする時は、最初の行を`try <題>`にする。最初の段より前に部品の行を上から並べると、その順に上から積んで描く。`route <名札>: <節> - <節>, ... [from: <節>, to: <節>]`は網で、送ったチップを`from`から`to`まで最短の道で運ぶ。`queue <名札> [order: <欄>, accept: <名前>]`は待ち行列で、`order`の欄の値の高い順に上から並べる。`accept`を書くと、入力の帯はその名前のチップだけをこの待ち行列へ送れ、ほかの名前では送るボタンを押せない。名前を2つ以上書く時は`accept: "<名前>, <名前>"`と囲み、最初の欄に`choose`の行を書いた時は`accept`の名前をその値から選ぶ。',
        '`chain <名札> [edit: <欄>]`はチェーンで、ブロックは1つ前のブロックの`hash`を`prev`に持つ。`edit`を書くと、読み手はブロックの中のチップを押してその欄を書き換えられ、書き換えたブロックと次のブロックの間に食い違いの印`≠`が出る。`log <名札> [all: <欄> = <値>, yes: <印>, no: <印>]`は記録の列で、ボタンがまとめたチップを番号の付いた記録に並べ、チェーンと違って`prev`と`hash`を持たない。`all`を書くと、記録の中のチップのその欄が全てその値なら`yes`の印を、1つでも違えば`no`の印を記録に出す。`ask <欄>, <欄>, ... [into: <待ち行列か欄>, via: <網>]`は入力の帯で、最初の欄の値がチップの名前になる。`into`に欄を書くと、送ったチップはその欄の値と同じ名札の待ち行列へ入るので、その欄には`choose`の行を書き、`choose`の値ごとに同じ名札の待ち行列を置く。`choose <欄>: <値>, <値>, ...`を足すと、その欄は打たずに、書いた順に並ぶ値から選ぶ欄になり、ブロックの中のチップを書き換える欄も同じ値から選ぶ。`press <名札> [from: <待ち行列>, into: <チェーンか記録の列>, take: <件数>]`はボタンで、`at: <部品>`を書くとその部品の所に置く。`from: "<待ち行列>, <待ち行列>"`と2つ以上の待ち行列を書くと、書いた順にそれぞれの上から`take`件ずつを1つのブロックか記録にまとめ、どれかの待ち行列が`take`件に満たない間は押せない。`take: "1, 2"`と待ち行列ごとの件数を`from`と同じ順に並べると、それぞれの待ち行列からその件数を取り出し、どれかがその件数に満たない間は押せない。`side <部品>, <部品>, ...`を書くと、枠が広い時に網と待ち行列とチェーンと記録の列のうち書いた部品を、書いた順に左から1つの行に並べ、待ち行列はチップが入る幅だけを取る。枠の幅が足りず字が小さくなる時は、今どおり上から積む。',
        "`check <節>: <欄> <比べ方> <値> [no: <エラーの名前>, retry, into: <記録の列>]`は網の節の関門で、最初の段より前に書く。節は`ask`の`via`の網の最短の道の節で、送ったチップは着いた節の関門を書いた順に確かめ、条件が成り立たない最初の関門でその節に止まる。止まったチップはどの待ち行列にも入らず、`into`の記録の列 (`all`を持たない`log`) に、チップと止まった節と`no`のエラーの名前と再試行できるかを持つ記録が1件増える。比べ方は`>=`、`<=`、`>`、`<`、`==`、`!=`で、値が数なら欄の値も数として比べ、数でない欄の値は通らない。数でない値は`==`と`!=`で字として比べる。`retry`を書いた関門の記録には「再試行できる」の印が、書かない関門の記録には「直して送り直す」の印が付く。",
        "チップは`item <名札> [<欄>: <値>]`で書く。段の中の`line`で待ち行列の並びとブロックを書き、`ask <値>, ...`と`press <名札>`と`item <名札> [<欄>: <値>]`で書き手の例 (送る、作る、書き換える) を書く。再生の部品は最初の段で止まって読み手を待ち、送るか押すか書き換えるたびに段を1つ足して流す。打ち込んだ値は保存しない。画像と動画と印刷には書き手の例の段を描く。",
        "場面を選ぶとやり取りの順が替わる図にする時は、最初の行を`try <題> [shape: scenes]`にする。`route`の1本の道の節 (2つから4つ) がやり取りする物になり、道の順に左から並ぶ。`ask <名札>, <場面>, <送り手>, <受け手>, <中身> [into: <待ち行列>, via: <網>]`の5つの欄をこの順に書き、場面の欄に`choose`の行を書く。やり取りごとに`item`を1つ書き、送り手と受け手が同じ`item`はその物の注記になる。送り手と受け手を書かない`item`がその場面の答えで、中身の最初の「。」までが答えの一文、残りが理由になる。読み手が場面を選んで送ると、その場面のやり取りだけを書いた順に引き、最後に答えを出す。段の`ask`はやり取りの`item`の値をそのまま書き、画像と印刷には最後の段の場面を描く。広い枠ではシーケンス図と同じ箱と矢印で描き、狭い枠では物の札とやり取りの札を縦に積んで描く。",
      ],
      chart: [...blockParagraphs("chart", "ja")],
      flow: [...blockParagraphs("flow", "ja")],
      cycle: [...blockParagraphs("cycle", "ja")],
      mind: [...blockParagraphs("mind", "ja")],
      er: [...blockParagraphs("er", "ja")],
      matrix: [...blockParagraphs("matrix", "ja")],
      venn: [...blockParagraphs("venn", "ja")],
      sankey: [...blockParagraphs("sankey", "ja")],
      cards: [...blockParagraphs("cards", "ja")],
      pipe: [...blockParagraphs("pipe", "ja")],
      extend: [
        "dragonが持つブロックの他に、使う人が自分の手元でブロックを足せる。今の箱 (`box`)、線 (`edge`)、箱に付く印 (`icon`) のどれかを元にして、形と色の役を替えた物を足す。足したブロックは元の置き場所と動きのまま描かれ、色を色味の表から読むので、他のブロックと同じ見た目に揃う。",
        "定義は図の頭に、`blocks 1`の行の後へ`block +<名前>`から`end`までを書く。`base`に元を、`shape`に形を、`color`に色の役を書く。形は名前の付いた形 (箱は`round`、`circle`、`cylinder`、`diamond`、`hexagon`、線は`solid`、`dashed`、`dotted`) か、pathの文法だけで書いた`path`にする。図では、箱の行の`box`と線の行の`->`の代わりに`+<名前>`を書き、印は`[icon: +<名前>]`と書く。箱を元にした定義は`icon`の行に箱の絵柄も書ける。書ける名前は箱の行の`icon:`と同じ (手描きの絵柄か`tabler:<名前>`) で、箱の行に書いた絵柄が勝つ。",
        '同じブロックを複数の図で使う時は、定義を1つのファイルに置く。ページで描く時は`<link rel="dragon-blocks">`でそのファイルを指すと、ページの全ての図がその定義を読む。',
        "コードで描く時は`readBlocks`で定義を読み、`parseNotation`と`renderDiagram`の`blocks`に渡す。定義は字のデータだけで、URLやコードやSVGの要素を書くと誤りで断るので、他の人が書いた定義を読んでも何も実行されない。",
      ],
      steps: [...blockParagraphs("steps", "ja")],
      strip: [...blockParagraphs("strip", "ja")],
      carry: [...blockParagraphs("carry", "ja")],
      place: [
        "自分のページに図を置く時は、ページで1度だけフォントの入口`@cardenelabs/dragon/fonts`をimportし、記法を読んだ原本を`mountDiagram`に渡す。下の例はパッケージのREADMEと同じ物。",
        "フォントの入口は、同梱の2つの字 (Noto Sans JPとJetBrains Mono) のCSSを読み込むだけで、何も出さない。図は同梱の字で測った字の幅で組む。読み込まないと同梱の字の後に並べた端末のsans-serifの字で描かれ、字の幅が測った幅より数px広くなることがある。CSSと字のファイルは、ビルドツール (Viteなど) がページへ運ぶ。",
        "`mountDiagram`が返す`player`で段を動かす (`next`、`prev`、`play`、`pause`、`destroy`)。3つめの引数には、色味や段が替わった時に呼ぶ関数などの設定 (`PlayerOptions`) を渡す。",
      ],
      embed: [
        "外のツールやサービスは、帯 (コード、エディタ、コピー、エクスポート、拡大) を持つ図を5つの置き方でページに置ける。5つとも同じ原本から同じ図を描き、図の再生と前後の操作は図の下に残る。下のコードはパッケージのREADMEと同じ物で、囲みの右上のボタンで写せる。",
        'scriptの1行の入口では、`<pre class="dragon">`の塊に属性`data-header`を付けると、その塊に帯が付く。属性を持たない塊は帯の無い図のまま。',
        'npmもCDNも通信も使わずに描くには、npmのパッケージの`dist/standalone/`か、GitHub Releaseの`dragon-standalone-<version>.zip`のフォルダーをページの隣に置き、`<script src="standalone/dragon.js"></script>`を足す。同梱の字は隣のCSSから自動で読む。名前で書く絵柄を描くには`<script src="standalone/dragon-icons.js"></script>`も足す。帯のエクスポートがHTMLを保存できるのはページをHTTPで開いた時だけ。',
        "描いた箱と囲みは、記法のidを`data-node`に持つ。例えば`box api as API server`は`data-node=\"api\"`を持つ要素になる。箱を押した時に何かを出すには、押された要素から`closest('[data-node]')`でidを読む。囲みの中の箱を押すと囲みでなく箱が返り、線と札はidを持たない。",
        "npmで入れたページでは、`@cardenelabs/dragon/embed`の`mountDragon`が要素に帯つきの図を置き、置いた図を返す。",
        'Web Componentでは、`defineDragonElement()`が要素`<dragon-diagram>`を登録し、要素は中の字を記法として帯つきの図を置く。属性`header="false"`で帯を外せる。',
        "ページでパッケージを動かせない置き先では、見本帳の埋め込みのページをiframeで開く。`embedUrl`が、ブラウザがサーバーへ送らない`#`の後ろに記法を詰めたURLを返す。",
        "設定`look`で帯の色と書体と角と高さと図を囲む枠を、`buttons`で帯のボタンの並びと置く側のボタンを、`lang`で帯の言葉を決める。`header`を`false`にすると帯を出さずに図だけを置く。置いた図は、描けた・描けなかった (`dragon-render`)、段が変わった (`dragon-step`)、エクスポートした (`dragon-export`)、エディタで開いた・コピーした (`dragon-share`) の4つを知らせ、iframeは同じ4つを`postMessage`で置いたページへ送る。",
      ],
      export: [
        "同じ原本から、mp4、GIF、HTML、PNG、SVGを書き出せる。パッケージを入れると`dragon`の命令が使える。",
        "書き出しは画面なしのChromiumで、ページと同じ描画を1コマずつ撮る。Chromiumを動かす`playwright-core`は、書き出しを使う時だけ入れる。",
        "原本のJSON (`.json`) か記法 (`.dragon`) を渡すと、既定で同じ名前のMP4、GIF、HTML、PNGの4ファイルを書き出す。`--format svg`でSVGを選べる。PNGは最後の段の止め絵になる。",
        "`dragon redraw`は、書き出したHTMLの中の原本から図を描き直す。`--out`を指定すると元のファイルを残す。CDNを読むページではURLの版だけを替える。",
      ],
      line: [
        "既定は手で引いたように揺れる線 (`pen`)。まっすぐな線にする時は`ruler`を渡す。",
        "手描きの線は、箱の縁と線と矢印と段の番号の輪を揺れる線で描く。絵柄と字と図の地の枠はそのまま描き、線の端と折れ目と尖った角は元の位置に残すので、矢じりの先は箱に着いたまま。同じ図は何度描いても同じ形に揺れる。下の図は手描きの線で描いた見本。",
        '書き出しの命令では`--line ruler`、ページに置く時は`mountDiagram`の3つめの引数に`line: "ruler"`を渡す。従来の見た目は`design: "classic"`で選ぶ。編集画面では、図の上の帯で線の描き方を選べる。',
      ],
      migrate: [
        "前の形の記法 (`シーケンス図`か`構成図`で始まり、段を`#`で区切る形) は読めなくなった。前の形の行を読むと、その行の新しい形を示す誤りで止まる。",
        "前の形を新しい形へ移す命令は無いので、下の表を見て行ごとに書き直す。左が前の形、右が新しい形になる。",
      ],
      json: [
        "`dragon schema architecture`を打つと、その種類の図に書ける欄が全部出る。AIへ渡すと、欄の名前を間違えにくくなる。",
        "`parseNotation`は記法をJSONに、`printNotation`はJSONを記法に直す。`readDiagram`はJSONを確かめて読み、間違いが在れば、どの欄かを名指して返す。",
        "JSONから記法へ書き戻すと、決まった並べ方にそろう。行の並べ方と`//`で始まるメモは残らない。",
      ],
      html: [
        "`<dg-...>`で始まる要素を並べると、`htmlToDiagram`が図として読む。下の例は、手順の1つめの図と同じ物を要素で書いた。",
        "通信できないページへ置く時は、`standalone/`のフォルダーをページの隣に置き、`standalone/dragon.js`を読む。",
      ],
    },
    options: {
      head: ["設定", "意味"],
      rows: (palettes, fallback) => [
        ["--out <フォルダー>", "書き出す先。無ければ作る (既定は今のフォルダー)"],
        [
          "--width <px>",
          "枠の幅。見せ方 (`fixed` / `follow`) を選び、`follow`の時の窓の幅になる。お金の流れ図は常に`fixed`",
        ],
        ["--palette <名前>", `色味 (${palettes}、既定は \`${fallback}\`)`],
        ["--line <名前>", "線の描き方。既定の`pen`は手描き風。まっすぐな線には`ruler`を渡す"],
        ["--theme <明暗>", "`light`か`dark`"],
        [
          "--lang <言葉>",
          "図の中の字と命令の文の言葉 (`ja`か`en`)。無ければ、図の中の字は図の題か`say`に日本語の字があれば`ja`、無ければ`en`で、命令の文は`en`",
        ],
        ["--fps <数>", "mp4の1秒のコマの数 (既定30)"],
        ["--gif-fps <数>", "GIFの1秒のコマの数 (既定10)"],
        [
          "--format <形>",
          "書き出す形 (`mp4`、`gif`、`html`、`png`、`svg`) を`,`で区切る (既定`mp4,gif,html,png`)",
        ],
        ["--step <段>", "PNGに撮る段 (1から数える。既定は最後の段)"],
        ["--blocks <file>", "足したブロックの定義のfile。その定義で図を描き、HTMLにも定義を入れる"],
      ],
    },
    rules: [
      "行の種類は行の頭の英語の語で決まる。矢印の行だけは箱の名札から始まる",
      "鍵と値はコロンで区切り、属性は `[ ]` の中に `,` で並べる",
      '空白を含む名前と文は、行末か `[` の前に置く。`,` か `]` を含む値と、`[` を含む名前だけを `"` で囲む',
      "入れ子は `group … end` と場面の `scene … end` だけ。段は次の `step` までで、字下げは読みやすさのために付ける。`say` の続きの行だけは `say` より深く字下げする",
    ],
    migration: {
      head: ["前の形", "新しい形"],
      rows: [
        ["`シーケンス図 <題>`", "`sequence <題>`"],
        ["`構成図 <題>`", "`architecture <題>`"],
        [
          "`見せ方 止める`、`見せ方 寄る`",
          "`sequence <題> [view: fixed]`、`sequence <題> [view: follow]`",
        ],
        [
          "`区画 <名札> = <名前>「<添え書き>」`",
          "`group <名札> as <名前> [note: <添え書き>]`から`end`まで",
        ],
        ["箱の行の`[区画 <名札>]`", "`group <名札>`と`end`の間に`box`の行を書く"],
        ["`<名札> = <名前>「<下の字>」`", "`box <名札> as <名前> [note: <下の字>]`"],
        ["`[色 <色>]`、`[印 <印>]`", "`box <名札> [color: <色>, icon: <印>]`"],
        ["`帯 <題> = <欄>, <欄>`", "`strip <題>: <欄>, <欄>`"],
        ["`# <題>`", "`step <題>`"],
        ["`> <本文>`", "`say <本文>`"],
        ["バッククォートで囲んだ行", "`code <命令>`"],
        ["`<名札> -> <名札> : <線の名前>`", "`<名札> -> <名札>: <線の名前>`"],
        ["`[札 <値>]`、`[硬貨]`、`[なし]`", "`<名札> -> <名札> [tag: <値>]`、`<名札> -> <名札> [carry: coin]`、`<名札> -> <名札> [carry: none]`"],
        ["`[名前 上]`", "`<名札> -> <名札> [side: above]`"],
        ["`[名前 下]`", "`<名札> -> <名札> [side: below]`"],
        ["`[名前 左]`", "`<名札> -> <名札> [side: left]`"],
        ["`[名前 右]`", "`<名札> -> <名札> [side: right]`"],
        ["`<名札> : <処理の名前>`", "`act <名札>: <処理の名前>`"],
        ["`<名札>「<字>」`", "`note <名札>: <字>`"],
        ["`帯 <欄> = <値>`", "`set <欄>: <値>`"],
        ["`帯 <欄> [<札>]`", "`set <欄> [tag: <札>]`"],
      ],
    },
  },
  en: {
    iconLink: "See every icon on the Icon part page →",
    copy: { label: "Copy", done: "Copied", failed: "Could not copy" },
    text: {
      short: [
        "Sequence, architecture and state diagrams can leave out the box declarations and the steps. The first line can be just the diagram kind, and when you list lines joining boxes with `->`, each line becomes one step that lights up in the order written.",
        "A diagram with no `box` line makes a box of each name on the lines, in the order the names appear. A step without `say` uses the line label as its body, and a line without a label shows the box names joined by an arrow.",
        "When two box names differ by one character, the editor and the export command point it out as a possible typo and still draw the diagram. Write `box` and `step` lines when a box needs a caption or a color, or a step needs a title and a body. Once a diagram has one `box` line, a name that is not declared is an error.",
      ],
      boxes: [...blockParagraphs("boxes", "en")],
      edges: [...blockParagraphs("edges", "en")],
      regions: [...blockParagraphs("regions", "en")],
      state: [
        "To follow one thing as it moves between states step by step, start the first line with `state <title>`. Each box is a state, and each line is a move from one state to another. The state the tag sits on lights up, and a state the tag has left keeps a done mark.",
        ...blockParagraphs("state", "en"),
      ],
      git: [
        "To follow commits on git branches step by step until they are merged, start the first line with `git <title>`. Declare branches from top to bottom with `branch <branch> [note: <note>]` lines, and each branch gets its own band. Boxes are optional.",
        ...blockParagraphs("git", "en"),
      ],
      time: [
        ...blockParagraphs("time", "en"),
        "Inside a step, `now -> <tick>` moves the needle. The needle moves one tick at a fixed speed and the marks it passes appear as it goes, so no seconds are written. `mark <row> <range> [color: <color>]` recolors marks, `span <range>: <text>` puts a bracket under the axis, and `[shape: box]` turns it into a frame around the rows. `note` rewrites the state of a point, and lines can join points too.",
        "Add `[meter: <ratio>]` after the name of a strip field to make it a meter with a line at that ratio. In a step with `set <field>: <ratio>`, it fills up to the value along with the needle.",
      ],
      tree: [
        "A tree shows what branches from parent to child, such as an organization chart, site map, or Merkle tree. For an organization chart, declare each parent first, then attach each child with `node <id> as <name> in <parent>`.",
        ...blockParagraphs("tree", "en"),
        "A line `<child> -> <parent> [tag: <value>]` between a parent and a child sends its carrier along the tree line, and the tree line keeps that color once passed. From the step where a carrier first runs a tree line, only the boxes that have sent or received a carrier stay strong. A tree diagram takes no `group`, and boxes declared with `box` sit to the right of the tree.",
      ],
      lineup: [
        ...blockParagraphs("lineup", "en"),
        "To follow chips that line up in lanes and change places step by step, start the first line with `lineup <title>`. By default it uses the board look: each `box <id> as <name>` line becomes a pale vertical column from left to right in the written order, and the chips declared with `item <id>, <id> [color: <color>, note: <note>]` stack in the columns as cards from the top. Inside a step, `line <lane>: <chip>, <chip>` sets the chips of that lane in the written order, and a chip that was in another lane slides over. `line <lane>:` with nothing after the `:` empties the lane. The column head shows the name and the number of cards, and `note <lane>: <text>` shows a value chip under the name. `pick`, `seal`, `open`, and `stamp` pick a lane, seal it, take the seal off, and land a stamp on it.",
        'Write a limit on a box, as in `box Doing [limit: 3]`, to show the count as `2/3` and to put that many ticks under the head, filled for each card. When a chip moves back to an earlier lane, the step is a send-back: a return line and a "Sent back" label are drawn, and a dashed trace stays in the lane it left. To show the lanes as stops on a flow, add `[shape: stations]` to the first line: `lineup <title> [shape: stations]`. The boxes become stops on one line, the cards stack under each stop, and a stop with a limit shows its free seats as dashed slots. The stations look refuses `seal`, `open`, `pick`, and `stamp`, because it does not draw them. On a phone-width frame, the board stacks its columns from the top and the stations line runs down.',
        "For one request or transaction going down through layers, add `[shape: layers]` to the first line: `lineup <title> [shape: layers]`. The boxes become horizontal bands from top to bottom in the written order, and the left of each band shows the layer's name, its `note`, and its number. Inside a step, `line <layer>: <chip>` writes the layer the chip is in, drawing that band strongest and the bands it has passed lighter. `note <layer>: <text>` is the mark of that layer, such as what it did and how long it took. A layers lineup takes up to 8 layers and draws no arrows between them. It refuses `[order: none]`, `role`, `seal`, `open`, `pick`, and `stamp`, because the layers look does not draw them.",
        "To set the layers as stairs, write `[shape: stairs]` instead of `[shape: layers]`: `lineup <title> [shape: stairs]`. Each lower layer shifts right by the same width, and the lines are written as in the layers look. `box <id> as <name> [time: <length>]` is the time spent in that layer, written on every box or on none, and a layer that takes no time can be written as `0s`. With `time`, a scale of the time spent so far sits to the right of the stairs, with numbers from 0 in round steps in the largest unit written on the boxes. At each step, the needle of the scale moves to the time spent through the layer the chip went down to, with a card such as `1min 3s`. On a phone-width frame, the scale lies horizontally under the diagram.",
      ],
      try: [
        'To make a figure readers move themselves by typing values and pressing buttons, start the first line with `try <title>`. Write the part lines before the first step, from top to bottom, and they are stacked in that order. `route <name>: <node> - <node>, ... [from: <node>, to: <node>]` is a network that carries a sent chip from `from` to `to` along the shortest path. `queue <name> [order: <field>, accept: <name>]` is a waiting line that sorts chips from the highest value of the `order` field. With `accept`, the input strip sends only chips with those names into the queue, and the send button cannot be pressed for any other name. Wrap two or more names as `accept: "<name>, <name>"`, and when the first field has a `choose` line, take the names in `accept` from its choices.',
        "`chain <name> [edit: <field>]` is a chain of blocks, and each block holds the previous block's `hash` as `prev`. With `edit`, the reader taps a chip inside a block to change that field, and the mismatch mark `≠` appears between the changed block and the next one. `log <name> [all: <field> = <value>, yes: <mark>, no: <mark>]` is a log that lists the chips a button gathers as numbered records, and unlike a chain a record has no `prev` or `hash`. With `all`, a record shows the `yes` mark when that field of every chip in it has the value, and the `no` mark when even one differs. `ask <field>, <field>, ... [into: <queue or field>, via: <route>]` is the input strip, and the first field's value becomes the chip's name. When `into` names a field, a sent chip enters the queue whose name matches that field's value, so give that field a `choose` line and place a queue named after each choice. Add `choose <field>: <value>, <value>, ...` and that field becomes a pick from the choices in the written order instead of typing, and changing that field of a chip inside a block picks from the same choices. `press <name> [from: <queue>, into: <chain or log>, take: <count>]` is a button, and `at: <part>` places it on that part. Write two or more queues as `from: \"<queue>, <queue>\"` and it gathers the top `take` chips of each, in the written order, into one block or record, and cannot be pressed while any of those queues holds fewer than `take`. Write `take: \"1, 2\"` to list a count for each queue in the order of `from`, and it takes that count from each. It cannot be pressed while any queue holds fewer than its count. Write `side <part>, <part>, ...` and the named route, queue, chain, and log parts sit on one row, left to right in the written order, when the frame is wide, with the queue taking only the width its chips need. When the frame is too narrow for readable text, they stack from the top as before.",
        "`check <node>: <field> <op> <value> [no: <error>, retry, into: <log>]` is a gate on a route node, written before the first step. The node is on the shortest path of the route that `ask` sends through (`via`). A sent chip checks the gates of each node it reaches in the written order, and stops at that node on the first gate whose condition does not hold. A stopped chip enters no queue, and the `into` log (a `log` without `all`) gains one record with the chip, the node, the `no` error and whether it can be retried. The op is `>=`, `<=`, `>`, `<`, `==` or `!=`. When the value is a number, the field is compared as a number and a field that is not a number does not pass. A value that is not a number is compared as text with `==` and `!=`. Records of a gate with `retry` are marked retryable, and those of a gate without it are marked fix and resend.",
        "Declare chips with `item <name> [<field>: <value>]`. Inside a step, `line` writes a queue's contents or a block, and `ask <value>, ...`, `press <name>`, and `item <name> [<field>: <value>]` write the author's example (send, build, change). The player stops at the first step and waits for the reader, and adds one step and plays it each time the reader sends, presses, or changes a value. Nothing the reader types is stored. Images, videos, and print draw the author's example steps.",
        "To make a figure whose exchanges change order with the scene the reader picks, write `try <title> [shape: scenes]` on the first line. The nodes of one path of the `route`, 2 to 4 of them, are the parties, placed left to right in path order. Write the five fields `ask <tag>, <scene>, <sender>, <receiver>, <content> [into: <queue>, via: <route>]` in this order, and give the scene field a `choose` line. Write one `item` for each exchange, and an `item` whose sender and receiver are the same is a note on that party. An `item` without a sender or a receiver is the answer of its scene. Its content up to the first `. ` is the answer, and the rest is the reason. When the reader picks a scene and sends it, only that scene's exchanges are drawn in the written order, and then the answer appears. The `ask` in a step repeats the values of an exchange `item`, and images and print draw the scene of the last step. A wide frame draws the parties as sequence boxes with arrows, and a narrow frame stacks a row of party labels and one card per exchange.",
      ],
      chart: [...blockParagraphs("chart", "en")],
      flow: [...blockParagraphs("flow", "en")],
      cycle: [...blockParagraphs("cycle", "en")],
      mind: [...blockParagraphs("mind", "en")],
      er: [...blockParagraphs("er", "en")],
      matrix: [...blockParagraphs("matrix", "en")],
      venn: [...blockParagraphs("venn", "en")],
      sankey: [...blockParagraphs("sankey", "en")],
      cards: [...blockParagraphs("cards", "en")],
      pipe: [...blockParagraphs("pipe", "en")],
      extend: [
        "Besides the blocks dragon has, you can add your own blocks in your own project. Base one on a box (`box`), a line (`edge`), or an icon on a box (`icon`), and change its shape and color role. An added block is drawn with the placement and motion of its base and reads its colors from the palette table, so it looks like every other block.",
        "Write the definitions at the head of a diagram, after a `blocks 1` line, each from `block +<name>` to `end`. Write the base after `base`, the shape after `shape`, and the color role after `color`. A shape is a named shape (`round`, `circle`, `cylinder`, `diamond`, `hexagon` for boxes, `solid`, `dashed`, `dotted` for lines) or a `path` of path syntax only. In the diagram, write `+<name>` in place of `box` on a box line and in place of `->` on a line, and write an icon as `[icon: +<name>]`. A definition based on a box can also give its boxes an icon on an `icon` line. It takes the same names as `icon:` on a box line (a hand-drawn icon or `tabler:<name>`), and an icon written on the box line wins.",
        'To use the same blocks in several diagrams, keep the definitions in one file. On a page, point `<link rel="dragon-blocks">` at that file, and every diagram on the page reads them.',
        "In code, read the definitions with `readBlocks` and pass them as the `blocks` option of `parseNotation` and `renderDiagram`. A definition is data only, and one with URLs, code, or SVG elements is refused, so reading a definition someone else wrote runs nothing.",
      ],
      steps: [...blockParagraphs("steps", "en")],
      strip: [...blockParagraphs("strip", "en")],
      carry: [...blockParagraphs("carry", "en")],
      place: [
        "To place a diagram on your own page, import the font entry `@cardenelabs/dragon/fonts` once on the page, and pass the source read from the notation to `mountDiagram`. The example below is the same as in the package README.",
        "The font entry only loads the CSS for the two bundled fonts (Noto Sans JP and JetBrains Mono) and exports nothing. Diagrams are laid out with character widths measured from the bundled fonts. Without it, they are drawn in the device's sans-serif fonts listed after the bundled fonts, and text can be a few pixels wider than measured. A bundler (such as Vite) carries the CSS and font files to the page.",
        "Use the `player` returned by `mountDiagram` to move through the steps (`next`, `prev`, `play`, `pause`, `destroy`). The third argument takes settings such as the palette and a function called when the step changes (`PlayerOptions`).",
      ],
      embed: [
        "Tools and services can put a diagram with the bar (Code, Editor, Copy, Export and expand) on their pages in five ways. All five draw the same diagram from the same source, and the player's step controls stay under the diagram. The code below is the same as in the package README, and the button at the top right of each block copies it.",
        'With the one-line script entry, add `data-header` to a `<pre class="dragon">` block and that block gets the bar. Blocks without the attribute stay plain diagrams.',
        'To draw without npm, a CDN, or the network, place the folder from `dist/standalone/` of the npm package or `dragon-standalone-<version>.zip` on the GitHub Release beside the page. Then add `<script src="standalone/dragon.js"></script>`. The script loads the bundled fonts automatically from its adjacent stylesheet. Add `<script src="standalone/dragon-icons.js"></script>` for named icons. The Export menu of the bar saves HTML only when the page is served over HTTP.',
        "Every drawn box and group carries its notation id in `data-node`. For example, `box api as API server` draws an element with `data-node=\"api\"`. To show something when a box is pressed, read the id from the pressed element with `closest('[data-node]')`. A box inside a group returns the box, not the group, and lines and labels carry no id.",
        "On a page that installs the package, `mountDragon` from `@cardenelabs/dragon/embed` puts a diagram with the bar in an element and returns the placed diagram.",
        'As a Web Component, `defineDragonElement()` registers `<dragon-diagram>`, which reads the notation from its text and puts a diagram with the bar. `header="false"` drops the bar.',
        "Where the page cannot run the package, open the gallery's embed page in an iframe. `embedUrl` returns its URL with the notation after `#`, which browsers do not send to the server.",
        "`look` sets the bar color, font, corners and height and the frame around the diagram, `buttons` sets the order of the bar buttons and adds your own, and `lang` picks the bar language. Setting `header` to `false` puts only the diagram. The placed diagram sends four events: `dragon-render` (drawn or not), `dragon-step` (the step changed), `dragon-export` (exported) and `dragon-share` (opened the editor or copied), and the iframe sends the same four to your page with `postMessage`.",
      ],
      export: [
        "The same source can be exported to mp4, GIF, HTML, PNG and SVG. Install the package and the `dragon` command is available.",
        "Export uses a headless Chromium and captures the same drawing as the page one frame at a time. Install `playwright-core`, which runs Chromium, only when you use export.",
        "Pass the source JSON (`.json`) or notation (`.dragon`) to write four files by default: MP4, GIF, HTML, and PNG. Use `--format svg` for SVG. The PNG is a still of the last step.",
        "`dragon redraw` redraws an exported diagram from the source saved in its HTML. Use `--out` to keep the original. For a page that loads dragon from the CDN, it updates only the version in the URL.",
      ],
      line: [
        "The default `pen` draws gently wobbling, hand-drawn lines. Pass `ruler` to draw straight lines.",
        "Pen lines draw box edges, lines, arrows and step number rings as wobbling lines. Icons, text and the diagram frame stay as they are, and line ends, bends and sharp corners stay where they were, so arrow tips still touch their boxes. The same diagram wobbles the same way every time it is drawn. The diagram below is drawn with pen lines.",
        'Pass `--line ruler` to the export command, or `line: "ruler"` in the third argument of `mountDiagram` on your page. Use `design: "classic"` to select the classic look. The editor lets you pick the line style above the diagram.',
      ],
      migrate: [
        "The old form of the notation (steps separated by `#`, bodies starting with `>`, and the same lines in Japanese words) is no longer read. Reading an old line stops with an error that shows the new form of that line.",
        "There is no command that moves the old form to the new one, so rewrite each line with the table below. The left column is the old form with English words, and the right column is the new form.",
      ],
      json: [
        "Run `dragon schema architecture` to list every field that kind of diagram takes. Give it to an AI and it gets the field names right more often.",
        "`parseNotation` turns the notation into JSON, and `printNotation` turns JSON back into the notation. `readDiagram` checks the JSON and names the field that is wrong.",
        "Writing JSON back as notation uses one fixed layout. The original line order and the notes that start with `//` are not kept.",
      ],
      html: [
        "Elements whose names start with `<dg-...>` are read as a diagram by `htmlToDiagram`. The example below is the first diagram of this guide written as elements.",
        "For a page with no network, put the `standalone/` folder beside it and load `standalone/dragon.js`.",
      ],
    },
    options: {
      head: ["Option", "Meaning"],
      rows: (palettes, fallback) => [
        ["--out <folder>", "Where to write. Created if missing (default: the current folder)"],
        [
          "--width <px>",
          "Frame width. Picks the view (`fixed` / `follow`) and sets the window width for `follow`. A money flow diagram is always `fixed`",
        ],
        ["--palette <name>", `Colours (${palettes}, default \`${fallback}\`)`],
        [
          "--line <name>",
          "How lines are drawn. `pen` is the default. Use `ruler` for straight lines",
        ],
        ["--theme <mode>", "`light` or `dark`"],
        ["--lang <lang>", "Language of the diagram text and command messages (`ja` or `en`). Without it, the diagram text is `ja` when the title or a `say` line has kana or kanji and `en` otherwise, and the messages are `en`"],
        ["--fps <n>", "Frames per second of the mp4 (default 30)"],
        ["--gif-fps <n>", "Frames per second of the GIF (default 10)"],
        ["--format <list>", "Formats to write (`mp4`, `gif`, `html`, `png`, `svg`), separated by `,` (default `mp4,gif,html,png`)"],
        ["--step <n>", "Step the PNG shows (counted from 1, default: the last step)"],
        ["--blocks <file>", "A file of block definitions. The diagram is drawn with them, and the HTML carries them"],
      ],
    },
    rules: [
      "The first English word of a line decides its kind. Only arrow lines start with a box id",
      "A colon separates a key from its value, and attributes go inside `[ ]`, separated by `,`",
      'Names and text with spaces go at the end of the line or before `[`. Wrap only values that contain `,` or `]` and names that contain `[` in `"`',
      "The only nesting is `group … end` and the scene's `scene … end`. A step runs until the next `step`, and indentation is for reading. Only the lines that continue a `say` must be indented deeper than `say`",
    ],
    migration: {
      head: ["Old form", "New form"],
      rows: [
        ["`sequence <title>`, `architecture <title>`", "`sequence <title>`, `architecture <title>` (unchanged)"],
        ["`view fixed`, `view follow`", "`sequence <title> [view: fixed]`, `sequence <title> [view: follow]`"],
        ['`region <id> = <name> "<note>"`', "`group <id> as <name> [note: <note>]` through `end`"],
        ["`[region <id>]` on a box line", "`box` lines between `group <id>` and `end`"],
        ['`<id> = <name> "<caption>"`', "`box <id> as <name> [note: <caption>]`"],
        ["`[color <color>]`, `[icon <icon>]`", "`box <id> [color: <color>, icon: <icon>]`"],
        ["`strip <title> = <field>, <field>`", "`strip <title>: <field>, <field>`"],
        ["`# <heading>`", "`step <heading>`"],
        ["`> <body>`", "`say <body>`"],
        ["A line wrapped in backticks", "`code <command>`"],
        ["`<id> -> <id> : <label>`", "`<id> -> <id>: <label>`"],
        ["`[tag <value>]`, `[coin]`, `[none]`", "`<id> -> <id> [tag: <value>]`, `<id> -> <id> [carry: coin]`, `<id> -> <id> [carry: none]`"],
        ["`[label above]`", "`<id> -> <id> [side: above]`"],
        ["`[label below]`", "`<id> -> <id> [side: below]`"],
        ["`[label left]`", "`<id> -> <id> [side: left]`"],
        ["`[label right]`", "`<id> -> <id> [side: right]`"],
        ["`<id> : <action>`", "`act <id>: <action>`"],
        ['`<id> "<text>"`', "`note <id>: <text>`"],
        ["`strip <field> = <value>`", "`set <field>: <value>`"],
        ["`strip <field> [<tag>]`", "`set <field> [tag: <tag>]`"],
      ],
    },
  },
};
