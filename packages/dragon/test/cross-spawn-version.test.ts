import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

/**
 * 子のprocessを起こすcross-spawnが、脆弱性を直した版より前に戻らないことを確かめる (#4128)。
 *
 * `cross-spawn`は7.1.0より前の版に重大な脆弱性 (勧告`GHSA-ghv9-86vm-4v8m`、CVSS 9.2) があり、ESLintが`^7.0.6`の範囲で読む。
 * overrideで隠さず依存側の更新を保つため、lockの版とoverrideの鍵をそれぞれ見る。
 *
 * ## lockの字から版を拾う
 *
 * `packages:`と`snapshots:`の中にある`cross-spawn@<版>`の形を全て拾う。
 * 同じ版が両方に出るので、版は重ねずに比べる。
 */

const 直った版 = "7.1.0";

const lockpath = fileURLToPath(new URL("../../../pnpm-lock.yaml", import.meta.url));
const packagepath = fileURLToPath(new URL("../../../package.json", import.meta.url));
const workspacepath = fileURLToPath(new URL("../../../pnpm-workspace.yaml", import.meta.url));

/** `x.y.z`を数の組にする。数で比べないと`7.10.0`が`7.1.0`より前に並ぶ */
function 版の数(版: string): [number, number, number] {
  const 当たり = /^(\d+)\.(\d+)\.(\d+)$/u.exec(版);
  if (当たり === null) throw new Error(`版の形で読めない: ${版}`);
  return [Number(当たり[1]), Number(当たり[2]), Number(当たり[3])];
}

/** `版`が`下限`と同じかそれより後か */
function 下限以上(版: string, 下限: string): boolean {
  const [a, b, c] = 版の数(版);
  const [x, y, z] = 版の数(下限);
  if (a !== x) return a > x;
  if (b !== y) return b > y;
  return c >= z;
}

/** lockの`packages:`と`snapshots:`に出るcross-spawnの版を、重ねずに返す */
function lockのcrossSpawnの版(字: string): string[] {
  const 版 = new Set<string>();
  let 対象の節 = false;

  for (const 行 of 字.split("\n")) {
    const 節 = /^([^\s#][^:]*):\s*$/u.exec(行)?.[1];
    if (節 !== undefined) 対象の節 = 節 === "packages" || 節 === "snapshots";
    if (!対象の節) continue;

    for (const 当たり of 行.matchAll(/(?<![\w/@.-])cross-spawn@(\d+\.\d+\.\d+)/gu)) {
      const 拾った版 = 当たり[1];
      if (拾った版 !== undefined) 版.add(拾った版);
    }
  }

  return [...版];
}

/** overrideの鍵がcross-spawnを対象にするか */
function crossSpawnのoverride鍵(鍵: string): boolean {
  return /(?:^|>)cross-spawn(?:@|$)/u.test(鍵);
}

/** pnpm-workspace.yamlの`overrides:`直下にある鍵を返す */
function workspaceのoverride鍵(字: string): string[] {
  const 鍵: string[] = [];
  let overrideの節 = false;

  for (const 行 of 字.split("\n")) {
    if (/^overrides:\s*(?:#.*)?$/u.test(行)) {
      overrideの節 = true;
      continue;
    }
    if (overrideの節 && /^[^\s#][^:]*:/u.test(行)) overrideの節 = false;
    if (!overrideの節) continue;

    const 当たり = /^\s{2}(["']?)(.+?)\1:\s*/u.exec(行);
    const 拾った鍵 = 当たり?.[2];
    if (拾った鍵 !== undefined) 鍵.push(拾った鍵);
  }

  return 鍵;
}

describe("cross-spawnの版 (#4128)", () => {
  it("lock-has-no-cross-spawn-before-7-1-0", () => {
    const 版 = lockのcrossSpawnの版(readFileSync(lockpath, "utf8"));
    // 1つも拾えない時は、字の形が変わって何も見ていない
    expect(版.length, "packagesとsnapshotsからcross-spawnの版を1つも拾えない").toBeGreaterThan(0);
    const 古い版 = 版.filter((v) => !下限以上(v, 直った版));
    expect(古い版, `cross-spawnの版 ${古い版.join(", ")} は ${直った版} より前`).toEqual([]);
  });

  it("overrides-leave-cross-spawn-free", () => {
    const pkg = JSON.parse(readFileSync(packagepath, "utf8")) as {
      pnpm?: { overrides?: Record<string, unknown> };
    };
    const packageの鍵 = Object.keys(pkg.pnpm?.overrides ?? {});
    const workspaceの鍵 = workspaceのoverride鍵(readFileSync(workspacepath, "utf8"));
    const 固定箇所 = [
      ...packageの鍵
        .filter(crossSpawnのoverride鍵)
        .map((鍵) => `package.json:pnpm.overrides.${鍵}`),
      ...workspaceの鍵
        .filter(crossSpawnのoverride鍵)
        .map((鍵) => `pnpm-workspace.yaml:overrides.${鍵}`),
    ];

    expect(固定箇所, `cross-spawnをoverrideで固定している: ${固定箇所.join(", ")}`).toEqual([]);
  });
});
