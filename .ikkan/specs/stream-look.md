# stream-look

| 条件 | 確かめ方 | 出元 |
|---|---|---|
| 原本のJSONの形の検査が、量の図の`shape: stream`を受け付ける | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`schema-accepts-stream-look`が通る | #3636 |
| `chart <題> [shape: stream]`の記法を読んで書き戻すと、同じ記法に戻る | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-roundtrip-keeps-notation`が通る | #3636 |
| 流れの帯の見た目の量の図で、前の項目より大きい値を書いた時と、どの段にも値を書かない項目が在る時は、読む時に`shape: stream`を名指す日本語と英語の誤りの文を返し、図を作るのを拒む | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-rejects-a-rising-value`が通る | #3636 |
| 流れの帯の見た目の量の図に`set none: <数>`か`[unit: <数>]`を書いた時は、読む時に日本語と英語の誤りの文を返し、図を作るのを拒む | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-rejects-misused-words`が通る | #3636 |
| 項目を宣言した順に左から右へ柱で並べ、柱の高さを最初の項目の値に比べて決める | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-columns-follow-the-values`が通る | #3636 |
| 段の中で項目に`set`を書くと、その段でその項目の柱が現れ、前の柱から残った数の太さの帯が流れ込み、前の柱から去った数の太さの帯が下へ曲がって落ち、帯の下に去った数 (`<数>が去った`、`<数> left`) と前の項目に対する割合を出す | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-bands-show-who-stayed-and-left`が通る | #3636 |
| 最後の段で、最初の項目のうち最後の項目まで残った割合を、漏斗の見た目と同じ言葉 (`最後まで残った`、`Made it to the end`) で出す | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-shows-the-overall-rate`が通る | #3636 |
| 去った帯を落ちる丸は、どの段でも帯の太さより幅が狭い | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-drops-fit-in-the-band`が通る | #3636 |
| 柱の間に名前が収まらない時は名前を2行に折り、去った数を数と`が去った`の2行に分け、収まる時は1行のまま置く。どちらの時も字の大きさを変えない | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-wraps-names-and-left-counts`が通る | #3636 |
| 枠の幅に390を渡して描いた時、柱と字を縮めずに寄って追う窓で描き、各段で前の柱と今の柱を窓に入れ、窓の外の全体図に今見ている所の枠を出す | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-follows-columns-at-phone-width`が通る | #3636 |
| 流れの帯の見た目の見本 (`app-stream`) が日本語と英語の記法を持ち、英語版の形が日本語版と同じで、枠の幅を渡さない時と390を渡した時に`dragon check --layout`の崩れが0件 | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-example-in-both-langs-has-no-breaks`が通る | #3636 |
| 編集画面の棚に流れの帯の見た目の書き始めの雛形が在り、雛形の記法を誤り無く読める | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-shelf-template-reads`が通る | #3636 |
| 軽い入口 (`@cardenelabs/dragon/light`) で`loadFor`を待った後、流れの帯の見た目の図を読んで描ける | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-light-entry-draws-after-load-for`が通る | #3636 |
| 使い方の頁と`packages/dragon/README.md`と`packages/dragon/examples/quick-start.md`と`packages/dragon/examples/quick-start.en.md`と、AIのskillの量の図の手引きに、流れの帯の見た目の書き方が在る | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-docs-describe-the-look`が通る | #3636 |
| ほかの種類の図で`stream`と書いた名札を、今どおり名札として読む | `pnpm exec vitest run packages/dragon/test/stream-look.test.ts`の検査`stream-stays-a-plain-label-in-other-kinds`が通る | #3636 |
| 漏斗の見た目の量の図の記法を読んで書き戻すと、今と同じ記法に戻る | `pnpm exec vitest run packages/dragon/test/chart-funnel.test.ts`の検査`chart-funnel-roundtrip-keeps-notation`が通る | #3636 |
| 今の量の図の記法 (`[shape: donut]`と`[shape: bar]`) を読んで書き戻すと、今と同じ記法に戻る | `pnpm exec vitest run packages/dragon/test/chart-diagram.test.ts`の検査`chart-roundtrip-keeps-json-identical`が通る | #3636 |
| 漏斗の見本を含む今ある見本の描いた結果の指紋は変わらず、足した見本の行だけが増える | `pnpm exec vitest run packages/dragon/test/examples-svg.test.ts`の検査`examples-svg-unchanged`が通る | #3636 |
| 描き方のfileは色と字の大きさを値の表から読む | `pnpm exec vitest run packages/dragon/test/look.test.ts`の検査`renderers-read-values-from-one-table`が通る | #3636 |
| カタログのどの種類も見本を4枚以上載せ、種類の数は変わらない | `pnpm exec vitest run apps/playground-spa/src/lib/kind-examples.test.ts`の検査`every-kind-has-four-examples`が通る | #3636 |
| 見本帳が最初に読むscriptとCSSはgzipで184KB以下のまま | `pnpm exec vitest run apps/playground-spa/src/lib/playground.test.ts`の検査`page-bundle-within-budget`が通る | #3636 |
