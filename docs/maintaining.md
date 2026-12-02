# 管理者向けの決まり

dragon を管理する人 (と、管理を手伝う AI) が使う決まりを置く。
直しを送る人向けの手順は [`CONTRIBUTING.ja.md`](../CONTRIBUTING.ja.md) にある (英語は [`CONTRIBUTING.md`](../CONTRIBUTING.md))。

## 関係する検査だけを回す

課題ごとには、変えた file に関係する検査だけを `pnpm test:related` で回す (#3381)。
命令は、既定の枝から分かれた後の変更を、commit していない変更とまだ追っていない file も含めて読み、それを確かめる検査の file を選ぶ。
選び方は `scripts/test-related.mjs` の冒頭にあり、import でたどれない材料は `test-support/related-table.json` が検査の file へ結ぶ。
回す前に、選んだ検査の file の名前と数を出す。

実装のstepの関門は、テストを書くstepで記録した命令だけを回し、`.ikkan/checks.md`の欄`届く検査`は`無し`にする (本人が2026-11-21に決めた、#3813)。
管の図の中心のfileを変えると関係する検査が全ての検査に近い数になり、1回5分の上限の中で回り切らずに関門が止まるため。
変えた所を読むほかの検査は、版を出す前に配る前の関門が回す一式が確かめる。

広く確かめたい時は、手でpackageをbuildしてから`pnpm typecheck`と`pnpm test:related`をこの順に回す。
検査はbuildした`dist`を読み、`pnpm test:related`はbuildしないので、buildを先に回す。
`pnpm test:related`が起こすvitestは検査のfileの型を見ないため、`pnpm typecheck`も回す (#3730)。
型の検査も検査のfileが読む`dist`の型の定義を読み、`dist`が無いと`TS2307`で落ちるので、buildの後に回す。

どの規則にも当たらない file を変えた時は、命令は検査を回さずにその file の名前を出して止まる。
検査が読む file なら、検査の file から import するか path を字で書く。
検査が読まない file なら、表の `materials` に理由と共に足す。

検査の file を手で選んで回さない。
手で選ぶと、変えた file を読む検査を見落とす。
`#2602` では、例を 1 つ直した時に例の実物を読む検査を選び損ね、取り込んだ後に赤が 3 度残った。

一式は、版を出す前の配る前の関門で 1 回だけ回す。
配る前の関門 (`deployable.sh --since v<前の版>`) は `.ikkan/checks.md` の配る前の 7 つの欄を回し、テストは `配る前のテスト` の欄が package の検査 (`packages/`) を `--shard=1/3`、`--shard=2/3`、`--shard=3/3` の 3 回、見本帳の検査 (`apps/`) を 1 回、合わせて 4 回の vitest に分けて回す (#3589、#3946、#4079)。
1 回の vitest で全てを回すと、別の作業で機械が混んだ時に 1 回の実行の上限 (5 分) を超え、0.63.0 を出す時に残りを回さずに 2 度止まった (#3463)。
package の検査も、検査の file が 198 まで増えると 1 回で 293 秒かかり、混んだ時は 5 分を超えて 0.80.1 を出す時に 3 度止まった (#3946)。
2 回に分けた後も、ほかの会話が同じ機械で検査を回す時は 2 回目が 5 分を超え、0.91.0 を出す時に 4 度止まったので、3 回に分けた (#4079)。
準備の段 (`globalSetup`) は回す file の一覧を `test-support/run-specs.ts` から読み、分けたそれぞれの回で、その回に回す file だけを準備する。
版を出す課題は照合の step を持たない線で進め、照合と配る前の関門で同じ中身へ一式を 2 度回さない。
課題の受入条件に、一式が通るという行を足さない。

### 時間の上限

1 件の検査とその前後処理は 10 秒、1 回の実行は 5 分で止まり、超えた検査の名前が出る (`test-support/limits.ts`)。
検査が作る一時フォルダは実行ごとの 1 つのフォルダに入り、実行の終わりに丸ごと消える (`test-support/run-tmp.ts`、#3587)。
検査の中で `tmpdir()` の下に作ったフォルダは、検査の file で消さなくても残らない。
止められて消せなかった分は、次の実行が消す。
検査が自分で書いた上限も、10 秒より長くは待たない。
上限を超えた検査は、上限を緩めずに、外すか速くする。
外した検査は `docs/removed-tests.md` に、外した理由と同じ守りを担う残りの検査と共に書く。

`pnpm test:related` の実行が 5 分で止まった時は、終わっていない file だけを次の実行で回し、全部が回るまで続ける (#3386)。
機械が混むと、file を多く選んだ回は 5 分に収まらないため。
続きの実行で終わっていない file が減らなかった時は、そこで止まって残った file の名前が出るので、その file を速くする。

## 残作業の数え方

この repo の残作業は **GitHub の Issue と PR** で数える。 片方だけ見ると残作業が見えない。
取り込まれていない PR は、対応する Issue を閉じていても終わっていない作業にあたる。

「残りゼロ」 と判断する前に、両方を実測する。

```bash
gh issue list -R cardene777/dragon --state open --limit 200; echo "終了コード $?"
gh pr list -R cardene777/dragon --state open --limit 200; echo "終了コード $?"
```

`--limit` を省くと **30 件で黙って打ち切られる**。 返ってきた件数が `--limit` と同じなら
まだ先があるので、上限を上げて数え直す。

### 数えられなかった時

**出力が空でも 0 件とは限らない。** 開いているものが 0 件の時も、`gh` が失敗した時も、
標準出力は空になる。 見分けられるのは終了コードだけで、0 なら数えられている。

0 以外の終了コードは、実測で次の形で出た。

| 終了コード | 理由 | 標準エラーに出る文 |
|---|---|---|
| 4 | 未認証 | `To get started with GitHub CLI, please run:  gh auth login` |
| 1 | token が無効 | `HTTP 401: Bad credentials` |
| 1 | repo が見えない (招待されていない / 名前の誤り) | `Could not resolve to a Repository` |

network に届かない時や呼出の上限に達した時など、表に無い理由でも 0 以外になる。
**0 以外なら理由を問わず、報告に「GitHub は数えていない」 と書く。** 数えていない source を 0 件として書かない。

出力を `wc -l` などの別の command に渡すと、終了コードは後ろの command のものに置き換わる。
未認証のまま `gh issue list ... | wc -l` とすると `0` が返り、失敗が 0 件に化ける。

### なぜこの手順があるか

2026-08-06 の棚卸しで、GitHub が 0 件になった時点で Linear の tool が出ておらず、
MCP の設定 file を見ないまま「非該当」 と判断した。 実際は未認証だっただけで、認証したら
Backlog 7 件 / In Progress 4 件が残っていた。 そのまま報告していれば 11 件を見落として
「残作業 0」 と書くところだった。

当時は Linear と GitHub の 2 箇所を数える手順だった。 2026-08-25 に共通設定から Linear を外し
([agent-configs #1299](https://github.com/cardene777/agent-configs/issues/1299))、この repo の起票も
GitHub だけになった (2026-08-24 以降の commit は Linear の番号 `CAR-` を持たない)。
だから数える先は GitHub だけにしてある。 コードの注釈に残る `CAR-` の番号は当時の記録で、残作業ではない。

**数える先が 1 つになっても、同じ誤り方は残る。** `gh` が失敗した時の空の出力は、
Linear の tool が出なかった時と同じく「0 件」 に見える。 だから終了コードで分ける手順を置いている。

経緯は `#1055` / `#1056` / `#2056` に残っている。

## 対象を決める規則を変える前に実データで数える

検査が「どの入力を対象とみなすか」 を決める規則 (述語) を書き換える時は、**変更の前後で
実データの母集団を数えてから決める**。 手で書いた反例は述語を確かめる材料であって、決める
材料にしない。

数えるのは 3 つ。

| # | 数えるもの |
|---|---|
| 1 | いまの述語が「対象」 とみなす件数 |
| 2 | 新しい述語が「対象」 とみなす件数 |
| 3 | 1 と 2 で判定が変わる件数と、その具体例 |

3 が 0 件なら、その変更は実データに対して何もしていない。 変える理由を書き直す。
0 件でないなら、変わった件が意図した向きかを 1 件ずつ見る。

手で書いた反例で確かめられるのは「この形は通る / 通らない」 までで、**その形が実データに
何件あるか** は分からない。 そこを飛ばすと、理論上ありうる形を根拠に述語を厳しくして、
実在する多数派を巻き込む。

`#1279` で実際に踏んだ。 CHANGELOG が commit を漏れなく載せているかを見る検査 (今は無い) の
「commit の本文のどの行を元件名とみなすか」 という述語 1 つを、review 4 round にわたって往復させている。

| round | 述語 | 外れ方 |
|---|---|---|
| 3 | `* ` + commit 件名の形 | 厳しすぎ。 `(#N Round 1)` のような注記付き 109 行を落とす |
| 4 | 列 0 の `* ` を全て、`some` | 緩すぎ。 説明の箇条書きが未記載の元件名を隠す |
| 5 | 列 0 の `* ` を全て、`every` | 厳しすぎ。 番号を持たない行を「未記載の元件名」 と数える |
| 6 | 番号を名乗った元件名だけ `every` | 収束 |

round 3 と round 5 の外れは、どちらも **実履歴を数えて初めて分かった**。 数えていれば
その場で出た数字なので、往復の 2 回は避けられた。 とくに round 5 は、実在しない形
(説明の箇条書き、実測 0 件) を防ぐために、実在する 82 commit (実測時) を壊している。

数え方は短い script で足りる。 全履歴を走査しても 1 秒かからない。 件数は履歴が伸びれば
変わるので、**本文の数値を信じずに自分で走らせる**。

```bash
# 新旧 2 つの述語で列 0 の `* ` 行を分類し、判定が変わる件数を出す
git log --format=%B%x00 --all | python3 -c '
import sys, re
msgs = [m.strip() for m in sys.stdin.read().split("\0") if m.strip()]
# round 3 の述語 (実物をそのまま写した)
旧 = re.compile(r"^\* (?:\S+ )?[a-z]+(?:\([^)]+\))?!?: .+ \(#\d+\)$")
# commit 件名らしい形 (これに当たらない = 説明の箇条書きの候補)
件名形 = re.compile(r"^\* (?:\S+ )?[A-Za-z]+(?:\([^)]+\))?!?: |^\* Revert \"")
全, 旧が拾う, 番号なし, 該当commit, 説明候補 = 0, 0, 0, 0, 0
for m in msgs:
    行 = [l for l in m.split("\n")[1:] if l.startswith("* ")]
    if 行 and any(not re.search(r"#\d+", l) for l in 行): 該当commit += 1
    for l in 行:
        全 += 1
        if not re.search(r"#\d+", l): 番号なし += 1; continue
        if 旧.match(l): 旧が拾う += 1
        if not 件名形.match(l): 説明候補 += 1
番号あり = 全 - 番号なし
print(f"commit {len(msgs)} / 列 0 の * 行 {全}")
print(f"  番号を持つ行 {番号あり} (旧述語が拾う {旧が拾う} / 落とす {番号あり - 旧が拾う})")
print(f"  番号なしの行 {番号なし} (それを含む commit {該当commit})")
print(f"  番号を持つが commit 件名の形でない行 {説明候補}")'
```

出力の対応はこう読む。 **本節の数値は全てこの出力から取っている**。

| 出力 | 本節のどの数値か |
|---|---|
| 落とす | round 3 の取りこぼし (109) |
| 番号なしの行を含む commit | round 5 の巻き込み (82) |
| 番号を持つが commit 件名の形でない行 | 説明の箇条書きの実測 (0) |

適用するのは **入力を分類する述語** に限る。 出力の書式や、分類を伴わない実装変更には
課さない。 全変更に課すと、形だけ数えた記録が増えて記録そのものが信用されなくなる。

## 型の出力先を 2 つに分ける

型の出力先が 2 つある。
束ねた 1 file (`dist/index.d.ts`、 `tsup` が出す) が package の公開型で、型検査 (`tsc -b`) の出力は `dist-types/` に分ける。
同じ場所に出すと交互に上書きし、 `package.json` の `types` が指す中身が「最後に走った側」 で決まる。

## 依存を変える時

### 依存の脆弱性を確かめる

`osv-scanner` が `pnpm-lock.yaml` を読んで、既知の脆弱性を持つ版が残っていないかを見る。

```sh
bash scripts/check-dependency-vulnerabilities.sh
```

**依存を上げたら毎回走らせる**。 週に 1 度の監査だけでは追いつかない = 実測で 1 週間に
112 の取り込みがあり、その間に入った新しい 2 package が次の監査まで検出されなかった (`#1642`)。

終了状態で分かれる。

| 状態 | 意味 |
|---|---|
| `0` | 検出なし (受容記録に載せた分は外れている) |
| `1` | 検出あり。 一覧が出力に出る |
| `2` | 走らせられない (`osv-scanner` が無い / 見る場所が無い) |
| `3` | 検出は無いが、受容記録に今の依存のどれにも当たらない記録が残っている。出力の一覧の id を `osv-scanner.toml` から外す (`#3498`) |

**`1` と `2` を分けている**。 道具が入っていないだけの時に「脆弱性が見つかった」 と
読まれると、直す先が違う方へ向かう。

版を出す前の一式 (`.ikkan/checks.md`) も、最後にこれを 1 回走らせて 0 で終わることを確かめる (`#3498`)。
外の脆弱性の一覧に問い合わせるので、1 件 10 秒の上限がある検査の中では走らせない。
検査の中では、記録した出力を返す代わりの道具で終了状態の分け方だけを見る。

**期待は 0 件**。 1 件でも出たら、まず `pnpm install` で lockfile を入れ直す。

**大半はそれで直る**。 検出は「いま脆弱」 を言うだけで、「固定が要る」 とは言っていない。
`#1528` では 41 件のうち 9 package が、入れ直すだけで安全な版に解決された。

入れ直しても残る package だけを `package.json` の `pnpm.overrides` に書く。

書いた後は **1 つずつ外して測る**。 外しても 0 件のままなら、その `overrides` は効いていない。

```sh
# その override を消して入れ直し、再走査して件数を見る
pnpm install && osv-scanner scan source -r . | grep -c '^| https'
```

効いていない `overrides` を残さないのは、`overrides` が下限であると同時に **上限** でもあるため。
上流が新しい patch を出しても、書いた版に固定され続ける。

`overrides` で上げるのは推移依存だけで、直接依存の major は上げない。
major を上げると API が変わり、上げた理由 (脆弱性) と別の理由で壊れる。

同じ package が major 違いで 2 つ入っている時は `package@major` の形で分けて書く。
まとめて 1 行にすると、片方の major に存在しない版へ倒そうとして解決が落ちる。

上げた後は `pnpm build` と `pnpm test` に加えて **`pnpm dev` も起動する**。
build が通っても開発 server だけが落ちることがある = build は rollup が束ね、開発 server は
esbuild が別に束ね直すので、変換先も別に決まる (`#1528` / `#1535` で踏んだ)。

壊れた package があれば、package 名と失敗したコマンドと理由を Issue に書いて別 Issue に
切り出す。 その package の `overrides` は書かず、残った脆弱性の CVSS を記録する。

#### 版を動かせない時は受容記録に残す

上流が版を固定していて上げられないものだけを [osv-scanner.toml](../osv-scanner.toml) に書く。
記録が無いと「見落とした」 と「更新できないと決めた」 が区別できず、次の監査で同じ検出を
理由なしに繰り返すことになる。

書く 3 つ。

| 項目 | 中身 |
|---|---|
| `id` | 脆弱性の識別子 (`GHSA-...`) |
| `ignoreUntil` | 再確認の期限。 過ぎると osv-scanner が記録を無視して再び検出する |
| `reason` | 版を動かせない相手を **名指しで** 書く。 加えて、届かない経路があればそれも書く |

`reason` に名指しが要るのは、「更新できない」 という主張を読み手が裏取りできるようにするため。
`packages/dragon/test/dependency-vulnerability-check.test.ts` が、名指しした package と版が
実際に `pnpm-lock.yaml` に居ることまで見る。

期限が来たら、上流が動いたかを見る。 動いていれば更新して記録ごと消す。

## 出力する構文の範囲

`es2022` で揃えている。 指定は 2 箇所あり、**どちらも書かないと片方が既定に落ちる**。

| 経路 | 指定 | 効く先 |
|---|---|---|
| 本番 build | `build.target` | 配信する成果物 |
| 開発 server の依存 | `optimizeDeps.esbuildOptions.target` | 手元の開発 server だけ |

2 つ目を書かないと vite の既定 (`chrome87` / `edge88` / `es2020` / `firefox78` / `safari14`) が
効く。 esbuild 0.28 以降はその範囲へ分割代入を変換できず、開発 server が落ちる (`#1535`)。

**配信する成果物の範囲は `build.target` だけが決める**。 2 つ目は手元にしか出ないので、
揃えても利用者に届く範囲は変わらない。 揃えるのは、開発で通った構文が本番で落ちる形を
作らないため。

`es2022` が動く最小の版。

| ブラウザ | 版 |
|---|---|
| Chrome / Edge | 94 |
| Firefox | 93 |
| Safari | 15.4 |

## 整形

### markdown には prettier をかけない

prettier は表の桁を揃える時、**文字数で数えて表示幅で数えない**。 日本語は全角 1 文字が
2 文字分の幅を占めるため、揃えたはずの `|` が実際にはずれる。

```
prettier をかける前 (見た目が揃う)     かけた後 (見た目がずれる)
| 理由 | 確かめ方 |                      | 理由                     | 確かめ方           |
|---|---|                                | ------------------------ | ------------------ |
| 未認証 | 下記の command で認証する |   | 未認証                   | 下記の command で認証する |
```

この repo の文書は日本語の表を多く持つため、markdown は手で書いた形のまま残す。

### repo 全体を整形する script は置かない (決定済)

一括整形する案は `#1285` で検討し、**採らないと決めた**。

対象の件数は自分で数える。 **触った file から順に準拠していくため、この数は減っていく**
(実際 `#1286` で 1 file 減った)。

```bash
npx prettier --list-different . | sed -E 's/.*\.([A-Za-z0-9]+)$/\1/' | sort | uniq -c | sort -rn
```

`#1285` で数えた時点では 397 file で、拡張子別は `.ts` 233 / `.mjs` 99 / `.tsx` 21 /
`.md` 17 / `.html` 14 / `.json` 5 / `.css` 5 / `.yaml` 2 / `.prettierrc` 1 だった
(合計 397)。 変更の中身は
**引用符の統一と折り返し** が大半で、演算子や識別子は動かない。

採らない理由は 3 つある。

1. **維持する仕組みが無い**。 この repo は CI を持たず、`pre-commit` 等の local hook も
   置かない。 一度整形しても新しい file は準拠しないまま
   増えるため、全体準拠は保てない
2. **markdown が壊れる**。 17 file が対象に入るが、prettier は表の桁を文字数で揃えるため
   日本語の表がずれる (上記)
3. **`git blame` が失われる**。 397 file を 1 commit で塗り替えると、整形で動く多くの行が
   整形 commit を指すようになる

代わりに **触った `.ts` / `.tsx` だけを整形する**。 触るたびに 1 file ずつ準拠していくため、
実際に読まれる file から順に揃う。 整形だけの commit は作らない。

## 版を上げる時はプラグインの版も上げる

`packages/dragon/package.json` の版を上げる PR では、AI に記法を書かせる skill のプラグインの版 (`plugins/dragon/.claude-plugin/plugin.json` の `version`) も同じ数に上げる。
skill は使う人の dragon の版を `dragon --version` で確かめ、プラグインの版と比べるため (#3455)。
2 つの版が違うと `packages/dragon/test/notation-skill.test.ts` の `plugin-version-matches-package` が落ちる。

同じ PR で、README の版の札 (`docs/readme/badges/npm.svg`) も `pnpm readme:images --badges` で今の版に描き直す。
札は外の札の service を読まないよう repo の中に置いた SVG で、版を上げても自分では変わらないため (#3881)。
札の版が package の版と違うと `packages/dragon/test/readme-public.test.ts` の `readme-public-badges` が落ちる。

## README の絵を描き直す

図の見た目を変えた PR では、`pnpm build:packages` の後に `pnpm readme:images` を回し、README の先頭の絵と図の種類の一覧の絵 (`docs/readme`) を今の見た目に揃える (#3881)。
絵は `scripts/readme-images.mjs` が挙げた見本を、既定の意匠 `paper` の明るい表示と暗い表示で書き出す。
GitHub と npm の頁は `dragon` の囲みを字のまま出すので、README を開いた人が見る図は、この絵だけになる。
英語のREADMEの絵は英語の見本 (`<見本>.en.dragon`) から`docs/readme`の下に、日本語のREADMEの絵は日本語の見本 (`<見本>.dragon`) から`docs/readme/ja`の下に描く (#3887)。
片方の言葉の見本だけを直した時は、`pnpm readme:images --lang ja`か`--lang en`でその言葉の絵だけを描き直せる。

## 版を出す前に同じ版が出ていないか確かめる

版を上げる PR を取り込んだら、印 (`v<版>`) を付ける前に、npm に出た版と GitHub の印を引く。
いくつもの会話が並んで版を出すため、取り込んでから公開するまでの間に、別の会話が同じ版を先に出していることがある (#3442)。
配る前の関門の `配る先との整合` の欄 (`node scripts/release-checks.mjs target`) が下の 2 つと同じ問い合わせをし、どちらかに版が在る時に落ちる (#3589)。

```sh
npm view @cardenelabs/dragon versions --json
git ls-remote --tags origin refs/tags/v0.59.0
```

どちらにも版が無い時だけ、印を付け、Release を作り、npm に出す。
どちらかに版が在る時は、印と Release と npm への公開を打たない。
代わりに、出た版の中身が取り込んだ commit と同じかを確かめ、課題に記録する。

- 印は、指す commit が取り込んだ commit と同じかを `git ls-remote` の出力で見る
- npm の版は、`npm pack @cardenelabs/dragon@<版>` で落とした物と手元の `npm pack` を展開して比べる
- source map に書かれた組み立て場所の path と、公開の時に外れる `prepublishOnly` の行は、どちらの会話が組んだかで変わるので違いに数えない

中身が違う時は、出た版を直さず、次の版で出し直す課題を立てる。
npm の版は消しても同じ番号で出し直せないため。

### 変更の一覧の漏れ

同じ欄は、前の版の印から先の取り込みと、`CHANGELOG.md`と`CHANGELOG.ja.md`も突き合わせる (#3932)。
件名が`✨ feat`で、配る物 (`packages/dragon/src/`、`plugins/dragon/`、`apps/playground-spa/src/`) のfileを変えた取り込みの課題の番号が、版の節に無い時に落ちる。
印を付ける前に回すので、Unreleasedに項が残る時も落ちる。Unreleasedの項は全て包む版に入るため。
落ちた時は、名指された課題の項を包む版の節に書くか、Unreleasedから包む版の節へ移す課題を立てて取り込み、関門を回し直す。
検査とscriptと文書だけを変えた`✨ feat`は配る物を変えないので数えない。

## 版を出す時に GitHub Release を作る

版の印 (`v<版>`) を GitHub に送ったら、同じ版の Release を作る。
本文は `scripts/release-notes.mjs` が `CHANGELOG.md` の版の節から作り、最後に変更履歴の全体への link を足す。

```sh
pnpm build:packages
node scripts/standalone-zip.mjs 0.46.4 .context/scratch
node scripts/release-notes.mjs v0.46.4 > .context/scratch/release-notes.md
gh release create v0.46.4 .context/scratch/dragon-standalone-0.46.4.zip --repo cardene777/dragon --title v0.46.4 --notes-file .context/scratch/release-notes.md --verify-tag
```

`--verify-tag` は、印がまだ GitHub に無い時に Release を作らずに止める。
付けずに作ると、GitHub が既定の枝の先頭に同じ名前の印を新しく付けるため、取り込みの commit と印がずれる。

`v0.8.0` から `v0.34.0` は作り直す前の版で、変更履歴も `CHANGELOG.ja.md` にしか無いので、Release を作っていない (#3335)。

## npmへ出す時の検査

`packages/dragon`で`pnpm publish`を打つと、出す前に`prepublishOnly`がbuildと型の検査と`check:pack`をこの順に回す。
buildはnpmへ出す`dist`を組み、`check:pack`は組んだ物を包んで空のdirに入れ、入口と型と命令を確かめる。
どちらもnpmへ出す時にしかできないので、出す時に回す。
型の検査は、`src/embed`と`src/frame`が同じpackageの入口の型を`dist`から読むので、buildの後に回す (#3732)。

一式は配る前の関門 (`deployable.sh`) が版を出す前に1回だけ回し、npmへ出す時は回し直さない (#3717)。
一式は負荷の無い時でも1回の実行の上限300秒のうち約230秒を使い、別の作業で機械が混むと出す時の2回目が時間切れで止まるため (#3715)。
取り込んだcommitと配る前の関門が確かめたcommitの中身が同じかは、印を付ける前に`git diff`で確かめる。

## 版を出した後に確かめる

npm へ出して見本帳を配ったら、ikkan の配った後の関門 (`deployed.sh`) で `.ikkan/checks.md` の `配った後の確かめ` を回す (#3589)。
命令 (`node scripts/release-checks.mjs after`) は、npm の最新の版が出した版か、npm から入れた `dragon --version` が出した版を答えるか、見本帳の頁が 200 を返すかを見る。
npmは出した版をすぐには配らず、50MBの包みの0.96.0は`pnpm publish`の約15分後に配り始めた。
命令は出した版がnpmから引けて最新の版がその版になるまで30秒おきに最長20分待ち、引けない時は判定していない (終わり方2) で終わる (#4176)。

## 版を戻す

npm の版は消しても同じ番号で出し直せないため、出した版に誤りが在った時は npm の最新を前の版へ付け替える。

```sh
npm dist-tag add @cardenelabs/dragon@0.68.1 latest
```

見本帳は、前の版の印 (`v<前の版>`) を別の作業場所に出し、そこで `pnpm deploy:pages` を打って配り直す。
前の版が npm から入れられるかは、配る前の関門の `戻す確かめ` の欄 (`node scripts/release-checks.mjs rollback`) が見る。
直した版は次の版の番号で出す。
