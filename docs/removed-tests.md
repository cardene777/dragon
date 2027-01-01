# 外した検査と、速くした検査 (#3381)

検査を 1 件 10 秒、1 回の実行 5 分に収めるために、要らない検査を外し、重い検査は同じ守りのまま軽くした。
外した検査は、下の表に理由と、同じ守りを担う残りの検査の名前を残す。
`packages/dragon/test/test-policy.test.ts` の `removed-tests-are-gone-and-covered` が、外した検査が検査の file に無いことと、守りを担う検査が在ることを確かめる。

## 頁を開く検査を全て外した (#3585)

見本帳の頁を本物の `Chromium` で開く検査を全て外した。
本人が2026-11-09に、意味が無いので要らないと決めた。
見た目は本人の目で見て決めるので、機械が頁を開いて確かめる価値が低いためである。
この検査は検査時間の合計の約7割を占め、機械が混むと1件10秒の上限で公開前の一式を止めていた。

同じ守りを担う検査は置かない。
頁を開かない検査は残した (build の結果の中身、文書の例、部品の表、字の file)。
書き出しの命令と script の1行の入口は `Chromium` を使う機能なので、`packages/dragon/test/` の検査を残した。

## 外した検査

外したのは次の 3 つのどれかに当たる検査だけ。

- 同じことを別の検査が確かめている
- 守っていた仕組みがもう無い
- 図の種類ごとに同じ確かめを繰り返している

