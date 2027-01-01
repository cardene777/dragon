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
    iconLink: "使えるアイコンをすべて見る →",
    text: {
      short: [
        "シーケンス図、構成図、状態遷移図は、箱の宣言とステップを省いて書けます。最初の行に図の種類を書き、続けて箱どうしを`->`で結ぶ行を並べます。線1本が1ステップになり、書いた順に光ります。",
        "`box`の行がない図では、線に書いた名前が、出てきた順に箱になります。`say`のないステップでは、線の名前が本文になります。線にも名前がない時は、2つの箱の名前を「→」でつないだ文が本文になります。",
        "1文字だけ違う箱の名前があると、書き間違いの可能性を知らせます。図はそのまま描きます。箱に説明や色を付けるには`box`の行を、ステップにタイトルと本文を付けるには`step`の行を書きます。`box`を1つでも書いた図では、宣言していない名前はエラーになります。",
      ],
      boxes: [...blockParagraphs("boxes", "ja")],
      edges: [...blockParagraphs("edges", "ja")],
      regions: [...blockParagraphs("regions", "ja")],
      state: [
        "1つの対象の状態が変わる様子をステップごとに追うには、最初の行を`state <タイトル>`にします。箱が状態、線が状態から状態への移り変わりになります。今の状態は光って表示されます。",
        ...blockParagraphs("state", "ja"),
      ],
      git: [
        "Gitのブランチにコミットを積み、マージするまでをステップごとに追うには、最初の行を`git <タイトル>`にします。ブランチは`branch <ブランチ> [note: <説明>]`の行で宣言し、書いた順に上から並びます。箱はなくてもかまいません。",
        ...blockParagraphs("git", "ja"),
      ],
      time: [
        ...blockParagraphs("time", "ja"),
        "ステップの中に`now -> <目盛り>`と書くと、針がその目盛りまで進みます。針の速さは決まっているので、秒数は書きません。`mark <列> <範囲> [color: <色>]`は印の色を変えます。`span <範囲>: <文字>`は軸の下に範囲を示す括弧を出し、`[shape: box]`を付けると印の列を囲む枠になります。節目の状態は`note`で書き換えられ、節目どうしを線で結ぶこともできます。",
        "`strip`の項目名の後ろに`[meter: <割合>]`を付けると、その項目は割合を示すメーターになり、指定した割合の位置に線が入ります。ステップの中に`set <項目>: <割合>`と書くと、針の動きに合わせてその割合まで増えます。",
      ],
      tree: [
        "組織図、サイトのページ構成、マークルツリーなど、親から子へ枝分かれする構造を描けます。組織図では親から順に書き、子を`node <id> as <名前> in <親>`でつなぎます。",
        ...blockParagraphs("tree", "ja"),
        "親子の箱どうしに`<子> -> <親> [tag: <値>]`の線を書くと、タグがツリーの線に沿って動き、通った線はその色で残ります。そのステップより後は、タグを送った箱と受け取った箱だけが濃く表示されます。ツリー図では`group`は書けません。`box`で宣言した箱は、ツリーの右に並びます。",
      ],
      lineup: [
        ...blockParagraphs("lineup", "ja"),
        "列に並ぶカードがステップごとに動く様子を追うには、最初の行を`lineup <タイトル>`にします。標準では、`box <ID> as <名前>`の行が左から順に縦の列になり、`item <ID>, <ID> [color: <色>, note: <説明>]`で宣言したカードが、列の中に上から積まれます。ステップの中の`line <列>: <カード>, <カード>`は、その列のカードを書いた順に並べます。ほかの列にあったカードは、そこから移動してきます。`line <列>:`のように`:`の後ろに何も書かないと、列が空になります。列の見出しには、名前とカードの数が表示されます。`note <列>: <文字>`は、名前の下に値を表示します。`pick`は列を選び、`seal`は列を封じ、`open`は封を解き、`stamp`はスタンプを押します。",
        "`box 作業中 [limit: 3]`のように上限を書くと、カードの数が`2/3`の形で表示され、見出しの下のメーターがその数だけ塗られます。カードが前の列へ戻るステップは差し戻しになります。戻りの線と「差し戻し」のラベルが付き、元の位置に点線の枠が残ります。駅を結ぶ路線のように見せるには、最初の行を`lineup <タイトル> [shape: stations]`にします。箱は1本の線の上の駅になり、カードは駅の下に積まれます。上限を書いた駅では、空いた枠が点線で示されます。この形では`seal`、`open`、`pick`、`stamp`は使えず、書くとエラーになります。スマートフォンの幅では、列は上から順に積まれ、路線は縦向きになります。",
        "依頼や取引が上の層から下の層へ進む流れを見せるには、最初の行を`lineup <タイトル> [shape: layers]`にします。箱は書いた順に上から横長の層になり、左に番号、名前、`note`の説明が並びます。ステップの中の`line <層>: <カード>`でカードのある層を示すと、その層が最も濃く、通り過ぎた層が薄く表示されます。`note <層>: <文字>`には、その層で行ったことや所要時間を書けます。層は8つまでで、層の間に矢印は描きません。この形では`[order: none]`、`role`、`seal`、`open`、`pick`、`stamp`は使えず、書くとエラーになります。",
        "層を階段状に見せるには、`[shape: layers]`の代わりに`[shape: stairs]`を付けて`lineup <タイトル> [shape: stairs]`と書きます。下の層ほど同じ幅だけ右へずれ、そのほかの書き方は`layers`と同じです。`box <ID> as <名前> [time: <長さ>]`で層ごとの所要時間を書けます。`time`は、すべての箱に書くか、どの箱にも書かないかのどちらかにします。時間のかからない層は`0s`とします。`time`を書いた図では、階段の右に経過時間の目盛りが付きます。針はステップごとに、カードが着いた層までの経過時間へ進み、`1分3秒`のようなラベルが付きます。スマートフォンの幅では、目盛りは図の下に横向きで表示されます。",
      ],
      try: [
        "読者が値を入力し、ボタンを押して動かせる図にするには、最初の行を`try <タイトル>`にします。最初のステップより前に書いた部品が、上から順に並びます。`route <ID>: <ノード> - <ノード>, ... [from: <ノード>, to: <ノード>]`はネットワークで、送ったカードを`from`から`to`まで最短の経路で運びます。`queue <ID> [order: <項目>, accept: <名前>]`は待ち行列で、`order`に書いた項目の値が大きい順に上から並べます。`accept`を書くと、その名前のカードだけを受け付けます。ほかの名前では送信ボタンを押せません。複数の名前は`accept: \"<名前>, <名前>\"`のように引用符で囲みます。最初の項目に`choose`の行がある時は、`accept`の名前をその選択肢から選びます。",
        "`chain <ID> [edit: <項目>]`はチェーンで、各ブロックは1つ前のブロックの`hash`を`prev`に持ちます。`edit`を書くと、読者はブロックの中のカードを押して、その項目を書き換えられます。書き換えたブロックと次のブロックの間には、食い違いを示す`≠`が表示されます。`log <ID> [all: <項目> = <値>, yes: <文字>, no: <文字>]`は記録の一覧です。ボタンでまとめたカードを、番号付きの記録として並べます。チェーンと違い、`prev`と`hash`はありません。`all`を書くと、記録の中のすべてのカードでその項目が指定した値なら`yes`の文字を、1つでも違えば`no`の文字を表示します。`ask <項目>, <項目>, ... [into: <待ち行列か項目>, via: <ネットワーク>]`は入力欄で、最初の項目の値がカードの名前になります。`into`に項目を書くと、カードはその項目の値と同じIDの待ち行列に入ります。その場合は、その項目に`choose`の行を書き、選択肢ごとに同じIDの待ち行列を用意します。`choose <項目>: <値>, <値>, ...`を書いた項目は、入力する代わりに選択肢から選びます。ブロックの中のカードを書き換える時も、同じ選択肢から選びます。`press <ID> [from: <待ち行列>, into: <チェーンか記録>, take: <件数>]`はボタンです。`at: <部品>`を書くと、その部品の位置に置きます。`from: \"<待ち行列>, <待ち行列>\"`のように複数の待ち行列を書くと、それぞれの先頭から`take`件ずつを1つのブロックか記録にまとめます。`take: \"1, 2\"`のように、待ち行列ごとの件数も指定できます。件数に満たない待ち行列がある間は、ボタンを押せません。`side <部品>, <部品>, ...`を書くと、幅に余裕がある時に、指定した部品を左から順に横へ並べます。並べられるのは、ネットワーク、待ち行列、チェーン、記録です。幅が足りず文字が小さくなる時は、縦に積みます。",
        "`check <ノード>: <項目> <比較> <値> [no: <エラーの名前>, retry, into: <記録>]`は、ネットワークのノードで行うチェックで、最初のステップより前に書きます。書けるのは、`ask`の`via`に指定したネットワークの、最短の経路にあるノードです。カードは、着いたノードのチェックを書いた順に受け、条件を満たさなければそこで止まります。止まったカードは、どの待ち行列にも入りません。`into`に指定した記録 (`all`のない`log`) に、カード、止まったノード、`no`のエラーの名前、再試行できるかどうかが追加されます。比較には`>=`、`<=`、`>`、`<`、`==`、`!=`を使えます。値が数なら数として比べ、項目の値が数でなければ通しません。値が数でない時は、`==`と`!=`で文字として比べます。`retry`を書いたチェックの記録には「再試行できる」、書かないチェックの記録には「直して送り直す」と表示されます。",
        "カードは`item <ID> [<項目>: <値>]`で書きます。ステップの中では、`line`で待ち行列とブロックの中身を書き、`ask <値>, ...`、`press <ID>`、`item <ID> [<項目>: <値>]`で送信、作成、書き換えの操作例を書きます。図は最初のステップで止まって読者の操作を待ち、操作のたびに結果を表示します。入力した値は保存しません。画像、動画、印刷では、操作例のステップを描きます。",
        "選んだ場面によってやり取りが変わる図にするには、最初の行を`try <タイトル> [shape: scenes]`にします。`route`に書いた一本道のノード (2つから4つ) がやり取りの当事者になり、左から順に並びます。`ask <ID>, <場面>, <送り手>, <受け手>, <内容> [into: <待ち行列>, via: <ネットワーク>]`の5つの項目をこの順に書き、場面の項目には`choose`の行を書きます。やり取りは`item`を1行ずつ書きます。送り手と受け手が同じ`item`は、その当事者への注記になります。送り手と受け手のない`item`は場面の答えで、最初の「。」までが答え、残りが理由になります。読者が場面を選ぶと、その場面のやり取りが順に表示され、最後に答えが出ます。ステップの中の`ask`には、やり取りの`item`の値をそのまま書きます。画像と印刷には、最後のステップの場面を描きます。広い画面では箱と矢印で、狭い画面ではカードを縦に積んで表示します。",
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
        "dragonにあるブロックのほかに、自分でブロックを追加できます。箱 (`box`)、線 (`edge`)、箱に付くアイコン (`icon`) のどれかを元にして、形と色を変えます。配置と動きは元のブロックと同じです。色は選んだ色味に合わせて変わるので、ほかのブロックと見た目がそろいます。",
        "定義は図の先頭に書きます。`blocks 1`の行に続けて、`block +<名前>`から`end`までに、`base`で元のブロック、`shape`で形、`color`で色の役割を指定します。形は、箱なら`round`、`circle`、`cylinder`、`diamond`、`hexagon`、線なら`solid`、`dashed`、`dotted`から選ぶか、pathの文法で`path`に書きます。図の中では、箱の`box`と線の`->`の代わりに`+<名前>`を書き、アイコンは`[icon: +<名前>]`と書きます。箱を元にした定義には、`icon`の行でアイコンも指定できます。使える名前は箱の`icon:`と同じで、手描きのアイコンか`tabler:<名前>`です。箱の行にもアイコンを書いた時は、箱の行が優先されます。",
        "同じブロックを複数の図で使うには、定義を1つのファイルにまとめます。ページで描く時は、`<link rel=\"dragon-blocks\">`でそのファイルを指定すると、ページ内のすべての図で使えます。",
        "コードで描く時は、`readBlocks`で定義を読み込み、`parseNotation`と`renderDiagram`の`blocks`に渡します。定義はデータだけで、URL、コード、SVGの要素を書くとエラーになります。そのため、ほかの人が書いた定義を読み込んでも、何かが実行されることはありません。",
      ],
      steps: [...blockParagraphs("steps", "ja")],
      strip: [...blockParagraphs("strip", "ja")],
      carry: [...blockParagraphs("carry", "ja")],
      place: [
        "自分のページに図を置くには、フォントを読み込む`@cardenelabs/dragon/fonts`をページで1度だけimportし、記法から作った図のデータを`mountDiagram`に渡します。次の例は、パッケージのREADMEと同じものです。",
        "`@cardenelabs/dragon/fonts`は、同梱の3つのフォント (Yusei Magic、Noto Sans JP、JetBrains Mono) のCSSを読み込みます。図は、同梱のフォントで測った文字の幅で組み立てます。読み込まない時は端末のフォントで表示されるため、文字の幅が数px広くなることがあります。CSSとフォントのファイルは、Viteなどのビルドツールがページに含めます。",
        "`mountDiagram`が返す`player`で、図の再生を操作できます (`next`、`prev`、`play`、`pause`、`destroy`)。3つめの引数`PlayerOptions`には、色味や、ステップが変わった時に呼ぶ関数などを渡します。",
      ],
      embed: [
        "ほかのツールやサービスのページに、ツールバー付きの図を5つの方法で置けます。ツールバーには、コード、エディタ、コピー、エクスポート、拡大のボタンが並びます。どの方法でも同じ図が表示され、再生と前後の操作は図の下に残ります。次のコードはパッケージのREADMEと同じもので、右上のボタンでコピーできます。",
        "scriptの1行で読み込む方法では、`<pre class=\"dragon\">`に`data-header`属性を付けると、その図にツールバーが付きます。付けなければ、図だけが表示されます。",
        "npm、CDN、通信のどれも使わずに描くこともできます。npmのパッケージの`dist/standalone/`か、GitHub Releaseの`dragon-standalone-<version>.zip`を展開したフォルダーをページの隣に置き、`<script src=\"standalone/dragon.js\"></script>`を追加します。フォントは隣のCSSから自動で読み込みます。名前で指定するアイコンを使うには、`<script src=\"standalone/dragon-icons.js\"></script>`も追加します。ツールバーからHTMLをエクスポートできるのは、ページをHTTPで開いた時だけです。",
        "描いた箱とグループの要素は、記法のIDを`data-node`に持ちます。例えば`box api as API server`は、`data-node=\"api\"`を持つ要素になります。箱を押した時に独自の処理をするには、押された要素から`closest('[data-node]')`でIDを調べます。グループの中の箱を押すと、グループではなく箱が見つかります。線とタグにIDはありません。",
        "npmで入れたページでは、`@cardenelabs/dragon/embed`の`mountDragon`を使います。指定した要素にツールバー付きの図を置き、置いた図を操作するためのオブジェクトを返します。",
        "Web Componentsでは、`defineDragonElement()`で`<dragon-diagram>`要素を登録します。要素の中に書いた記法が、ツールバー付きの図になります。`header=\"false\"`を付けると、ツールバーを外せます。",
        "パッケージを実行できないサービスでは、カタログの埋め込み用ページをiframeで開きます。URLは`embedUrl`で作ります。記法は`#`の後ろに入るので、サーバーへは送られません。",
        "`look`でツールバーの色、書体、角の丸み、高さ、図の枠を、`buttons`でボタンの並びと独自のボタンを、`lang`で言語を指定します。`header`を`false`にすると、ツールバーのない図になります。図は、表示の成功と失敗 (`dragon-render`)、ステップの変化 (`dragon-step`)、エクスポート (`dragon-export`)、エディタで開く操作とコピー (`dragon-share`) をイベントで知らせます。iframeは、同じ内容を`postMessage`で親のページへ送ります。",
      ],
      export: [
        "同じ図を、MP4、GIF、HTML、PNG、SVGに書き出せます。パッケージをインストールすると、`dragon`コマンドを使えます。",
        "書き出しには、画面を表示しないChromiumを使い、ページと同じ描画を1コマずつ撮影します。Chromiumを動かす`playwright-core`は、書き出す時だけ必要です。",
        "JSON (`.json`) か記法 (`.dragon`) を渡すと、同じ名前のMP4、GIF、HTML、PNGの4ファイルを書き出します。SVGにするには`--format svg`を指定します。PNGは最後のステップの静止画です。",
        "`dragon redraw`は、書き出したHTMLに入っているデータから図を描き直します。`--out`を指定すると、元のファイルは残ります。CDNを読み込むページでは、URLのバージョンだけを更新します。",
      ],
      line: [
        "標準は手描き風の線 (`pen`) です。まっすぐな線にするには`ruler`を指定します。",
        "手描き風では、箱の輪郭、線、矢印、ステップ番号の丸を揺れた線で描きます。アイコン、文字、図の背景の枠は変わりません。線の端、折れ目、角の位置も変わらないので、矢印の先は箱に着いたままです。同じ図は、何度描いても同じ形になります。次の図は手描き風の見本です。",
        "書き出すコマンドでは`--line ruler`、ページに置く時は`mountDiagram`の3つめの引数に`line: \"ruler\"`を指定します。以前の見た目にするには`design: \"classic\"`を指定します。エディタでは、図の上のツールバーで線の描き方を選べます。",
      ],
      migrate: [
        "古い形の記法 (`シーケンス図`か`構成図`で始まり、ステップを`#`で区切る形) は読み込めません。古い形の行があると、新しい書き方を示すエラーで止まります。",
        "自動で変換するコマンドはありません。次の表を見て、1行ずつ書き直してください。左が古い形、右が新しい形です。",
      ],
      json: [
        "`dragon schema architecture`を実行すると、その種類の図に書ける項目がすべて表示されます。AIに渡すと、項目名を間違えにくくなります。",
        "`parseNotation`は記法をJSONに、`printNotation`はJSONを記法に変換します。`readDiagram`はJSONを検査して読み込み、間違いがあれば、どの項目かを示して返します。",
        "JSONから記法へ変換すると、行の並びが決まった順にそろいます。元の並びと、`//`で始まるコメントは残りません。",
      ],
      html: [
        "`<dg-...>`で始まる要素を並べると、`htmlToDiagram`が図として読み込みます。次の例は、最初の図と同じ内容を要素で書いたものです。",
        "通信できないページに置くには、`standalone/`フォルダーをページの隣に置き、`standalone/dragon.js`を読み込みます。",
      ],
    },
    options: {
      head: ["設定", "説明"],
      rows: (palettes, fallback) => [
        ["--out <フォルダー>", "書き出し先。なければ作成する (既定は現在のフォルダー)"],
        [
          "--width <px>",
          "枠の幅。`fixed`か`follow`かを選ぶ時に使い、`follow`では表示範囲の幅になる。お金の流れ図は常に`fixed`",
        ],
        ["--palette <名前>", `色味 (${palettes}、既定は \`${fallback}\`)`],
        ["--line <名前>", "線の描き方。既定の`pen`は手描き風、`ruler`はまっすぐな線"],
        ["--theme <明暗>", "`light` (ライトモード) か`dark` (ダークモード)"],
        [
          "--lang <言語>",
          "図とコマンドの表示言語 (`ja`か`en`)。省略すると、図はタイトルか`say`に日本語があれば`ja`、なければ`en`、コマンドは`en`",
        ],
        ["--fps <数>", "MP4の1秒あたりのコマ数 (既定は30)"],
        ["--gif-fps <数>", "GIFの1秒あたりのコマ数 (既定は10)"],
        [
          "--format <形式>",
          "書き出す形式 (`mp4`、`gif`、`html`、`png`、`svg`)。複数は`,`で区切る (既定は`mp4,gif,html,png`)",
        ],
        ["--step <ステップ>", "PNGにするステップ (1から数える。既定は最後のステップ)"],
        ["--blocks <file>", "追加したブロックの定義ファイル。図に使い、HTMLにも含める"],
      ],
    },
    rules: [
      "行の種類は、行の先頭の英単語で決まります。矢印の行だけは、箱のIDから始まります",
      "項目と値はコロンで区切り、設定は `[ ]` の中に `,` で並べます",
      "空白を含む名前と文は、行末か `[` の前に書きます。`,` か `]` を含む値と、`[` を含む名前だけを `\"` で囲みます",
      "入れ子にできるのは、`group … end` と場面の `scene … end` だけです。ステップは次の `step` まで続き、字下げは読みやすくするためのものです。`say` の続きの行だけは、`say` より深く字下げします",
    ],
    migration: {
      head: ["古い形", "新しい形"],
      rows: [
        ["`シーケンス図 <タイトル>`", "`sequence <タイトル>`"],
        ["`構成図 <タイトル>`", "`architecture <タイトル>`"],
        [
          "`見せ方 止める`、`見せ方 寄る`",
          "`sequence <タイトル> [view: fixed]`、`sequence <タイトル> [view: follow]`",
        ],
        [
          "`区画 <ID> = <名前>「<説明>」`",
          "`group <ID> as <名前> [note: <説明>]`から`end`まで",
        ],
        ["箱の行の`[区画 <ID>]`", "`group <ID>`と`end`の間に`box`の行を書く"],
        ["`<ID> = <名前>「<説明>」`", "`box <ID> as <名前> [note: <説明>]`"],
        ["`[色 <色>]`、`[印 <アイコン>]`", "`box <ID> [color: <色>, icon: <アイコン>]`"],
        ["`帯 <タイトル> = <項目>, <項目>`", "`strip <タイトル>: <項目>, <項目>`"],
        ["`# <タイトル>`", "`step <タイトル>`"],
        ["`> <本文>`", "`say <本文>`"],
        ["バッククォートで囲んだ行", "`code <コマンド>`"],
        ["`<ID> -> <ID> : <矢印の名前>`", "`<ID> -> <ID>: <矢印の名前>`"],
        ["`[札 <値>]`、`[硬貨]`、`[なし]`", "`<ID> -> <ID> [tag: <値>]`、`<ID> -> <ID> [carry: coin]`、`<ID> -> <ID> [carry: none]`"],
        ["`[名前 上]`", "`<ID> -> <ID> [side: above]`"],
        ["`[名前 下]`", "`<ID> -> <ID> [side: below]`"],
        ["`[名前 左]`", "`<ID> -> <ID> [side: left]`"],
        ["`[名前 右]`", "`<ID> -> <ID> [side: right]`"],
        ["`<ID> : <処理の名前>`", "`act <ID>: <処理の名前>`"],
        ["`<ID>「<文字>」`", "`note <ID>: <文字>`"],
        ["`帯 <項目> = <値>`", "`set <項目>: <値>`"],
        ["`帯 <項目> [<文字>]`", "`set <項目> [tag: <文字>]`"],
      ],
    },
  },
  en: {
    iconLink: "See every icon on the Icon part page →",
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
