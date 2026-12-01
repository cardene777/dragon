# dependencies

| 条件 | 確かめ方 | 出元 |
|---|---|---|
| 依存の脆弱性を見る命令 (`scripts/check-dependency-vulnerabilities.sh`) をこの repo で走らせた時、`fast-uri`、`undici`、`zod` の検出を出さず、検出なしで終了 0 で終わる | `.ikkan/checks.md`の一式の最後の`bash scripts/check-dependency-vulnerabilities.sh`が終了 0 で終わる | #3072 #3498 |
| 依存の脆弱性を見る命令 (`scripts/check-dependency-vulnerabilities.sh`) をこの repo で走らせた時、`minimatch` の GHSA-g3hv-75wg-m249 の検出を出さず、検出なしで終了 0 で終わる | `.ikkan/checks.md`の一式の最後の`bash scripts/check-dependency-vulnerabilities.sh`が終了 0 で終わる | #3251 #3498 |
| 受容の記録 (`osv-scanner.toml`) のどの記録も、理由と今日より後の再確認の期限と、lockfile に実在する `名前@版` の名指しを持つ | `pnpm exec vitest run packages/dragon/test/dependency-vulnerability-check.test.ts`の検査`"どの記録も守るべき形を持つ"`が通る | #3072 #3251 |
| 依存の脆弱性を見る命令をこの repo で走らせた時、受容の記録に、今の依存に当たらない使われない記録が無い | `.ikkan/checks.md`の一式の最後の`bash scripts/check-dependency-vulnerabilities.sh`が終了 0 で終わる | #3072 #3251 #3498 |
| 受容の記録に載せていない脆弱性を持つ束ねを見せると、依存の脆弱性を見る命令が終了 1 で終わる | `pnpm exec vitest run packages/dragon/test/dependency-vulnerability-check.test.ts`の検査`vuln-check-exits-1-when-found`が通る | #3072 #3251 #3498 |
| 見る場所が無い時、依存の脆弱性を見る命令が検出ありの 1 と別の終了 2 で終わる | `pnpm test`の検査`見る場所が無い時は検出ありと別の状態で終わる`が通る | #3072 |
| 受容の記録の読み手が、本物の `osv-scanner.toml` の記録を見出しの数だけ読める | `pnpm exec vitest run packages/dragon/test/dependency-vulnerability-check.test.ts`の検査`"本物の file の記録を見出しの数だけ読める"`が通る | #3072 #3251 |
| 一式で依存の脆弱性を見る命令を走らせる検査は、本物の`osv-scanner`が見えない`PATH`で走り、記録した出力を返す代わりの道具を呼ぶ | `pnpm exec vitest run packages/dragon/test/dependency-vulnerability-check.test.ts`の検査`vuln-check-runs-stand-in-scanner`が通る | #3498 |
| 代わりの道具が検出なしで終わると、命令が終了 0 で終わる | `pnpm exec vitest run packages/dragon/test/dependency-vulnerability-check.test.ts`の検査`vuln-check-exits-0-when-nothing-found`が通る | #3498 |
| 代わりの道具が検出ありで終わると、命令が終了 1 で終わる | `pnpm exec vitest run packages/dragon/test/dependency-vulnerability-check.test.ts`の検査`vuln-check-exits-1-when-found`が通る | #3498 |
| 代わりの道具が 0 と 1 以外で終わると、命令が検出ありと別の終了 2 で終わる | `pnpm exec vitest run packages/dragon/test/dependency-vulnerability-check.test.ts`の検査`vuln-check-exits-2-when-scan-fails`が通る | #3498 |
| 命令が、見る場所と repo の受容記録 (`osv-scanner.toml`) を道具に渡す | `pnpm exec vitest run packages/dragon/test/dependency-vulnerability-check.test.ts`の検査`vuln-check-passes-target-and-record`が通る | #3498 |
| 検出が無く、道具の出力が今の依存に当たらない受容記録を挙げると、命令が終了 3 で終わる | `pnpm exec vitest run packages/dragon/test/dependency-vulnerability-check.test.ts`の検査`vuln-check-exits-3-on-unused-record`が通る | #3498 |
| `.ikkan/checks.md`の一式が、最後に本物の`bash scripts/check-dependency-vulnerabilities.sh`を走らせる | `pnpm exec vitest run packages/dragon/test/dependency-vulnerability-check.test.ts`の検査`checks-suite-ends-with-real-vuln-check`が通る | #3498 |
| 見る場所が無い時、命令が検出ありの 1 と別の終了 2 で終わる | `pnpm exec vitest run packages/dragon/test/dependency-vulnerability-check.test.ts`の検査`"見る場所が無い時は検出ありと別の状態で終わる"`が通る | #3498 |
| 受容記録のどの記録も、理由と今日より後の期限と、lockfile に実在する`名前@版`の名指しを持つ | `pnpm exec vitest run packages/dragon/test/dependency-vulnerability-check.test.ts`の検査`"どの記録も守るべき形を持つ"`が通る | #3498 |
| 1 件の検査の上限は 10 秒のまま | `pnpm exec vitest run packages/dragon/test/test-limits.test.ts`の検査`test-limit-is-ten-seconds`が通る | #3498 |
| `pnpm-lock.yaml`は、6.4.6より前のviteの版を持たない | `pnpm exec vitest run packages/dragon/test/vite-version.test.ts`の検査`lock-has-no-vite-before-6-4-6`が通る | #3754 |
| `apps/playground-spa/package.json`のviteの範囲は、下限が6.4.6以上で、6.4.5以前の版を受け付けない | `pnpm exec vitest run packages/dragon/test/vite-version.test.ts`の検査`playground-vite-range-starts-at-6-4-6`が通る | #3754 |
| 依存を上げた後も、dragonの検査が全て通る | `bash -c 'pnpm build && pnpm typecheck && pnpm test:related'`が終了 0 | #3754 |
| 依存を上げた後も、`apps/playground-spa`を組み立てられる | `bash -c 'pnpm build && pnpm typecheck && pnpm test:related'`が終了 0 | #3754 |
| `pnpm-lock.yaml`は、7.1.0より前の`cross-spawn`の版を持たない | `pnpm exec vitest run packages/dragon/test/cross-spawn-version.test.ts --reporter=verbose` check `lock-has-no-cross-spawn-before-7-1-0` passes | #4128 |
| `package.json`の`pnpm.overrides`は`cross-spawn`の版を固定しない | `pnpm exec vitest run packages/dragon/test/cross-spawn-version.test.ts --reporter=verbose` check `overrides-leave-cross-spawn-free` passes | #4128 |
