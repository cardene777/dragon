# diagram-core

| 条件 | 確かめ方 | 出元 |
|---|---|---|
| 7 つの意匠の値の表と、意匠を切り替える仕組みが repo に残っていない | `pnpm test`の検査`designs-folded-into-one-look`が通る | #2983 |
| 今の図の一覧 (playground の catalog の図) が repo に残っていない | `pnpm test`の検査`old-catalog-removed`が通る | #2983 |
| 原本の JSON を検査した時、JSON Schema 1 本で判定し、誤りがあれば誤った欄の場所を JSON Pointer で示して落ちる | `pnpm test`の検査`schema-reports-pointer-of-invalid-field`が通る | #2984 |
| 原本の JSON が座標の欄 (x / y) を持つ時、検査が落ちる | `pnpm test`の検査`schema-rejects-coordinates`が通る | #2984 |
| 段に題か本文が無い時、検査が落ちる | `pnpm test`の検査`schema-requires-step-title-and-body`が通る | #2984 |
| 形式の版を持たない JSON を検査した時、検査が落ちる | `pnpm test`の検査`schema-requires-format-version`が通る | #2984 |
| 区画、箱、線、運ぶ物、段、中身の帯を共通の欄に書き、生存線のような種類だけの物を種類の欄に書いた JSON は、検査を通る | `pnpm test`の検査`schema-accepts-common-skeleton-with-form-fields`が通る | #2984 |
| 道具より新しい版の JSON を読んだ時、描かずに版の番号を示して落ちる | `pnpm test`の検査`version-rejects-newer-than-tool`が通る | #2984 |
| 今の版の JSON を移行の命令に渡した時、file を書き換えない | `pnpm test`の検査`migrate-leaves-current-version-untouched`が通る | #2984 |
| OAuth の時系列図を記法で書いた時、同じ内容の JSON に変換される | `pnpm test`の検査`notation-compiles-oauth-to-json`が通る | #2984 |
| CCIP の構成図を記法で書いた時、同じ内容の JSON に変換される | `pnpm test`の検査`notation-compiles-ccip-to-json`が通る | #2984 |
| 記法の行に誤りがある時、誤りの行と列を示して落ちる | `pnpm test`の検査`notation-reports-line-and-column`が通る | #2984 |
| dragon の囲みを 2 つ以上含む Markdown を読んだ時、囲みごとに図を取り出す | `pnpm test`の検査`markdown-fence-extracts-every-diagram`が通る | #2984 |
| OAuth と CCIP を記法、JSON、記法、JSON の順に往復した時、最初と最後の JSON が一致する | `pnpm test`の検査`roundtrip-keeps-json-identical`が通る | #2984 |
| JSON から記法へ書き戻した時、同じ JSON からは毎回同じ文字列になる | `pnpm test`の検査`print-is-stable`が通る | #2984 |
| OAuth の時系列図を原本の JSON から描いた時、12 段が順に動く | `pnpm test`の検査`oauth-renders-12-steps`が通る | #2985 |
| CCIP の構成図を原本の JSON から描いた時、13 段が順に動く | `pnpm test`の検査`ccip-renders-13-steps`が通る | #2985 |
| OAuth と CCIP の置き場所を自動で決めた時、箱どうしと、線の名前と箱が 10px 以上離れる | `pnpm test`の検査`layout-keeps-10px-gap`が通る | #2985 |
| 線の名前に寄せの指示で側を書いた時、その名前が指示した側に置かれる | `pnpm test`の検査`layout-honors-label-side-hint`が通る | #2985 |
| 全体を枠に収めた時の字が 10.5px 以上の図を開いた時、全体を止めて中だけ動かす見せ方になる | `pnpm test`の検査`view-mode-fixed-when-text-readable`が通る | #2985 |
| 全体を枠に収めた時の字が 10.5px を下回る図を開いた時、寄って動かし全体図で今どこかを示す見せ方になる | `pnpm test`の検査`view-mode-follow-when-text-too-small`が通る | #2985 |
| 書き手が見せ方を指定した時、字の大きさに関わらず指定した見せ方になる | `pnpm test`の検査`view-mode-honors-explicit-choice`が通る | #2985 |
| OAuth と CCIP を 0.25 秒ごとに止めて数えた時、運ぶ物が図のどこにも見えない時刻が全体の 2% 以下 | `pnpm test`の検査`carrier-stays-visible`が通る | #2985 |
| 時系列図と構成図では、線の名前はその段の間だけ出て、どの時刻でも同時に見える数が 2 個以下。状態遷移図は段が終わった線の名前を薄く残す | `pnpm test`の検査`labels-show-only-during-their-step`が通る | #2985 #3171 |
| 段の番号は、その段が始まるまで出ない | `pnpm test`の検査`badges-hidden-before-their-step`が通る | #2985 |
| 色味を指定せずに描いた時、紙と墨で描く | `pnpm test`の検査`palette-defaults-to-paper`が通る | #2985 |
| 色味 4 案 (澄んだ色 / 紙と墨 / 夜の計器 / アーケードの画面) の明暗それぞれで、1 型 / 2 型 / 3 型を模した全ての 2 色の差が 6 以上、通常の見え方の差が 15 以上ある | `pnpm test`の検査`palettes-keep-cvd-separation`が通る | #2985 |
| 図の種類ごとの描画が、色、字、余白、動きの値を共通の値の表からだけ読み、描画の file に色の値と字の大きさを直接書かない | `pnpm test`の検査`renderers-read-values-from-one-table`が通る | #2985 |
| 頁と書き出しの字が、同梱した Noto Sans JP と等幅の字を先に名指し、決めた代わりの字の並びを1度だけ持つ | `pnpm test`の検査`render-uses-bundled-fonts`が通る | #2985 #3212 #3847 |
| 動きを嫌う設定で図を開いた時、自動再生せず、段ごとの止め絵を釦で送れる | `pnpm test`の検査`reduced-motion-shows-stills`が通る | #2985 |
| 図を開いた時、各段の題と本文を段の順に読み上げの道具から読める | `pnpm test`の検査`steps-exposed-to-screen-readers`が通る | #2985 |
| 依存を足した後も、入れた依存が公開されている中身と一致する | `pnpm verify:deps`が終了 0 | #2985 |
| 書き出しの命令を実行した時、同じ JSON から mp4、GIF、HTML、PNG の 4 つが書き出される | `pnpm test`の検査`export-writes-four-formats`が通る | #2986 #3212 |
| 同じ JSON を 2 回書き出した時、PNG がバイト単位で一致する | `pnpm test`の検査`export-is-deterministic`が通る | #2986 |
| 寄って見せる図を動画に書き出した時、最初のコマと途中のコマで見ている範囲が違う | `pnpm test`の検査`export-video-follows-camera`が通る | #2986 #3042 |
| HTML に書き出した時、形のある字が入る字の file は、図で使った字だけを含む | `pnpm test`の検査`html-export-embeds-font-subset`が通る | #2986 #3212 |
| 依存を足した後も、入れた依存が公開されている中身と一致する | `pnpm verify:deps`が終了 0 | #2986 |
| 新しい形で書いた `packages/dragon/examples/oauth.dragon` と `ccip.dragon` を `parseNotation` が読み、今と同じ `oauth.json` と `ccip.json` を返す | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`notation-compiles-oauth-to-json`と`notation-compiles-ccip-to-json`が通る | #3137 |
| 行の一覧の全ての種類を 1 つずつ書いた記法を読み、`as` の無い箱は名札を名前にし、`say` の下に字下げして続けた行は 1 つの本文につなぎ、段は次の `step` か file の終わりで閉じる | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`notation-reads-every-line-kind`が通る | #3137 |
| 空白を含む名前を `[` の前に置いた行と、`,` か `]` を含む値を引用符で囲んだ属性を読み、引用符の中の字をそのまま値にする | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`notation-reads-quoted-and-spaced-values`が通る | #3137 |
| `end` の無い `group`、一覧に無い行の頭の語、コロンの無い属性、知らない属性の鍵、宣言していない名札は、行と列を示した誤りで止まる | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`notation-reports-line-and-column`と`notation-rejects-unclosed-group`が通る | #3137 |
| 日本語の語で書いた今の形 (`時系列図` か `構成図` で始まる file、「」で囲んだ字) は読まず、新しい形の語を示す誤りで止まる | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`notation-rejects-the-old-form`が通る | #3137 |
| 記法の誤りの文は呼ぶ側が渡した言葉 (`ja` か `en`) で出し、渡さなければ英語で出す。file の字から言葉を決めない。英語の文は同じ行と列を示し、仮名と漢字を含まない | `pnpm test`の検査`errors-follow-given-language`が通る | #3137、#3338 |
| `printNotation` が新しい形を出し、出した記法を読み直すと元の JSON と同じになる | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`roundtrip-keeps-json-identical`が通る | #3137 |
| `printNotation` が書き戻した記法が、`packages/dragon/test/fixtures/printed/` の見本と 1 字も違わない | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`print-matches-the-printed-fixtures`が通る | #3137 |
| `printNotation` は、`,` か `]` を含む値と `[` を含む名前だけを引用符で囲んで書き戻し、それ以外の値は囲まない | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`print-quotes-only-when-needed`が通る | #3137 |
| 欄の並び順だけが違う同じ内容の JSON は、今どおり同じ記法に書き戻す | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`print-is-stable`が通る | #3137 |
| repo の全ての `.dragon` の file (`git ls-files '*.dragon'` が挙げる file) を `parseNotation` が誤り無く読む | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`every-dragon-file-parses`が通る | #3137 |
| markdown の dragon の囲みから図の字を取り出す動きは今どおり | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`markdown-fence-extracts-every-diagram`が通る | #3137 |
| 使い方の文書の英語版 `packages/dragon/examples/quick-start.en.md` が在り、その中の dragon の囲みがすべて新しい形で読める | `pnpm test`の検査`quick-start-en-fences-parse`が通る | #2997、#3137 |
| 原本の JSON の検査に英語を渡した時、書けない欄、要る欄、決まった値、道具より新しい版、型、字の数、名札の形、数、版の下限、線の種類の値、書けない組み合わせ、どちらかが要る欄の誤りの文に仮名と漢字が 1 つも無い | `pnpm test`の検査`json-errors-in-english`が通る | #2999 |
| 言葉を渡さずに原本の JSON を検査した時、書けない欄、要る欄、決まった値、道具より新しい版の誤りの文が英語で出て、日本語を渡した時は前と同じ日本語の文字列になる | `pnpm test`の検査`json-errors-default-english`が通る | #2999、#3338 |
| 日本語を渡した時、型、字の数、名札の形、数、版の下限、線の種類の値、書けない組み合わせ、どちらかが要る欄の誤りの文が日本語で書かれ、ajv の英語の文 (`must …`) を含まない。言葉を渡さない時は英語を渡した時と同じ文になる | `pnpm test`の検査`json-errors-in-japanese-for-ajv-rules`が通る | #2999、#3338 |
| 名札の形の誤りは、正規表現ではなく書けない字 (空白と `[` `]` `「` `」` `=` `:`) を並べた文で出す | `pnpm test`の検査`pattern-error-lists-forbidden-characters`が通る | #2999 |
| 書けない組み合わせ (`sequence` の欄と、運ぶ物の `text` の欄) の誤りは、書けない欄の名前とその欄を書ける時 (`kind` が `sequence` の図だけ、運ぶ物の `kind` が `tag` の時だけ) を示し、場所 (JSON Pointer) をその欄にする。`kind` が無い時と綴りを誤った時も、同じ文で出る | `pnpm test`の検査`not-error-names-the-field`が通る | #2999 |
| 帯の値に `value` も `tag` も無い時、誤りは 1 つで、どちらかを書くよう示す | `pnpm test`の検査`any-of-error-is-one-message`が通る | #2999 |
| schema が使う決まり (`discriminator` を含む) のどれかに日本語か英語の誤りの文が無い時、検査が落ちる | `pnpm test`の検査`every-schema-keyword-has-messages`が通る | #2999 |
| 図を描く部品 (`renderDiagram`) に英語を渡して形の誤りのある原本を描いた時、断りの文は `Cannot draw the diagram: <場所> <英語の誤りの文>` になり、仮名と漢字を含まない | `pnpm test`の検査`render-refusal-in-english`が通る | #3001 |
| 再生する部品 (`mountDiagram`) に英語を渡して寄って動かす見せ方 (`view` が `follow`) の図を置いた時、全体図の札は `Overview` になる | `pnpm test`の検査`overview-label-in-english`が通る | #3001 |
| 再生する部品に英語を渡した時、釦の読み上げの名前は前の段が `Previous step`、動かしている間の止める釦が `Pause`、止めた後が `Play`、次の段が `Next step` になり、段の一覧の名前は `Steps of <題>` になる。釦を並べた要素の `lang` 属性は渡した言葉になる | `pnpm test`の検査`player-labels-in-english`が通る | #3001 |
| 日本語を渡した時、断りの文 (`図を描けない: <場所> <誤りの文>`)、全体図の札 (`全体図`)、読み上げの名前 (`前の段` `止める` `動かす` `次の段` `<題>の段`、#3517で題と「の段」の間の空白を外した) が前と同じ文字列になり、言葉を渡さない時は英語の文字列になる | `pnpm test`の検査`render-text-default-english`が通る | #3001、#3338 |
| 寄って動かす見せ方で、高さが幅の 6 倍ほどある縦に長い図 (箱 2 つで段 30) を置いた時も、全体図の札 (`全体図` と `Overview`) が全体図の地の中に収まる。収まりは書き出した HTML を Chromium で開き、札と地の描かれた幅 (`getBBox`) で比べる | `pnpm test`の検査`overview-label-fits-minimap`が通る | #3001 |
| `dragon export` に `--lang` なしで英語の字の記法の file を渡した時、英語で、書き出した HTML の `lang` 属性と、開いた時の読み上げの名前と、寄って見せる時の全体図の札が書かれる。題か `say` が日本語の図は日本語で書かれる (#3516 の行) | `pnpm test`の検査`export-without-lang-is-english`が通る | #3001、#3137、#3338、#3516 |
| `dragon export` に `--lang` を渡した時は、記法の file でも JSON の原本でもその言葉に従う。英語の字の JSON の原本は `--lang ja` なら日本語、`--lang` なしなら英語で、HTML の `lang` 属性と読み上げの名前と全体図の札を書き出す | `pnpm test`の検査`export-lang-flag`が通る | #3001、#3137、#3338、#3516 |
| `dragon export` に `--lang en` と形の誤りのある JSON の原本を渡した時、何も書き出さずに終了 1 で終わり、出した断りの文は `Cannot draw the diagram:` で始まって誤りの場所 (`/boxes/0/colour` など) を含み、仮名と漢字を含まない | `pnpm test`の検査`export-refusal-follows-language`が通る | #3001 |
| `dragon export` の `--lang` に `ja` と `en` 以外を渡した時、何も書き出さずに終了 2 で終わり、使い方を出す。使い方には `--lang` の行がある | `pnpm test`の検査`export-rejects-unknown-lang`が通る | #3001 |
| 書き出しの部品 (`exportDiagram`) に英語を渡して HTML を書き出した時、埋めた字の file は全体図の札 `Overview` の字を含み、`全体図` の字を含まない。形のある字が入る字の file は図で描かない字を含まない (原本は大文字の `O` を持たない図にする) | `pnpm test`の検査`html-export-font-subset-follows-language`が通る | #3001 #3212 |
| `dragon export --lang en` を図の file を渡さずに打った時と、`dragon help --lang en` のように `export` 以外を打った時、標準エラーの使い方の文は `Usage: dragon export <diagram file (.json or .dragon)> [options]` で始まり、8 つの設定 (`--out` `--width` `--palette` `--theme` `--lang` `--fps` `--gif-fps` `--format`) の行を持ち、仮名と漢字を含まず、終了 2 で終わる | `pnpm test`の検査`cli-usage-in-english`が通る | #3003 |
| 言葉を選ばずに図の file を渡さずに打った時、使い方の文は `--lang en` を渡した時と同じ英語の文字列で、終了 2 で終わる | `pnpm test`の検査`cli-usage-default-english`が通る | #3003、#3338 |
| 使い方の文の `--lang` の行は、命令の文の言葉も決めることを書く。日本語の行は `図の中の字と命令の文の言葉 (ja か en)` で始まる説明を持ち、英語の行は `Language of the diagram text and command messages (ja or en)` で始まる説明を持つ | `pnpm test`の検査`cli-usage-lang-line-names-messages`が通る | #3003 |
| 知らない設定 (`--colour` と短い形の `-x`) を渡した時、1 行目に `知らない設定: <設定>` を出し、続けて使い方の文を出して、何も書き出さずに終了 2 で終わる。`--lang en` を知らない設定より後ろに置いても、1 行目は `Unknown option: <設定>` になり、英語の使い方の文が続く | `pnpm test`の検査`cli-unknown-option-follows-language`が通る | #3003 |
| 値の要る設定 (`--out`) の値を書かずに最後に置いた時、1 行目に `設定に値が無い: --out` を出し、続けて使い方の文を出して終了 2 で終わる。値を書かずに後ろへ `--lang en` を続けた時 (`--out --lang en`) は、`--lang` を値と取り違えずに 1 行目が `Option needs a value: --out` になり、英語の使い方の文が続く | `pnpm test`の検査`cli-missing-value-follows-language`が通る | #3003 |
| 無い file を渡した時、`図の file が無い: <渡した path>` の 1 行を出して終了 1 で終わる。`--lang en` を渡すと `No such diagram file: <渡した path>` になる | `pnpm test`の検査`cli-missing-file-follows-language`が通る | #3003 |
| file の代わりに dir を渡した時、`図の file を読めない: <渡した path> (<Node の文>)` を出して終了 1 で終わる。`--lang en` を渡すと頭が `Cannot read the diagram file: <渡した path> (` になる | `pnpm test`の検査`cli-unreadable-file-follows-language`が通る | #3003 |
| JSON として読めない `.json` の file を渡した時、`JSON として読めない: <渡した path> (<Node の文>)` を出して終了 1 で終わる。括弧の中は同じ中身を `JSON.parse` に渡した時の文と同じ。`--lang en` を渡すと頭が `Cannot read as JSON: <渡した path> (` になる | `pnpm test`の検査`cli-bad-json-follows-language`が通る | #3003 |
| `playwright-core` が解決できない場で PNG を書き出した時、`--lang en` を渡した JSON の原本でも、`--lang en` を渡した英語の記法の file でも、断りの文は `Exporting needs playwright-core.` で始まり、入れ方の 2 つの命令 (`pnpm add -D playwright-core` と `pnpm exec playwright-core install chromium`) を含み、仮名と漢字を含まず、終了 1 で終わる。解決できない場は `node --import` で読ませる hook が `playwright-core` の解決を断って作る | `pnpm test`の検査`cli-missing-playwright-in-english`が通る | #3003、#3137 |
| Chromium の置き場 (`PLAYWRIGHT_BROWSERS_PATH`) を空の dir に向けて PNG を書き出した時、`--lang en` を渡した JSON の原本でも、`--lang en` を渡した英語の記法の file でも、断りの文は `Cannot launch Chromium.` で始まり、入れ方の 2 つの命令を含み、括弧の中の Playwright の文を含めて仮名と漢字を含まず、終了 1 で終わる | `pnpm test`の検査`cli-chromium-refusal-in-english`が通る | #3003、#3137 |
| 言葉を選ばずに JSON の原本で同じ 2 つの場から PNG を書き出した時、断りの文は英語になり、`--lang ja` を渡すと前と同じ `書き出しには playwright-core が要る。<入れ方>` と `Chromium を起動できない。<入れ方> (<Playwright の文>)` になる | `pnpm test`の検査`cli-export-refusal-default-english`が通る | #3003、#3338 |
| 記法の行の誤りの文は、英語の字の file でも日本語の字の file でも `--lang` の言葉で出て、`--lang` なしなら英語で出る。一覧に無い行の頭の語を書くと、`--lang ja` なら `<path>:<行> <語> は行の頭に書けない。`、それ以外は `<path>:<行> A line cannot start with <語>.` で始まる | `pnpm test`の検査`cli-notation-errors-follow-lang`が通る | #3003、#3137、#3338 |
| `--lang` に `ja` と `en` 以外を渡した時、何も書き出さずに終了 2 で終わり、英語の使い方を出す | `pnpm test`の検査`export-rejects-unknown-lang`が通る | #3003、#3338 |
| 再生の部品 (`mountDiagram`) で寄って追う図 (`view` が `follow`) を置いた時、時系列図 (oauth、枠の幅 440px と 560px) と構成図 (ccip、値の表を外して枠の幅 390px、表を持ったまま 560px) のどちらでも、全体図の地 (`.dg-mm-bg`) が窓の枠 (`.dg-vp-frame`) と重ならない | `pnpm test`の検査`overview-outside-window`が通る | #3042、#3274 |
| 寄って追う図で、全体図の高さが幅より大きい時 (oauth) は全体図が窓の右に、幅が高さ以上の時 (ccip) は窓の下に出る | `pnpm test`の検査`overview-side-follows-its-shape`が通る | #3042 |
| 寄って追う図の幅 (`svg` の `width`) は、全体図を右に出す時も下に出す時も、渡した枠の幅を超えない | `pnpm test`の検査`follow-figure-within-frame-width`が通る | #3042 |
| 寄って追う図の全体図に、今見ている所の枠 (`.dg-mm-vp`) と、全体図の札 (`全体図`) が出る | `pnpm test`の検査`overview-shows-viewport-box`が通る | #3042 |
| 全体を止めて見せる図 (`data-view="fixed"`) は全体図を持たず、図の幅と高さが配置の幅と高さのまま | `pnpm test`の検査`fixed-figure-has-no-overview`が通る | #3042 |
| 寄って動かす見せ方で縦に長い図を置いた時も、全体図の札が全体図の地の中に収まる | `pnpm test`の検査`overview-label-fits-minimap`が通る | #3042 |
| oauth を書き出した HTML を幅 390px で開き、自動で送らずに段を 1 つずつ送った時、どの段でも段の本文の帯の高さと図の上端の位置が 1 段目と同じ | `pnpm test`の検査`html-export-caption-bar-steady`が通る | #3049 |
| 再生の部品で図を置いた時、段の題 (`[data-dragon="step-title"]`) と本文 (`[data-dragon="step-body"]`) は 1 つずつのままで今の段の中身を出し、帯の高さを決めるための全部の段の題と本文の写しは見た目から隠れ、読み上げの道具からも隠れる | `pnpm test`の検査`player-caption-room-holds-every-step`が通る | #3049 |
| 全部の段の題と本文が、段の順に読み上げの道具へ出る | `pnpm test`の検査`steps-exposed-to-screen-readers`が通る | #3049 |
| 動きを嫌う設定で図を開いた時、自動再生せず、段の題が今の段の題を出す | `pnpm test`の検査`reduced-motion-shows-stills`が通る | #3049 |
| 枠の幅が図の原寸の幅と全体図の列を足した幅より広い時 (oauth、枠の幅 1200px)、寄って追う図の窓の幅が図の原寸の幅と同じで、全体図が窓の右に重ならずに出る | `pnpm test`の検査`follow-window-takes-figure-width`が通る | #3053 |
| 高さに収めると頼んだ時 (`fitHeight`)、枠の中で見える高さが今の窓より高ければ、窓の高さが見える高さ (全体図と値の表を下に置く分を除く) と値の表を除いた図の高さの小さい方になり、全体図の大きさは今と同じ (oauth と ccip) | `pnpm test`の検査`follow-window-grows-to-frame-height`が通る | #3053 |
| 高さに収めると頼まない時、窓の高さは今と同じく枠の幅から決まる | `pnpm test`の検査`follow-window-height-from-width`が通る | #3053 |
| 枠の中で見える高さが今の窓より低く、窓の下限 160px と全体図と値の表が入る時、窓と全体図と値の表がその高さに収まる | `pnpm test`の検査`follow-figure-fits-frame-height`が通る | #3053 |
| 寄って追う図の全体図が窓に重ならずに窓の外に出る | `pnpm test`の検査`overview-outside-window`が通る | #3053 |
| 寄って追う図の幅が枠の幅を超えない | `pnpm test`の検査`follow-figure-within-frame-width`が通る | #3053 |
| 枠の幅が 440px より狭く全体図が縦に長い時 (oauth、枠の幅 360、390、430px、高さに収める時と収めない時)、全体図を描かず、窓の幅が枠の幅と同じ | `pnpm test`の検査`narrow-tall-figure-drops-overview`が通る | #3055 |
| 縦に長い全体図は枠の幅 440px 以上で窓の右に、横に長い全体図は値の表を持たない図なら枠の幅に関わらず窓の下に出る (oauth は 440 と 560px、ccip は値の表を外して 390px、表を持ったまま 560px) | `pnpm test`の検査`overview-side-follows-its-shape`が通る | #3055、#3274 |
| 全体図を出す時、全体図が窓に重ならない | `pnpm test`の検査`overview-outside-window`が通る | #3055 |
| 寄って追う図の幅が枠の幅を超えない | `pnpm test`の検査`follow-figure-within-frame-width`が通る | #3055 |
| 全体図を出す時、全体図が今見ている所の枠と札を持つ | `pnpm test`の検査`overview-shows-viewport-box`が通る | #3055 |
| 枠の中で見える高さが今の窓より低く、窓の下限 160px と全体図と値の表が入る時、窓と全体図と値の表がその高さに収まる | `pnpm test`の検査`follow-figure-fits-frame-height`が通る | #3055 |
| 枠の中で見える高さが今の窓より高い時、窓が伸び、全体図の大きさは変わらない | `pnpm test`の検査`follow-window-grows-to-frame-height`が通る | #3055 |
| `--lang` なしで英語の字の図を書き出した HTML を幅 440px で開いた時、再生の釦と全体図の札が英語で出る | `pnpm test`の検査`export-without-lang-is-english`が通る | #3055、#3137、#3338、#3516 |
| 書き出しの命令に言葉を渡した時、再生の釦と全体図の札がその言葉で出る | `pnpm test`の検査`export-lang-flag`が通る | #3055 |
| 縦に長い図の書き出した HTML を幅 440px で開いた時、全体図の札が全体図の地からはみ出さない | `pnpm test`の検査`overview-label-fits-minimap`が通る | #3055 |
| 帯の中身の幅が 440px より狭い時 (oauth の書き出した HTML を幅 360、390、430px で開く)、戻る・再生・進むの釦と段の番号が同じ段に並び、題がその下の段で、題と本文が釦の左端から帯の中身の右端までの幅を使う | `pnpm test`の検査`html-export-narrow-caption-stacks-body`が通る | #3057、#3069 |
| oauth を書き出した HTML を幅 390px で開き、段を 1 つずつ送った時、どの段でも帯の高さと図の上端の位置が 1 段目と同じ | `pnpm test`の検査`html-export-caption-bar-steady`が通る | #3057、#3069、#3076 |
| 段の題と本文は 1 つずつで今の段の中身を出し、全部の段の写しは見た目と読み上げの道具から隠れる | `pnpm test`の検査`player-caption-room-holds-every-step`が通る | #3057、#3069、#3076 |
| oauth を書き出した HTML を幅 360、390、430px で開いた時、段を送る 3 つの釦が 44 × 44px で、幅 1440px で開いた時は 36 × 36px | `pnpm test`の検査`html-export-player-buttons-touch-size`が通る | #3069、#3076 |
| 指で触る端末を模して oauth を書き出した HTML を幅 1024px で開いた時、段を送る 3 つの釦が 44 × 44px | `pnpm test`の検査`html-export-coarse-player-buttons`が通る | #3076 |
| oauth と ccip を寄って追う図にして枠の幅 390px と 560px (編集画面の幅 390px と 860px の図の枠) に置き、段 1 から最後の段まで送った時、どの段でも今の段の番号の丸が窓の枠の中に全部収まる | `pnpm test`の検査`follow-window-shows-step-badge`が通る | #3046 |
| 構成図 (ccip) を同じ 2 つの枠の幅に置いた時、今の形で丸が窓に全部見えている段は、窓の位置が `ba9784a2` の時と同じで、窓が値の表を除いた図の下端で止まる段だけが #3270 の位置に在る。時系列図の窓の位置は、頭の列の下へ寄せる位置に変えた (#3118) | `pnpm test`の検査`follow-window-keeps-fitting-steps`が通る | #3046 |
| 動く物を全部囲んだ範囲が窓に収まらず丸が外れていた段で、丸に近い動く物を窓に入れる。ccip の段 13 では、丸の隣の OffRamp の箱が窓に全部入り、oauth の段 9、11、12 では、今の段の線の両端が窓に入る | `pnpm test`の検査`follow-window-holds-badge-neighbors`が通る | #3046 |
| oauth を寄って追う図にして枠の幅 390px と 560px (編集画面の幅 390px と 860px の図の枠) に置き、段 9、11、12 の止め絵の時刻にした時、書き換わった字 (トークンを持つ、データを返した、ログイン済み) が、窓の上端に貼った頭の列の中で窓の枠の内側に見える | `pnpm test`の検査`follow-heads-show-swapped-text`が通る | #3118 |
| 同じ 2 つの置き方で、どの段の止め絵でも、頭の列が窓の上端に在り、頭の列の横の位置が窓の中身の横の位置と同じ (頭の箱が自分の生存線の真上に在る) | `pnpm test`の検査`follow-heads-track-window-x`が通る | #3118 |
| 同じ 2 つの置き方で、どの段でも今の段の番号の丸が、頭の列より下の窓に全部入る | `pnpm test`の検査`follow-badge-below-heads`が通る | #3118 |
| 同じ 2 つの置き方で、頭の字が書き換わらない段 (段 1 から 8 と段 10) は、窓が頭の列の下の残りの高さで線を真ん中に見せる位置に止まる。止まる位置の値は、頭の列を 2 段にした #3120 の行が持つ | `pnpm test`の検査`follow-sequence-window-under-heads`が通る | #3118 |
| 構成図 (ccip) を枠の幅 390px と 560px に寄って追う図で置いた時、頭の列を持たず、丸が見えていた段の窓の位置が `8e2b0c09` の時と同じで、窓が値の表を除いた図の下端で止まる段だけが #3270 の位置に在る | `pnpm test`の検査`follow-window-keeps-fitting-steps`が通る | #3118 |
| oauth と ccip を同じ 4 つの置き方にした時、どの段でも今の段の番号の丸が窓の枠の中に全部収まる (#3046) | `pnpm test`の検査`follow-window-shows-step-badge`が通る | #3118 |
| ccip の段 13 で丸の隣の OffRamp の箱が窓に全部入り、oauth の段 9、11、12 で今の段の線の両端が窓に入る (#3046) | `pnpm test`の検査`follow-window-holds-badge-neighbors`が通る | #3118 |
| 止めて見せる図 (`renderDiagram` が返す SVG) は、時系列図でも頭の列を持たない | `pnpm test`の検査`fixed-view-has-no-heads-strip`が通る | #3118 |
| oauth を寄って追う図にして枠の幅 390px と 560px (編集画面の幅 390px と 860px の図の枠) に置いた時、窓の上の頭の列の頭の箱はアイコンを持たず、名前と下の字の 2 段で、箱の高さが 40px、頭の列の高さが 56px | `pnpm test`の検査`follow-heads-two-rows`が通る | #3120 |
| 同じ 2 つの置き方で、頭の列の頭の箱ごとに、名前が下の字より上に在り、どちらも箱の中に在る | `pnpm test`の検査`follow-heads-two-rows`が通る | #3120 |
| 同じ 2 つの置き方で、頭の列の下の線を見せる高さが、枠の幅 390px で 264px、560px で 364px | `pnpm test`の検査`follow-heads-leave-line-room`が通る | #3120 |
| 同じ 2 つの置き方で、頭の字が書き換わらない段 (段 1 から 8 と段 10) の窓が、線を図の頭の箱の下から見せ始める位置に止まる。#3118 の位置より中ほどの段で 20px、図の上端の段 (段 1 と 2) で 40px 下に在り、枠の幅 560px の段 10 は値の表を除いた図の下端で止まる (#3270) | `pnpm test`の検査`follow-sequence-window-under-heads`が通る | #3120 |
| 同じ 2 つの置き方で、どの段の止め絵でも、図の頭の箱が頭の列の下か窓の上に隠れ、頭の列より下の窓に見えない | `pnpm test`の検査`follow-heads-cover-figure-heads`が通る | #3120 |
| 同じ 2 つの置き方で、段 9、11、12 の止め絵の時刻に、書き換わった字が窓の上端の頭の列の中に見える (#3118) | `pnpm test`の検査`follow-heads-show-swapped-text`が通る | #3120 |
| 同じ 2 つの置き方で、どの段でも今の段の番号の丸が頭の列より下の窓に全部入る (#3118) | `pnpm test`の検査`follow-badge-below-heads`が通る | #3120 |
| 同じ 2 つの置き方で、頭の列が窓の上端に在り、窓の中身と同じだけ横に動く (#3118) | `pnpm test`の検査`follow-heads-track-window-x`が通る | #3120 |
| 止めて見せる図 (`renderDiagram` が返す SVG) は頭の列を持たない (#3118) | `pnpm test`の検査`fixed-view-has-no-heads-strip`が通る | #3120 |
| 止めて見せる図の箱の縁は、頭の列の箱と縁を描く部分を共に使った後も、置き場所の箱と同じ四角に在る | `pnpm test`の検査`fixed-view-cards-match-layout`が通る | #3120 |
| oauth を寄って追う図にして枠の幅 560px と 1000px に置いた時、どの段でも全体図の四角が、窓の上の頭の列の下の線を見せる所 (窓の上端から頭の列の高さ 56px 下から窓の下端まで、窓と同じ幅) を全体図の倍率で囲む | `pnpm test`の検査`overview-frames-line-region`が通る | #3122 |
| 同じ置き方で、どの段でも全体図の四角の上下の線が、全体図の頭の箱の帯の高さを通らない | `pnpm test`の検査`overview-clears-head-bars`が通る | #3122 |
| ccip を寄って追う図にして枠の幅 560px と 1000px に置いた時、頭の列を持たない構成図の全体図の四角は、どの段でも窓の全体を全体図の倍率で囲む | `pnpm test`の検査`overview-architecture-frames-window`が通る | #3122 |
| 枠の幅が 440px より狭い寄って追う oauth は全体図を持たない | `pnpm test`の検査`narrow-tall-figure-drops-overview`が通る | #3122 |
| 止めて見せる図は全体図と窓を持たない | `pnpm test`の検査`fixed-figure-has-no-overview`が通る | #3122 |
| `README.md` と `packages/dragon/README.md` が決まり 4 つを載せ、2 つの README の記法の例が新しい形で読める | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`readme-notation-examples-parse`が通る | #3138 |
| 字が重なる図を描いた時、`renderDiagram` の結果の `overlaps` が、重なる 2 つの字とその段の番号を 1 件ずつ持つ | `pnpm exec vitest run packages/dragon/test/text-overlaps.test.ts`の検査`overlaps-lists-texts-and-step`が通る | #3175 |
| 別々の段の間だけ見える 2 つの字が同じ所に在る時、`overlaps` に数えない | `pnpm exec vitest run packages/dragon/test/text-overlaps.test.ts`の検査`overlaps-ignore-texts-not-shown-together`が通る | #3175 |
| 箱の名前と下の字のように、上下に並べた 2 行の字を `overlaps` に数えない | `pnpm exec vitest run packages/dragon/test/text-overlaps.test.ts`の検査`overlaps-ignore-stacked-lines`が通る | #3175 |
| 線が札を持たない字 (薄く残す線の名前、通らない道の名前、始まりと終わりの印の字、区画と脇道の名前と添え書き) を横切る図を描いた時、`overlaps` が、その字と線の両端の名前とその段の番号を 1 件ずつ持つ | `pnpm exec vitest run packages/dragon/test/text-overlaps.test.ts`の検査`overlaps-lists-lines-through-text`が通る | #3175 |
| 札に入った字 (線の名前の札、処理の札、段の番号) を線が横切っても、`overlaps` に数えない | `pnpm exec vitest run packages/dragon/test/text-overlaps.test.ts`の検査`overlaps-ignore-lines-under-pills`が通る | #3175 |
| 使い方の頁の状態遷移図の例 (日本語と英語) の全ての段で、「取り消す」と「注文を確定」(英語は `Cancel` と `Place order`) が重ならない | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`state-side-label-clear-of-step-labels`が通る | #3175 |
| 使い方の頁の状態遷移図の例 (日本語と英語) の全ての段で、「取り消す」の点線が「注文を確定」(英語は `Place order`) を横切らない | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`state-step-label-clear-of-side-path`が通る | #3175 |
| 状態遷移図で同じ線に 2 つの段の名前を薄く残す時、名前どうしが重ならない (部品「運ぶ物」の状態遷移図の日本語と英語) | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`state-past-labels-on-one-line-clear`が通る | #3175 |
| 見本帳の部品の見本、使い方の頁の例、`packages/dragon/examples` の全ての見本の全ての段で、`overlaps` が 0 件 (字どうしの重なりも、線が札を持たない字を横切る所も無い) | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`overlaps-none-in-every-example`と`state-step-label-clear-of-side-path`が通る | #3175 |
| 全ての見本を見る検査に字が重なる見本を 1 つ混ぜると、検査が見本の名前と段と重なる 2 つの字を出して落ちる | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`overlaps-check-names-example-step-and-texts`が通る | #3175 |
| 時系列図と構成図では、線の名前はその段の間だけ出て、どの時刻でも同時に見える数が 2 個以下 | `pnpm exec vitest run packages/dragon/test/render.test.ts`の検査`labels-show-only-during-their-step`が通る | #3175 |
| 段の番号はその段の線の上に在る | `pnpm exec vitest run packages/dragon/test/render.test.ts`の検査`edge-step-badge-on-its-line`が通る | #3175 |
| 状態遷移図で段が終わった後も、その段の線の名前を薄く残し、普通の濃さで見える線の名前はどの時刻でも 2 個以下 | `pnpm exec vitest run packages/dragon/test/state-diagram.test.ts`の検査`state-keeps-past-line-names-faint`が通る | #3175 |
| 脇道の囲みは右上に在り、始まりの印とその添え書きに重ならない | `pnpm exec vitest run packages/dragon/test/state-diagram.test.ts`の検査`state-renders-side-path-top-right`が通る | #3175 |
| 構成図と状態遷移図で着いた運ぶ物は絵柄の右の置き場に留まり、絵柄と名前と下の字に重ならない | `pnpm exec vitest run packages/dragon/test/carrier-slot.test.ts`の検査`carrier-rests-beside-icon`が通る | #3176 #3518 |
| 同じ段に同じ箱へ着く 2 つの運ぶ物は、置き場に横に並んで重ならない | `pnpm exec vitest run packages/dragon/test/carrier-slot.test.ts`の検査`carriers-in-one-box-side-by-side`が通る | #3176 |
| 運ぶ物を出し入れする箱は絵柄の右に置き場の場所を持ち、出し入れしない箱は場所を持たずに絵柄を真ん中に置く | `pnpm exec vitest run packages/dragon/test/carrier-slot.test.ts`の検査`slot-frame-only-on-carrier-boxes`が通る | #3176 #3518 |
| 置き場の枠と留まる札は箱の右上の済んだ印に重ならず、長い札 (例 `#1042`) が着く箱は札が枠に収まる幅に広がる | `pnpm exec vitest run packages/dragon/test/carrier-slot.test.ts`の検査`slot-clear-of-done-mark`が通る | #3176 |
| 構成図と状態遷移図で走り出す前の運ぶ物は出る箱の置き場で待ち、段の番号に重ならない | `pnpm exec vitest run packages/dragon/test/carrier-slot.test.ts`の検査`carrier-waits-in-slot-before-departing`が通る | #3176 #3518 |
| 時系列図で、着いた運ぶ物は生存線の向こう側に留まって矢印の先に重ならず、走り出す前の運ぶ物は出る生存線の手前側で待って段の番号に重ならない | `pnpm exec vitest run packages/dragon/test/carrier-slot.test.ts`の検査`sequence-carrier-beside-lifeline`が通る | #3176 |
| 運ぶ物が絵柄に重なる図を描いた時、`overlaps` がその運ぶ物と絵柄と段の番号を 1 件ずつ持つ | `pnpm exec vitest run packages/dragon/test/text-overlaps.test.ts`の検査`overlaps-lists-carrier-over-icon`が通る | #3176 |
| 見本帳の部品の見本、使い方の頁の例、`packages/dragon/examples` の全ての見本の全ての段で、留まる運ぶ物と走り出す前の運ぶ物が、絵柄と名前と下の字と段の番号と矢印の先に重ならない | `pnpm exec vitest run apps/playground-spa/src/lib/carrier-slot.test.ts`の検査`carriers-clear-in-every-example`が通る | #3176 |
| 部品「絵」の状態遷移図の見本の説明文 (日本語と英語) が、運ぶ物は着いた状態の絵柄の横の置き場に留まると書いている | `pnpm exec vitest run apps/playground-spa/src/lib/carrier-slot.test.ts`の検査`icon-state-example-describes-slot`が通る | #3176 |
| 構成図で箱の下を回る線の名前が、図の外へはみ出さない | `pnpm exec vitest run packages/dragon/test/carrier-slot.test.ts`の検査`architecture-labels-inside-figure`が通る | #3176 |
| 段ごとの止め絵で、運ぶ物は着いた先に居る | `pnpm exec vitest run packages/dragon/test/motion.test.ts`の検査`still-carrier-at-rest`が通る | #3176 |
| どの時刻にも運ぶ物が 1 つ以上見えている | `pnpm exec vitest run packages/dragon/test/render.test.ts`の検査`carrier-stays-visible`が通る | #3176 |
| 状態遷移図で、運ぶ物がどの時刻にも見えていて、段の番号は段より前に出ない | `pnpm exec vitest run packages/dragon/test/state-diagram.test.ts`の検査`state-keeps-carrier-and-badge-rules`が通る | #3176 |
| 段の番号はその段の線の上に在る | `pnpm exec vitest run packages/dragon/test/render.test.ts`の検査`edge-step-badge-on-its-line`が通る | #3176 |
| 全ての見本の全ての段で、`overlaps` が 0 件 | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`overlaps-none-in-every-example`が通る | #3176 |
| 時系列図で、上に置く線の名前の札の下端と線の間、下に置く札の上端と線の間が、どちらも 6 | `pnpm exec vitest run packages/dragon/test/layout.test.ts`の検査`layout-honors-label-side-hint`が通る | #3177 |
| 時系列図で、頭の箱の下端から上に名前を持つ最初の線までが 36、同じ段の名前の無い線と線の間が 32、上に名前を持つ次の段の線と前の線の間が 48、最後の線から生存線の終わりまでが 20 | `pnpm exec vitest run packages/dragon/test/sequence-height.test.ts`の検査`sequence-rows-packed`が通る | #3177 |
| 部品「絵」の時系列図の見本 (英語) の図の高さが 250 以下 | `pnpm exec vitest run apps/playground-spa/src/lib/sequence-height.test.ts`の検査`icon-sequence-example-shorter`が通る | #3177 |
| 時系列図の全ての見本の全ての段で、線の名前の札が自分の線と他の線に食い込まない | `pnpm exec vitest run apps/playground-spa/src/lib/sequence-height.test.ts`の検査`sequence-labels-clear-of-lines-in-every-example`が通る | #3177 |
| 構成図と状態遷移図で、上に置く線の名前の札の下端と線の間は今どおり 12 | `pnpm exec vitest run packages/dragon/test/sequence-height.test.ts`の検査`architecture-and-state-label-gap-unchanged`が通る | #3177 |
| 全ての見本の全ての段で、`overlaps` が 0 件 | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`overlaps-none-in-every-example`が通る | #3177 |
| 全ての見本の全ての段で、運ぶ物が絵柄と字と段の番号と矢印の先を隠さない | `pnpm exec vitest run apps/playground-spa/src/lib/carrier-slot.test.ts`の検査`carriers-clear-in-every-example`が通る | #3177 |
| 同じ線を 5 段で通る構成図 (packages/dragon/test/fixtures/repeat-line.dragon) を描いた時、全ての段で `overlaps` が 0 件 | `pnpm exec vitest run packages/dragon/test/badge-pile.test.ts`の検査`architecture-repeat-no-overlaps`が通る | #3184 |
| 同じ状態へ戻る線を 5 段で通る状態遷移図を描いた時、全ての段で `overlaps` が 0 件 | `pnpm exec vitest run packages/dragon/test/badge-pile.test.ts`の検査`state-loop-repeat-no-overlaps`が通る | #3184 |
| 同じ線を何度も通る時、その線を通る段の番号は全て同じ所に置かれる | `pnpm exec vitest run packages/dragon/test/badge-pile.test.ts`の検査`repeat-line-badges-share-one-spot`が通る | #3184 |
| 線の無い段が同じ箱か中身の帯を続けて書き換える時、後の段の番号は前の段の番号の脇に並び、全ての段で `overlaps` が 0 件。同じ角で数字を入れ替える形から、脇に並べる形に変えた (#3525) | `pnpm exec vitest run packages/dragon/test/badge-pile.test.ts`の検査`corner-badges-sit-side-by-side`が通る | #3184 |
| 状態遷移図で同じ線に同じ名前が付く段が続く時、名前は 1 つの所に置かれ、図の高さは 1 回だけ通る図と同じ | `pnpm exec vitest run packages/dragon/test/badge-pile.test.ts`の検査`state-same-name-once`が通る | #3184 |
| 部品「運ぶ物」の構成図と状態遷移図で、同じ線を 2 つの段で通る組の番号が同じ所に置かれる | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`repeated-line-badges-share-one-spot`が通る | #3184 |
| 同じ線を 1 度しか通らない段の番号は、後の段が始まっても消えずに残る | `pnpm exec vitest run packages/dragon/test/badge-pile.test.ts`の検査`single-pass-badges-stay`が通る | #3184 |
| 時系列図で同じ 2 つの箱の間を何度も行き来する時、段の番号はそれぞれの行の線に置かれる | `pnpm exec vitest run packages/dragon/test/badge-pile.test.ts`の検査`sequence-repeat-badges-on-own-rows`が通る | #3184 |
| 状態遷移図で同じ線に違う名前が付く段は、名前を別々の所に置く | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`state-past-labels-on-one-line-clear`が通る | #3184 |
| 見本帳の部品の見本、使い方の頁の例、packages/dragon/examples の全ての見本の全ての段で `overlaps` が 0 件のまま | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`overlaps-none-in-every-example`が通る | #3184 |
| 英語で重なりを知らせる時、箱の絵柄を `The icon of "<箱の名前>"`、硬貨を `the coin`、封筒を `the envelope` と呼ぶ | `pnpm exec vitest run packages/dragon/test/overlap-notice.test.ts`の検査`overlap-names-parts-in-english`が通る | #3184 |
| 日本語で重なりを知らせる時、箱の絵柄を「<箱の名前> の絵柄」、運ぶ物を「硬貨」「封筒」と呼ぶ | `pnpm exec vitest run packages/dragon/test/overlap-notice.test.ts`の検査`overlap-names-parts-in-japanese`が通る | #3184 |
| 構成図で同じ箱へ戻る線を持つ図 (packages/dragon/test/fixtures/arch-self-loop.dragon) を描いた時、全ての段で `overlaps` が 0 件 | `pnpm exec vitest run packages/dragon/test/self-line.test.ts`の検査`architecture-self-line-no-overlaps`が通る | #3186 |
| 構成図で同じ箱へ戻る線は、箱の下端から出て箱の下へ膨らみ、箱の下端へ戻る輪になる | `pnpm exec vitest run packages/dragon/test/self-line.test.ts`の検査`architecture-self-line-loops-below-box`が通る | #3186 |
| 構成図の輪の段の番号は輪の右に、線の名前は輪の下に置かれる | `pnpm exec vitest run packages/dragon/test/self-line.test.ts`の検査`architecture-self-line-badge-and-label`が通る | #3186 |
| 構成図の輪に載せた運ぶ物は、輪の上を通って箱の置き場に着く | `pnpm exec vitest run packages/dragon/test/self-line.test.ts`の検査`architecture-self-line-carrier-on-loop`が通る | #3186 |
| 同じ箱へ戻る線を持つ箱の真下に別の箱が在る時、輪と名前と番号が下の箱に重ならない | `pnpm exec vitest run packages/dragon/test/self-line.test.ts`の検査`architecture-self-line-clear-of-box-below`が通る | #3186 |
| 区画の中の箱に同じ箱へ戻る線を書いた時、輪と名前と番号が区画の中に収まる | `pnpm exec vitest run packages/dragon/test/self-line.test.ts`の検査`architecture-self-line-inside-region`が通る | #3186 |
| 輪を持つ箱から出入りするほかの線 (packages/dragon/test/fixtures/arch-self-region.dragon、arch-self-side.dragon、arch-self-wide.dragon) は、輪と名前の置き場を通らず箱の脇から列の間を回る | `pnpm exec vitest run packages/dragon/test/self-line.test.ts`の検査`architecture-other-lines-avoid-loop`が通る | #3186 |
| 同じ列の箱どうしを列の間で回る線は、列で一番幅の広い箱の中を通らない (packages/dragon/test/fixtures/arch-self-wide.dragon) | `pnpm exec vitest run packages/dragon/test/self-line.test.ts`の検査`architecture-detour-clear-of-wide-box`が通る | #3186 |
| 状態遷移図の同じ状態へ戻る線は、今のまま状態の下に輪で描く | `pnpm exec vitest run packages/dragon/test/state-diagram.test.ts`の検査`state-draws-self-loop-under-box`が通る | #3186 |
| 時系列図の自分への矢印は、今のまま生存線の右へ出て戻る | `pnpm exec vitest run packages/dragon/test/self-line.test.ts`の検査`sequence-self-message-unchanged`が通る | #3186 |
| 見本帳の部品の見本、使い方の頁の例、packages/dragon/examples の全ての見本の全ての段で `overlaps` が 0 件のまま | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`overlaps-none-in-every-example`が通る | #3186 |
| 区画の中の箱と下の帯の箱を往復する 2 本の線を持つ構成図 (packages/dragon/test/fixtures/pair-band.dragon) の全ての段で、`overlaps` が 0 件 | `pnpm exec vitest run packages/dragon/test/badge-pair.test.ts`の検査`badge-pair-band-no-overlaps`が通る | #3189 |
| 同じ帯の上下の行の箱を往復する 2 本の線を持つ構成図 (packages/dragon/test/fixtures/pair-row.dragon) の全ての段で、`overlaps` が 0 件 | `pnpm exec vitest run packages/dragon/test/badge-pair.test.ts`の検査`badge-pair-row-no-overlaps`が通る | #3189 |
| 別の箱どうしの線が同じ箱の同じ辺から出るか入る構成図 (packages/dragon/test/fixtures/shared-side.dragon、crowd-side.dragon) の全ての段で、`overlaps` が 0 件 | `pnpm exec vitest run packages/dragon/test/badge-pair.test.ts`の検査`badge-shared-side-no-overlaps`が通る | #3189 |
| 44px より短い線の段の番号は、線の始まりから番号の半径と 1px だけ進んだ所に置かれる。その所が区画の枠線に掛かる時は、線の上を始まりの側へ戻して枠線から離す (#3525) | `pnpm exec vitest run packages/dragon/test/badge-pair.test.ts`の検査`badge-short-line-at-start`が通る | #3189 |
| 線の上で前の番号を避けられない時、番号は線の脇へずれ、ほかの線に乗らない (crowd-side.dragon) | `pnpm exec vitest run packages/dragon/test/badge-pair.test.ts`の検査`badge-crowd-aside-clear-of-lines`が通る | #3189 |
| 44px 以上の線の段の番号は、今までどおり線の始まりから 14px 進んだ所に置かれる | `pnpm exec vitest run packages/dragon/test/badge-pair.test.ts`の検査`badge-long-line-unchanged`が通る | #3189 |
| 同じ線を後の段がまた通る時、番号は同じ所に置かれて入れ替わる (#3184) | `pnpm exec vitest run packages/dragon/test/badge-pile.test.ts`の検査`repeat-line-badges-share-one-spot`が通る | #3189 |
| 構成図の同じ箱へ戻る輪の番号は、今のまま輪の右に置かれる (#3186) | `pnpm exec vitest run packages/dragon/test/self-line.test.ts`の検査`architecture-self-line-badge-and-label`が通る | #3189 |
| 見本帳の部品の見本、使い方の頁の例、packages/dragon/examples の全ての見本の全ての段で `overlaps` が 0 件のまま | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`overlaps-none-in-every-example`が通る | #3189 |
| 状態に `note` だけを書いた段を持つ状態遷移図 (packages/dragon/test/fixtures/corner-note.dragon) の全ての段で、`overlaps` が 0 件 | `pnpm exec vitest run packages/dragon/test/corner-badge.test.ts`の検査`corner-badge-state-note-no-overlaps`が通る | #3187 |
| 何も書かない段を持つ状態遷移図 (packages/dragon/test/fixtures/corner-empty.dragon) の全ての段で、`overlaps` が 0 件 | `pnpm exec vitest run packages/dragon/test/corner-badge.test.ts`の検査`corner-badge-state-empty-no-overlaps`が通る | #3187 |
| 札を置く枠を持つ構成図の箱に `note` だけを書いた段 (packages/dragon/test/fixtures/corner-slot.dragon) の全ての段で、`overlaps` が 0 件 | `pnpm exec vitest run packages/dragon/test/corner-badge.test.ts`の検査`corner-badge-architecture-slot-no-overlaps`が通る | #3187 |
| 線の無い段の番号の中心が、状態遷移図と構成図と時系列図のどれでも、書き換わる箱の左上の角に在る | `pnpm exec vitest run packages/dragon/test/corner-badge.test.ts`の検査`corner-badge-centered-on-corner`が通る | #3187 |
| 中身の帯だけを書き換える線の無い段の番号は、帯の左上の角の丸みの中に在り、続く段の番号も帯の枠線に掛からず図の枠の内に在る。帯の左上の角から 4px 内側の形から変えた (#3525) | `pnpm exec vitest run packages/dragon/test/corner-badge.test.ts`の検査`corner-badge-strip-inside-corner`が通る | #3187 |
| 箱が図の左端と上端に在る 4 つの見本 (corner-note、corner-empty、corner-slot、時系列図の書き込みだけの段) で、線の無い段の番号が図の外へはみ出さない | `pnpm exec vitest run packages/dragon/test/corner-badge.test.ts`の検査`corner-badge-inside-figure`が通る | #3187 |
| 線の無い段が同じ箱か中身の帯を続けて書き換える時、後の段の番号は前の段の番号の脇に並び、全ての段で `overlaps` が 0 件。同じ角で数字を入れ替える形から、脇に並べる形に変えた (#3525) | `pnpm exec vitest run packages/dragon/test/badge-pile.test.ts`の検査`corner-badges-sit-side-by-side`が通る | #3187 |
| 重なりを知らせる文は、番号を絵柄に重ねた図で、日本語と英語の文を出す。重なりは描いた後の置き場所を書き換えて作る | `pnpm exec vitest run packages/dragon/test/overlap-notice.test.ts`の検査`overlap-message-in-both-languages`が通る | #3187 |
| 書き出しの命令が字の重ならない図を書き出す時、標準エラーに何も出さない | `pnpm exec vitest run packages/dragon/test/kind-cli.test.ts`の検査`export-quiet-without-overlaps`が通る | #3187 |
| 見本帳の部品の見本、使い方の頁の例、packages/dragon/examples の全ての見本の全ての段で、`overlaps` が 0 件のまま | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`overlaps-none-in-every-example`が通る | #3187 |
| `dragon export` に英語の見本 `order.en.json` と `--format png --lang en` を渡した時、終わり方 0 で PNG が書き出される | `pnpm test`の検査`export-english-only-png`が通る | #3212 |
| 英語の見本 10 個と、全体で止めて見せる図に全角空白 (`U+3000`) を `Noto Sans JP` の file `[117]` の他の字なしで描く図のそれぞれで、書き出した HTML が埋める字の file を Chromium で 1 つずつ読ませると、全て読める | `pnpm test`の検査`export-font-faces-all-load`が通る | #3212 |
| 撮る頁で字の file を読めない時、書き出しは読めない file の字の名前と字の範囲を名指す文で止まる。英語を渡した時の文は仮名と漢字を含まない | `pnpm test`の検査`export-names-unreadable-font`が通る | #3212 |
| 空白の類だけが入る字の file は、描く空白の類の字のほかに、同じ file の形のある字を 1 つだけ足して含む | `pnpm test`の検査`blank-font-file-adds-one-shaped-char`が通る | #3212 |
| 空白の類だけが入る字の file の `unicode-range` は、描く空白の類の字だけを載せ、足した字を載せない | `pnpm test`の検査`font-subset-range-lists-drawn-chars`が通る | #3212 |
| `renderDiagram` に `colors` を渡すと、描いた SVG の色の変数 (`--bg`、`--ink`、`--c-green` など) が渡した値になり、渡さない色は `palette` の名前の色味の値のまま残る | `pnpm test`の検査`render-colors-override-palette`が通る | #3198 |
| `mountDiagram` に同じ `colors` を渡すと、置いた図と寄って追う時の全体図の色の変数が渡した値になる | `pnpm test`の検査`player-colors-override-palette`が通る | #3198 |
| `colors` に知らない色の名前か、色の値として読めない値 (`;`、`"`、`<` などを含む値) を渡すと、描かずに、その名前を示す error を投げる | `pnpm test`の検査`render-colors-reject-unknown-or-unsafe`が通る | #3198 |
| `colors` を渡さない時は、今と同じく `palette` の名前の色味で描く | `pnpm test`の検査`render-colors-absent-keeps-palette`が通る | #3198 |
| 止め絵を選んで描いた SVG は、最後の段の形に、全ての段の線の名前と箱の中の処理を、最後の段と同じ濃さで出す (状態遷移図の過ぎた段の名前も同じ濃さになる) | `pnpm test`の検査`render-still-shows-all-labels`が通る | #3200 |
| 構成図で 1 つの箱に違う段の処理が 2 つ以上在る時、止め絵のその箱には最後の段の処理を出す | `pnpm test`の検査`render-still-box-last-action`が通る | #3200 |
| 止め絵で違う段の名前どうしが重なる時、その重なりが描いた結果の重なりの報告 (`overlaps`) に出る | `pnpm test`の検査`render-still-reports-overlaps`が通る | #3200 |
| `mountDiagram` に止めて置く設定と段の番号を渡すと、置いた時に流さず、その段の止まった形で出る | `pnpm test`の検査`player-start-paused-at-step`が通る | #3200 |
| `mountDiagram` に 1 度だけ流す設定を渡すと、最初の段から最後の段まで流して最後の段で止まり、繰り返さない。止め絵も選んでいれば、止まった図は全ての段の名前を出す | `pnpm test`の検査`player-plays-once-then-still`が通る | #3200 |
| 止め絵を選んで置いた図で途中の段へ送ると、今と同じくその段の名前だけを出す | `pnpm test`の検査`player-still-middle-step-own-labels`が通る | #3200 |
| 設定を渡さない時は、今と同じく置いた時から全ての段を繰り返し流す | `pnpm test`の検査`player-default-loops`が通る | #3200 |
| 箱の行に `[link: <飛び先>]` を書くと、原本の箱が `link` を持ち、描いた SVG のその箱が飛び先への link になる | `pnpm test`の検査`notation-box-link`が通る | #3199 |
| 段の中に `source <名前> [url: <URL>]` の行を書くと、原本の段が `sources` を持ち、読み上げの段の一覧のその段に出典の名前の link が出る。1 つの段に 2 行書くと 2 つとも出る | `pnpm test`の検査`notation-step-sources`が通る | #3199 |
| 飛び先と出典を書いた記法を原本の JSON にして記法へ書き戻すと、同じ飛び先と出典が残る | `pnpm test`の検査`notation-link-source-roundtrip`が通る | #3199 |
| 飛び先か出典の URL に、`/` で始まる path と `http://`、`https://` の URL 以外 (`javascript:` など) を書くと、行の番号を付けた誤りになる | `pnpm test`の検査`notation-link-rejects-unsafe-url`が通る | #3199 |
| 原本の JSON の検査 (JSON Schema) が、箱の `link` と段の `sources` を持つ JSON を通す | `pnpm test`の検査`schema-accepts-link-and-sources`が通る | #3199 |
| 飛び先も出典も書かない図は、今と同じく link を持たない SVG を描く | `pnpm test`の検査`notation-without-link-unchanged`が通る | #3199 |
| `fontFaces` に、`Noto Sans JP` の file の範囲が重なる字 (英字、空白、改行しない空白、`ä`) と重ならない字 (`あ`、全角空白) を渡した時、どの字も同じ字の名前の `@font-face` のうち 1 つの `unicode-range` にだけ載る | `pnpm test`の検査`font-chars-in-one-file-each`が通る | #3213 |
| `packages/dragon/examples` の英語と日本語の見本 (`.json` の 24 個) をそれぞれ HTML に書き出した時、同じ字の名前の字の file どうしで、同じ字が 2 つ以上の `unicode-range` に載らない | `pnpm test`の検査`export-font-files-do-not-overlap`が通る | #3213 |
| `order.en.json` を `--lang en` で HTML に書き出した時、埋めた字の file (woff2) の大きさの合計が 20000 byte を下回る。直す前は 28164 byte | `pnpm test`の検査`order-en-embeds-under-20kb`が通る | #3213 |
| 英語と日本語の見本の字が、範囲の重なる字の file のうち 1 つにだけ入り、全ての字の file を読める。字の振り分けは 1 字ずつ決まるので、撮る絵は重なりを外す前と変わらない | `pnpm test`の検査`export-font-files-do-not-overlap`と`font-chars-in-one-file-each`と`export-font-faces-all-load`が通る | #3213 |
| 空白の類だけが入る字の file は、描く空白の類の字のほかに同じ file の形のある字を 1 つだけ足して含み、`unicode-range` には描く空白の類の字だけを載せる | `pnpm test`の検査`blank-font-file-adds-one-shaped-char`と`font-subset-range-lists-drawn-chars`が通る | #3213 |
| 英語の見本 10 個と、全角空白だけを `[117]` の file で描く図で、書き出した HTML が埋める字の file を Chromium が全て読める | `pnpm test`の検査`export-font-faces-all-load`が通る | #3213 |
| HTML に書き出した時、形のある字が入る字の file は図で使った字だけを含み、図で描く字はどれかの字の file に入る | `pnpm test`の検査`html-export-embeds-font-subset`が通る | #3213 |
| 頁と書き出しの字が、同梱した Noto Sans JP と等幅の字を先に名指し、決めた代わりの字の並びを1度だけ持つ | `pnpm test`の検査`render-uses-bundled-fonts`が通る | #3213 #3847 |
| 型の検査、build、lint と、既存の検査の全てが通る | `bash -c 'pnpm typecheck && pnpm build && pnpm lint && pnpm exec vitest run --reporter=verbose'`が終了 0 | #3213 |
| 表を持つ9種の見本を枠の幅 321px と 565px と 778px に寄って追う図で置いた時、表 (`.dg-strip`) の左端と右端が図の幅の中に在り、全ての欄の名前と値が表の内側に在る | `pnpm test`の検査`follow-strip-whole-in-figure`が通る | #3270 |
| oauth と ccip を枠の幅 390px と 560px に寄って追う図で置いた時、表は窓の中身の動く組の外に描かれ、窓の枠と全体図の地の下に重ならずに在る | `pnpm test`の検査`follow-strip-below-window`が通る | #3270 |
| 表を持つ見本の寄って追う図で、窓の下端が表の無い図の下端を超えず、全体図も表を除いた図を映す | `pnpm test`の検査`follow-window-stops-above-strip`が通る | #3270 |
| 枠の高さを渡した寄って追う図 (oauth と ccip) で、窓と全体図と表を合わせた高さが渡した高さを超えない | `pnpm test`の検査`follow-strip-fits-height`が通る | #3270 |
| 寄って追う図の表は、欄が1行に収まる幅では題の右に欄を並べ、収まらない幅では題に1行を取って欄を左端から並べる | `pnpm test`の検査`follow-strip-wraps-by-width`が通る | #3270 |
| 表の値だけが変わる段の番号の丸は、寄って追う図では窓の中ではなく表の上に出て、窓はその段で動かない | `pnpm test`の検査`follow-strip-step-badge-on-strip`が通る | #3270 |
| 止めて見せる図の表は、図の中の今の位置と幅のまま描かれる | `pnpm test`の検査`fixed-figure-keeps-strip-in-figure`が通る | #3270 |
| 表を持たない見本の寄って追う図は、窓の幅と高さが今と同じ | `pnpm test`の検査`follow-no-strip-window-kept`が通る | #3270 |
| oauth と ccip を寄って追う図にして枠の幅 390px と 560px に置いた時、どの段でも今の段の番号の丸が窓の枠の中に全部収まる | `pnpm test`の検査`follow-window-shows-step-badge`が通る | #3270 |
| 値の表を持つ9種の見本を枠の幅 360px と 390px と 430px に寄って追う図で置いた時、全体図 (`.dg-mm-bg`) が無く、図の高さが窓と表と間の12pxを足した高さになる | `pnpm test`の検査`follow-strip-narrow-drops-overview`が通る | #3274 |
| 値の表を持つ9種の見本を枠の幅 360px と 390px と 430px に寄って追う図で置いた時、窓の幅と高さが `5e84321b` の時と同じ | `pnpm test`の検査`follow-strip-narrow-keeps-window`が通る | #3274 |
| 値の表を持つ見本 (ccip と finality と order) を枠の幅 560px と 778px に寄って追う図で置いた時、全体図が在り、図の幅と高さが `5e84321b` の時と同じ | `pnpm test`の検査`follow-strip-wide-keeps-overview`が通る | #3274 |
| 値の表を持たない見本の寄って追う図は、窓の幅と高さと図の幅と高さが今と同じ | `pnpm test`の検査`follow-no-strip-window-kept`が通る | #3274 |
| oauth と ccip を寄って追う図にして枠の幅 390px と 560px に置いた時、どの段でも今の段の番号の丸が窓の枠の中に全部収まる | `pnpm test`の検査`follow-window-shows-step-badge`が通る | #3274 |
| 飛び先を持つ図を `mountDiagram` で流すと、置いた SVG が `aria-hidden` を持たず、`role` が `group` で、図の題を `aria-label` に持つ | `pnpm exec vitest run --reporter=verbose packages/dragon/test/player.test.ts packages/dragon/test/release-records.test.ts`の検査`player-linked-figure-stays-readable`が通る | #3329 |
| 飛び先を持つ図で次の段へ送った後と止めた後も、置き直した SVG が `aria-hidden` を持たず、`role` が `group` で、図の題を `aria-label` に持つ | `pnpm exec vitest run --reporter=verbose packages/dragon/test/player.test.ts packages/dragon/test/release-records.test.ts`の検査`player-linked-figure-readable-after-replace`が通る | #3329 |
| 飛び先を持たない図を `mountDiagram` で流すと、置いた SVG が `aria-hidden="true"` を持ち、`role` と `aria-label` を持たない | `pnpm exec vitest run --reporter=verbose packages/dragon/test/player.test.ts packages/dragon/test/release-records.test.ts`の検査`player-plain-figure-hidden-from-reader`が通る | #3329 |
| package の版が 0.46.4 以上で、英語と日本語の変更履歴に日付付きの 0.46.4 の節が在り、この課題の番号の項を持つ | `pnpm exec vitest run --reporter=verbose packages/dragon/test/player.test.ts packages/dragon/test/release-records.test.ts`の検査`changelog-0-46-4-releases-readable-linked-figures`が通る | #3329 |
| 色味の一覧に`arcade`が在り、暗い頁の地と字と線と5つの色と灰が決めたことの値 (図の地`#04100a`、緑`#3cff78`、琥珀`#ff9a45`など) と一致する | `pnpm exec vitest run packages/dragon/test/arcade-palette.test.ts`の検査`arcade-palette-matches-bitsumi`が通る | #3341 |
| `arcade`の明るい頁の値は、暗い頁の値と全て同じである | `pnpm exec vitest run packages/dragon/test/arcade-palette.test.ts`の検査`arcade-light-equals-dark`が通る | #3341 |
| `arcade`は影を付けない | `pnpm exec vitest run packages/dragon/test/arcade-palette.test.ts`の検査`arcade-casts-no-shadow`が通る | #3341 |
| `arcade`を含む4つの色味の5つの色が、明るい頁と暗い頁の両方で、普通の見え方で15以上、色覚の3つの型で6以上離れる | `pnpm exec vitest run packages/dragon/test/look.test.ts`の検査`palettes-keep-cvd-separation`が通る | #3341 |
| 見本の全ての図を`arcade`で描くと、どれも描けて、SVGに`arcade`の地の色と緑が入り、ほかの3つの色味の地の色が入らない | `pnpm exec vitest run packages/dragon/test/arcade-palette.test.ts`の検査`arcade-renders-every-example`が通る | #3341 |
| 命令の`--palette arcade`で図を描ける | `pnpm exec vitest run packages/dragon/test/arcade-palette.test.ts`の検査`cli-draws-with-arcade-palette`が通る | #3341 |
| 英語と日本語のREADMEの`--palette`の行と、`docs/design/base/README.md`の色味の行が`arcade`を含む全ての色味を挙げる | `pnpm exec vitest run packages/dragon/test/arcade-palette.test.ts`の検査`docs-list-every-palette`が通る | #3341 |
| `CHANGELOG.md`と`CHANGELOG.ja.md`のUnreleasedに`arcade`の色味が載る | `pnpm exec vitest run packages/dragon/test/arcade-palette.test.ts`の検査`changelog-lists-arcade-palette`が通る | #3341 |
| 今の3つの色味 (`clear`、`paper`、`night`) の値が変わらず、既定は`paper`のままである | `pnpm exec vitest run packages/dragon/test/arcade-palette.test.ts packages/dragon/test/look.test.ts`の検査`existing-palettes-keep-their-values`と`palette-defaults-to-paper`が通る | #3341 |
| `docs/design/base/palettes.json`と`packages/dragon/src/look/palettes.json`が同じ中身である | `pnpm exec vitest run packages/dragon/test/arcade-palette.test.ts`の検査`palette-copies-match`が通る | #3341 |
| 今の図の文字の重なり、値の表、頁の大きさの検査が通る | `pnpm exec vitest run packages/dragon/test/look.test.ts apps/playground-spa/src/lib/text-overlaps.test.ts apps/playground-spa/src/lib/playground.test.ts`の検査`renderers-read-values-from-one-table`と`overlaps-none-in-every-example`と`page-bundle-within-budget`が通る | #3341 |
| 書き手が`arcade`で`packages/dragon/examples`の全ての見本を明るい頁と暗い頁で描くと、図の箱と囲みと図の枠が、右上と左下を落とした6つの頂点の形で描かれる | `pnpm exec vitest run packages/dragon/test/arcade-corners.test.ts`の検査`arcade-cuts-box-region-frame-corners`が通る | #3344 |
| 書き手が`arcade`で全ての見本を描くと、SVG に0より大きい角の丸み (`rx`) を持つ形が1つも無く、絵柄の枠やチップや札などの小さな部品は角の無い四角で描かれる | `pnpm exec vitest run packages/dragon/test/arcade-corners.test.ts`の検査`arcade-draws-no-rounded-corner`が通る | #3344 |
| `arcade`で落とす幅は8で、形の幅か高さの4分の1が8より小さい時は、その4分の1に縮める | `pnpm exec vitest run packages/dragon/test/arcade-corners.test.ts`の検査`arcade-cut-is-8-or-a-quarter`が通る | #3344 |
| 書き手が`dragon export <file> --palette arcade`で HTML を書き出すと、再生の枠は右上と左下を8落とした形で切り抜かれ、再生の釦と見どころの印は角の無い四角で描かれる | `pnpm exec vitest run packages/dragon/test/arcade-corners.test.ts`の検査`arcade-player-has-no-rounded-corner`が通る | #3344 |
| 書き手が`clear`、`paper`、`night`で全ての見本を明るい頁と暗い頁で描くと、角を落とした形が1つも無く、丸い角の形の数と半径が角の形を足す前と同じである | `pnpm exec vitest run packages/dragon/test/arcade-corners.test.ts`の検査`other-palettes-keep-rounded-corners`が通る | #3344 |
| 見本帳の部品の見本、使い方の頁の例、`packages/dragon/examples`の見本を`arcade`で描いても、字の重なりの一覧が全ての段で0件である | `pnpm exec vitest run apps/playground-spa/src/lib/text-overlaps.test.ts`の検査`overlaps-none-with-arcade-palette`が通る | #3344 #3358 |
| 色味の表 (`packages/dragon/src/look/palettes.json`) と見本帳の写し (`docs/design/base/palettes.json`) の中身が一致する | `pnpm exec vitest run packages/dragon/test/arcade-palette.test.ts`の検査`palette-copies-match`が通る | #3344 |
| 変更の一覧 (`CHANGELOG.md`、`CHANGELOG.ja.md`) の Unreleased に、`arcade`で箱の角を落とす項が在る | `pnpm exec vitest run packages/dragon/test/arcade-corners.test.ts`の検査`changelog-lists-arcade-corners`が通る | #3344 |
| 書き手が`arcade`で`packages/dragon/examples`の全ての見本を明るい頁と暗い頁で描くと、45度以上曲がる線の折れ目に曲がりの命令 (`Q`) が無く、前後の2つの区間が折れ目の点で直に交わる | `pnpm exec vitest run packages/dragon/test/arcade-bends.test.ts`の検査`arcade-draws-square-line-bends`が通る | #3358 |
| 書き手が`arcade`で全ての見本を描くと、45度より緩い曲がり (gitの枝の線、同じ箱へ戻る輪) は、今と同じ半径12 (`LOOK.edge.bend`) の丸めのまま描かれる | `pnpm exec vitest run packages/dragon/test/arcade-bends.test.ts`の検査`arcade-keeps-curves-smooth`が通る | #3358 |
| 書き手が`arcade`で全ての見本を描くと、線と矢じりの形の継ぎ目が尖り (`stroke-linejoin`が`round`でない)、絵柄 (アイコン) の線だけが丸い継ぎのまま残る | `pnpm exec vitest run packages/dragon/test/arcade-bends.test.ts`の検査`arcade-sharpens-line-and-arrow-joins`が通る | #3358 |
| 書き手が`arcade`で全ての見本を描くと、線の端は今と同じ丸い端 (`stroke-linecap: round`) のままで、点線は点のまま描かれる | `pnpm exec vitest run packages/dragon/test/arcade-bends.test.ts`の検査`arcade-keeps-round-line-ends`が通る | #3358 |
| 書き手が`clear`、`paper`、`night`で全ての見本を明るい頁と暗い頁で描くと、線の道筋と継ぎ目が線の形を変える前と同じで、折れ目も曲線も半径12で丸く曲がる | `pnpm exec vitest run packages/dragon/test/arcade-bends.test.ts`の検査`other-palettes-keep-round-bends`が通る | #3358 |
| 色味の表 (`packages/dragon/src/look/palettes.json`) と見本帳の写し (`docs/design/base/palettes.json`) の中身が一致し、どちらにも線の曲がりの欄が足されていない | `pnpm exec vitest run packages/dragon/test/arcade-palette.test.ts`の検査`palette-copies-match`が通る | #3358 |
| 変更の一覧 (`CHANGELOG.md`、`CHANGELOG.ja.md`) の Unreleased に、`arcade`で線の折れ目を直角にする項が在る | `pnpm exec vitest run packages/dragon/test/arcade-bends.test.ts`の検査`changelog-lists-arcade-bends`が通る | #3358 |
| 1 行目が図の種類の語だけの記法を読み、題の無い図として描く | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`short-reads-kind-without-title`が通る | #3438 |
| 段を 1 つも書かない図は、線 1 本を 1 段にして、書いた順に段を並べる | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`short-lines-become-steps`が通る | #3438 |
| 本文 (`say`) の無い段は線の名前を段の本文にし、名前の無い線は「A → B」を本文にする。段を書いた時も `say` を省ける | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`short-step-says-line-label`が通る | #3438 |
| 箱を 1 つも宣言しない図は、線に出た名前を出た順に箱にする | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`short-infers-boxes-in-order`が通る | #3438 |
| 箱を宣言しない図で 1 字違いの似た名前の箱が出た時、読む処理は図を描いたまま似た名前の知らせを返す。数字だけが違う名前は知らせない | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`short-notices-similar-box-names`が通る | #3438 |
| 書き出しの命令は、似た名前の知らせを標準エラーに出し、書き出したうえで終わり方 0 で終わる | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts packages/dragon/test/kind-cli.test.ts --reporter=verbose`の検査`short-cli-prints-similar-names`が通る | #3438 |
| 時系列図と構成図と状態遷移図で同じ省き方を読み、ほかの図の種類は段の外の線と宣言の無い箱を今と同じく断る | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`short-applies-to-box-line-kinds`が通る | #3438 |
| 省ける図を記法へ書き戻すと、宣言と段を省いた形で書き、読み直すと同じ原本になる | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`short-prints-back-short`が通る | #3438 |
| 段を書いた図の段の外の線と、箱を 1 つでも宣言した図の宣言の無い名前は、今と同じく誤りの行を示して断る | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`short-keeps-errors-when-written`が通る | #3438 |
| 原本の JSON を持つ 42 の見本の記法が、それぞれの原本と同じ図として読め、書き戻した記法を読み直しても同じ原本になる | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`examples-notation-matches-json`と`roundtrip-keeps-json-identical`が通る | #3438 |
| 軽い入口と script の 1 行の入口が、箱と段を書かない短い記法の図を描く | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`light-draws-short-notation`と`script-entry-draws-short-notation`が通る | #3438 |
| 4 つの README の最初の図の節と、書き方の手引きの最小の図の節が、短い書き方の例を示し、その例が読める | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`readme-first-diagram-shows-short-form`と`quick-start-shows-short-form`が通る | #3438 |
| 4 つの README の考え方の節が、AI にも記法で書かせ、読む処理の誤りの文で直させると書く | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`readme-idea-ai-writes-notation`が通る | #3438 |
| 使い方の頁が短い書き方の例を載せ、その例が読める | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`docs-short-example-parses`が通る | #3438 |
| repo の README と npm の頁の README の考え方の節は、同じ言葉の版どうしで 1 字も違わない | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`readme-idea-same-in-repo-and-npm`が通る | #3438 |
| 書き方の手引きの英語版の dragon の囲みが、全て読める | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`quick-start-en-fences-parse`が通る | #3438 |
| `.ikkan/specs/` の行が名指す検査は、全て検査の file に在る | `pnpm exec vitest run packages/dragon/test/short-notation.test.ts packages/dragon/test/notation.test.ts packages/dragon/test/notation-language.test.ts packages/dragon/test/readme-idea.test.ts packages/dragon/test/light-entry.test.ts packages/dragon/test/script-entry.test.ts packages/dragon/test/test-policy.test.ts apps/playground-spa/src/lib/short-notation-site.test.ts --reporter=verbose`の検査`spec-rows-name-existing-tests`が通る | #3438 |
| 脇道を持つ状態の図を日本語で描いた時、脇道の添え書きの2行目が「3つの状態から入れる」と出て、数と仮名の間に空白を持たない | `pnpm exec vitest run packages/dragon/test/figure-text-ja.test.ts`の検査`state-ja-side-note-has-no-space`と、`pnpm exec vitest run packages/dragon/test/state-diagram.test.ts`の検査`state-renders-side-path-top-right`が通る | #3517 |
| 時間軸の図を日本語で描いた時、目盛りの時刻の字が「0分」「6.4分」「12.8分」「19.2分」と出て、拡大の帯の列の上の時刻が「0秒」「12秒」「24秒」「36秒」と出る | `pnpm exec vitest run packages/dragon/test/time-diagram.test.ts`の検査`time-axis-labels-follow-language`と`time-zoom-repeats-boxes-per-column`が通る | #3517 |
| 時間軸の図の目盛りと区切りの名前を和文で書いた時 (`scale スロット 12s 8`と`period エポック 4`)、日本語で描いた拡大の帯の列の上の字が「スロット3200 ・ 0秒」、拡大の帯の添え書きが「4スロット」、区切りの名前が「エポック100」、区切りの範囲が「スロット3200〜3203」と出る | `pnpm exec vitest run packages/dragon/test/figure-text-ja.test.ts`の検査`time-ja-unit-names-join-without-space`が通る | #3517 |
| 配管の図のトークンの名前を和文で書いた時 (`box pt as ポイント`)、日本語で描いた槽の増減の札が「+10ポイント」と「−10ポイント」、管を流れた量の札と図の下の矢印の量が「10ポイント」と出る | `pnpm exec vitest run packages/dragon/test/figure-text-ja.test.ts`の検査`pipe-ja-amount-has-no-space`が通る | #3517 |
| 頁に置いた図を日本語で動かした時と日本語で書き出したHTMLを開いた時、読み上げの道具が読む段の一覧の名前が「{図の題}の段」と出て、題と「の段」の間に空白を持たない | `pnpm exec vitest run packages/dragon/test/figure-text-ja.test.ts`の検査`player-ja-steps-label-has-no-space`と、`pnpm exec vitest run packages/dragon/test/export-language.test.ts`の検査`export-lang-flag`が通る | #3517 |
| 英字の名札と数で日本語の読み手向けの字を作った時 (`FIGURE_TEXT.ja`の脇道の添え書き、段の一覧の名前、列の図の札の下の一言、配管の図の返した値の札、`PIPE_TEXT.ja`の畳んだ呼び出しの字)、どの字も和文と英数字の間に空白を持たない | `pnpm exec vitest run packages/dragon/test/figure-text-ja.test.ts`の検査`figure-text-ja-has-no-space-around-names`が通る | #3517 |
| 常に、英語で描いた図の字は今と同じ空白を持つ (状態の図の脇道の添え書き「Enterable from 3 states」、段の一覧の名前「Steps of {図の題}」、時間軸の図の目盛りの時刻「0 min」と列の上の字「slot 3200 · 0 s」、配管の図の量「100 USDC」) | `pnpm exec vitest run packages/dragon/test/figure-text-ja.test.ts`の検査`figure-text-en-keeps-spaces`が通る | #3517 |
| 常に、日本語で描いた図でも英字の名前と数の間の空白は残る (時間軸の図の「slot 3200」と「epoch 100」、配管の図の「100 USDC」) | `pnpm exec vitest run packages/dragon/test/figure-text-ja.test.ts`の検査`figure-text-ja-keeps-latin-spaces`が通る | #3517 |
| 常に、書き手がCLIで受け取る日本語の配置の警告の字は今のまま (`段の番号 1`、`線 a → b (段 2)`、`(幅 390 の時)`、`a1 とb2 が重なる`) | `pnpm exec vitest run packages/dragon/test/figure-text-ja.test.ts`の検査`figure-text-ja-keeps-warning-text`が通る | #3517 |
| 常に、見本の図の指紋が記録と一致する | `pnpm exec vitest run packages/dragon/test/examples-svg.test.ts`の検査`examples-svg-unchanged`が通る | #3517 |
| 英語と日本語の変更履歴の`## [0.67.0]`の節が`(#3517)`の項を持ち、その項が空白を名指し、Unreleasedにこの項が残らない | `pnpm exec vitest run packages/dragon/test/release-records.test.ts`の検査`changelog-0-67-0-figure-ja-space`が通る | #3517 |
| `dragon export`に`--lang`を渡さずに、題と`say`が日本語の状態の図 (`order.dragon`) をPNGに書き出した時、`--lang ja`で書き出したPNGとバイト単位で同じになり、脇道と始まりと終わりの字が日本語で描かれる | `pnpm exec vitest run packages/dragon/test/export-language.test.ts`の検査`export-png-without-lang-follows-japanese-text`が通る | #3516 |
| `dragon export`に`--lang`を渡さずに、題と`say`が英語の状態の図 (`order.en.dragon`) をPNGに書き出した時、`--lang en`で書き出したPNGとバイト単位で同じになる | `pnpm exec vitest run packages/dragon/test/export-language.test.ts`の検査`export-png-without-lang-keeps-english-text`が通る | #3516 |
| `dragon export`に`--lang`を渡さずに、日本語の記法 (`oauth.dragon`) と日本語の原本のJSON (`oauth.json`) をHTMLに書き出した時、頁の`lang`属性が`ja`になり、再生の釦の読み上げの名前と全体図の札が日本語で出る | `pnpm exec vitest run packages/dragon/test/export-language.test.ts`の検査`export-without-lang-follows-japanese-text`が通る | #3516 |
| `dragon export`に`--lang`を渡さずに英語の記法 (`oauth.en.dragon`) をHTMLに書き出した時、頁の`lang`属性と読み上げの名前と全体図の札が今と同じ英語で出る | `pnpm exec vitest run packages/dragon/test/export-language.test.ts`の検査`export-without-lang-is-english`が通る | #3516 |
| `dragon export`に`--lang`を渡した時は、図の字の言葉に関わらず渡した言葉で書き出す。日本語の記法に`--lang en`を渡すと英語で、英語の記法とJSONに`--lang ja`を渡すと日本語で出る | `pnpm exec vitest run packages/dragon/test/export-language.test.ts`の検査`export-lang-flag`が通る | #3516 |
| `dragon export`に`--lang`を渡さずに字の重なる日本語の図を書き出した時、標準エラーの重なりの行は今と同じ英語の文の形 (`Step 2: ... overlap`) のまま、引用する字は図に描いた日本語の字 (`"今回は通らない"`と`"脇道"`) になる | `pnpm exec vitest run packages/dragon/test/overlap-cli.test.ts`の検査`export-warns-overlaps-without-lang`が通る | #3516 |
| `dragon export`に`--lang`を渡さずに日本語の図を渡した時、命令が出す文は今と同じ英語で出る。`playwright-core`とChromiumが無い時の断り、書き出し先に書けない時の文、記法の行の誤りの文、形の誤りのある日本語のJSONを描けない時の断り (`Cannot draw the diagram:`) がこれに当たる | `pnpm exec vitest run packages/dragon/test/cli-language.test.ts packages/dragon/test/export-language.test.ts`の検査`cli-export-refusal-default-english`と`cli-cannot-create-out-dir-follows-language`と`cli-notation-errors-follow-lang`と`export-refusal-default-english`が通る | #3516 |
| `exportDiagram`に`lang`を渡さずに日本語の原本のJSON (`oauth.json`) をHTMLに書き出した時、頁の`lang`属性と頁に渡す言葉が`ja`になる | `pnpm exec vitest run packages/dragon/test/export-language.test.ts`の検査`export-diagram-without-lang-follows-japanese-text`が通る | #3516 |
| 構成図と状態遷移図の各段の止め絵で、置き場の点線の枠は運ぶ物が座っている間だけ見え、空の間は見えない | `pnpm exec vitest run packages/dragon/test/carrier-slot.test.ts`の検査`slot-frame-only-while-carrier-sits`が通る | #3518 |
| 運ぶ物を使う注文の状態の図、橋の図、支払いの図の最後の段の止め絵に空の置き場の枠が1つも見えず、運ぶ物が座っている枠だけが見える | `pnpm exec vitest run packages/dragon/test/carrier-slot.test.ts`の検査`final-still-shows-no-empty-slot`が通る | #3518 |
| 背景のブリッジの図をアーチの箱で描いた#3520の前の姿に崩れの検査を掛けると、アーチからはみ出す硬貨の枠を、硬貨が座り始める段2の1件で知らせる | `pnpm exec vitest run packages/dragon/test/layout-check.test.ts`の検査`layout-check-merges-repeated-steps`が通る | #3518 |
| 形を持つ箱の置き場に運ぶ物が一度も座らない図に`dragon check --layout`を打つと、その枠のはみ出しを知らせない | `pnpm exec vitest run packages/dragon/test/layout-check.test.ts`の検査`layout-check-skips-slot-never-held`が通る | #3518 |
| 背景のブリッジの図をアーチの箱で描いた#3520の前の姿に崩れの検査を掛けると、硬貨の枠がアーチの形からはみ出すことを1件の崩れとして出す | `pnpm exec vitest run packages/dragon/test/layout-check.test.ts`の検査`layout-check-finds-slot-outside-shape`が通る | #3518 |
| `mountDiagram`に`speed: 2`を渡して流すと、時刻の表の段2の始まりの秒の半分から0.2秒後には段2に替わって`onStep`が段2で呼ばれ、半分の0.2秒前はまだ段1にいる | `pnpm exec vitest run packages/dragon/test/player.test.ts`の検査`player-speed-option-doubles-pace`が通る | #3568 |
| 1倍で流して段2に入った後に`setSpeed(2)`を呼ぶと、段は段2のまま最初の段へ戻らず、段3の始まりまでの残りの秒の半分で段3に替わる | `pnpm exec vitest run packages/dragon/test/player.test.ts`の検査`player-set-speed-keeps-position`が通る | #3568 |
| 速さ2倍で流すと、図の動きの1周の秒と動きの今の位置が1倍の半分の秒で表され、図の動きが段の札と同じ倍率で進む | `pnpm exec vitest run packages/dragon/test/player.test.ts`の検査`player-speed-scales-motion`が通る | #3568 |
| `playOnce`と`speed: 2`を渡して流すと、1倍の時の半分の秒で最後の段の止め絵で止まる | `pnpm exec vitest run packages/dragon/test/player.test.ts`の検査`player-speed-plays-once-sooner`が通る | #3568 |
| 止めて置いた図で`setSpeed(2)`を呼んでも止まったままで、その後に`play()`を呼ぶと2倍の速さで流れる | `pnpm exec vitest run packages/dragon/test/player.test.ts`の検査`player-set-speed-while-paused`が通る | #3568 |
| `speed`か`setSpeed`に0、負の数、`Infinity`、`NaN`を渡すと`RangeError`を投げ、`setSpeed`の時は前の速さのまま流れ続ける | `pnpm exec vitest run packages/dragon/test/player.test.ts`の検査`player-speed-rejects-non-positive`が通る | #3568 |
| 英語と日本語のREADMEの再生の部品の説明が、`speed`と`setSpeed`と、受けられない値で`RangeError`を投げることを書く | `pnpm exec vitest run packages/dragon/test/player.test.ts`の検査`readme-documents-player-speed`が通る | #3568 |
| `packages/dragon/package.json`の`version`が`0.68.0`で、英語と日本語の変更履歴の`## [0.68.0]`の節が`(#3568)`の項を持ち、その項が再生の速さを名指す | `pnpm exec vitest run packages/dragon/test/release-records.test.ts`の検査`changelog-0-68-0-adds-player-speed`が通る | #3568 |
| 常に、速さを渡さずに置いた図は時刻の表の秒のとおりに段が進み、1周の後に最初の段へ戻る | `pnpm exec vitest run packages/dragon/test/player.test.ts`の検査`player-follows-real-time`と`player-loops-after-total`が通る | #3568 |
| 常に、止めて置く設定の図は置いた時に流さず、1度だけ流す設定の図は最後の段の止め絵で止まる | `pnpm exec vitest run packages/dragon/test/player.test.ts`の検査`player-start-paused-at-step`と`player-plays-once-then-still`が通る | #3568 |
| 常に、見本の図の指紋が変わらない | `pnpm exec vitest run packages/dragon/test/examples-svg.test.ts`の検査`examples-svg-unchanged`が通る | #3568 |
| 常に、AIに記法を書かせるプラグインの版が`packages/dragon/package.json`の版と同じ | `pnpm exec vitest run packages/dragon/test/notation-skill.test.ts`の検査`plugin-version-matches-package`が通る | #3568 |
| 図の高さが窓に収まる既定の見た目の時系列図 (箱4つ、段4つ) を幅390の寄って追う形に置いた時、窓は上の端に留める帯を描かず、元の箱をアイコン付きで窓に見せて横にだけ追う | `pnpm exec vitest run packages/dragon/test/follow-heads.test.ts`の検査`follow-short-sequence-shows-figure-heads`が通る | #3834 |
| 同じ図のどの段の止め絵でも、窓に映る箱の名前の行は1つだけで、留める帯の箱と元の箱を同時に窓へ映さない | `pnpm exec vitest run packages/dragon/test/follow-heads.test.ts`の検査`follow-short-sequence-single-head-row`が通る | #3834 |
| 見本と見本帳の既定の見た目の時系列図のうち幅390で寄って追う形になる図 (見本のapi.enとwalletとoauth、見本帳のcolor.sequenceとicon.sequence) と、線の範囲が帯の下に収まる高い図 (見本のretryを寄って追う形にした物) を幅390に置いた時、帯の下に元の箱が見える段は0件 | `pnpm exec vitest run packages/dragon/test/follow-heads.test.ts`の検査`follow-heads-never-doubled`が通る | #3834 |
| 線の範囲が帯の下に収まる高い図 (見本のretryを幅390で寄って追う形にした物) は、帯を留めたまま窓を元の箱の下の端から図の下の端までに詰め、窓の高さが316pxになり、窓の下を空けない | `pnpm exec vitest run packages/dragon/test/follow-strip.test.ts`の検査`follow-no-strip-window-kept`が通る | #3834 |
| 同じ箱4つの図を幅760に置いた時は今どおり止めて見せる形で、留める帯を持たない | `pnpm exec vitest run packages/dragon/test/follow-heads.test.ts`の検査`follow-short-sequence-wide-stays-fixed`が通る | #3834 |
| 高い図 (見本のoauthを幅390と560) は今どおり帯を留め、どの段でも帯が元の箱を隠す | `pnpm exec vitest run packages/dragon/test/follow-heads.test.ts`の検査`follow-heads-cover-figure-heads`が通る | #3834 |
| 高い図 (見本のoauthを幅390と560) の窓が止まる位置は今のまま変わらない | `pnpm exec vitest run packages/dragon/test/follow-heads.test.ts`の検査`follow-sequence-window-under-heads`が通る | #3834 |
| 値の表を持つ見本のpaymentを幅360で寄って追う形に置いた時の窓の大きさは、今どおり幅360と高さ320のまま変わらない | `pnpm exec vitest run packages/dragon/test/follow-strip.test.ts`の検査`follow-strip-narrow-keeps-window`が通る | #3834 |
| pipeの見た目の短い時系列図 (箱4つ、段4つ) を幅390に置いた時は、今どおり列の頭と器を帯に留め、帯の下に元の列の頭を映さない | `pnpm exec vitest run packages/dragon/test/follow-heads.test.ts`の検査`follow-pipe-look-keeps-band`が通る | #3834 |
| 既定の見た目の時系列図を寄って追う形に置いても、パイプ図の部品の列の頭と生存線の管を描かず、箱の名前は窓に1度だけ描く | `pnpm exec vitest run packages/dragon/test/pipe-port.test.ts`の検査`port-sequence-default-look-kept`が通る | #3834 |
| mindの見本wallet-uxを幅390に置いた時、親の箱が窓の端で切れる段2から段5で、段で足した枝と葉と番号の丸は全部窓に入る | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-mind-added-in-window`が通る | #3836 |
| 同じ図の段2から段5で、足した物の親と反対の側の端から窓の端までが16以下になるまで、窓を親の側へ寄せる | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-mind-slides-to-parent`が通る | #3836 |
| 同じ図の段2から段5の止め絵で、親「使いやすいウォレット」の名前を全部書いた札が、親が切れた側の窓の端に見える | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-mind-tag-names-parent`が通る | #3836 |
| 札はその段の止め絵でだけ見え、最初の段と、線の端の箱が切れない段の止め絵では見えない | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-tag-only-in-its-step`が通る | #3836 |
| sankeyの見本salaryを幅390に置いた段3で、足した帯の行き先の食費と遊びの棒と名前と量は全部窓に入り、窓の上で切れる出どころ「手取り30万円」の札が窓の上の端に見える | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-sankey-tag-on-top`が通る | #3836 |
| sankeyの見本fee-splitを幅390に置いた段3で、番号の丸と、行き先「交換所の取り分」の棒と名前と量が窓に入り、足した帯の幅の半分以上が窓に映る | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-sankey-band-in-window`が通る | #3836 |
| stateの見本subscriptionを幅390に置いた段5で、線の元「停止」は窓に全部入り、窓の外の「有料」の札は線が窓の左の端を横切る高さに見え、段の線の札「カードを直す」とどの状態の箱にも重ならない | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-state-tag-on-line`が通る | #3836 |
| stateの見本support-ticketを幅390に置いた段6で、線の両端「再開」と「完了」が窓に全部入る | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-state-both-ends`が通る | #3836 |
| repoのmindとsankeyとstateの記法のfileのうち幅390で寄って追う形になる物 (数えた時点で46件) を置いた時、線の端の箱が窓の端で切れる段のうち、その箱の名前の札が見えない段は0件 | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-every-cut-end-has-tag`が通る | #3836 |
| 同じ46件を幅390に置いた時、線の端の箱が窓から切れる幅の合計が、線の端の箱を寄せる範囲に入れない時の窓より増えた段は0件 | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-never-cut-more`が通る | #3836 |
| 線の端の箱が今の窓に全部入る段 (support-ticketの段1から段5、subscriptionの段1から段4、salaryの段1) を幅390に置いた時、窓の位置は今のままで、札を出さない | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-fitting-steps-kept`が通る | #3836 |
| 幅760で寄って追う形になるmindとstateの見本5件 (budget-app.en、dao-proposal.en、wallet-ux.en、order.en、support-ticket.en) を置いた時、全ての段の窓の位置は今のままで、札を出さない | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-wide-windows-kept`が通る | #3836 |
| 止めて置く図と、全体を止める見せ方のmindとsankeyとstateの図には札を描かない | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-no-tag-without-follow`が通る | #3836 |
| 線の端の箱を挙げない種類 (木の図の見本hd-walletと構成図の見本) を幅390に置いた時、窓は一番小さい字を縮めない倍率で決めた位置に在り、札を描かない (#4141で、窓を引くのをやめたためhd-walletの段5の窓の位置が変わった) | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-other-kinds-use-readable-window`が通る | #3836、#4141 |
| 軽い入口が最初に読むscriptのgzip後の合計が上限90,000byte以下に収まる | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-within-budget`が通る | #3836 |
| 見本帳の最初に読むscriptとCSSのgzip後の合計が上限186KB以下に収まる | `pnpm exec vitest run apps/playground-spa/src/lib/playground.test.ts`の検査`page-bundle-within-budget`が通る | #3836 |
| sankeyの見本6件(day-hours、fee-split、phone-storage、revenue、salary、token-allocation)を幅390で寄って追う形に置いた時、全体図に部品が1つ以上描かれ、どの部品も全体図の描く所に収まる | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-has-parts-day-hours`と`overview-has-parts-fee-split`と`overview-has-parts-phone-storage`と`overview-has-parts-revenue`と`overview-has-parts-salary`と`overview-has-parts-token-allocation`が通る | #3849 |
| vennの見本5件(hobbies、l2-chains、skills、wallet-dots、wallet-usage)を幅390で寄って追う形に置いた時、全体図に部品が1つ以上描かれ、どの部品も全体図の描く所に収まる | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-has-parts-hobbies`と`overview-has-parts-l2-chains`と`overview-has-parts-skills`と`overview-has-parts-wallet-dots`と`overview-has-parts-wallet-usage`が通る | #3849 |
| erの見本4件(library-loan、nft-sale、order-total、token-transfer)を幅390で、nft-saleを幅760で寄って追う形に置いた時、全体図に部品が1つ以上描かれ、どの部品も全体図の描く所に収まる | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-has-parts-library-loan`と`overview-has-parts-nft-sale`と`overview-has-parts-order-total`と`overview-has-parts-token-transfer`と`overview-has-parts-nft-sale-w760`が通る | #3849 |
| chartの見本4件(bakery-sales、device-dots、shop-funnel、wallet-onboarding)を幅390で寄って追う形に置いた時、全体図に部品が1つ以上描かれ、どの部品も全体図の描く所に収まる | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-has-parts-bakery-sales`と`overview-has-parts-device-dots`と`overview-has-parts-shop-funnel`と`overview-has-parts-wallet-onboarding`が通る | #3849 |
| cycleの見本2件(farm-year、focus-clock)を幅390で寄って追う形に置いた時、全体図に部品が1つ以上描かれ、どの部品も全体図の描く所に収まる | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-has-parts-farm-year`と`overview-has-parts-focus-clock`が通る | #3849 |
| sankeyのsalaryを幅390で置いた時、全体図に棒の数(7)と同じ数の四角の札と、帯の数(6)と同じ数の塗った帯の形が描かれる | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-sankey-bars-and-ribbons`が通る | #3849 |
| vennのhobbiesを幅390で置いた時、全体図に円の数(3)と同じ数の円が描かれ、円の塗りの濃さ(`fill-opacity`)が1より小さいので、重なった所が2つの円の色の混ざった色に見える | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-venn-translucent-discs`が通る | #3849 |
| vennのhobbiesの全体図は、円を細い四角を並べて描かず、四角の部品は名前の数(3)を超えない | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-venn-discs-not-stepped`が通る | #3849 |
| erのlibrary-loanを幅390で置いた時、全体図に表の数(3)と同じ数の地の四角と、頭の行の数(3)と同じ数の札の四角と、結びの線の数(2)と同じ数の線が描かれる | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-er-tables-heads-links`が通る | #3849 |
| chartのbakery-salesを幅390で置いた時、全体図に系列の数(2)と同じ数の折れ線と、値の在る点の数と同じ数の点が描かれる | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-chart-lines-and-points`が通る | #3849 |
| cycleのfarm-yearを幅390で置いた時、全体図に山形の数(8)と同じ数の札の四角と、戻る線の数(1)と同じ数の線が描かれる | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-cycle-segments-and-return`が通る | #3849 |
| mindのwallet-uxを幅390で置いた時、全体図の札の数と、どの札の位置と大きさも、この課題の前と同じになる | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-mind-unchanged`が通る | #3849 |
| 軽い入口で頁が最初に読むscriptのgzip後の合計が、上限の90,000byteを超えない | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-within-budget`が通る | #3849 |
| 図の種類の登録表(`KIND_FOLDERS`)のchartとpipeについて、その種類の見本を全て並べた時、寄って追う形になり得る見本は5つの幅のどれでも全体図の部品を1つ以上持つ。pipeの見本は全て寄って追う形にならない見本になり、数えない | `pnpm exec vitest run packages/dragon/test/overview-all-kinds.test.ts`の検査`overview-parts-chart`と`overview-parts-pipe`が通る | #3852 |
| 登録表のchartとpipe以外の16種類について、その種類の見本を全て並べた時、寄って追う形になり得る見本は5つの幅のどれでも全体図の部品を1つ以上持つ | `pnpm exec vitest run packages/dragon/test/overview-all-kinds.test.ts`の検査`overview-parts-architecture`と`overview-parts-checkout`と`overview-parts-cycle`と`overview-parts-er`と`overview-parts-flow`と`overview-parts-git`と`overview-parts-lineup`と`overview-parts-matrix`と`overview-parts-mind`と`overview-parts-sankey`と`overview-parts-sequence`と`overview-parts-state`と`overview-parts-time`と`overview-parts-tree`と`overview-parts-try`と`overview-parts-venn`が通る | #3852 |
| 登録表の全ての種類が見本を1件以上持ち、見本の無い種類が在る時は検査がその種類の名前を挙げて落ちる | `pnpm exec vitest run packages/dragon/test/overview-all-kinds.test.ts`の検査`overview-kinds-have-examples`が通る | #3852 |
| 1つの種類の`overview`を空にした時、検査はその種類の見本の名前と幅を全て挙げて落ちる。chartの`overview`を空の組に差し替えて数えると、chartの見本16件が全て挙がる | `pnpm exec vitest run packages/dragon/test/overview-all-kinds.test.ts`の検査`overview-parts-names-the-empty-examples`が通る | #3852 |
| 全体図の部品を数える検査と準備のfileは、絵を描く部品(`drawSvg`、`followSvg`、`mountDiagram`)とブラウザ(`playwright`、jsdom)を読まず、並べ方と種類の`overview`だけで数える | `pnpm exec vitest run packages/dragon/test/overview-all-kinds.test.ts`の検査`overview-check-reads-layouts-only`が通る | #3852 |
| `chooseView`は、pipeの図には枠の幅に依らず、原本が`view: follow`を書いても`fixed`を返す | `pnpm exec vitest run packages/dragon/test/view.test.ts`の検査`view-mode-pipe-always-fixed`が通る | #3852 |
| `chooseView`は、pipe以外の図では今どおり字の大きさと原本の`view`で見せ方を選ぶ | `pnpm exec vitest run packages/dragon/test/view.test.ts`の検査`view-mode-fixed-when-text-readable`と`view-mode-follow-when-text-too-small`と`view-mode-honors-explicit-choice`が通る | #3852 |
| 書き出しの頁の計画(`planPage`)に幅760を渡してpipeの見本`swap`を書き出す時、寄って追う絵(`followSvg`)を描かず、書き出しが選ぶ見せ方が`fixed`になる | `pnpm exec vitest run packages/dragon/test/overview-all-kinds.test.ts`の検査`overview-export-keeps-pipe-fixed`が通る | #3852 |
| 再生の部品(`mountDiagram`)は、pipeの見本`swap`を幅390の枠に置いても止めた形(`data-view="fixed"`)で見せ、全体図を描かない | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-pipe-player-stays-fixed`が通る | #3852 |
| chartの`donut`の見本`os-share`を幅320で、`staking-rewards`を幅280で寄って追う形に置いた時、全体図に部品が1つ以上描かれ、どの部品も全体図の描く所に収まる | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-has-parts-os-share-w320`と`overview-has-parts-staking-rewards-w280`が通る | #3852 |
| `os-share`を幅320で、`staking-rewards`を幅280で置いた時、全体図に、最後の段で値を持つ項目の数と同じ数の塗った輪の区切り(`path.dg-mm-area`)と、凡例の行の数と同じ数の札(`rect.dg-mm-card`)が描かれる。最初の項目の輪の区切りは12時の向きから時計回りに始まる | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-chart-donut-ring-and-legend`が通る | #3852 |
| #3849で直した22件の全体図と、種類ごとの全体図の部品と、mindの`wallet-ux`の全体図は今のまま変わらない | `pnpm exec vitest run packages/dragon/test/follow-overview.test.ts`の検査`overview-has-parts-salary`と`overview-has-parts-nft-sale-w760`と`overview-sankey-bars-and-ribbons`と`overview-venn-translucent-discs`と`overview-er-tables-heads-links`と`overview-chart-lines-and-points`と`overview-cycle-segments-and-return`と`overview-mind-unchanged`が通る | #3852 |
| 図の字の並びは1つだけで、`--sans`は`"Noto Sans JP Variable","Noto Sans JP","Noto Sans CJK JP",Arial,"Hiragino Kaku Gothic ProN","Hiragino Sans","Yu Gothic",Meiryo,sans-serif`、`--mono`は`"JetBrains Mono Variable","JetBrains Mono",Menlo,Consolas,"Liberation Mono","Courier New",monospace`の順に並ぶ。別の並びを持つ`FONT_STACK_VARS`は無い | `pnpm exec vitest run packages/dragon/test/look.test.ts`の検査`font-stack-order-matches-decision`が通る | #3847 |
| 描いたSVGは、書き出すSVGも含めて、`--sans`と`--mono`を決めた並びで1度だけ名指し、字を使う所はどれもその変数を読む | `pnpm exec vitest run packages/dragon/test/look.test.ts`の検査`render-uses-bundled-fonts`が通る(今ある検査を書き換える) | #3847 |
| 帯の付かない再生の部品の帯の`style`が、`--sans`と`--mono`を決めた並びで持つ | `pnpm exec vitest run packages/dragon/test/embed-bar.test.ts`の検査`player-bar-font-has-fallback-stack`が通る | #3847 |
| 同梱した字を読まず、Noto Sans JPも無い形の頁をChromiumで開くと、図の字と帯の題と説明文がどれも明朝とTimesで描かれず、計算した`font-family`が`sans-serif`か`monospace`で終わる | `pnpm exec vitest run packages/dragon/test/embed-bar.test.ts`の検査`gothic-without-noto`が通る | #3847 |
| 同梱した字を読む頁では、図の字と帯の字がNoto Sans JPとJetBrains Monoだけで描かれる | `pnpm exec vitest run packages/dragon/test/embed-bar.test.ts`の検査`same-font-with-noto`が通る | #3847 |
| 使い方の頁、packageのREADMEの英語と日本語、プラグインの文書は、同梱の字を読まない頁では代わりのゴシックで描かれ、字の幅が数px違うことがあると書く。仕様`.ikkan/specs/diagram-core.md`の`render-uses-bundled-fonts`を名指す2行は「端末の字に落ちない」と書かない | `pnpm exec vitest run packages/dragon/test/embed-bar.test.ts`の検査`docs-describe-gothic-fallback`が通る | #3847 |
| 帯つきの図の字の並びは`sans-serif`で終わる | `pnpm exec vitest run packages/dragon/test/embed-bar.test.ts`の検査`diagram-font-has-fallback-stack`が通る | #3847 |
| 止めて置く図の字の並びは`sans-serif`と`monospace`で終わる | `pnpm exec vitest run packages/dragon/test/still-figure.test.ts`の検査`still-figure-font-has-fallback-stack`が通る | #3847 |
| 字の file を読めない頁でHTMLに書き出すと、字の名前と範囲を名指して断る | `pnpm exec vitest run packages/dragon/test/capture.test.ts`の検査`capture-html-refuses-unreadable-font`が通る | #3847 |
| ブラウザで書き出すHTMLは、字の`@font-face`のほかは`dragon export`のHTMLと同じになる | `pnpm exec vitest run packages/dragon/test/capture.test.ts`の検査`capture-html-matches-export`が通る | #3847 |
| 見本の指紋の記録`packages/dragon/test/fixtures/examples-svg.json`は、SVGの指紋1926件だけを書き直し、置き場所の指紋1926件、時刻の指紋1926件、読んだ原本の指紋574件は変えずに、検査が通る | `pnpm exec vitest run packages/dragon/test/examples-svg.test.ts`の検査`examples-svg-unchanged`が通る | #3847 |
| 見本の読んだ原本のJSONの鍵の順は変わらない | `pnpm exec vitest run packages/dragon/test/examples-svg.test.ts`の検査`parsed-json-key-order-unchanged`が通る | #3847 |
| jsDelivrの1行の入口が最初に読むscriptは、gzipで90,000byte以下のままである | `pnpm exec vitest run packages/dragon/test/script-entry.test.ts`の検査`script-entry-within-budget`が通る | #3847 |
| 見本帳の頁が最初に読むscriptとCSSは、gzipで186KB以下のままである | `pnpm exec vitest run apps/playground-spa/src/lib/playground.test.ts`の検査`page-bundle-within-budget`が通る | #3847 |
| 日本語を含まない線の札のうち、コードの印を持たず数で始まらない札 (`Approve`、`Re-run every transaction in the EVM`) を、日本語の札と同じ字 (`TYPE.labelJa`、太さ650) で描く | `pnpm test`の検査`prose-label-drawn-in-sans`が通る | #3850 |
| `()`、`_`、`/`、`0x`、語の中の大文字のどれかを持つ札 (`transfer(Bob, 100)`、`eth_sendRawTransaction`、`GET /me`、`0x3f9a…c21e`、`CCIPMessageSent`) を、今と同じ等幅の字 (`TYPE.label`) で描く | `pnpm test`の検査`code-label-stays-mono`が通る | #3850 |
| 数で始まる札 (`200 OK`、`15%`) を、今と同じ等幅の字で描く | `pnpm test`の検査`number-label-stays-mono`が通る | #3850 |
| backtickで囲んだ札 (例えば`git rebase main`を囲んだ札) を、記号の有無に依らず等幅の字で描き、囲みのbacktickを描かない | `pnpm test`の検査`backticked-label-drawn-mono-without-backticks`が通る | #3850 |
| 日本語を含む札を、今と同じ字 (`TYPE.labelJa`) で描く | `pnpm test`の検査`japanese-label-stays-sans`が通る | #3850 |
| 札の幅を、選んだ字の幅で見積もる。地の文の札は等幅でない字の幅、backtickで囲んだ札は囲みを外した字の幅で計る | `pnpm test`の検査`label-width-measured-in-chosen-font`が通る | #3850 |
| 時系列図、構成図、流れ図、状態遷移図、木の図、枝分かれの図の線の札と、流れ図と状態遷移図の側道の札が、同じ決まりで字を選ぶ | `pnpm test`の検査`label-font-rule-in-every-kind`が通る | #3850 |
| 配管の図の置き場所は今と変わらない | `pnpm test`の検査`pipe-layout-matches-recorded-fingerprints`が通る | #3850 |
| 見本の`git rebase main`の札4件と`git switch main`の札2件をbacktickで囲み、等幅の字のまま描く | `pnpm test`の検査`examples-git-commands-stay-mono`が通る | #3850 |
| 記法の説明 (`plugins/dragon/skills/dragon/references/notation.md`、`packages/dragon/README.md`、`packages/dragon/README.ja.md`、`docs/design/base/GRAMMAR.md`) に、札の字の決まりと、backtickで囲むと等幅で描くことを書く | `pnpm test`の検査`docs-explain-label-font`が通る | #3850 |
| `CHANGELOG.md`と`CHANGELOG.ja.md`に#3850の項がある | `pnpm test`の検査`changelog-lists-label-font`が通る | #3850 |
| 日本語を含まない`strip`の値のうち、コードの印を持たず数で始まらない値(`refunded`、`back on shelf`、`Stopped on a conflict`)を、日本語の値と同じ字(`TYPE.fieldValueJa`)で描く | `pnpm test`の検査`prose-strip-value-drawn-in-sans`が通る | #3856 |
| 英字と数字が混ざる3字以上の語を持つ値(`B 8b04f71`、`e5f8, 7a21, 6f53`、`tx3`)と、途中で切った値(`Splx…`)を、今と同じ等幅の字(`TYPE.fieldValue`)で描く | `pnpm test`の検査`hash-strip-value-stays-mono`が通る | #3856 |
| `v`で始まる版(`v2.4.0`)と、英字と数に挟まれた`/`を持つ道(`m/44'/60'/0'`)を、今と同じ等幅の字で描く | `pnpm test`の検査`version-and-path-strip-value-stay-mono`が通る | #3856 |
| 線の札の印を持つ値(`C' (detached)`、`0x9f3c…a1`、`SUCCESS`)と数で始まる値(`4,980 yen`、`0 min`)を、今と同じ等幅の字で描く | `pnpm test`の検査`code-strip-value-stays-mono`が通る | #3856 |
| backtickで囲んだ値(例えば`main`を囲んだ値)を、印の有無に依らず等幅の字で描き、囲みのbacktickを描かない | `pnpm test`の検査`backticked-strip-value-drawn-mono-without-backticks`が通る | #3856 |
| 日本語を含む値を、印があっても今と同じ字(`TYPE.fieldValueJa`)で描く | `pnpm test`の検査`japanese-strip-value-stays-sans`が通る | #3856 |
| 値の欄の幅と、値の右に置く札(`tag`)の位置を、選んだ字の幅で見積もる。backtickで囲んだ値は囲みを外した字の幅で計る | `pnpm test`の検査`strip-value-width-measured-in-chosen-font (%s)`が通る | #3856 |
| 足した4つの印で線の札の字は変わらず、見本の`send 0.05 WETH`と`passed 2/3`の札は地の文の字のまま描く | `pnpm test`の検査`added-signs-keep-label-fonts`が通る | #3856 |
| 見本の値をbacktickで囲み、等幅の字のまま描く。枝の付け替えの図の`HEAD`の`main`と`feature`(16か所)、まとめる図のcommitの名前(6か所)、HDウォレットの図の道の始まりの`m`(2か所)、部品の図の`HEAD`の`main`(2か所)の26か所 | `pnpm test`の検査`examples-strip-names-stay-mono`が通る | #3856 |
| 記法の説明(`plugins/dragon/skills/dragon/references/notation.md`、`packages/dragon/README.md`、`packages/dragon/README.ja.md`、`docs/design/base/GRAMMAR.md`)に、`strip`の値の字の決まりと、backtickで囲むと等幅で描くことを書く | `pnpm test`の検査`docs-explain-strip-value-font`が通る | #3856 |
| `CHANGELOG.md`と`CHANGELOG.ja.md`に#3856の項がある | `pnpm test`の検査`changelog-lists-strip-value-font`が通る | #3856 |
| 止めて見せる図を元の幅より広い枠に置いた時、図は元の幅より大きく描かれず、枠の真ん中に置かれる | `pnpm exec vitest run packages/dragon/test/fixed-view-size.test.ts` check `fixed-figure-not-wider-than-layout` passes | #3934 #3938 |
| 縦に長い手順の図 (skillの資料の例の`flow The checks at the desk`) を幅728pxの枠で描くと、箱の名前の字が13px以下になる | `pnpm exec vitest run packages/dragon/test/fixed-view-size.test.ts` check `tall-flow-text-stays-natural-size` passes | #3934 |
| 見せ方を選ぶ`chooseView`が返す字の大きさは、枠が広くても箱の名前の元の字の大きさを超えない | `pnpm exec vitest run packages/dragon/test/fixed-view-size.test.ts` check `choose-view-text-capped-at-natural` passes | #3934 |
| 寄って見せる図は、枠の高さに収まる今の形のまま | `pnpm exec vitest run packages/dragon/test/follow-fit-height.test.ts` check `follow-figure-fits-frame-height` passes | #3934 |
| 狭い枠の縦に長い図は、今と同じく全体図を出さない | `pnpm exec vitest run packages/dragon/test/follow-fit-height.test.ts` check `narrow-tall-figure-drops-overview` passes | #3934 |
| 枠の高さを渡さない時の見せ方は、今と同じく幅で決まる | `pnpm exec vitest run packages/dragon/test/follow-fit-height.test.ts` check `view-by-width-without-fit-height` passes | #3934 |
| 止めて見せる図の札は、今と同じく配置の位置に合う | `pnpm exec vitest run packages/dragon/test/follow-heads.test.ts` check `fixed-view-cards-match-layout` passes | #3934 |
| 見本帳の見本の図のSVGは、今と同じ形のまま | `pnpm exec vitest run packages/dragon/test/examples-svg.test.ts` check `examples-svg-unchanged` passes | #3934 |
| 場面を持つ縦に長い手順の図を元の幅より広い枠に置いた時、場面ごとの図は元の幅 (`--dg-w`) を上限として渡される | `pnpm exec vitest run packages/dragon/test/fixed-view-size.test.ts` check `scene-figures-not-wider-than-layout` passes | #3938 |
| 場面を並べて見せる図は、印刷の形で全ての場面を最後の段の形で積む | `pnpm exec vitest run packages/dragon/test/scenes.test.ts` check `scenes-print-stacks-all-at-last-step` passes | #3938 |
| 幅360pxで課題の最小の状態の図の段4を開くと、線の先の「失敗」の箱と「失敗する」の札が窓の中に在る | `pnpm exec vitest run packages/dragon/test/follow-zoom.test.ts`の検査`follow-zoom-state-target-in-window`が通る | #3871 |
| 幅360pxで課題の最小の構成図の段3を開くと、線の先の「記録」の箱と「記録する」の札が窓の中に在る | `pnpm exec vitest run packages/dragon/test/follow-zoom.test.ts`の検査`follow-zoom-architecture-target-in-window`が通る | #3871 |
| 段で動く物が今の大きさの窓に収まらない段でも、窓は一番小さい字が10.5pxを割る倍率まで引かない (課題の3つの図、幅360pxと390px。#4141で、窓を引いて図を縮める形から変えた) | `pnpm exec vitest run packages/dragon/test/follow-zoom.test.ts`の検査`follow-zoom-wide-steps-stop-at-readable`が通る | #3871、#4141 |
| 窓を引いた段でも、窓に映る一番小さい字は読める大きさ (`READABLE_PX`、10.5px) を下回らない (#4141で箱の名前の字から変えた) (課題の3つの図と、寄って追う形になる全ての見本、幅360pxと390px) | `pnpm exec vitest run packages/dragon/test/follow-zoom.test.ts`の検査`follow-zoom-never-below-readable`が通る | #3871 |
| 幅360pxで課題の最小の構成図の段3を開くと、窓の端で切れる線の元の「呼ぶ側」の箱に、名前を書いた札を窓の枠の内に出す | `pnpm exec vitest run packages/dragon/test/follow-zoom.test.ts`の検査`follow-zoom-architecture-cut-source-gets-tag`が通る | #3871 |
| 幅360pxで課題の最小の木の図の段2を開くと、番号の丸に近い側の足した枝が窓の中に在り、窓の端で切れる足した枝には名前を書いた札を窓の枠の内に出す | `pnpm exec vitest run packages/dragon/test/follow-zoom.test.ts`の検査`follow-zoom-mind-cut-branches-get-tags`が通る | #3871 |
| 寄って追う形の全体図に出す今見ている所の枠は、窓が映す図の広さと同じ比で大きさが変わり、窓は一番小さい字が10.5pxを割る倍率まで引かない (#4141で、窓を引くのを一番小さい字で止める形に変えた) | `pnpm exec vitest run packages/dragon/test/follow-zoom.test.ts`の検査`follow-zoom-overview-frame-matches-readable-scale`が通る | #3871、#4141 |
| 段で動く物が今の大きさで窓に収まる段は窓を引かず、今と同じ所に止まる。窓を引いた段の次の収まる段は、元の大きさに戻る | `pnpm exec vitest run packages/dragon/test/follow-zoom.test.ts`の検査`follow-zoom-fitting-steps-unchanged`が通る | #3871 |
| 時系列図の窓は、段で動く物が収まらない段でも引かない | `pnpm exec vitest run packages/dragon/test/follow-zoom.test.ts`の検査`follow-zoom-sequence-never-zooms`が通る | #3871 |
| 線の端の箱が窓に収まる段は、窓を寄せ直さず今の所に止まる | `pnpm exec vitest run packages/dragon/test/follow-ends.test.ts`の検査`follow-ends-fitting-steps-kept`が通る | #3871 |
| oauthの書き出したHTMLを幅360、390、430、600pxで開いた狭い帯で、段の番号が題と同じ段の左端に出て、題の欄が帯の中身の幅の8割以上を使う | `pnpm exec vitest run packages/dragon/test/export.test.ts --reporter=verbose` check `html-export-narrow-caption-stacks-body` passes | #4035 |
| oauthの書き出したHTMLを幅800pxと1280pxで開いた広い帯は、釦を題の行の右に置き、説明文を題の下に置く | `pnpm exec vitest run packages/dragon/test/export.test.ts --reporter=verbose` check `html-export-wide-caption-one-row` passes | #4035 |
| guideの頁を幅900pxで開いた時、段の数を隠した狭い帯の題は、本文と同じ左端から始まる | `pnpm exec vitest run packages/dragon/test/page-guide.test.ts --reporter=verbose` check `guide-figure-title-starts-at-body-edge` passes | #4035 |
| 説明の頁の図の再生の帯は、01/03のような段の数を出さない | `pnpm exec vitest run packages/dragon/test/page-guide.test.ts --reporter=verbose` check `guide-figure-hides-step-count` passes | #4035 |
| 紙と墨の明るい表示で、青の役の線と塗りが`#26706e`、字が`#1a504f`になる | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `paper-light-blue-role-is-teal` passes | #4057 |
| 紙と墨の暗い表示で、青の役の線と塗りが`#86d0cc`、字が`#a3dcd9`になる | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `paper-dark-blue-role-is-pale-teal` passes | #4057 |
| 色味も色も書かない区画を持つ図を描くと、1番目の区画と説明の印の丸が青の役の色を読み、図の色の変数がその値に`#26706e`を持つ | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `paper-figure-draws-teal-first` passes | #4057 |
| 5つの色味の明暗それぞれで、区画に配る5色は通常の見え方で差が15以上、色覚の違う3つの見え方で差が6以上ある | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `palettes-keep-cvd-separation` passes | #4057 |
| 紙と墨の青の役でない値と、澄んだ色、夜の計器、紺と生成りの値は変わらない | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `existing-palettes-keep-their-values` passes | #4057 |
| 見本帳の色の表の写しが、本体の色の表と同じ値を持つ | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `palette-copies-match` passes | #4057 |
| 色味を指定せずに描くと、紙と墨で描く | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `palette-defaults-to-paper` passes | #4057 |
| 色味の名前を属性`data-palette`で名指した止めて置く塊 (`data-still`) を頁に置くと、その色味で描き、`paper`を名指した図の色の変数は青の役に`#26706e`を持つ | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `page-still-block-reads-palette` passes | #4057 |
| 色味の名前を`data-palette`で名指した止めて置く塊を`dragon embed`で埋めると、その色味で描く | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `embed-still-block-reads-palette` passes | #4057 |
| 説明の頁 (`layout: guide`) で章を開くと、頭の地図の止め絵は紙と墨の色味で描かれ、青の役に`#26706e`を持つ | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `guide-map-still-uses-paper` passes | #4057 |
| `README.md`と`README.ja.md`とdragonのスキルの`references/embed.md`が、止めて置く塊の`data-palette`の書き方を持つ | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `still-palette-documented` passes | #4057 |
| 色味を名指さない止めて置く塊は、手書き風の既定の色味で描く | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `page-still-block-defaults-to-handwritten` passes | #4057 |
| 色味に無い名前を`data-palette`で名指した止めて置く塊は、名指さない時と同じ既定の色味で描く | `pnpm exec vitest run packages/dragon/test/look.test.ts packages/dragon/test/arcade-palette.test.ts packages/dragon/test/page-step.test.ts packages/dragon/test/page-guide.test.ts --reporter=verbose` check `page-still-block-ignores-unknown-palette` passes | #4057 |
| 競りの見本 (`auction.json`) を澄んだ色味、紙と墨、夜の明るい表示と暗い表示で描いた線の道筋と継ぎ目と端の指紋が、線の形を変える前の記録と同じになり、記録は帯の間の印を消した今の描き方の値を持つ | `pnpm exec vitest run packages/dragon/test/arcade-bends.test.ts` check `other-palettes-keep-round-bends` passes | #4076 |
| 線の形を変える前の記録を読む所の注釈が、競りの見本の値を#4060で帯の間の印を消した描き方で取り直したことと、#4076の番号を書く | `pnpm exec vitest run packages/dragon/test/arcade-bends.test.ts` check `bends-record-notes-lane-mark-retake` passes | #4076 |
| 線の形を変える前の記録は、今と同じく全ての見本の値を持つ | `pnpm exec vitest run packages/dragon/test/arcade-bends.test.ts` check `bends-record-lists-every-example` passes | #4076 |
| 角を落とさない色味の箱の角は、今と同じく角の記録と同じ丸みを保つ | `pnpm exec vitest run packages/dragon/test/arcade-corners.test.ts` check `other-palettes-keep-rounded-corners` passes | #4076 |
| 全ての見本と部品の図のSVGの指紋は、今の記録と同じ | `pnpm exec vitest run packages/dragon/test/examples-svg.test.ts` check `examples-svg-unchanged` passes | #4076 |
| 道具より新しい版の原本を`validateDiagram`に渡した時、`ok: false`を返し、`readDiagram`と同じ場所 (`/version`) と同じ誤りの文で断る。英語と日本語のどちらを渡しても同じ | `pnpm exec vitest run packages/dragon/test/version.test.ts --reporter=verbose` check `validate-rejects-newer-than-tool` passes | #4135 |
| 今の版の原本と版1の原本を`validateDiagram`に渡した時、今と同じ結果 (通る原本は`ok: true`、形の誤りは同じ場所と文) を返す | `pnpm exec vitest run packages/dragon/test/version.test.ts --reporter=verbose` check `validate-keeps-current-and-version-1` passes | #4135 |
| 道具より新しい版の原本を`readDiagram`に渡した時、今と同じく描かずに版の番号を示して断る | `pnpm exec vitest run packages/dragon/test/version.test.ts --reporter=verbose` check `version-rejects-newer-than-tool` passes | #4135 |
| 5つの色味 (clear、paper、night、arcade、sea) の明るい側と暗い側の全てで、字の色 (`ink`、`ink2`、`mute`、`t-`で始まる6色、`coint`、`carry`) と地の色 (`page`、`bg`、`surf`、`sunk`) の全ての組のコントラストが4.5以上 | `pnpm exec vitest run packages/dragon/test/look.test.ts --reporter=verbose` check `palettes-text-contrast-at-least-4-5` passes | #4140 |
| 5つの色味の明るい側と暗い側の全てで、試す図と判定の表の見本を描いた頁を`axe-core`の規則`color-contrast`で調べると、違反が0件 | `pnpm exec vitest run packages/dragon/test/palette-contrast-browser.test.ts --reporter=verbose` check `axe-color-contrast-try-and-judge` passes | #4140 |
| 色を直した後も、全ての色味の明暗それぞれで、色覚の型を模した2色の差と通常の見え方の差が今の下限を満たす | `pnpm exec vitest run packages/dragon/test/look.test.ts --reporter=verbose` check `palettes-keep-cvd-separation` passes | #4140 |
| 描き方のfileは色と字の大きさを直に書かず、値の表から読む | `pnpm exec vitest run packages/dragon/test/look.test.ts --reporter=verbose` check `renderers-read-values-from-one-table` passes | #4140 |
| 幅390と320の頁で全ての見本 (日本語と英語) を再生の部品で描くと、図の中の一番小さい字 (字の大きさに画面への縮尺を掛けた値。隅の全体図、隠れた字、出てくる途中の動きの字を除く) が10.5px以上 | `pnpm exec vitest run packages/dragon/test/narrow-text-browser.test.ts --reporter=verbose` check `narrow-figures-keep-text-at-least-10-5px` passes | #4141 |
| 見せ方を選ぶ関数 (`chooseView`) は、全体を枠へ収めた時に図の中の一番小さい字が10.5pxを割る図に、寄って追う形を返す | `pnpm exec vitest run packages/dragon/test/fixed-view-size.test.ts --reporter=verbose` check `choose-view-follows-when-smallest-text-under-10-5` passes | #4141 |
| 配管の図は、枠が狭い時、図の中の一番小さい字が10.5px以上に見える倍率で始める | `pnpm exec vitest run packages/dragon/test/fixed-view-size.test.ts --reporter=verbose` check `pipe-starts-at-zoom-for-smallest-text` passes | #4141 |
| 縮めずに収まる幅 (図の幅以上) では、今と同じく全体を止めて見せ、元の幅より大きく描かない | `pnpm exec vitest run packages/dragon/test/fixed-view-size.test.ts --reporter=verbose` check `choose-view-text-capped-at-natural` passes | #4141 |
| 書き手が原本の`view`で決めた図と、寄って追う形にしない種類 (判定の表) と、場面を持つ図は、今と同じく書き手の決めた形と止めた形で見せる | `pnpm exec vitest run packages/dragon/test/fixed-view-size.test.ts --reporter=verbose` check `choose-view-keeps-author-and-fixed-kinds` passes | #4141 |
| 図の幅より狭い枠は、説明の頁の幅でも一番小さい字で見せ方を決める。見せ方を書かない注文の図は、元の幅の枠では全体を止めて見せ、幅720pxの枠では寄って追う | `pnpm exec vitest run packages/dragon/test/state-diagram.test.ts --reporter=verbose` check `order-chooses-view-from-smallest-text` passes | #4141 |
| 寄って追う窓は、段で動く物が窓に収まらない段でも、窓に映る一番小さい字が10.5pxを割る倍率まで引かない (課題の3つの図と、寄って追う形になる全ての見本、幅360pxと390px) | `pnpm exec vitest run packages/dragon/test/follow-zoom.test.ts --reporter=verbose` check `follow-zoom-never-below-readable` passes | #4141 |
| 幅600pxの枠で横に並べた試す図を寄って追う見せ方で再生すると、チップが待ち行列へ入る段の窓は字を縮めず、待ち行列の四角の一部を映す | `pnpm exec vitest run packages/dragon/test/interactive-side.test.ts --reporter=verbose` check `interactive-side-follow-keeps-text-readable-when-queue-does-not-fit` passes | #4141 |
| 列の図のボードは、帯を積んでも一番小さい字が10.5pxを割る幅324の枠では寄って追い、割らない幅390の枠では全体を止めて見せる | `pnpm exec vitest run packages/dragon/test/lineup-board.test.ts --reporter=verbose` check `lineup-board-narrow-stacks-lanes` passes | #4141 |
| 列の図の駅の流れも、一番小さい字が10.5pxを割る幅324の枠では寄って追い、割らない幅390の枠では全体を止めて見せる | `pnpm exec vitest run packages/dragon/test/lineup-stations.test.ts --reporter=verbose` check `lineup-stations-narrow-runs-down` passes | #4141 |
| `fitWide`と`fitNarrow`を渡した配管の図は、携帯の幅の枠では図の中の一番小さい字が10.5px以上になる幅で始める | `pnpm exec vitest run packages/dragon/test/pipe-layout-quality.test.ts --reporter=verbose` check `pipe-fit-wide-keeps-readable-text` passes | #4141 |
