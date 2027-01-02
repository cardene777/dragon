/**
 * 版を出す前と出した後の確かめの判定 (#3589)。
 *
 * ikkan の配る前の関門 (`deployable.sh`) と配った後の関門 (`deployed.sh`) は、`.ikkan/checks.md` の欄に書いた命令を回す。
 * 配る先との整合、配る前のセキュリティ、戻す確かめ、配った後の確かめの 4 欄は `scripts/release-checks.mjs` を回す。
 * npm と GitHub に問い合わせる所は命令の外側に置き、ここでは問い合わせた答えから何を落とすかを確かめる。
 *
 * npmへ出す時の検査 (`prepublishOnly`) は一式を回さず、buildと型の検査と`check:pack`だけを回す (#3717、#3732)。
 * 一式は配る前の関門が版を出す前に1回だけ回すため。
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");

interface ReleaseChecks {
  previousVersion: (tags: string[], version: string) => string | undefined;
  judgeTarget: (input: { version: string; published: string[]; tagged: boolean }) => string[];
  judgeChangelog: (input: { features: { subject: string; files: string[] }[]; changelogs: { file: string; text: string }[] }) => string[];
  judgePlugin: (input: { version: string; changedAfter: string[] }) => string[];
  secretFiles: (files: string[]) => string[];
  judgeSecurity: (input: { vulnerabilityExit: number; leakExit: number; packedFiles: string[] }) => string[];
  judgeRollback: (input: { previous: string | undefined; info: { version?: string; tarball?: string; deprecated?: string } | undefined }) => string[];
  waitForServed: (input: {
    version: string;
    look: () => { listed: boolean; latest: string } | Promise<{ listed: boolean; latest: string }>;
    pause: () => Promise<unknown>;
    tries: number;
  }) => Promise<{ listed: boolean; latest: string }>;
  judgeAfter: (input: { version: string; latest: string; installedVersion: string; pagesStatus: number }) => string[];
}

const MODULE = "../../../scripts/release-checks.mjs";
/** 判定の道具。file が無い間も、この file を読み込んだ所で落とさず、検査ごとに無いと断って落とす */
const load = async (): Promise<Partial<ReleaseChecks>> => (await import(/* @vite-ignore */ MODULE).catch(() => ({}))) as Partial<ReleaseChecks>;

/** 判定の関数を取り出す。無い時はその名前で落とす */
async function pick<K extends keyof ReleaseChecks>(name: K): Promise<ReleaseChecks[K]> {
  const fn = (await load())[name];
  expect(fn, `scripts/release-checks.mjs が ${name} を書き出さない`).toBeTypeOf("function");
  return fn as ReleaseChecks[K];
}

