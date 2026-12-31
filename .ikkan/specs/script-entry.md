# script-entry

| 条件 | 確かめ方 | 出元 |
|---|---|---|
| 入口の file を読む `<script type="module">` の1行と `<pre class="dragon">` の記法の塊だけを置いた HTML を開くと、塊が動く図に置き換わる | `pnpm exec vitest run`の検査`script-entry-replaces-block-with-figure`が通る | #3343 |
| 同じ頁に記法の塊を2つ置くと、2つとも図に置き換わる | `pnpm exec vitest run`の検査`script-entry-replaces-every-block`が通る | #3343 |
| 記法に誤りがある塊は図に置き換えず、誤りの文を塊の場所に出す | `pnpm exec vitest run`の検査`script-entry-shows-notation-errors`が通る | #3343 |
| 時系列図の塊だけを置いた頁では、入口は後から読む図の種類の塊を読まず、枝分かれの図の塊を置いた頁ではその種類の塊を読む | `pnpm exec vitest run`の検査`script-entry-loads-only-used-kinds`が通る | #3343 |
| 入口の script が最初に読む量 (圧縮後) が検査の上限を持ち、上限を超えると落ちる | `pnpm exec vitest run`の検査`script-entry-within-budget`が通る | #3343 |
| 入口は図の字の CSS を jsDelivr から読む `<link>` を、頁に1度だけ足す | `pnpm exec vitest run`の検査`script-entry-adds-font-link-once`が通る | #3343 |
| 命令 `dragon embed <HTML の file>` が、入口の1行を束ねた script の中身に置き換えた1 file を書き、外への通信を止めて開くと塊が図に置き換わり、字の `<link>` を足さない | `pnpm exec vitest run`の検査`embed-writes-offline-file`が通る | #3343 |
| `packages/dragon/README.md` と `packages/dragon/README.ja.md` に、package の今の版の真ん中の数まで固定した jsDelivr の URL の1行で図を出す書き方と、`dragon embed` で1 file に埋める書き方がある | `pnpm exec vitest run`の検査`readme-shows-script-entry`が通る | #3343 |
| 軽い入口の `loadFor` を待ってから `mountDiagram` で描く今の使い方は、後から読む種類の見本を既定の入口と同じ SVG で描く | `pnpm exec vitest run`の検査`light-load-for-reads-every-later-example`が通る | #3343 |
| 一式が通る | `bash -c 'pnpm typecheck && pnpm build && pnpm lint && pnpm exec vitest run --reporter=verbose'`が終了0 | #3343 #3375 |
| 頁が jsDelivr の`@cardenelabs/dragon@<版の真ん中の数まで>/dist/cdn/dragon.js`で入口を読む時、入口の後に読む file を全て`@cardenelabs/dragon@<package の今の版>/`の場所から読み、範囲の場所に入口のほかの file が無くても、時系列図と枝分かれの図の塊が図に置き換わる | `pnpm exec vitest run`の検査`script-entry-pins-own-version-on-cdn`が通る | #3375 |
| 版を含まない場所 (`http://localhost/cdn/`) から入口を読む頁で、記法の塊が図に置き換わる | `pnpm exec vitest run`の検査`script-entry-replaces-block-with-figure`が通る | #3375 |
| 版を含まない場所から読む頁で、書いた図の種類の塊だけを後から読む | `pnpm exec vitest run`の検査`script-entry-loads-only-used-kinds`が通る | #3375 |
| 入口の script が最初に読む量 (圧縮後) が上限 170,000 byte に収まる | `pnpm exec vitest run`の検査`script-entry-within-budget`が通る | #3375 |
| `dragon embed`で書いた1 file を外への通信を止めて開くと、塊が図に置き換わる | `pnpm exec vitest run`の検査`embed-writes-offline-file`が通る | #3375 |
| README の1行は package の今の版の真ん中の数までを指す jsDelivr の URL のまま変わらない | `pnpm exec vitest run`の検査`readme-shows-script-entry`が通る | #3375 |
| 時系列図だけを描く頁で、1行の入口から最初に読むscriptの合計がgzipで上限の170,000 byteに収まる | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-within-budget`が通る | #3657 #3753 |
| 回り続ける図、表どうしの関係の図、考えを広げる地図、集合の重なりの図、2つの軸で置く図だけが使うブロック (`ring`、`table`、`idea`、`circle`、`axis`、`matrix-item`) の定義は、build した1行の入口で`box`のブロックの定義と同じfileに入り、そのブロックだけの最初に読むfileを作らない | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-kind-blocks-share-one-file`が通る | #3657 |
| 中身の帯を描く処理 (`src/blocks/strip/draw.ts`) と色を読む処理 (`src/blocks/color/read.ts`) は、build した1行の入口で本体 (`dragon-main.js`) に入り、回り続ける図と考えを広げる地図の後から読む塊のためだけの最初に読むfileを作らない | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-shared-parts-stay-in-main`が通る | #3657 |
| 時系列図だけを描く頁は後から読む図の種類の塊を読まず、枝分かれの図を描く頁はその種類の塊を読む | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-loads-only-used-kinds`が通る | #3657 #3706 |
| 軽い入口の`loadFor`を待ってから描くと、後から読む種類の見本を既定の入口と同じSVGで描く | `pnpm exec vitest run packages/dragon/test/light-entry.test.ts`の検査`light-load-for-reads-every-later-example`が通る | #3657 |
| 見本のSVGは部品を移す前と同じ字の並びで描く | `pnpm exec vitest run packages/dragon/test/examples-svg.test.ts`の検査`examples-svg-unchanged`が通る | #3657 |
| 回り続ける図の輪の真ん中に、中身の帯の値を段ごとに出す | `pnpm exec vitest run packages/dragon/test/cycle-diagram.test.ts`の検査`cycle-centre-shows-strip-values`が通る | #3657 |
| 回り続ける図は、手順が2つより少ないか8つより多い図を拒む | `pnpm exec vitest run packages/dragon/test/cycle-diagram.test.ts`の検査`cycle-rejects-too-few-or-too-many-steps`が通る | #3657 |
| 表どうしの関係の図は、表の無い図を拒み、7つ以上の表を持つ図も受け付ける | `pnpm exec vitest run packages/dragon/test/er-diagram.test.ts`の検査`er-requires-a-table-and-accepts-large-diagrams`が通る | #3657 |
| 考えを広げる地図は、真ん中の題から数えて4段目の考えを拒む | `pnpm exec vitest run packages/dragon/test/mind-diagram.test.ts`の検査`mind-rejects-ideas-deeper-than-three-levels`が通る | #3657 |
| 考えを広げる地図は、`idea`の行に知らない色を書いた記法を、色の誤りの文で拒む | `pnpm exec vitest run packages/dragon/test/mind-diagram.test.ts`の検査`mind-rejects-an-unknown-color`が通る | #3657 |
| 集合の重なりの図は、集まりが2つより少ないか3つより多い図を拒む | `pnpm exec vitest run packages/dragon/test/venn-diagram.test.ts`の検査`venn-rejects-other-than-two-or-three-sets`が通る | #3657 |
| 2つの軸で置く図は、区画が4つでない図を拒む | `pnpm exec vitest run packages/dragon/test/matrix-diagram.test.ts`の検査`matrix-rejects-other-than-four-areas`が通る | #3657 |
| 2つの軸で置く図は、軸が2つでない図を拒む | `pnpm exec vitest run packages/dragon/test/matrix-diagram.test.ts`の検査`matrix-rejects-other-than-two-axes`が通る | #3657 |
| 後から読む種類を持たない頁で、scriptの1行の入口が最初に読むscriptのgzipした後の合計が、上限170,000バイト以下になる | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-within-budget`が通る | #3656 |
| 種類の登録簿に並べ方と札の時刻の直しと描き方を登録した種類は、描き分けの本体 (`render/draw.ts`) に分かれ道を足さずに描ける | `pnpm exec vitest run packages/dragon/test/kind-dispatch.test.ts`の検査`registered-kind-draws-without-a-branch`が通る | #3656 |
| 描き分けの本体は、後から読む種類の並べ方と札の時刻の直しと描き方を、種類の名前を並べた分かれ道で選べない | `pnpm exec vitest run packages/dragon/test/kind-dispatch.test.ts`の検査`draw-names-no-later-kind`が通る | #3656 |
| 回り続ける図と表どうしの関係の図は、札が線を引き始める時に出てその段の終わりに消える時刻の直しを、1つの処理から使う | `pnpm exec vitest run packages/dragon/test/kind-dispatch.test.ts`の検査`cycle-and-er-share-one-carrier-timing`が通る | #3656 |
| 今ある見本の描いた結果の指紋は1行も変わらない | `pnpm exec vitest run packages/dragon/test/examples-svg.test.ts`の検査`examples-svg-unchanged`が通る | #3656 |
| scriptの1行の入口は、頁に書いた図の種類だけを後から読む | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-loads-only-used-kinds`が通る | #3656 |
| 軽い入口の`loadFor`は、後から読む全ての見本の種類を読んでから描ける | `pnpm exec vitest run packages/dragon/test/light-entry.test.ts`の検査`light-load-for-reads-every-later-example`が通る | #3656 |
| 見本帳が最初に読むscriptとCSSはgzipで184KB以下のまま | `pnpm exec vitest run apps/playground-spa/src/lib/playground.test.ts`の検査`page-bundle-within-budget`が通る | #3656 |
| buildした1行の入口で、ブロックの定義 (`packages/dragon/src/blocks/<名前>/block.ts`) を持つ最初に読むfileは1つだけになり、定義ごとの小さなfileを作らない | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-block-definitions-share-one-file`が通る | #3706 |
| 時系列図だけの頁で、1行の入口が最初に読むscriptのgzip後の合計は上限170,000 byteに収まる | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-within-budget`が通る | #3706 |
| 種類だけが使うブロックの定義は、buildした1行の入口で`box`のブロックの定義と同じfileに入る | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-kind-blocks-share-one-file`が通る | #3706 |
| 後から読む個別ブロックの読み方で読んだ記法の見本は、既定の入口と同じSVGになり、ほかの種類の個別ブロックを読まない | `pnpm exec vitest run packages/dragon/test/light-entry.test.ts`の検査`light-load-for-reads-every-later-example`が通る | #3706 |
| jsDelivrの入口 (`script.ts`) で`aggregator`の記法の塊を描いた頁で、最初の図を描いた後の空いた時間に箱2を開いた形を先に組み終えると、読み手が箱2を押して開いた時に`Router.route`を1回も呼ばずに描ける | `pnpm exec vitest run packages/dragon/test/pipe-ahead.test.ts`の検査`script-entry-box-click-draws-without-route`が通る | #3753 |
| jsDelivrの入口は、最初の図を描くまでに箱を開いた形を組まない。最初の図を描いた時点で道を探した回数は、畳んだ形を組む分だけである | `pnpm exec vitest run packages/dragon/test/pipe-ahead.test.ts`の検査`script-entry-draws-first-figure-before-ahead`が通る | #3753 |
| 見本の配管の原本58個の書いたままの形と、箱を1つだけ開いた形を合わせた66形の全てで、先に組んだ後に描いた管の道と札の場所とSVGが、組まずに描いた物と同じで、違いが0件である。箱を1つだけ開いた8形は、箱を押して描いた時に道を探した回数が0回である | `pnpm exec vitest run packages/dragon/test/pipe-stored-layout.test.ts`の検査`ahead-layout-matches-composed`が通る | #3753 |
| 畳んだ箱を2つ以上持つ図では、2つ以上の箱を開いた組を先に組まない。1つ目の箱を押した後に2つ目の箱を押した時は、その場で組む | `pnpm exec vitest run packages/dragon/test/pipe-ahead.test.ts`の検査`ahead-skips-multi-open-forms`が通る | #3753 |
| 同じ頁に記法の違う配管の図を2つ置くと、それぞれの箱を押した時に、その図の記法から組んだ並べ方で描き、もう片方の図の並べ方では描かない | `pnpm exec vitest run packages/dragon/test/pipe-ahead.test.ts`の検査`ahead-keeps-each-notation-layout`が通る | #3753 |
| `dragon embed`が埋めた頁の入口 (`script-offline.ts`) は、塊を描いた後の空いた時間に箱を開いた形を組まない | `pnpm exec vitest run packages/dragon/test/pipe-ahead.test.ts`の検査`embed-page-does-not-compose-ahead`が通る | #3753 |
| 収めた並べ方で描いた管の道と札の場所が、`layout`の行を替えた528形の全てで、組んで描いた物と同じである | `pnpm exec vitest run packages/dragon/test/pipe-stored-layout.test.ts`の検査`stored-layout-matches-composed`が通る | #3753 |
| `dragon embed`が埋めた頁で、配管の図の塊を道を探さずに描ける | `pnpm exec vitest run packages/dragon/test/pipe-stored-layout-page.test.ts`の検査`embedded-page-draws-pipe-without-route`が通る | #3753 |
| 時系列図だけの頁で、1行の入口が最初に読むfileは構成図の並べ方 (`src/kinds/architecture/layout.ts`) を持たない | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-leaves-architecture-layout-out`が通る | #3782 |
| 構成図の塊を置いた頁では、1行の入口が構成図の並べ方を持つ塊を後から読み、構成図を描ける | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-draws-architecture-after-loading-layout`が通る | #3782 |
| 1行の入口が最初に読むfileは、`api.ts`だけが読むエディタのURLの部品 (`src/editor-url.ts`) を持たない | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-leaves-api-only-parts-out`が通る | #3782 |
| 時系列図だけの頁で、1行の入口が最初に読むscriptのgzip後の合計は上限の170,000 byteに収まる | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-within-budget`が通る | #3782 |
| 時系列図と構成図の塊を置いた頁で、2つの塊が両方とも図に置き換わる | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-replaces-every-block`が通る | #3782 |
| 時系列図だけの頁は後から読む種類の塊を読まず、枝分かれの図の頁はその種類の塊を読む | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-loads-only-used-kinds`が通る | #3782 |
| 属性`data-header`を持つ時系列図の塊は帯つきの図で、持たない構成図の塊は帯の無い図で描く | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-adds-bar-with-data-header`が通る | #3782 |
| buildした1行の入口で、ブロックの定義を持つ最初に読むfileは1つだけで、中身の帯を描く処理と色を読む処理は本体に入る | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-block-definitions-share-one-file`と`script-entry-shared-parts-stay-in-main`が通る | #3782 |
| npmの軽い入口は、時系列図と構成図を`loadFor`を待たずに描ける | `pnpm exec vitest run packages/dragon/test/light-entry.test.ts`の検査`light-draws-sequence-and-architecture-without-load`が通る | #3782 |
| 1行の入口のsrcをjsdomの検査が読んだ時、検査のviteは`src/frame/capture-load.mjs`が読む`./capture.js`を解き、配管の図を先に組む検査の5件が検査のfileを読む所で落ちずに回って全て通る | `pnpm exec vitest run packages/dragon/test/pipe-ahead.test.ts`の検査`script-entry-box-click-draws-without-route`と`script-entry-draws-first-figure-before-ahead`と`ahead-skips-multi-open-forms`と`ahead-keeps-each-notation-layout`と`embed-page-does-not-compose-ahead`が通る | #3798 |
| buildした`dist/frame.js`と`dist/embed.js`と`dist/cdn/dragon-main.js`は、書き出す部品を`import("./capture.js")`の字の形で読む | `pnpm exec vitest run packages/dragon/test/package-entries.test.ts`の検査`entries-load-capture-beside`が通る | #3798 |
| buildは`src/frame/capture.js`を配る入口に束ねられない。`dist/frame.js`と`dist/frame.cjs`と`dist/embed.js`と`dist/embed.cjs`と`dist/offline.global.js`と、`dist/cdn/`の`capture.js`以外のfileは、書き出す部品のPNGを作る処理を持たない。埋める`dist/offline.global.js`はGIFとMP4を詰める処理だけを束ねる (#3792) | `pnpm exec vitest run packages/dragon/test/package-entries.test.ts`の検査`entries-skip-capture-body`が通る | #3798 |
| npmの帯 (`mountFramedDiagram`) でエクスポートのHTMLを押すと、今と同じく隣の書き出す部品を読み、再生のscriptを埋めたHTMLを保存できる | `pnpm exec vitest run packages/dragon/test/embed-bar.test.ts`の検査`frame-export-html-loads-capture`が通る | #3798 |
| scriptの1行の入口が最初に読むscriptのgzip後の合計は、上限の170,000 byteを超えない | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-within-budget`が通る | #3798 |
| buildすると、`dist/standalone/`に`dragon.js`と`dragon.css`と`dragon-icons.js`と`fonts/`が出て、`dragon.css`が読む字のfileは全て`fonts/`の中に隣からの道で在る | 記録した命令の検査`standalone-folder-holds-four-parts`が通る | #4099 |
| `dist/standalone/`を写したfolderの隣のHTMLが`<script src="standalone/dragon.js"></script>`だけを読む時、`file://`で外への読み込みを全て断って開くと、`<dg-sequence>`の図と`<pre class="dragon">`の図の両方が描かれ、外へ1件も読みに行かない | 記録した命令の検査`standalone-draws-both-forms-from-file`が通る | #4099 |
| 置くだけで描くscriptは`type="module"`を付けない`<script src>`で読めて、読んだ後に描く | 記録した命令の検査`standalone-loads-as-classic-script`が通る | #4099 |
| 同じ頁が`dragon.css`も読む時、図の字はNoto Sans JPとJetBrains Monoの字のfileを`fonts/`から読んで描かれる | 記録した命令の検査`standalone-css-loads-bundled-fonts`が通る | #4099 |
| 同じ頁が`dragon.css`を読まない時も、図は端末の字で描かれ、外へ読みに行かない | 記録した命令の検査`standalone-draws-without-css`が通る | #4099 |
| 頁が`dragon-icons.js`も読む時、`tabler:`の名前で書いた絵柄が図に描かれる | 記録した命令の検査`standalone-icons-file-draws-named-icons`が通る | #4099 |
| `dragon.js`は絵柄の表を持たず、`dragon-icons.js`を読まない頁で絵柄の表の分 (約1.1MB) を読まない | 記録した命令の検査`standalone-script-leaves-icon-table-out`が通る | #4099 |
| HTTPで開いた頁で、`data-header`の帯のエクスポートからHTMLを書き出すと、読み込んだ`dragon.js`の中身を埋めた、外のscriptを読まない1つのHTMLが書き出され、その頁を外を断って開くと図が描かれる | 記録した命令の検査`standalone-exports-html-over-http`が通る | #4099 |
| `file://`で開いた頁では、帯のエクスポートのHTMLの釦を押せず、押せない訳を日英で出し、ほかの6つの形式は押せる | 記録した命令の検査`standalone-html-export-disabled-on-file`が通る | #4099 |
| `node scripts/standalone-zip.mjs <版> <出す先>`が、`dist/standalone/`の中身を`standalone/`のfolderに収めた`dragon-standalone-<版>.zip`を書き出す | 記録した命令の検査`standalone-zip-holds-the-folder`が通る | #4099 |
| 版を出す手順 (`docs/maintaining.md`) のGitHub Releaseを作る命令が、`dragon-standalone-<版>.zip`を作って版のReleaseに付ける | 記録した命令の検査`release-steps-attach-standalone-zip`が通る | #4099 |
| READMEの2つ (英語と日本語の`packages/dragon/README.md`、`packages/dragon/README.ja.md`) と使い方の頁が、CDNの1行と並べて、folderを隣に置いて`<script src>`で読む書き方を例で示す | 記録した命令の検査`standalone-docs-show-placing`が通る | #4099 |
| `dragon embed`は今どおり外を読まない頁を書き出す | 記録した命令の検査`embed-writes-offline-file`が通る | #4099 |
| `dragon embed`の頁の帯のエクスポートは今どおり7つの形式を持つ | 記録した命令の検査`offline-export-menu-lists-seven-formats`が通る | #4099 |
| `dragon embed`の頁の帯の釦は今どおり外を読まずに動く | 記録した命令の検査`offline-header-buttons-work-without-network`が通る | #4099 |
| 書き出す部品の中身を持つfileは、今どおり決まったfileだけ | 記録した命令の検査`entries-skip-capture-body`が通る | #4099 |
| 手引きとREADMEの英語の文は30語を超えない | 記録した命令の検査`guide-english-short-lines`が通る | #4099 |
| READMEの版の札は今どおりpackageの版と同じ | 記録した命令の検査`readme-public-badges`が通る | #4099 |
| 配管の図を描く所 (`src/render/pipe.ts`) を変えた時に選ばれる検査は183件以下。使い方の頁を名前で読む`interactive-accept-gather.test.ts` (#4052) と、全ての種類を読む`try-page-css.test.ts` (#4096) と`standalone.test.ts`の3件に加え、#4133で見本帳の検査3つの分も上限を上げ、#4154で、全ての種類を遅れて読む口を持つ入口を読む`player-dispose.test.ts`、`try-validate.test.ts`、`checkout.test.ts`、`export-gif-rates.test.ts`、`pipe-scroller-focusable-browser.test.ts`、`pipe-scroller-focusable.test.ts`、`palette-contrast-browser.test.ts`の7つの検査の分だけ上げた。#4160で、#4141の`narrow-text-browser.test.ts` (組み立てた`dist`の1行の入口を読む) の分を3つの上限で、`fixed-view-size.test.ts` (配管の図と時系列図を登録する) の分を配管の図と順の図の上限で上げた。#4178で、物の集まりの図と部品の対応の図の検査`stock-diagram.test.ts` (既定の入口と軽い入口と1fileの再生のscriptを組み立てた`dist`から読む) の分を3つの上限で上げた | 記録した命令の検査`related-pipe-draw-picks-at-most-183`が通る | #4099 |
| ベン図を描く所 (`src/render/venn.ts`) を変えた時に選ばれる検査は163件以下。同じ3件に加え、#4133で見本帳の検査3つと`player.test.ts`の分も上限を上げ、#4154で、全ての種類を遅れて読む口を持つ入口を読む`player-dispose.test.ts`、`try-validate.test.ts`、`checkout.test.ts`、`export-gif-rates.test.ts`、`pipe-scroller-focusable-browser.test.ts`、`palette-contrast-browser.test.ts`の6つの検査の分だけ上げた。#4160で、#4141の`narrow-text-browser.test.ts` (組み立てた`dist`の1行の入口を読む) の分を3つの上限で、`fixed-view-size.test.ts` (配管の図と時系列図を登録する) の分を配管の図と順の図の上限で上げた。#4178で、物の集まりの図と部品の対応の図の検査`stock-diagram.test.ts` (既定の入口と軽い入口と1fileの再生のscriptを組み立てた`dist`から読む) の分を3つの上限で上げた | 記録した命令の検査`related-venn-draw-picks-at-most-163`が通る | #4099 |
| 順の図の並べ方 (`src/kinds/sequence/layout.ts`) を変えた時に選ばれる検査は216件以下。同じ3件に加え、#4133で見本帳の検査3つの分も上限を上げ、#4154で、全ての種類を遅れて読む口を持つ入口を読む`player-dispose.test.ts`、`try-validate.test.ts`、`checkout.test.ts`、`export-gif-rates.test.ts`、`pipe-scroller-focusable-browser.test.ts`、`pipe-scroller-focusable.test.ts`、`palette-contrast-browser.test.ts`の7つの検査の分だけ上げた。#4160で、#4141の`narrow-text-browser.test.ts` (組み立てた`dist`の1行の入口を読む) の分を3つの上限で、`fixed-view-size.test.ts` (配管の図と時系列図を登録する) の分を配管の図と順の図の上限で上げた。#4178で、物の集まりの図と部品の対応の図の検査`stock-diagram.test.ts` (既定の入口と軽い入口と1fileの再生のscriptを組み立てた`dist`から読む) の分を3つの上限で上げた | 記録した命令の検査`related-sequence-layout-picks-at-most-216`が通る | #4099 |
| 検査が既定の入口を読むのは、今どおり全ての種類を読む入口を通す時だけ | 記録した命令の検査`tests-read-default-entry-only-through-all-kinds`が通る | #4099 |
| `script`の1行の入口が、後から読む種類を持たない頁で最初に読む量 (gzipした後の合計) は、上限の170000バイト以下 | 記録した命令の検査`script-entry-within-budget`が通る | #4105 |
| 置くだけで描くfolderの頁が`dragon-icons.js`も読む時、今どおり`tabler:`の名前で書いた絵柄が図に描かれる | 記録した命令の検査`standalone-icons-file-draws-named-icons`が通る | #4105 |
| `dragon.js`は今どおり絵柄の表を持たず、`dragon-icons.js`を読まない頁で絵柄の表の分を読まない | 記録した命令の検査`standalone-script-leaves-icon-table-out`が通る | #4105 |
| `file://`で開いた頁では、今どおり帯のエクスポートのHTMLの釦を押せず、押せない訳を日英で出し、ほかの6つの形式は押せる | 記録した命令の検査`standalone-html-export-disabled-on-file`が通る | #4105 |
| HTTPで開いた頁では、今どおり帯のエクスポートから`dragon.js`の中身を埋めたHTMLが書き出され、外を断って開くと図が描かれる | 記録した命令の検査`standalone-exports-html-over-http`が通る | #4105 |
| 置くだけで描くfolderは、今どおり`file://`で外を断って開いた頁に`<dg-sequence>`の図と`<pre class="dragon">`の図を描き、`type="module"`の無い`<script src>`で読め、`dragon.css`が無くても描く | 記録した命令の検査`standalone-draws-both-forms-from-file`と`standalone-loads-as-classic-script`と`standalone-draws-without-css`が通る | #4105 |
| 軽い入口は、今どおり`tabler:`の絵柄を書いた図でだけ絵柄の表を読み、表を読む前の図は断る | 記録した命令の検査`light-loads-tabler-for-tabler-diagram`と`light-refuses-tabler-before-load`が通る | #4105 |
| 箱に書いた`tabler:`の絵柄は、今どおり箱の中に描かれる | 記録した命令の検査`tabler-icon-draws-in-box`が通る | #4105 |
| CDNの1行の頁の帯のエクスポートは、今どおり7つの形式を組に分けて並べ、HTMLの書き出しは書き出す処理を後から読む | 記録した命令の検査`export-menu-groups-seven-formats`と`frame-export-html-loads-capture`が通る | #4105 |