| 外した検査 | 在った file | 理由 | 同じ守りを担う検査 |
|---|---|---|---|
| `stall-probe-live-page` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 頁が止まった時の記録の仕組みを外した。頁の通信は手元の server を通さずに返すので (#3379)、記録が追っていた通信の切断はもう起きない | `test-over-limit-is-stopped-and-named` |
| `stall-probe-blocked-page` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の仕組みを外した | `test-over-limit-is-stopped-and-named` |
| `stall-record-on-failed-test` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の仕組みを外した。落ちた検査の名前は上限で止めた時に出る | `test-over-limit-is-stopped-and-named` |
| `stall-record-silent-on-passed-test` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の仕組みを外した | `test-over-limit-is-stopped-and-named` |
| `stall-record-samples-processes` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の仕組みを外した | `test-over-limit-is-stopped-and-named` |
| `stall-record-names-main-thread` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の仕組みを外した | `test-over-limit-is-stopped-and-named` |
| `stall-record-times-recovery` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の仕組みを外した | `test-over-limit-is-stopped-and-named` |
| `stall-record-recovery-null-when-stuck` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の仕組みを外した | `test-over-limit-is-stopped-and-named` |
| `stall-record-sample-failure-named` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の仕組みを外した | `test-over-limit-is-stopped-and-named` |
| `stall-record-fits-hook-timeout` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の仕組みを外した。前後処理の上限は 10 秒に揃えた | `test-over-limit-is-stopped-and-named` |
| `stall-record-skips-sample-when-live` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の仕組みを外した | `test-over-limit-is-stopped-and-named` |
| `stall-record-stuck-page-ends-in-time` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の仕組みを外した。止まった検査は 1 件の上限で止まる | `test-over-limit-is-stopped-and-named` |
| `stall-store-keeps-record` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の置き場を外した | `test-over-limit-is-stopped-and-named` |
| `stall-store-skips-live-pages` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の置き場を外した | `test-over-limit-is-stopped-and-named` |
| `stall-store-under-main-checkout` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の置き場を外した | `test-over-limit-is-stopped-and-named` |
| `stall-probe-leaves-store-clean` | `apps/playground-spa/src/lib/stall-probe.test.ts` | 同じく、止まった頁の記録の置き場を外した | `test-over-limit-is-stopped-and-named` |
| `型検査を実際に回せている` | `packages/dragon/test/typecheck-ratchet.test.ts` | 検査の code の型検査を、検査の 1 件 (16 秒) ではなく `pnpm typecheck` が回す | `typecheck-covers-test-code` |
| `残っている誤りが天井と一致する` | `packages/dragon/test/typecheck-ratchet.test.ts` | 同じく。`pnpm typecheck` は誤りが 1 つでも在れば落ちるので、誤りの数の天井は要らない | `typecheck-covers-test-code` |
| `設定を読めている` | `packages/dragon/test/vitest-timeout-config.test.ts` | 検査の待ち時間を既定より長くする決まり (#2087) を、1 件 10 秒の上限に替えた | `test-limit-is-ten-seconds` |
| `検査の待ち時間が下限以上` | `packages/dragon/test/vitest-timeout-config.test.ts` | 同じく、長く待つ決まりを外した | `test-limit-is-ten-seconds` |
| `前後処理の待ち時間が下限以上` | `packages/dragon/test/vitest-timeout-config.test.ts` | 同じく、長く待つ決まりを外した。前後処理も 10 秒で止まる | `test-over-limit-is-stopped-and-named` |
| `"既定の値と、書かれていない状態を落とせる (植え込み対照)"` | `packages/dragon/test/vitest-timeout-config.test.ts` | 同じく、長く待つ決まりを外した | `test-limit-is-ten-seconds` |
| `"長くする向きの値と、区切りの書き方の違いを通す (陰性対照)"` | `packages/dragon/test/vitest-timeout-config.test.ts` | 同じく、長く待つ決まりを外した | `test-limit-is-ten-seconds` |
| `export-writes-lineup-diagram` | `packages/dragon/test/lineup-diagram.test.ts` | 図の種類ごとに 4 つの形を書き出して 2 回の PNG を比べていた。書き出しは図を描いた後の処理で、図の種類に関わらず同じ | `export-writes-four-formats`、`export-is-deterministic`、`html-export-draws-every-kind` |
| `export-writes-tree-diagram` | `packages/dragon/test/tree-diagram.test.ts` | 同じく、図の種類ごとの繰り返し | `export-writes-four-formats`、`export-is-deterministic`、`html-export-draws-every-kind` |
| `export-writes-time-diagram` | `packages/dragon/test/time-diagram.test.ts` | 同じく、図の種類ごとの繰り返し | `export-writes-four-formats`、`export-is-deterministic`、`html-export-draws-every-kind` |
| `export-writes-git-diagram` | `packages/dragon/test/git-diagram.test.ts` | 同じく、図の種類ごとの繰り返し | `export-writes-four-formats`、`export-is-deterministic`、`html-export-draws-every-kind` |
| `export-writes-state-diagram` | `packages/dragon/test/state-diagram.test.ts` | 同じく、図の種類ごとの繰り返し | `export-writes-four-formats`、`export-is-deterministic`、`html-export-draws-every-kind` |
| `export-png-unchanged-by-font-dedupe` | `packages/dragon/test/export-fonts.test.ts` | 字の file の重なりを外す前と後で、24 個の見本の PNG を撮って画素を比べていた。字の振り分けは 1 字ずつ決まるので、どの字も 1 つの file にだけ入り、全ての字の file が読めれば撮る絵は変わらない | `export-font-files-do-not-overlap`、`font-chars-in-one-file-each`、`export-font-faces-all-load` |
| `common-parts-draw-time` | `apps/playground-spa/src/lib/time-catalog.test.ts` | どの図でも使う部品の頁を、図の種類ごとに開き直して同じ確かめをしていた。部品ごとの件が全ての図の種類の図を記法から描いて段を送る。部品がタイムラインを持つことと、中身の帯の図が物差しを使うことは、頁を開かずに確かめる | `catalog-common-parts-listed`、`strip-time-figure-uses-meter` |
| `common-parts-draw-state` | `apps/playground-spa/src/lib/state-catalog.test.ts` | 同じく、図の種類ごとの繰り返し | `catalog-common-parts-listed` |
| `common-parts-draw-tree` | `apps/playground-spa/src/lib/tree-catalog.test.ts` | 同じく、図の種類ごとの繰り返し | `catalog-common-parts-listed` |
| `common-parts-draw-git` | `apps/playground-spa/src/lib/git-catalog.test.ts` | 同じく、図の種類ごとの繰り返し | `catalog-common-parts-listed` |
| `related-split-cases-start-one-command` | `packages/dragon/test/test-related.test.ts` | このrepoを読む件が命令を1回ずつ起こすことを確かめていた (#3602)。命令は起こすたびにrepoの全てのfileを読み直し、混んだ機械で1件10秒を超えたので、このrepoを読む件は命令を起こさず、fileを読み込む時に1度だけ作った索引から選ぶ形にした (#3733) | `related-repo-cases-start-no-command`、`related-cases-follow-inputs` |
| `venn-light-entry-draws-after-load-for` | `packages/dragon/test/venn-diagram.test.ts` | 種類の検査が子のNodeで軽い入口を読み、`loadFor`の後に描けるかを確かめていた。種類の検査が軽い入口を読むと、関係する検査を選ぶ命令が全ての種類の描く所を変えた時にその検査を選ぶので、軽い入口の検査の見本ごとの件へ移した (#3763) | `light-entry-draws-each-later-kind-after-load-for` |
| `lineup-stairs-light-entry-draws-after-load-for` | `packages/dragon/test/lineup-stairs.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `cycle-light-entry-draws-after-load-for` | `packages/dragon/test/cycle-diagram.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `clock-light-entry-draws-after-load-for` | `packages/dragon/test/clock-look.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `band-light-entry-draws-after-load-for` | `packages/dragon/test/band-look.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `sankey-light-entry-draws-after-load-for` | `packages/dragon/test/sankey-diagram.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `sankey-rows-light-entry-draws-after-load-for` | `packages/dragon/test/sankey-rows.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `sankey-treemap-light-entry-draws-after-load-for` | `packages/dragon/test/sankey-treemap.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `er-light-entry-draws-after-load-for` | `packages/dragon/test/er-diagram.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `matrix-light-entry-draws-after-load-for` | `packages/dragon/test/matrix-diagram.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `scatter-light-entry-draws-after-load-for` | `packages/dragon/test/scatter-look.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `mind-light-entry-draws-after-load-for` | `packages/dragon/test/mind-diagram.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `icon-paint-light-entry-draws-after-load-for` | `packages/dragon/test/icon-paint.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `dots-light-entry-draws-after-load-for` | `packages/dragon/test/dots-look.test.ts` | 同じく、軽い入口の確かめを軽い入口の検査の見本ごとの件へ移した | `light-entry-draws-each-later-kind-after-load-for` |
| `checks-run-related-tests-after-building` | `packages/dragon/test/test-policy.test.ts` | 守っていた仕組みがもう無い。本人が2026-11-21に、実装の関門の欄`届く検査`を外すと決めた (#3813) | `checks-reached-row-is-issue-checks-only` |
| `reached-checks-typecheck-after-build` | `packages/dragon/test/test-policy.test.ts` | 同じく、欄`届く検査`を外したので、その命令が型の検査を置く所も無くなった。検査のfileの型の誤りは、版を出す前の一式と配る前のテストが型の検査で見つける | `checks-suite-and-release-tests-typecheck-after-build` |
| `reached-checks-reject-missing-or-early-typecheck` | `packages/dragon/test/test-policy.test.ts` | 同じく、欄`届く検査`の命令を読む確かめが要らなくなった | `checks-suite-and-release-tests-typecheck-after-build` |
| `checks-intro-names-typecheck-in-reached-checks` | `packages/dragon/test/test-policy.test.ts` | 同じく、`.ikkan/checks.md`の冒頭が届く検査の型の検査を書く必要が無くなった | `checks-intro-names-reached-checks` |
| `maintainer-notes-say-reached-checks-typecheck` | `packages/dragon/test/test-policy.test.ts` | 同じく、`docs/maintaining.md`が届く検査の型の検査を書く必要が無くなった | `maintainer-notes-say-gate-skips-reached-checks` |
| `maintainer-notes-say-gate-runs-related-tests` | `packages/dragon/test/test-policy.test.ts` | 同じく、実装の関門は`pnpm test:related`を回さなくなった | `maintainer-notes-say-gate-skips-reached-checks` |
| `pipe-mesh-box-no-turn-band` | `packages/dragon/test/pipe-mesh-call-port.test.ts` | 守っていた形をやめた。本人が2026-11-21に、網型の箱と人の間を0.79.2の決め方 (全ての人から箱への道を下の縁へ入れた時の折る段の数) に戻すと決めた。詰めると、呼び方で券や横へ入る管の有る無しが変わり、カタログで呼び方を切り替えた時に箱と人が動く (#3826) | `pipe-mesh-box-gap-from-all-paths` |

## 速くした検査

次の検査は、守りを変えずに入力を減らすか、同じ準備を 1 度にまとめた。

| 検査 | 減らした物 | 守りが変わらない理由 |
|---|---|---|
| 見本帳の頁を開く全ての検査 | 頁の build を、検査の file ごとから 1 回の実行で 1 度に減らした (`site-setup.ts`) | 全ての file が同じ build の頁を開く。build の設定を名指す file には、その設定の build を別に 1 度行う |
| `export-frame-counts-follow-rates` ほか書き出しの検査 | 撮るコマを 1 秒 2 コマ、GIF を 1 秒 1 コマにした | 渡したコマの数のとおりに撮って書くことを確かめる。既定のコマの数は `export-default-frame-rates` が撮る部品を替えて確かめる |
| `export-font-files-do-not-overlap` | 見本ごとに字の file を作るのをやめ、全ての見本の字を 1 度に振り分けた | 字の振り分けは 1 字ずつ決まるので、字を合わせて振り分けても見本ごとと同じ結果になる |
| `arcade-cuts-box-region-frame-corners` ほか `arcade-corners.test.ts` の角の検査 | 英語の見本を外し、描いた絵を検査の間で使い回す | 英語の見本は日本語の見本と同じ箱と囲みを、字の言葉だけ替えて描く |
| `other-palettes-keep-rounded-corners` | 明るい表示だけで確かめる | 明暗は色だけを替え、角の形を替えない |
| `package-excludes-catalog-material` | `.map` の file を読まない | 配る file に載る字を探す検査で、`.map` は同じ字の写し。読む前に `\uXXXX` の形の字を戻すので、日本語の字も見つかる |
| `cli-language.test.ts` の断りの検査 | 命令を順に起こすのをやめ、同時に起こす | 起こす命令と確かめる中身は同じ |
| `release-notes-for-every-section` | 版ごとの本文を作る命令を、順に起こすのをやめて 8 つずつ同時に起こす | 全ての版の本文を同じ命令で作って確かめる。順に起こすと版が増えるほど遅くなる |
| `catalog-common-part-shows-both-kinds` ほか部品ごとの 5 つの件 (`catalog-parts.test.ts`) | 部品の頁を、件ごとに開き直すのをやめ、部品ごとに 1 度開いて使い回す (#3432) | 読むだけの件を先に回し、頁を移る件と言語を替える件は部品の頁と日本語に戻して終わる。開く回数は `catalog-parts-open-one-page-per-part` が数える |
| `narrow-editor-step-buttons-on-first-screen` ほか編集画面を読むだけの 12 の件 (`site-editor.test.ts`) | 編集画面を、件ごとに開き直すのをやめ、画面の大きさと指で触るかの組ごとに 1 度開いて使い回す (#3435) | 頁の状態を変えない件だけを並べ、見本は棚から読んで頁を上端へ戻してから読む。開く回数は `editor-readers-open-one-page-per-setting` が数える |
| `docs-state-section-follows-regions` ほか使い方の頁を読む 8 つの件 (`site-pages.test.ts`) | 使い方の頁を、件ごとに開き直すのをやめ、言語ごとに 1 度開いて使い回す (#3435) | 頁の状態を変えない件で、部品「絵」の頁へ移る件は使い方の頁へ戻して終わる。開く回数は `docs-readers-open-one-page-per-lang` が数える |
| `chart-exports-every-format` と `interactive-export-draws-author-steps` | 書き出すたびに Chromium を起こすのをやめ、jsdom の外の書き出しの thread (`export-thread.ts`) で 1 つを起こして使い回す。thread を作り Chromium を起こす段は、書き出す件の前の準備で済ませる。シミュレーション図は書き出しの命令を子の Node で起こさず、同じ thread で書き出す (#3602) | 同じ原本を同じ形式に書き出し、書いた file の形とバイトと段の数を確かめる。命令の引数の扱いは `export.test.ts` が確かめる |
| `related-follows-package-and-built-entries` ほか検査を選ぶ命令の 3 つの検査 (`test-related.test.ts`) | 1 件で入力を順か同時に回すのをやめ、入力ごとの件に分けた (#3602) | 入力ごとに本物の命令を子のプロセスで起こし、同じ終わり方と選んだ file を確かめる |

1 件の中で画面の大きさや見本の組を順に回していた検査は、組ごとの件に分けた。
件の名前は元の名前のまま変えず、組は件を包む `describe` の名前に出る。
確かめる組と中身は変わらない。
見本帳の頁の検査は、111 件を 1 つの file に並べていたので、話題ごとの 6 つの file (`site-*.test.ts`) に分けて同時に回す。

全ての見本を 1 件で描いていた検査 (シーケンス図の札、字の重なり、手描きの線の崩れ、arcade の角の大きさ、arcade で描く見本、お金の流れ図の戻り値の札) は、見本ごとの件に分けた (#3733)。
シーケンス図の札の検査は、描く前に記法から種類を読み、シーケンス図の見本だけを描く。
分けたことは、件の名前を見本の一覧と比べる検査 (`sequence-cases-follow-sequence-examples` など) が確かめる。
