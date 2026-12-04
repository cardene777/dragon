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
| 見本帳の札の帯のコピーは、今どおり見本の記法を写す | `apps/playground-spa/src/lib/catalog-bar.test.tsx`の検査`catalog-bar-copies-notation`が通る | #4100 #4124 |
| 全ての見本の記法は、今どおりHTMLの形へ移して読み戻すと同じ図になる | 記録した命令の検査`html-form-round-trips-every-example`が通る | #4100 |
| 使い方の頁の組み込みの節は、今どおりREADMEの組み込みの節と同じコードを出す | 記録した命令の検査`docs-page-has-embed-section`が通る | #4100 |
| 技の参照の組み込みの節は、今どおり在る | 記録した命令の検査`plugin-docs-has-embed-section`が通る | #4100 |
| 技の参照のリンクは、今どおり全て開ける | 記録した命令の検査`skill-links-resolve`が通る | #4100 |
| 技の参照の記法の囲みは、今どおり全て読める | 記録した命令の検査`skill-fences-parse`が通る | #4100 |
| 技の参照は、今どおり英語で書かれる | 記録した命令の検査`skill-written-in-english`が通る | #4100 |
| 配管の図を描く所を変えた時に選ばれる検査は165件以下 (#4154で、全ての種類を遅れて読む口を持つ入口を読む`player-dispose.test.ts`、`try-validate.test.ts`、`checkout.test.ts`、`export-gif-rates.test.ts`、`pipe-scroller-focusable-browser.test.ts`、`pipe-scroller-focusable.test.ts`、`palette-contrast-browser.test.ts`の7つの検査の分だけ上げた)。#4160で、#4141の`narrow-text-browser.test.ts` (組み立てた`dist`の1行の入口を読む) の分を3つの上限で、`fixed-view-size.test.ts` (配管の図と時系列図を登録する) の分を配管の図と順の図の上限で上げた。#4178で、物の集まりの図と部品の対応の図の検査`stock-diagram.test.ts` (既定の入口と軽い入口と1fileの再生のscriptを組み立てた`dist`から読む) の分を3つの上限で上げた | 記録した命令の検査`related-pipe-draw-picks-at-most-165`が通る | #4100 |
| ベン図を描く所を変えた時に選ばれる検査は146件以下 (#4154で、全ての種類を遅れて読む口を持つ入口を読む`player-dispose.test.ts`、`try-validate.test.ts`、`checkout.test.ts`、`export-gif-rates.test.ts`、`pipe-scroller-focusable-browser.test.ts`、`palette-contrast-browser.test.ts`の6つの検査の分だけ上げた)。#4160で、#4141の`narrow-text-browser.test.ts` (組み立てた`dist`の1行の入口を読む) の分を3つの上限で、`fixed-view-size.test.ts` (配管の図と時系列図を登録する) の分を配管の図と順の図の上限で上げた。#4178で、物の集まりの図と部品の対応の図の検査`stock-diagram.test.ts` (既定の入口と軽い入口と1fileの再生のscriptを組み立てた`dist`から読む) の分を3つの上限で上げた | 記録した命令の検査`related-venn-draw-picks-at-most-146`が通る | #4100 |
| 順の図の並べ方を変えた時に選ばれる検査は195件以下 (#4154で、全ての種類を遅れて読む口を持つ入口を読む`player-dispose.test.ts`、`try-validate.test.ts`、`checkout.test.ts`、`export-gif-rates.test.ts`、`pipe-scroller-focusable-browser.test.ts`、`pipe-scroller-focusable.test.ts`、`palette-contrast-browser.test.ts`の7つの検査の分だけ上げた)。#4160で、#4141の`narrow-text-browser.test.ts` (組み立てた`dist`の1行の入口を読む) の分を3つの上限で、`fixed-view-size.test.ts` (配管の図と時系列図を登録する) の分を配管の図と順の図の上限で上げた。#4178で、物の集まりの図と部品の対応の図の検査`stock-diagram.test.ts` (既定の入口と軽い入口と1fileの再生のscriptを組み立てた`dist`から読む) の分を3つの上限で上げた | 記録した命令の検査`related-sequence-layout-picks-at-most-195`が通る | #4100 |
| 検査が既定の入口を読むのは、今どおり全ての種類を読む入口を通す時だけ | 記録した命令の検査`tests-read-default-entry-only-through-all-kinds`が通る | #4100 |
| 軽い入口`@cardenelabs/dragon/light`が`diagramToHtml`と`htmlToDiagram`を出し、使う種類を読んだ後は既定の入口と同じHTMLの形を書き、同じ原本へ読み戻す | 記録した命令の検査`light-entry-converts-html-form`が通る | #4109 |
| 見本帳の頁は既定の入口`@cardenelabs/dragon`から部品を読まない | 記録した命令の検査`page-draws-with-package-parts`が通る | #4109 |
| buildした見本帳の頁の写しは、経路の表とカタログの分類と部品の表から導いた一覧と同じで、`script/demo.html`と同じく`standalone/demo.html`を数えない | 記録した命令の検査`page-routes-have-html-copies`が通る | #4109 |
| 後から読む頁の字 (組み込みの見本の頁の今の文を含む) は、最初に読むscriptに無く、後から読む塊に在る | 記録した命令の検査`first-load-carries-no-later-page-text`が通る | #4109 |
| 見本帳の最初に読むscriptは、今どおり使い方の頁とカタログの頁を持たない | 記録した命令の検査`first-load-carries-no-docs-page`と`first-load-carries-no-catalog-pages`が通る | #4109 |
| 見本帳の図の頁のコードの欄は、今どおり「HTML」でその見本のHTMLの形を出して写せ、「HTMLの頁で開く」で`standalone/dragon.js`が描く頁を開く | 記録した命令の検査`catalog-bar-code-shows-html-form`と`catalog-bar-copies-html-form`と`catalog-opens-html-page-with-standalone`が通る | #4109 |
| 使い方の頁のHTMLの節の例と、組み込みの見本の頁の`standalone`の札は、今どおり図を描く | 記録した命令の検査`docs-html-example-draws`と`embed-sample-standalone-card-shows-page`が通る | #4109 |
| `script`の1行の入口が最初に読む量は、今どおり上限の90000バイト以下 | 記録した命令の検査`script-entry-within-budget`が通る | #4109 |
| 見本帳が最初に読むscriptとCSSは、gzipで上限の187KB以下で、HTMLの形の変換は図の頁と使い方の頁と一緒に後から読む | 記録した命令の検査`page-bundle-within-budget`が通る | #4109 |
| `diagramToHtml`に頁ごとに包む指定を渡すと、`<!doctype html>`で始まって`</html>`で終わる字を返し、`<body>`の中に指定を渡さない時と同じ図の要素を持つ | `packages/dragon/test/html-form.test.ts`の検査`html-form-page-wraps-figure`が通る | #4124 |
| 頁ごとのHTMLの`<head>`は`<html lang>`に変換の言葉を持ち、`<title>`に図の題を持つ | `packages/dragon/test/html-form.test.ts`の検査`html-form-page-head-holds-title-and-lang`が通る | #4124 |
| 頁ごとのHTMLの図を描くscriptの1行は、`cdnScript()`と同じ`https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@<版の範囲>/dist/cdn/dragon.js`を読む | `packages/dragon/test/html-form.test.ts`の検査`html-form-page-script-matches-cdn`が通る | #4124 |
| 頁ごとのHTMLの`<head>`は字の符号、幅の決まり (`viewport`)、題、scriptの1行だけを持ち、`<style>`を持たない | `packages/dragon/test/html-form.test.ts`の検査`html-form-page-has-no-style`が通る | #4124 |
| 見本帳の全ての見本を頁ごとのHTMLに書いて`htmlToDiagram`で読むと、原本のJSONが元と同じになる | `packages/dragon/test/html-form.test.ts`の検査`html-form-page-round-trips-every-example`が通る | #4124 |
| 頁ごとのHTMLをブラウザで開くと、scriptの1行が読む`dragon.js`が図を描き、描いた図の段の数が原本の段の数と同じ | `packages/dragon/test/html-form-browser.test.ts`の検査`html-form-page-draws-in-browser`が通る | #4124 |
| `diagramToHtml`に頁ごとに包む指定を渡さない時は、今どおり図の要素 (`<dg-`) だけを返す | `packages/dragon/test/html-form.test.ts`の検査`html-form-round-trips-every-example`が通る | #4124 |
| 軽い入口 (`@cardenelabs/dragon/light`) は今どおりHTMLの形の変換を出す | `packages/dragon/test/light-entry.test.ts`の検査`light-entry-converts-html-form`が通る | #4124 |
| 入口が出す型は今どおり全て入口から読める | `packages/dragon/test/package-entries.test.ts`の検査`entry-types-all-exported`が通る | #4124 |
| 編集画面のHTMLの札を開くと、書く欄の字が`<!doctype html>`で始まって`</html>`で終わり、`<title>`に今の図の題を持つ | `apps/playground-spa/src/lib/editor-html-tab.test.tsx`の検査`editor-html-tab-shows-html-page`が通る | #4124 |
| 編集画面のHTMLの札で`<dg-...>`の中の名札を書き換えると、図がその名札で描き直される | `apps/playground-spa/src/lib/editor-html-tab.test.tsx`の検査`editor-html-tab-page-edit-redraws`が通る | #4124 |
| 編集画面のHTMLの札で`<title>`だけを書き換えても、図の題と図は変わらない | `apps/playground-spa/src/lib/editor-html-tab.test.tsx`の検査`editor-html-tab-page-title-keeps-figure`が通る | #4124 |
| 編集画面のHTMLの札で`<title>`を書き換えて記法の札へ移り、もう1度HTMLの札を開くと、`<title>`は今の図の題に戻る | `apps/playground-spa/src/lib/editor-html-tab.test.tsx`の検査`editor-html-tab-page-rebuilt-on-open`が通る | #4124 |
| 編集画面のHTMLの札から記法の札へ戻ると、今どおりHTMLの札を開く前と同じ記法になる | `apps/playground-spa/src/lib/editor-html-tab.test.tsx`の検査`editor-html-tab-returns-same-notation`が通る | #4124 |
| 編集画面のHTMLの札の誤りは、今どおり書く欄の字の行に印が付く | `apps/playground-spa/src/lib/editor-html-tab.test.tsx`の検査`editor-html-tab-errors-by-line`が通る | #4124 |
| 見本帳の図の頁のコードの欄の「HTML」を押すと、その見本の頁ごとのHTML (`<!doctype html>`から`</html>`まで) が出る | `apps/playground-spa/src/lib/catalog-bar.test.tsx`の検査`catalog-bar-code-shows-html-page`が通る | #4124 |
| 見本帳の図の頁のコードの欄で「HTML」を出している時のコピーは、出している頁ごとのHTMLを写す | `apps/playground-spa/src/lib/catalog-bar.test.tsx`の検査`catalog-bar-copies-html-page`が通る | #4124 |
| 見本帳が最初に読むscriptとCSSは、今どおりgzipで上限以下で、HTMLの形の変換を後から読む | `apps/playground-spa/src/lib/playground.test.ts`の検査`page-bundle-within-budget`が通る | #4124 |
