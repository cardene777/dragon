# html-form

| Criterion | How to check | Origin |
|---|---|---|
| 記法の図を`dragon convert`でHTMLの形へ変換でき、図は`<dg-<種類>>`で包まれ、記法の各行が`<dg-<語>>`の要素になる。同じ変換をAPIの関数でもできる | `pnpm exec vitest run packages/dragon/test/html-form.test.ts` check `html-form-from-notation` passes | #3908 |
| 見本帳の全ての見本の記法を、HTMLの形へ変換して記法へ戻すと、原本のJSONが元と同じになる | `pnpm exec vitest run packages/dragon/test/html-form.test.ts` check `html-form-round-trips-every-example` passes | #3908 |
| 原本のJSONの欄に無い名前の要素と属性を持つHTMLの形は、その行と要素の名前を名指して変換を断る | `pnpm exec vitest run packages/dragon/test/html-form.test.ts` check `html-form-refuses-unknown-element` passes | #3908 |
| Markdownの頁 (説明の頁を含む) とHTMLの頁 (`<dragon-page>`) を相互に変換でき、頭の行、見出し、引用、`<details>`、用語のリンク、図が対応する要素へ移る | `pnpm exec vitest run packages/dragon/test/html-form.test.ts` check `html-page-converts-with-markdown` passes | #3908 |
| 頁に1行のscriptを置くと、HTMLの形の図がその場で描かれ、記法で書いた図と同じく再生の帯を持って段ごとに動く | `pnpm exec vitest run packages/dragon/test/html-form-browser.test.ts` check `html-form-draws-in-page` passes | #3908 |
| `dragon check`と`dragon check --layout`はHTMLのfileを読み、誤りをHTMLの行と要素の名前で知らせる | `pnpm exec vitest run packages/dragon/test/html-form.test.ts` check `html-form-check-names-line` passes | #3908 |
| dragonのskillの参照は、図と頁をHTMLの形で書く書き方を持つ | `pnpm exec vitest run packages/dragon/test/notation-skill.test.ts` check `skill-describes-html-form` passes | #3908 |
| 頁の`<pre class="dragon">`の塊は、今と同じく図に置き換わる | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts` check `script-entry-replaces-block-with-figure` passes | #3908 |
| `entry`、`sidebar`、`tabs`の組み立ての見本のmdは、今と同じく書き出せる | `pnpm exec vitest run packages/dragon/test/page-export.test.ts` check `page-examples-export` passes | #3908 |
| 見本帳の図の頁のコードの欄が「記法」「JSON」「HTML」の3つの切り替えを持ち、「HTML」を押すと、その見本の原本から`diagramToHtml`で作ったHTMLの形の字が出る | 記録した命令の検査`catalog-bar-code-shows-html-form`が通る | #4100 |
| コードの欄で「HTML」を出した時、写すボタンがそのHTMLの形の字を写す | 記録した命令の検査`catalog-bar-copies-html-form`が通る | #4100 |
| buildした見本帳が`standalone/`に`dragon.js`、`dragon.css`、`dragon-icons.js`、`fonts/`を持ち、`packages/dragon/dist/standalone/`と同じ中身を持つ | 記録した命令の検査`site-copies-standalone-folder`が通る | #4100 |
| 見本帳の図の頁の「HTMLの頁で開く」を押すと、その図をHTMLの形で書いて見本帳の`standalone/dragon.js`を読む頁が新しいタブで開き、見本帳の外へ読みに行かずに図が描かれる | 記録した命令の検査`catalog-opens-html-page-with-standalone`が通る | #4100 |
| 組み込みの見本の頁 (`/embedding`) が、scriptの1行、npmの関数、Web Component、iframeに加えて「置くだけで描くfolder」の5つの置き方の札を持ち、5つとも同じ記法の図を帯つきで置く | 記録した命令の検査`embed-sample-page-shows-five-ways`が通る | #4100 |
| 置くだけで描くfolderの札は、見本帳の`standalone/dragon.js`を読み図をHTMLの形で書いた見本の頁をiframeで開いて描き、札のコードがその頁の書き方 (`<script src="standalone/dragon.js"></script>`と`<dg-`で始まる要素) を持つ | 記録した命令の検査`embed-sample-standalone-card-shows-page`が通る | #4100 |
| 使い方の頁で、「JSON」の節のすぐ後に「HTML」の節が在り、日本語と英語の両方の段落がHTMLの形と置くだけで描くfolderを説明し、節の出口が組み込みの見本の頁を指す | 記録した命令の検査`docs-html-section-follows-json`が通る | #4100 |
| 使い方の頁の「HTML」の節の例はHTMLの形で書かれ、読むと「JSON」の節の例と同じ図になり、その場で描かれる | 記録した命令の検査`docs-html-example-draws`が通る | #4100 |
| 技の参照`references/embed.md`のHTMLの節が、`<script src="standalone/dragon.js"></script>`と`<dg-`で始まる要素で書いた頁の見本を持ち、その頁の図はHTMLの形として読める | 記録した命令の検査`skill-embed-shows-standalone-page`が通る | #4100 |
| 技の参照`references/cheatsheet.md`が、同じ1つの図を記法、JSON、HTMLの3つの書き方で並べ、3つを読むと同じ図になる | 記録した命令の検査`skill-cheatsheet-shows-three-forms`が通る | #4100 |
| 見本帳の図の頁のコードのボタンは、今どおり押すと記法を既定で出し、もう1度押すと図に戻る | 記録した命令の検査`catalog-bar-code-toggles-source`が通る | #4100 |
| 見本帳の札の帯のコピーは、今どおり見本の記法を写す | 記録した命令の検査`catalog-bar-copies-notation`が通る | #4100 |
| 全ての見本の記法は、今どおりHTMLの形へ移して読み戻すと同じ図になる | 記録した命令の検査`html-form-round-trips-every-example`が通る | #4100 |
| 使い方の頁の組み込みの節は、今どおりREADMEの組み込みの節と同じコードを出す | 記録した命令の検査`docs-page-has-embed-section`が通る | #4100 |
| 技の参照の組み込みの節は、今どおり在る | 記録した命令の検査`plugin-docs-has-embed-section`が通る | #4100 |
| 技の参照のリンクは、今どおり全て開ける | 記録した命令の検査`skill-links-resolve`が通る | #4100 |
| 技の参照の記法の囲みは、今どおり全て読める | 記録した命令の検査`skill-fences-parse`が通る | #4100 |
| 技の参照は、今どおり英語で書かれる | 記録した命令の検査`skill-written-in-english`が通る | #4100 |
| 配管の図を描く所を変えた時に選ばれる検査は、今どおり152件以下 | 記録した命令の検査`related-pipe-draw-picks-at-most-152`が通る | #4100 |
| ベン図を描く所を変えた時に選ばれる検査は、今どおり134件以下 | 記録した命令の検査`related-venn-draw-picks-at-most-134`が通る | #4100 |
| 順の図の並べ方を変えた時に選ばれる検査は、今どおり182件以下 | 記録した命令の検査`related-sequence-layout-picks-at-most-182`が通る | #4100 |
| 検査が既定の入口を読むのは、今どおり全ての種類を読む入口を通す時だけ | 記録した命令の検査`tests-read-default-entry-only-through-all-kinds`が通る | #4100 |