describe("版を出す前と出した後の確かめ (#3589)", () => {
  it("release-previous-version-is-highest-lower-tag", async () => {
    const previousVersion = await pick("previousVersion");
    const tags = ["v0.9.0", "v0.68.1", "v0.69.0", "v0.68.0", "v0.70.0", "v0.10.0", "release-1", "v1.0.0-rc.1"];
    // 文字の並びでは 0.9.0 が 0.68.1 より後に来る。版の数で比べる
    expect(previousVersion(tags, "0.69.1"), "包む版より小さい印のうち最も大きい版でない").toBe("0.69.0");
    expect(previousVersion(tags, "0.69.0"), "包む版と同じ印を前の版に数えた").toBe("0.68.1");
    expect(previousVersion(tags, "0.10.1"), "0.10.0 と 0.9.0 を文字の並びで比べた").toBe("0.10.0");
    expect(previousVersion(["v0.70.0"], "0.69.0"), "小さい印が無いのに前の版を返した").toBeUndefined();
  });

  it("release-target-refuses-published-version", async () => {
    const judgeTarget = await pick("judgeTarget");
    expect(judgeTarget({ version: "0.70.0", published: ["0.69.0", "0.68.1"], tagged: false }), "どちらにも無い版を落とした").toEqual([]);
    expect(judgeTarget({ version: "0.69.0", published: ["0.69.0", "0.68.1"], tagged: false }).join("\n"), "npm に在る版を通した").toContain("npm");
    expect(judgeTarget({ version: "0.70.0", published: ["0.69.0"], tagged: true }).join("\n"), "GitHub に印が在る版を通した").toContain("v0.70.0");
    // 0.7.0 は 0.70.0 の一部の字だが、別の版
    expect(judgeTarget({ version: "0.7.0", published: ["0.70.0"], tagged: false }), "版の字の一部が重なるだけの版を落とした").toEqual([]);
  });

  describe("変更の一覧の漏れ (#3932)", () => {
    /** 版の節に `items` の項を持つ変更の一覧。`unreleased` は Unreleased の節の項 */
    const log = (items: string[], unreleased: string[] = []): string =>
      ["# Changelog", "", "## [Unreleased]", "", ...unreleased, "", "## [0.80.0] - 2026-11-25", "", "### Added", "", ...items, "", "## [0.79.7] - 2026-11-24", "", "- Old (#3795)", ""].join("\n");
    const both = (text: string) => [
      { file: "CHANGELOG.md", text },
      { file: "CHANGELOG.ja.md", text },
    ];
    const html = { subject: "✨ feat(記法): dragonの記法とHTMLを相互に変換する (#3908) (#3921)", files: ["packages/dragon/src/html-form/convert.ts", "packages/dragon/test/html-form.test.ts"] };
    const skill = { subject: "✨ feat(skill): 図の構成案を立てる (#3909) (#3915)", files: ["plugins/dragon/skills/dragon/SKILL.md"] };

    it("release-changelog-lists-shipped-features", async () => {
      const judgeChangelog = await pick("judgeChangelog");
      expect(judgeChangelog({ features: [html, skill], changelogs: both(log(["- HTML form (#3908)", "- Skill plans (#3909)"])) }), "版の節に項が在る機能を落とした").toEqual([]);
      const missing = judgeChangelog({ features: [html, skill], changelogs: both(log(["- Skill plans (#3909)"])) });
      expect(missing, "項の無い機能を、変更の一覧ごとに 1 件ずつ挙げない").toHaveLength(2);
      expect(missing.join("\n"), "落とした理由が変更の一覧の file と課題の番号を名指さない").toMatch(/CHANGELOG\.ja\.md.*#3908/u);
      // 前の版の印を分けた枝で出した版の節に在る項は足りる
      const old = { subject: "✨ feat(埋め込み): 押された箱を見分ける (#3795) (#3864)", files: ["packages/dragon/src/player.ts"] };
      expect(judgeChangelog({ features: [old], changelogs: both(log([])) }), "前の版の節に在る項を落とした").toEqual([]);
    });

    it("release-changelog-refuses-unreleased-items", async () => {
      const judgeChangelog = await pick("judgeChangelog");
      const left = judgeChangelog({ features: [skill], changelogs: both(log([], ["### Added", "", "- Skill plans (#3909)"])) });
      expect(left.join("\n"), "Unreleased に残る項を落とさない").toContain("Unreleased");
      expect(left.join("\n"), "Unreleased にだけ在る項を、版の節に在ると数えた").toContain("#3909");
      expect(judgeChangelog({ features: [], changelogs: both(log([], ["### Added"])) }), "項の無い Unreleased の見出しを落とした").toEqual([]);
    });

    it("release-changelog-skips-unshipped-changes", async () => {
      const judgeChangelog = await pick("judgeChangelog");
      const testOnly = { subject: "✨ feat(検査): 上限に近い件を知らせる (#3740) (#3780)", files: ["scripts/near-limit-reporter.mjs", "packages/dragon/test/test-limits.test.ts"] };
      const fix = { subject: "🐛 fix(検査): 塊の検査を直す (#3920) (#3922)", files: ["packages/dragon/src/kinds/cards.ts"] };
      expect(judgeChangelog({ features: [testOnly, fix], changelogs: both(log([])) }), "配る物を変えない機能と、機能でない取り込みを数えた").toEqual([]);
    });

    it("release-changelog-reads-issue-not-pr-number", async () => {
      const judgeChangelog = await pick("judgeChangelog");
      // 件名の末尾の 2 つの番号は課題と PR。項は課題の番号を書く
      expect(judgeChangelog({ features: [html], changelogs: both(log(["- HTML form (#3921)"])) }), "PR の番号だけの項を、課題の項と数えた").toHaveLength(2);
      // 番号の頭が同じ別の課題の項を、その課題の項と数えない
      expect(judgeChangelog({ features: [html], changelogs: both(log(["- Other (#39081)"])) }), "#39081 を #3908 の項と数えた").toHaveLength(2);
    });
  });

  it("release-target-refuses-plugin-changed-after-bump", async () => {
    const judgePlugin = await pick("judgePlugin");
    // 0.97.0 に上げた後でスキルを2つ足し、先に 0.97.0 を受け取った人へ届かなかった (#4223)
    const added = ["plugins/dragon/skills/convert/SKILL.md", "plugins/dragon/skills/html/SKILL.md"];
    const late = judgePlugin({ version: "0.97.0", changedAfter: added });
    expect(late, "版を上げた後に変わったプラグインを落とさない").toHaveLength(1);
    expect(late[0], "落とした理由が版と file を名指さない").toMatch(/0\.97\.0.*convert\/SKILL\.md/u);
    expect(judgePlugin({ version: "0.97.1", changedAfter: [] }), "版を上げた時のままのプラグインを落とした").toEqual([]);
    expect(judgePlugin({ version: "0.97.1", changedAfter: ["packages/dragon/src/index.ts"] }), "プラグインでない file を数えた").toEqual([]);
  });

  it("release-security-refuses-secret-files", async () => {
    const secretFiles = await pick("secretFiles");
    const files = ["package.json", "dist/cli.js", "src/index.ts", ".env", "dist/.env.local", ".npmrc", "blocks/key.pem", "id_rsa", "src/keys.ts", "README.md"];
    expect(secretFiles(files).sort(), "秘密の値を持ちうる file を全て挙げない").toEqual([".env", ".npmrc", "blocks/key.pem", "dist/.env.local", "id_rsa"].sort());
    expect(secretFiles(["package.json", "dist/index.js", "src/environment.ts"]), "普通の file を秘密の値の file に数えた").toEqual([]);
  });

  it("release-security-fails-on-failed-scan", async () => {
    const judgeSecurity = await pick("judgeSecurity");
    const clean = { vulnerabilityExit: 0, leakExit: 0, packedFiles: ["package.json", "dist/cli.js"] };
    expect(judgeSecurity(clean), "全て通った回を落とした").toEqual([]);
    expect(judgeSecurity({ ...clean, vulnerabilityExit: 1 }).join("\n"), "依存の脆弱性が見つかった回を通した").toContain("脆弱性");
    // 走らせられない (2) と、受容記録が古い (3) も通さない
    expect(judgeSecurity({ ...clean, vulnerabilityExit: 2 }), "依存の脆弱性の確かめが走らなかった回を通した").not.toEqual([]);
    expect(judgeSecurity({ ...clean, leakExit: 1 }).join("\n"), "gitleaks が漏れを見つけた回を通した").toContain("gitleaks");
    expect(judgeSecurity({ ...clean, packedFiles: ["package.json", ".npmrc"] }).join("\n"), "包む物に .npmrc が在る回を通した").toContain(".npmrc");
  });

  it("release-rollback-needs-previous-version", async () => {
    const judgeRollback = await pick("judgeRollback");
    const info = { version: "0.68.1", tarball: "https://registry.npmjs.org/@cardenelabs/dragon/-/dragon-0.68.1.tgz" };
    expect(judgeRollback({ previous: "0.68.1", info }), "npm から入れられる前の版を落とした").toEqual([]);
    expect(judgeRollback({ previous: undefined, info: undefined }), "前の版の印が無い回を通した").not.toEqual([]);
    expect(judgeRollback({ previous: "0.68.1", info: undefined }).join("\n"), "npm に無い前の版を通した").toContain("0.68.1");
    expect(judgeRollback({ previous: "0.68.1", info: { ...info, tarball: undefined } }), "入れる file の無い前の版を通した").not.toEqual([]);
    expect(judgeRollback({ previous: "0.68.1", info: { ...info, deprecated: "壊れている" } }).join("\n"), "取り下げた前の版を通した").toContain("取り下げ");
  });

  it("release-after-judges-npm-and-pages", async () => {
    const judgeAfter = await pick("judgeAfter");
    const good = { version: "0.70.0", latest: "0.70.0", installedVersion: "0.70.0", pagesStatus: 200 };
    expect(judgeAfter(good), "全て合った回を落とした").toEqual([]);
    expect(judgeAfter({ ...good, latest: "0.69.0" }).join("\n"), "npm の最新が前の版のままの回を通した").toContain("0.69.0");
    // `dragon --version` の答えは末尾に改行を持つ
    expect(judgeAfter({ ...good, installedVersion: "0.70.0\n" }), "答えの末尾の改行で版が違うと読んだ").toEqual([]);
    expect(judgeAfter({ ...good, installedVersion: "0.69.0" }).join("\n"), "入れた dragon の版が違う回を通した").toContain("--version");
    expect(judgeAfter({ ...good, pagesStatus: 404 }).join("\n"), "GitHub Pages が 404 を返した回を通した").toContain("404");
  });

  it("release-after-waits-until-npm-serves-version", async () => {
    const waitForServed = await pick("waitForServed");
    const answers = [
      { listed: false, latest: "0.95.0" },
      { listed: true, latest: "0.95.0" },
      { listed: true, latest: "0.96.0" },
    ];
    let looked = 0;
    let paused = 0;
    const served = await waitForServed({
      version: "0.96.0",
      look: () => answers[looked++] ?? answers.at(-1)!,
      pause: () => {
        paused += 1;
        return Promise.resolve();
      },
      tries: 40,
    });
    expect(served, "出した版が引けて最新になった答えを返さない").toEqual({ listed: true, latest: "0.96.0" });
    expect(looked, "出した版が引けて最新になった後も引き直した").toBe(3);
    expect(paused, "答えを引く前か揃った後にも待った").toBe(2);
  });

  it("release-after-stops-waiting-after-last-try", async () => {
    const waitForServed = await pick("waitForServed");
    let looked = 0;
    let paused = 0;
    const served = await waitForServed({
      version: "0.96.0",
      look: () => {
        looked += 1;
        return { listed: false, latest: "0.95.0" };
      },
      pause: () => {
        paused += 1;
        return Promise.resolve();
      },
      tries: 5,
    });
    expect(served.listed, "最後まで出した版を引けない回を通した").toBe(false);
    expect(looked, "決めた回数だけ答えを引かなかった").toBe(5);
    expect(paused, "最後の答えを引いた後にも待った").toBe(4);
  });
});

/** npmへ出す時の検査の命令を `&&` で区切った段 */
function prepublishSteps(): string[] {
  const pkg = JSON.parse(readFileSync(join(ROOT, "packages/dragon/package.json"), "utf8")) as { scripts: Record<string, string> };
  const command = pkg.scripts.prepublishOnly ?? "";
  expect(command, "packages/dragon/package.json が prepublishOnly を持たない").not.toBe("");
  return command.split("&&").map((step) => step.trim());
}

describe("npmへ出す時の検査 (#3717)", () => {
  it("prepublish-skips-the-whole-suite", () => {
    const steps = prepublishSteps();
    // `pnpm run test` は `cd ../.. && vitest run packages/dragon` で一式を回す。`test:related` のような別の名前は一式ではない
    expect(steps.filter((step) => /^pnpm (run )?test$/u.test(step)), "npmへ出す時に一式 (pnpm run test) を回す").toEqual([]);
    expect(steps.filter((step) => /\bvitest\b/u.test(step)), "npmへ出す時に vitest を直に回す").toEqual([]);
  });

  it("prepublish-builds-and-checks-pack", () => {
    const steps = prepublishSteps();
    const at = (name: string): number => steps.indexOf(`pnpm run ${name}`);
    expect(at("typecheck"), "npmへ出す時に型の検査を回さない").toBeGreaterThanOrEqual(0);
    expect(at("build"), "npmへ出す時に build を回さない").toBeGreaterThanOrEqual(0);
    // 型の検査を build の後に回す順は test-policy.test.ts の prepublish-typechecks-after-build が見る (#3732)。
    // check:pack は組んだ dist を包んで読むので、build の後に回る
    expect(at("check:pack"), "npmへ出す時に build の後で check:pack を回さない").toBeGreaterThan(at("build"));
  });

  it("maintaining-says-suite-runs-once-before-release", () => {
    const doc = readFileSync(join(ROOT, "docs/maintaining.md"), "utf8");
    const section = /^## npmへ出す時の検査\n([\s\S]*?)(?=^## |(?![\s\S]))/mu.exec(doc)?.[1];
    expect(section, "docs/maintaining.md に節 npmへ出す時の検査 が無い").toBeDefined();
    for (const word of ["`prepublishOnly`", "`check:pack`", "一式は配る前の関門", "回し直さない"]) {
      expect(section, `節 npmへ出す時の検査 が ${word} を書かない`).toContain(word);
    }
  });
});
