/**
 * AI が dragon記法で図を書く skill と、それを配るプラグイン (#3455)。
 *
 * skill は dragon の repo の `plugins/dragon/` に置き、使う人は `/plugin marketplace add cardene777/dragon` で入れる。
 * 記法を変える PR で skill も同時に直せるよう、skill の例が今の読む処理で読めるかをこの検査で縛る。
 * プラグインの版は npm の版と同じ数にし、skill は使う人の dragon の版を `dragon --version` で確かめさせる。
 * `SKILL.md` は短く保ち、図の種類ごとの書き方は `references/` に分けて、選んだ種類の file だけを読ませる。
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { api } from "./diagram-support";
// HTMLの形の図を記法へ戻す関数 (#3908)。共有のブロック集を置く助けの file を読んだ後に読む
import * as dragon from "../src/core";
// 判定の表 (#3879) と購入の図は種類の読み方が記法を読むので、参照の囲みを読む前にその種類を登録する。購入の図の囲みは早見表が持つ (#3909)
import "../src/kind-use/checkout";
import "../src/kind-use/judge";
// 試す図の舞台 (#3593) も種類の読み方が記法を読むので、参照の囲みを読む前に試す図の種類を登録する
import "../src/kind-use/try";
// 資料の例の図を描いて崩れを数える (#3909)。例が載せる図の種類だけを登録する
import "../src/kind-use/architecture";
import "../src/kind-use/chart";
import "../src/kind-use/flow";
import "../src/kind-use/matrix";
import "../src/kind-use/pairs";
import "../src/kind-use/sequence";
import "../src/kind-use/state";
import "../src/kind-use/stock";
import "../src/kind-use/time";
import { KIND_FOLDERS } from "../src/kinds/index";

/*
 * `dragon check --layout` と同じ処理を、検査の外 (この file を読む段) で先に読む。
 * 検査の中で初めて読むと、混んだ機械では変換だけで 1 件の上限 (10 秒) に近づく (#3410)
 */
const { checkText, problemLine } = await import("../src/check");

const ROOT = process.cwd();
const MARKETPLACE = join(ROOT, ".claude-plugin/marketplace.json");
const PLUGIN = join(ROOT, "plugins/dragon");
const MANIFEST = join(PLUGIN, ".claude-plugin/plugin.json");
const SKILL = join(PLUGIN, "skills/dragon");
const MAIN = join(SKILL, "SKILL.md");
const REFERENCES = join(SKILL, "references");

/** `SKILL.md` の行の上限。常に読まれる本文を短く保つ */
const MAIN_LINES = 200;

/** 日本語の字。skill の文は英語で書き、図の例の中の字だけは依頼の言葉に合わせてよい */
const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;

const read = (path: string): string => (existsSync(path) ? readFileSync(path, "utf8") : "");
const json = (path: string): Record<string, unknown> => (existsSync(path) ? (JSON.parse(read(path)) as Record<string, unknown>) : {});

/** Markdown の `heading` の行から、同じ深さか浅い次の見出しの前までの文。見出しが無い時は空 */
function sectionOf(text: string, heading: string): string {
  const start = text.split("\n").indexOf(heading);
  if (start < 0) return "";
  const depth = heading.indexOf(" ");
  const rows = text.split("\n").slice(start + 1);
  const end = rows.findIndex((row) => /^#+ /u.test(row) && row.indexOf(" ") <= depth);
  return rows.slice(0, end >= 0 ? end : undefined).join("\n");
}

/** dir の下の Markdown の file を全て */
function markdownUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return markdownUnder(path);
    return name.endsWith(".md") ? [path] : [];
  });
}

/** skill の Markdown の file。`SKILL.md` と参照の全て */
const skillFiles = (): string[] => [...(existsSync(MAIN) ? [MAIN] : []), ...markdownUnder(REFERENCES)];

/** 頭書き (`---` で囲んだ頭) の鍵と値 */
function frontmatter(text: string): Record<string, string> {
  const head = /^---\n([\s\S]*?)\n---\n/u.exec(text)?.[1] ?? "";
  return Object.fromEntries(
    head
      .split("\n")
      .map((line) => /^([a-z-]+):\s*(.*)$/u.exec(line))
      .filter((m): m is RegExpExecArray => m !== null)
      .map((m) => [m[1] ?? "", (m[2] ?? "").trim()]),
  );
}

/** 囲み。言葉が `dragon` の囲みの中身と始まる行 */
function dragonFences(text: string): { source: string; line: number }[] {
  const found: { source: string; line: number }[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]?.trim() !== "```dragon") continue;
    const end = lines.findIndex((line, k) => k > i && line.trim() === "```");
    if (end < 0) break;
    found.push({ source: lines.slice(i + 1, end).join("\n"), line: i + 2 });
    i = end;
  }
  return found;
}

/** `language` の囲み。HTMLの形とJSONの同じ図を読む検査だけが使う */
function fences(text: string, language: string): string[] {
  return [...text.matchAll(new RegExp("^```" + language + "\\n([\\s\\S]*?)^```$", "gmu"))].map(
    (match) => match[1] ?? "",
  );
}

/** 囲みの外の字。囲みの言葉を問わず中身を外す */
const outsideFences = (text: string): string => text.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gmu, "");

/** Markdown の link の行き先のうち、同じ skill の中の file を指す物 */
const localLinks = (text: string): string[] =>
  [...outsideFences(text).matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/gu)].map((m) => m[1] ?? "").filter((to) => !/^[a-z]+:/u.test(to));

/** 図の種類の置き場の dir の名前。置き場の一覧から導き、手で並べない */
/** 図の種類の置き場の名前。置き場の dir を歩くと、関係する検査を選ぶ命令がこの検査を全ての種類の描く部品へ結ぶので、書き出した一覧から引く (#3763) */
const kindNames = (): string[] => Object.keys(KIND_FOLDERS).sort();

describe("dragon記法の skill を配るプラグイン (#3455)", () => {
  it("marketplace-lists-dragon-plugin", () => {
    const market = json(MARKETPLACE);
    const plugins = (market.plugins ?? []) as { name?: string; source?: string }[];
    const entry = plugins.find((plugin) => plugin.name === "dragon");
    expect(entry, `${relative(ROOT, MARKETPLACE)} がプラグイン dragon を持たない`).toBeDefined();
    expect(entry?.source, "プラグイン dragon の置き場が plugins/dragon でない").toBe("./plugins/dragon");
    const manifest = json(MANIFEST);
    expect(manifest.name, `${relative(ROOT, MANIFEST)} の名前が dragon でない`).toBe("dragon");
    expect(typeof manifest.version, "プラグインの版が無い").toBe("string");
    expect(typeof manifest.description === "string" ? manifest.description : "", "プラグインの説明が無い").not.toBe("");
  });

  it("marketplace-describes-the-plugin", () => {
    // 説明文が無いと `claude plugin validate` が警告する (#3468)。説明は英語の 1 文で書く
    const metadata = (json(MARKETPLACE).metadata ?? {}) as { description?: unknown };
    const description = typeof metadata.description === "string" ? metadata.description : "";
    expect(description, `${relative(ROOT, MARKETPLACE)} の metadata.description が無い`).not.toBe("");
    expect(description, "説明が 1 文でない").toMatch(/^[^.!?]+[.!?]$/u);
    expect(description, "説明に日本語の字がある").not.toMatch(JAPANESE);
  });

  it("plugin-version-matches-package", () => {
    const pkg = json(join(ROOT, "packages/dragon/package.json"));
    expect(json(MANIFEST).version, "プラグインの版が @cardenelabs/dragon の版と違う").toBe(pkg.version);
  });

  it("skill-main-stays-short", () => {
    const text = read(MAIN);
    expect(text, `${relative(ROOT, MAIN)} が無い`).not.toBe("");
    const head = frontmatter(text);
    expect(head.name, "skill の名前が dragon でない").toBe("dragon");
    expect(head.description ?? "", "skill の説明が無い").not.toBe("");
    const lines = text.split("\n").length;
    expect(lines, `SKILL.md が ${lines} 行で、上限の ${MAIN_LINES} 行を超える`).toBeLessThanOrEqual(MAIN_LINES);
  });

  // 説明は skill を呼ぶかの手掛かりになる。ブロックに触れないと、共有のブロックを足して PR を出す頼みで skill を呼ばない回が出た (#3546)
  it("skill-description-names-shared-blocks", () => {
    const description = frontmatter(read(MAIN)).description ?? "";
    expect(description, "skill の説明がブロックの定義に触れない").toMatch(/\bdefines? (?:a |its own )?blocks?\b/u);
    expect(description, "skill の説明が共有のブロック集に触れない").toMatch(/\bshared block/u);
    expect(description, "skill の説明が dragon の repo への pull request に触れない").toMatch(/\bpull request\b/u);
  });

  it("skill-links-resolve", () => {
    const files = skillFiles();
    expect(files.length, "skill の file が無い").toBeGreaterThan(1);
    const broken = files.flatMap((file) =>
      localLinks(read(file))
        .filter((to) => !existsSync(join(dirname(file), to)))
        .map((to) => `${relative(ROOT, file)} -> ${to}`),
    );
    expect(localLinks(read(MAIN)).length, "SKILL.md が参照の file を 1 つも名指さない").toBeGreaterThan(0);
    expect(broken, "名指した file が無い").toEqual([]);
  });

  it("skill-covers-every-kind", () => {
    const kinds = kindNames();
    // 走査の空振りを避ける。図の種類は 1 つ以上ある
    expect(kinds.length, "図の種類の置き場を数えられない").toBeGreaterThan(0);
    const main = read(MAIN);
    const missing = kinds.filter((kind) => !existsSync(join(REFERENCES, "kinds", `${kind}.md`)));
    const unnamed = kinds.filter((kind) => !main.includes(`references/kinds/${kind}.md`));
    expect(missing, "書き方の参照が無い図の種類").toEqual([]);
    expect(unnamed, "SKILL.md が名指さない図の種類の参照").toEqual([]);
  });

  it("skill-fences-parse", () => {
    const parse = api("parseNotation");
    const fences = skillFiles().flatMap((file) => dragonFences(read(file)).map((fence) => ({ ...fence, file })));
    // 走査の空振りを避ける。どの図の種類の参照も読める例を 1 つ以上持つ
    expect(fences.length, "skill に dragon の囲みが無い").toBeGreaterThanOrEqual(kindNames().length);
    const failed = fences.flatMap(({ source, line, file }) => {
      const parsed = parse(source, { lang: "en" });
      return parsed.ok ? [] : [`${relative(ROOT, file)}:${line + (parsed.errors[0]?.line ?? 1) - 1} ${parsed.errors[0]?.message ?? ""}`];
    });
    expect(failed, "読めない dragon の囲み").toEqual([]);
  });

  it("skill-written-in-english", () => {
    const files = skillFiles();
    expect(files.length, "skill の file が無い").toBeGreaterThan(0);
    const japanese = files.flatMap((file) =>
      outsideFences(read(file))
        .split("\n")
        .map((line, i) => ({ line, at: i + 1 }))
        .filter(({ line }) => JAPANESE.test(line))
        .map(({ at }) => `${relative(ROOT, file)}:${at}`),
    );
    expect(japanese, "囲みの外に日本語の字を持つ行").toEqual([]);
  });

  it("skill-names-version-check-and-fix-loop", () => {
    const text = read(MAIN);
    const steps = {
      "使う人の dragon の版を確かめる": "dragon --version",
      "書いた後に確かめて直す": "dragon check",
      "説明の図は段と say で書く": "`step` and `say`",
      "短い記法は小さな図と下書きに使う": "short form",
      "図の中の字は依頼の言葉に合わせる": "same language as the request",
    };
    const missing = Object.entries(steps)
      .filter(([, words]) => !text.includes(words))
      .map(([step, words]) => `${step} (${words})`);
    expect(missing, "SKILL.md が書かない手順").toEqual([]);
  });

  it("skill-blocks-reference-covers-define-share-and-pr", () => {
    const text = read(join(REFERENCES, "blocks.md"));
    const parts = {
      "図の頭の定義の書き方": "blocks 1",
      "共有のブロック集の置き場": "packages/dragon/blocks/",
      "共有のブロック集の見本の置き場": "packages/dragon/blocks/examples/",
      "PR の作り方": "gh pr create",
    };
    const missing = Object.entries(parts)
      .filter(([, words]) => !text.includes(words))
      .map(([part, words]) => `${part} (${words})`);
    expect(missing, "ブロックの参照が書かない事").toEqual([]);
  });

  // PR を出す前の確かめは、入れた dragon で定義の file と見本を回す。fork を組み立てた CLI は評価の囲いでも利用者の手元でも重い (#3508)
  it("skill-blocks-pr-checks-with-installed-dragon", () => {
    const text = read(join(REFERENCES, "blocks.md"));
    const start = text.indexOf("## Offer a reusable block to the dragon repo");
    expect(start, "PR を出す手順の節が無い").toBeGreaterThanOrEqual(0);
    // 見出しの頭の 1 字を外して、次の節の見出しまでを切り出す
    const rest = text.slice(start + 1);
    const end = rest.search(/^## /mu);
    const section = end >= 0 ? rest.slice(0, end) : rest;
    expect(section, "定義の file を入れた dragon で確かめない").toMatch(/dragon check packages\/dragon\/blocks\/<name>\.dragon/u);
    expect(section, "見本を --blocks で定義を渡して確かめない").toMatch(/dragon check --blocks packages\/dragon\/blocks\/<name>\.dragon packages\/dragon\/blocks\/examples\/<name>\.dragon/u);
    expect(section, "fork を組み立てた CLI で確かめる手順が残る").not.toContain("dist/cli.js");
    expect(section, "pnpm verify を手順から外した").toContain("pnpm verify");
    expect(section, "pnpm verify を回せない時に PR 本文へ書くと書かない").toMatch(/cannot run `pnpm verify`[^\n]*PR body|PR body[^\n]*cannot run `pnpm verify`/u);
  });

  // 見本は定義を頭に書かないので、書き出して見る時も `--blocks` で定義を渡す。Chromium が無い時は頁に書き出す (#3606)
  it("skill-blocks-export-with-definitions", () => {
    const section = sectionOf(read(join(REFERENCES, "blocks.md")), "## Offer a reusable block to the dragon repo");
    expect(section, "PR を出す手順の節が無い").not.toBe("");
    expect(section, "見本を --blocks で定義を渡して PNG に書き出さない").toMatch(/dragon export --blocks packages\/dragon\/blocks\/<name>\.dragon packages\/dragon\/blocks\/examples\/<name>\.dragon --format png/u);
    expect(section, "Chromium が無い時に --format html で書き出すと書かない").toMatch(/Chromium[^\n]*--format html|--format html[^\n]*Chromium/u);
  });

  // 9 種類のどれにも合わない時は、押し込まず Issue も急がず、近い種類で描いて書き出し、足りるかを利用者が決める (#3513)
  it("skill-no-fitting-kind-draws-first", () => {
    const section = sectionOf(read(MAIN), "## 2. Pick the kind");
    expect(section, "図の種類を選ぶ節が無い").not.toBe("");
    const parts = {
      "どの種類にも合わない時の書き出し": /When no kind fits/u,
      "近い種類で書く": /closest kind/u,
      "崩れまで確かめる": /dragon check --layout/u,
      "書き出して見せる": /dragon export/u,
      "利用者が決める": /the user decides/u,
      "Issue へ進む道": /issue/iu,
    };
    const missing = Object.entries(parts)
      .filter(([, pattern]) => !pattern.test(section))
      .map(([part]) => part);
    expect(missing, "図の種類を選ぶ節が、合う種類が無い時に書かない事").toEqual([]);
  });

  // 新しい図の種類の Issue は、立てる前に聞き、試した記法と描けなかった所を本文に載せる (#3513)
  it("skill-new-kind-issue-carries-attempt", () => {
    const section = sectionOf(read(join(REFERENCES, "blocks.md")), "## Ask for a new kind of diagram");
    expect(section, "新しい図の種類を頼む節が無い").not.toBe("");
    const parts = {
      "立てる前に利用者に聞く": /Ask the user first/u,
      "描きたい動き": /what the diagram must show/u,
      "試した記法を dragon の囲みで載せる": /```dragon/u,
      "描けなかった所": /could not draw/u,
      "Issue の立て方": /gh issue create --repo cardene777\/dragon/u,
    };
    const missing = Object.entries(parts)
      .filter(([, pattern]) => !pattern.test(section))
      .map(([part]) => part);
    expect(missing, "新しい図の種類を頼む節が書かない事").toEqual([]);
  });

  it("skill-setup-reference-covers-three-ways", () => {
    const text = read(join(REFERENCES, "setup.md"));
    const ways = {
      "npm での入れ方": "npm install @cardenelabs/dragon",
      "文書のサイトに置く script の 1 行": '<script type="module"',
      "Markdown から作った HTML の囲み": "language-dragon",
      "README に画像で埋める書き出し": "dragon export",
      "アプリで描く関数": "renderDiagram",
    };
    const missing = Object.entries(ways)
      .filter(([, words]) => !text.includes(words))
      .map(([way, words]) => `${way} (${words})`);
    expect(missing, "入れ方の参照が書かない事").toEqual([]);
  });

  // 記法が正しくても、描くと番号の丸や線が詰まり、形を持つブロックから枠や字がはみ出す図がある (#3484)。
  // skill は描いた結果の崩れを確かめ、記法で直せる崩れを直してから、残った崩れを段と物の名前で伝えさせる
  it("skill-names-layout-check-loop", () => {
    const text = read(MAIN);
    const steps = {
      "描いた結果の崩れを確かめる": "dragon check --layout",
      "崩れた段の PNG を書き出す": "--format png --step",
      "崩れの直し方の参照": "references/layout.md",
      "残った崩れを段の番号で伝える": "step number",
      "書き出せない時は文だけで伝える": "Chromium",
    };
    const missing = Object.entries(steps)
      .filter(([, words]) => !text.includes(words))
      .map(([step, words]) => `${step} (${words})`);
    expect(missing, "SKILL.md が書かない崩れの手順").toEqual([]);
  });

  it("skill-blocks-names-block-icon", () => {
    // 箱を元にしたブロックの定義は icon の行を持てる。共有の +bridge は石の橋の絵柄を持つ角丸の箱 (#3489)
    const text = read(join(REFERENCES, "blocks.md"));
    expect(text, "references/blocks.md が無い").not.toBe("");
    const definitions = [...text.matchAll(/^ *block \+[a-z][a-z0-9-]*\n(?:.*\n)*? *end$/gmu)].map((match) => match[0]);
    expect(definitions.length, "定義の見本を数えられない (走査の空振り)").toBeGreaterThan(0);
    expect(
      definitions.some((d) => /^ *base box\b/mu.test(d) && /^ *icon tabler:[a-z0-9-]+$/mu.test(d)),
      "箱を元にした定義に Tabler の絵柄の icon の行を書く見本が無い",
    ).toBe(true);
    const bridgeRow = text.split("\n").find((line) => line.startsWith("| `+bridge` |")) ?? "";
    expect(bridgeRow, "共有の +bridge の行が石の橋の絵柄を持たない").toContain("tabler:building-bridge-2");
    expect(bridgeRow, "共有の +bridge の行がまだアーチの path を持つ").not.toContain("path");
  });

  it("skill-shared-blocks-table-lists-every-block", () => {
    // 共有のブロックの表は、共有のブロック集の全ての定義を名前と元と色の役と絵柄で挙げる (#3522)。
    // 挙げる定義は置き場の file から導く。#3522 で足した 8 つは、置き場に file が在ることも確かめる
    const shared = join(ROOT, "packages/dragon/blocks");
    const added = ["+wallet", "+contract", "+oracle", "+validator", "+queue", "+cache", "+gateway", "+async"];
    const files = [...new Set([...readdirSync(shared).filter((name) => name.endsWith(".dragon")), ...added.map((name) => `${name.slice(1)}.dragon`)])].map((name) => join(shared, name));
    const section = sectionOf(read(join(REFERENCES, "blocks.md")), "## Shared blocks");
    expect(section, "references/blocks.md に Shared blocks の節が無い").not.toBe("");
    const rows = section.split("\n").filter((line) => line.startsWith("| `+"));
    const field = (text: string, key: string): string | undefined => new RegExp(`^ *${key} (\\S+)$`, "mu").exec(text)?.[1];
    const missing = files.flatMap((file) => {
      const text = read(file);
      if (text === "") return [`${relative(ROOT, file)} が無い`];
      const name = /^block (\+[a-z][a-z0-9-]*)$/mu.exec(text)?.[1] ?? "";
      const row = rows.find((line) => line.startsWith(`| \`${name}\` |`));
      if (row === undefined) return [`${name} の行が無い`];
      const base = field(text, "base");
      const wants = [field(text, "color"), field(text, "icon")].flatMap((value) => (value === undefined ? [] : [`\`${value}\``]));
      return [
        ...(row.split("|")[2]?.trim() === `\`${base ?? ""}\`` ? [] : [`${name} の行の元の欄が \`${base ?? ""}\` でない`]),
        ...wants.filter((want) => !row.includes(want)).map((want) => `${name} の行が ${want} を持たない`),
      ];
    });
    expect(missing, "共有のブロックの表に無い定義").toEqual([]);
  });

  it("skill-layout-fixes-and-issue-route", () => {
    const text = read(join(REFERENCES, "layout.md"));
    expect(text, "references/layout.md が無い").not.toBe("");
    const parts = {
      "崩れの種類 (浮いた丸)": "badge-off-shape",
      "崩れの種類 (はみ出した枠)": "slot-outside-shape",
      "崩れの種類 (はみ出した字)": "text-outside-shape",
      "崩れの種類 (近すぎる丸)": "badges-close",
      "崩れの種類 (枠線に乗る丸)": "badge-on-frame",
      "崩れの種類 (詰まった線)": "lines-close",
      "崩れの種類 (図の枠からはみ出す部品、#3515)": "part-outside-frame",
      "崩れの種類 (配管の図の部品に重なる札、#3523)": "chip-over-part",
      "崩れの種類 (箱の縁の後ろを通る管、#3523)": "pipe-behind-box",
      "崩れの種類 (重なって通る管、#3523)": "pipes-merged",
      "崩れの種類 (管に近すぎる弁、#3523)": "valve-near-pipe",
      "札を短くする直し方 (#3515)": "Shorten the tag",
      "崩れの種類 (線から離れた名前)": "label-off-line",
      "崩れの種類 (別の線に乗る名前、#3552)": "label-on-line",
      "崩れの種類 (囲みの枠線をまたぐ名前、#3554)": "label-on-frame",
      "崩れの種類 (ドーナツの輪の内側に収まらない段の名前、#3560)": "title-outside-ring",
      "名前の置く側の指示を外す直し方": "[side:",
      "崩れの種類 (字を横切る線)": "line-crosses-text",
      // 線が箱か囲みの枠に沿って近すぎる崩れと、字が自分の枠に接する崩れ (#3526)
      "崩れの種類 (枠に近い線)": "line-near-border",
      "崩れの種類 (枠に接する字)": "text-touches-border",
      "崩れの種類 (箱の裏を通る線、#3607)": "line-behind-box",
      "囲みの外を回る線の直し方 (#3607)": "around the outside of the leftmost or rightmost column",
      "箱の並びを変える直し方": "Reorder the boxes",
      "名前を短くする直し方": "Shorten",
      "描き方の側の崩れを課題として送る案内": "blocks.md",
    };
    const missing = Object.entries(parts)
      .filter(([, words]) => !text.includes(words))
      .map(([part, words]) => `${part} (${words})`);
    expect(missing, "崩れの参照が書かない事").toEqual([]);
  });

  it("skill-layout-names-text-overlaps", () => {
    // `dragon check --layout`は字どうしの重なりも崩れとして知らせる (#3790)。崩れの種類の表に行を持ち、記法で直す手を書く
    const text = read(join(REFERENCES, "layout.md"));
    expect(text, "references/layout.md が無い").not.toBe("");
    const row = text.split("\n").find((line) => line.startsWith("| `texts-overlap` |"));
    expect(row, "崩れの種類の表に字どうしの重なり (texts-overlap) の行が無い").toBeDefined();
    const fix = text.split("\n").find((line) => line.startsWith("- `texts-overlap`"));
    expect(fix, "記法で直す手の一覧に字どうしの重なり (texts-overlap) の直し方が無い").toBeDefined();
  });

  it("skill-layout-no-reply-workaround", () => {
    // 行きと帰りの線は dragon が崩れの下限より広く離して描くので (#3521)、記法で避ける手と、描き方の側の崩れとして伝える案内を書かない
    const layout = read(join(REFERENCES, "layout.md"));
    const skill = read(join(SKILL, "SKILL.md"));
    expect(layout, "references/layout.md が無い").not.toBe("");
    expect(skill, "SKILL.md が無い").not.toBe("");
    const checks: [string, string, string][] = [
      ["references/layout.md", layout, "a request and its reply"],
      ["references/layout.md", layout, "reply drawn right next to its request"],
      ["SKILL.md", skill, "a request and its reply drawn on top of each other"],
    ];
    const said = checks.flatMap(([file, text, words]) => (text.includes(words) ? [`${file}: ${words}`] : []));
    expect(said, "行きと帰りの線の崩れを記法で避ける手か、描き方の側の崩れとして書く").toEqual([]);
  });
});

/** ほかのスキルが musubi で従う中身の宣言 (#3807) */
const MUSUBI = join(SKILL, "musubi.json");
/** skill の dir から見た参照の file。`/` で区切る */
const referenceFiles = (): string[] => markdownUnder(REFERENCES).map((path) => relative(SKILL, path).split("\\").join("/")).sort();
/** 参照の file の中身の名前。図の種類の file は種類の名前、ほかは file の名前 */
const contentName = (file: string): string => file.replace(/^references\/(?:kinds\/)?/u, "").replace(/\.md$/u, "");
/** 宣言が出す中身 */
/** musubi.json が出す中身。名前ごとのバージョンと file */
const provided = (): Record<string, { version?: string; file?: string }> => (json(MUSUBI).provides ?? {}) as Record<string, { version?: string; file?: string }>;

describe("ほかのスキルが musubi で従う中身 (#3807)", () => {
  it("skill-musubi-provides-every-reference", () => {
    const files = referenceFiles();
    // 走査の空振りを避ける。参照の file は記法と図の種類の分だけある
    expect(files.length, "参照の file を数えられない").toBeGreaterThan(kindNames().length);
    expect(json(MUSUBI).musubi, "musubi の定義の版").toBe("2026-11-20");
    const provides = provided();
    // 中身のバージョンは中身を変えるたびに musubi の決まりで上がるので、MAJOR.MINOR.PATCH の形だけを見る (#3809)
    const missing = files.filter((file) => provides[contentName(file)]?.file !== file || !/^\d+\.\d+\.\d+$/u.test(provides[contentName(file)]?.version ?? ""));
    expect(missing, "MAJOR.MINOR.PATCH のバージョンの中身として出していない参照の file").toEqual([]);
    const absent = Object.values(provides).map((content) => content.file ?? "").filter((file) => !existsSync(join(SKILL, file)));
    expect(absent, "中身が名指すのに無い file").toEqual([]);
  });

  it("skill-musubi-names-only-references", () => {
    expect(Object.keys(json(MUSUBI)).sort(), "musubi.json の欄").toEqual(["musubi", "provides"]);
    const provides = provided();
    const files = new Set(referenceFiles());
    expect(Object.keys(provides).length, "中身を数えられない").toBeGreaterThan(0);
    const outside = Object.entries(provides).filter(([, content]) => !files.has(content.file ?? "")).map(([name]) => name);
    const extra = Object.entries(provides).filter(([, content]) => Object.keys(content).some((key) => key !== "version" && key !== "file")).map(([name]) => name);
    expect(outside, "references の下に無い file を名指す中身").toEqual([]);
    expect(extra, "version と file の他の欄を持つ中身").toEqual([]);
  });

  it("skill-names-musubi-contents", () => {
    const section = sectionOf(read(MAIN), "## Contents other skills follow");
    expect(section, "SKILL.md に musubi で従う中身の節が無い").not.toBe("");
    const unnamed = referenceFiles().map(contentName).filter((name) => !section.includes(`\`${name}\``));
    expect(unnamed, "節が名を挙げない中身").toEqual([]);
  });
});

/** 題材を問いに分け、問いの型ごとに使う図の種類と部品を挙げる参照 (#3909) */
const PLAN = join(REFERENCES, "plan.md");
/** 全ての図の種類と部品の最小の書き方を 1 枚に持つ早見表 (#3909) */
const CHEATSHEET = join(REFERENCES, "cheatsheet.md");
/** 図を載せた説明の頁を書き、1 枚の HTML に書き出す参照 (#3909) */
const PAGE = join(REFERENCES, "page.md");
/** 題材ごとに作った資料の例。参照の `example-<題材>.md` で、1 つの file が 1 枚の説明の頁 (#3909) */
const examplePages = (): string[] =>
  existsSync(REFERENCES)
    ? readdirSync(REFERENCES)
        .filter((name) => /^example-[a-z0-9-]+\.md$/u.test(name))
        .sort()
        .map((name) => join(REFERENCES, name))
    : [];

/** `words` を含む `## ` の節。無い時は空 */
function sectionWith(text: string, words: string): string {
  const heading = text
    .split("\n")
    .filter((line) => line.startsWith("## "))
    .find((line) => sectionOf(text, line).includes(words));
  return heading === undefined ? "" : sectionOf(text, heading);
}

/** 囲みの最初の行。注釈と空の行を除く */
const headLine = (source: string): string => source.split("\n").find((line) => line.trim() !== "" && !line.trim().startsWith("//"))?.trim() ?? "";

/** 並べた語と形のうち、`text` に無い物の名前 */
const absent = (text: string, parts: Record<string, RegExp>): string[] =>
  Object.entries(parts)
    .filter(([, pattern]) => !pattern.test(text))
    .map(([part]) => part);

describe("題材に合う図の種類と部品を選び、複数の図を組んだ頁を作る (#3909)", () => {
  // 種類の表から 1 つ選んで 1 枚書く流れでは、いつも同じ種類の図を 1 枚だけ作っていた。図を書く前に、問いごとの構成案を立てさせる
  it("skill-plans-questions-before-figures", () => {
    const text = read(MAIN);
    const section = sectionOf(text, "## 2. Pick the kind");
    expect(section, "図の種類を選ぶ節が無い").not.toBe("");
    const missing = absent(section, {
      "題材を問いに分ける": /Split the topic into the questions/u,
      "問いの型の表を開く": /\]\(references\/plan\.md\)/u,
      "問いごとに 2〜4 枚の図を決める": /2 to 4 figures for each question/u,
      "構成案を図より先に書く": /Write the plan down before the first figure/u,
      "構成案の後に 1 枚ずつ書く": /one at a time/u,
    });
    expect(missing, "図の種類を選ぶ節が書かない、構成案の段の事").toEqual([]);
    expect(existsSync(PLAN), "問いの型の表の参照 (references/plan.md) が無い").toBe(true);
    // 構成案の段は、図を書く段より前に在る
    const planAt = text.indexOf("](references/plan.md)");
    const writeAt = text.indexOf("## 3. Write the diagram");
    expect(writeAt, "図を書く節が無い").toBeGreaterThanOrEqual(0);
    expect(planAt >= 0 && planAt < writeAt, "構成案の段が、図を書く節より後に在る").toBe(true);
  });

  it("skill-question-types-name-kinds-and-parts", () => {
    const section = sectionOf(read(PLAN), "## Question types");
    expect(section, "references/plan.md に Question types の節が無い").not.toBe("");
    const rows = section.split("\n").filter((line) => line.startsWith("| ") && !line.startsWith("|---"));
    const kinds = new Set(kindNames());
    // 問いの型ごとに、必ず挙げる図の種類と部品 (札、場面、判定の表、目盛り)
    const types: Record<string, string[]> = {
      "How it works": ["`architecture`", "`[note: pop]`"],
      "Pass or block": ["`judge`"],
      Difference: ["`scene`"],
      "One case step by step": ["`flow`", "`sequence`"],
      Amount: ["`chart`", "`gauge`"],
    };
    const problems = Object.entries(types).flatMap(([type, words]) => {
      const row = rows.find((line) => line.startsWith(`| ${type} |`));
      if (row === undefined) return [`${type} の行が無い`];
      const named = [...row.matchAll(/`([a-z]+)`/gu)].map((match) => match[1] ?? "").filter((word) => kinds.has(word));
      return [...(named.length > 0 ? [] : [`${type} の行が図の種類を 1 つも名指さない`]), ...words.filter((word) => !row.includes(word)).map((word) => `${type} の行が ${word} を挙げない`)];
    });
    expect(problems, "問いの型の表に足りない事").toEqual([]);
  });

  // 構成案を立てるのに種類の数だけ参照を開くと遅いので、全ての種類と部品の最小の書き方を 1 枚にまとめる
  it("skill-cheatsheet-covers-every-kind-and-part", () => {
    const text = read(CHEATSHEET);
    expect(text, "早見表 (references/cheatsheet.md) が無い").not.toBe("");
    expect(sectionOf(read(MAIN), "## 2. Pick the kind"), "図の種類を選ぶ節が早見表を指さない").toContain("](references/cheatsheet.md)");
    const fences = dragonFences(text);
    const kinds = kindNames().filter((kind) => !fences.some(({ source }) => headLine(source).split(" ")[0] === kind));
    const parts: Record<string, (source: string) => boolean> = {
      "札 (1 行目の [note: pop])": (source) => /\[note: pop\]/u.test(headLine(source)),
      "場面 (scene と end)": (source) => /^\s*scene \S/mu.test(source) && /^\s*end\s*$/mu.test(source),
      "判定の表 (judge と rule と case)": (source) => headLine(source).startsWith("judge ") && /^rule \S/mu.test(source) && /^case \S/mu.test(source),
      "目盛り (gauge と set)": (source) => /^gauge \S/mu.test(source) && /^\s*set \S+: \d/mu.test(source),
    };
    const missingParts = Object.entries(parts)
      .filter(([, uses]) => !fences.some(({ source }) => uses(source)))
      .map(([part]) => part);
    const parse = api("parseNotation");
    const failed = fences.flatMap(({ source, line }) => {
      const parsed = parse(source, { lang: "en" });
      return parsed.ok ? [] : [`${relative(ROOT, CHEATSHEET)}:${line + (parsed.errors[0]?.line ?? 1) - 1} ${parsed.errors[0]?.message ?? ""}`];
    });
    expect({ kinds, parts: missingParts, failed }, "早見表に無い種類と部品と、読めない囲み").toEqual({ kinds: [], parts: [], failed: [] });
  });

  // 出来上がりは 1 枚の HTML。今は説明の頁 (layout: guide) を書いて書き出す。HTML の形で直に書く道は #3908 が足す
  it("skill-builds-one-html-page", () => {
    const step = sectionWith(read(MAIN), "](references/page.md)");
    expect(step, "SKILL.md に説明の頁の参照 (references/page.md) を指す節が無い").not.toBe("");
    const stepMissing = absent(step, {
      "1 枚の HTML にする": /one HTML page/u,
      "説明の頁で書く": /`layout: guide`/u,
      "書き出す命令": /dragon export \S+\.md/u,
    });
    const page = read(PAGE);
    expect(page, "説明の頁の参照 (references/page.md) が無い").not.toBe("");
    const pageMissing = absent(page, {
      "頭書きの layout: guide": /^---\nlayout: guide\n(?:.*\n)*?---$/mu,
      "問いを ### で書く": /^### \S/mu,
      "書き出す命令": /^dragon export \S+\.md$/mu,
      "HTML の形で書く道 (#3908)": /\]\(https:\/\/github\.com\/cardene777\/dragon\/issues\/3908\)/u,
    });
    expect({ step: stepMissing, page: pageMissing }, "1 枚の HTML にする手順に足りない事").toEqual({ step: [], page: [] });
  });

  // 図の質を上げるため、描いた図を記法と崩れの確かめに通した後、幅 728px と幅 390px の画像で見て直してから渡させる。
  // PNG の書き出しは `--width` を渡しても同じ止めた絵を撮るので、幅ごとの画像は書き出した HTML を幅を決めて撮る
  it("skill-review-exports-two-widths", () => {
    const section = sectionWith(read(MAIN), "--viewport-size 728,");
    expect(section, "SKILL.md に幅 728px の画像を撮る節が無い").not.toBe("");
    const missing = absent(section, {
      "崩れを確かめる": /dragon check --layout/u,
      "HTML に書き出す": /dragon export \S+ --format html/u,
      "幅 728px の画像": /npx playwright-core screenshot --viewport-size 728,\d+ /u,
      "幅 390px の画像": /npx playwright-core screenshot --viewport-size 390,\d+ /u,
      "崩れを直す": /\bbreaks\b/u,
      "字のはみ出しを直す": /text that sticks out/u,
      "薄い説明を直す": /thin explanations/u,
      "直してから渡す": /before you hand/u,
    });
    expect(missing, "見て直す段が書かない事").toEqual([]);
  });

  it("skill-example-pages-check-clean", () => {
    const pages = examplePages();
    // 走査の空振りを避ける。例は 1 件以上ある
    expect(pages.length, "参照に資料の例 (references/example-<題材>.md) が無い").toBeGreaterThan(0);
    const problems = pages.flatMap((file) => {
      const text = read(file);
      const name = relative(ROOT, file);
      const shape = [
        ...(/^---\nlayout: guide\n(?:.*\n)*?---\n/u.test(text) ? [] : [`${name} が layout: guide の頁でない`]),
        ...(dragonFences(text).length >= 2 ? [] : [`${name} が図を 2 枚以上持たない`]),
      ];
      // 崩れを確かめる形は、記法の誤りと知らせ (`dragon check`) に崩れ (`--layout`) を足して返す
      const found = checkText(name, text, "markdown", "en", { layout: (step, said) => `Step ${step}: ${said}` });
      return [...shape, ...found.map(problemLine)];
    });
    expect(problems, "資料の例の誤りと知らせと崩れ").toEqual([]);
  });
});

/** 説明の頁の参照の表で、`head` の欄で始まる行。無い時は空 (#4003) */
const pageRow = (head: string): string =>
  read(PAGE)
    .split("\n")
    .find((line) => line.startsWith(`| ${head} |`)) ?? "";

/** `MAJOR.MINOR.PATCH` の版を比べられる数にする */
const versionRank = (version: string): number => {
  const [major = 0, minor = 0, patch = 0] = version.split(".").map(Number);
  return major * 1_000_000 + minor * 1_000 + patch;
};

/*
 * 0.89.0 (#4010) で説明の頁は上のタブを無くし、話題が 2 つ以上の頁は全体像の頁と話題ごとの頁に分けて、左の目次で開く形になった。
 * 参照の page.md は話題が 1 つの頁に続くと書き、撮った絵が最初のタブを写すと書いたままで、musubi で従うほかのスキルに食い違う説明を渡していた
 */
describe("説明の頁の手引きが話題ごとの頁と左の目次を書く (#4003)", () => {
  it("skill-page-describes-topic-pages", () => {
    const row = pageRow("`## <topic>`");
    expect(row, "page.md に ## <topic> の行が無い").not.toBe("");
    const missing = absent(row, {
      "話題が 1 つの頁は全ての節を 1 つの頁に並べる": /page with one topic[^|]*one page/u,
      "話題が 2 つ以上の頁は全体像の頁と話題ごとの頁に分ける": /two or more topics[^|]*an overview page and one page per topic/u,
      "左の目次で頁を開く": /menu on the left/u,
    });
    expect(missing, "## <topic> の行が書かない頁の分け方").toEqual([]);
  });

  it("skill-page-describes-menu-per-question", () => {
    const row = pageRow("`### <question>`");
    expect(row, "page.md に ### <question> の行が無い").not.toBe("");
    const missing = absent(row, {
      "話題が 1 つの頁では目次がその節へ移る": /one topic[^|]*click scrolls to the section/u,
      "話題ごとに分けた頁では目次がその問いだけを出す": /split into topic pages[^|]*shows only that question/u,
    });
    expect(missing, "### <question> の行が書かない目次の動き").toEqual([]);
  });

  it("skill-musubi-page-version-raised", () => {
    const version = provided().page?.version ?? "";
    expect(version, "musubi の page の版").toMatch(/^\d+\.\d+\.\d+$/u);
    expect(versionRank(version), `musubi の page の版 (${version}) が 1.0.0 から上がっていない`).toBeGreaterThan(versionRank("1.0.0"));
  });
});

/** 変更の一覧の `file` (repo の根から) の項。項は `- ` で始まる行 (#4036) */
const changelogItems = (file: string): string[] =>
  read(join(ROOT, file))
    .split("\n")
    .filter((line) => line.startsWith("- "));

/*
 * #4024 で話題が 2 つ以上の説明の頁は、頁の上のヘッダーに題と全体像と話題のタブを置き、左の目次に開いている話題の問いだけを並べる形になった。
 * #4029 で見出しは h1 から h5 まで段ごとに違う形になった。参照の page.md は節に番号が付き、左の目次が全ての問いを並べると書いたままだった。
 * #4003 の page.md に tab の語を書かせない検査は、ヘッダーのタブが戻ったので、古い形の文を書かない検査 (skill-page-names-no-old-guide-form) に置き換えた
 */
describe("説明の頁の手引きがヘッダーのタブと開いている話題の目次と見出しの形を書く (#4036)", () => {
  it("skill-page-names-no-old-guide-form", () => {
    const page = read(PAGE);
    expect(page, "説明の頁の参照 (references/page.md) が無い").not.toBe("");
    const stale = page
      .split("\n")
      .map((line, k) => ({ line, at: k + 1 }))
      .filter(({ line }) => /Topics follow one another on one page|\bnumbered\b|`\d+-\d+`|lists every (?:topic|question)|first tab/iu.test(line))
      .map(({ line, at }) => `page.md:${at} ${line}`);
    expect(stale, "話題が 1 つの頁に続く、節に番号が付く、目次が全ての問いを並べる、撮った絵が最初のタブを写すと読める行").toEqual([]);
  });

  it("skill-page-describes-header-tabs", () => {
    const missing = absent(read(PAGE), {
      "ヘッダーが題と全体像と話題ごとのタブを持つ": /header[^\n]*the title and tabs for the overview and each topic/u,
      "タブが題の横に入らない時は題の下の段へ移る": /tabs do not fit[^\n]*row under the title/u,
      "携帯の幅ではタブの段を横に送る": /On a phone[^\n]*row of tabs scrolls sideways/u,
    });
    expect(missing, "page.md が書かないヘッダーの形").toEqual([]);
  });

  it("skill-page-describes-open-topic-menu", () => {
    const missing = absent(read(PAGE), {
      "左の目次は開いている話題の問いだけを並べる": /menu on the left lists only the questions of the open topic/u,
      "開いている頁の #### の見出しを並べる": /`####` headings of the open page/u,
      "開いている頁を灰色の地と太字で示す": /open page[^\n]*gray background and bold/u,
      "番号を出さない": /shows no numbers/u,
      "見出しか図の題を並べる頁の行は左に開閉の矢印を持つ": /row that lists headings or figure titles has an arrow on its left/u,
      "開いている頁の矢印は下を向き、押すと頁を移らずに並びを開け閉めする": /points down for the open page[^\n]*folds or unfolds the list without leaving the page/u,
    });
    expect(missing, "page.md が書かない左の目次の形").toEqual([]);
  });

  it("skill-page-describes-theme-switch", () => {
    const missing = absent(read(PAGE), {
      "ヘッダーの右の端に明暗の切り替えを置く": /header ends with a light and dark switch/u,
      "話題が1つの頁は左の目次の頭に置く": /page with one topic puts it at the top of the menu/u,
      "パソコンの表示がダークでもライトで開く": /opens light even when the computer shows dark/u,
      "切り替えは頁と図をそろってダークにする": /switch turns the page and its figures dark together/u,
      "ブラウザが選んだ明暗を覚える": /browser keeps the choice/u,
      "ダークの頁もライトで刷る": /dark page still prints light/u,
    });
    expect(missing, "page.md が書かない明暗の切り替えの形").toEqual([]);
  });

  it("skill-page-describes-overview-and-phone", () => {
    const missing = absent(read(PAGE), {
      "全体像の頁は左の目次を出さない": /overview page has no menu on the left/u,
      "全体像の頁は本文を中央に置く": /overview page[^\n]*centers the text/u,
      "幅 860px 以下で目次の釦にまとまり、頁を選ぶと閉じる": /860px wide or less[^\n]*menu button[^\n]*picking a page closes it/u,
    });
    expect(missing, "page.md が書かない全体像と携帯の幅の形").toEqual([]);
  });

  it("skill-page-overview-lists-no-route", () => {
    const missing = absent(read(PAGE), {
      "話題が1つの頁は全体像の図の後に話題の並びを出す": /page with one topic.*overview figure.*followed by the topic/u,
      "全体像の図を持たない頁は話題の並びを出す": /page with no overview figure.*topics in order/u,
    });
    expect(missing, "page.md が話題の並びを出す全体像の形を絞って書かない").toEqual([]);
  });

  it("skill-page-describes-heading-shapes", () => {
    const missing = absent(read(PAGE), {
      "h1 は暗い帯に明るい字": /\(`#`\)[^\n]*dark band with light text/u,
      "h2 は字の色の下線": /\(`##`\)[^\n]*underline in the text color/u,
      "h3 は左に話題の色の縦線": /\(`###`\)[^\n]*bar in the topic's color on its left/u,
      "h4 は淡い地の帯": /`####` heading[^\n]*pale band/u,
      "h5 は点線の下線": /`#####` heading[^\n]*dashed underline/u,
    });
    expect(missing, "page.md が書かない見出しの段ごとの形").toEqual([]);
  });

  it("skill-musubi-page-version-above-1-0-1", () => {
    const version = provided().page?.version ?? "";
    expect(version, "musubi の page の版").toMatch(/^\d+\.\d+\.\d+$/u);
    expect(versionRank(version), `musubi の page の版 (${version}) が 1.0.1 から上がっていない`).toBeGreaterThan(versionRank("1.0.1"));
  });

  it("skill-page-guide-form-in-changelog", () => {
    const counts = Object.fromEntries(["CHANGELOG.md", "CHANGELOG.ja.md"].map((file) => [file, changelogItems(file).filter((line) => line.trimEnd().endsWith("(#4036)")).length]));
    expect(counts, "(#4036) で終わる変更の一覧の項の数").toEqual({ "CHANGELOG.md": 1, "CHANGELOG.ja.md": 1 });
  });
});

/** HTMLの形の図を記法へ戻す関数 (#3908) */
type HtmlToNotation = (html: string, options?: { lang?: "ja" | "en" }) => { ok: true; notation: string } | { ok: false; errors: unknown[] };

describe("図と頁をHTMLの形で書く書き方 (#3908)", () => {
  it("skill-describes-html-form", () => {
    const section = sectionOf(read(join(REFERENCES, "embed.md")), "## Write the diagram and the page in HTML");
    expect(section, "embed.md にHTMLの形で書く節が無い").not.toBe("");
    // 図を<dg-<種類>>の要素で書くこと、頁を<dragon-page>で包むこと、記法と行き来する命令、書いた後に確かめる命令を書く
    const missing = ["<dg-", "<dg-body>", "<dragon-page", "dragon convert", "dragon check"].filter((word) => !section.includes(word));
    expect(missing, "HTMLの形で書く節が書かない語").toEqual([]);
    const toNotation = (dragon as unknown as { htmlToNotation?: HtmlToNotation }).htmlToNotation;
    expect(toNotation, "htmlToNotation が src/core から出ていない").toBeDefined();
    if (!toNotation) return;
    // 節の HTML の例のうち、図を持つ物は今の変換で記法へ戻せる
    const examples = [...section.matchAll(/^```html\n([\s\S]*?)^```$/gmu)].map((m) => m[1] ?? "").filter((html) => /<dg-[a-z]/u.test(html));
    expect(examples.length, "HTMLの形の図の例が無い").toBeGreaterThan(0);
    const failed = examples.flatMap((html) => {
      const read = toNotation(html, { lang: "en" });
      return read.ok ? [] : [JSON.stringify(read.errors)];
    });
    expect(failed, "記法へ戻せないHTMLの形の図の例").toEqual([]);
  });

  // standalone の入口を読むHTMLの頁の例は、HTMLの形の図として今の読む処理で読める
  it("skill-embed-shows-standalone-page", () => {
    const section = sectionOf(
      read(join(REFERENCES, "embed.md")),
      "## Write the diagram and the page in HTML",
    );
    const examples = fences(section, "html");
    const page =
      examples.find((html) => html.includes('<script src="standalone/dragon.js"></script>')) ?? "";
    expect(page, "HTMLの頁を書く節にstandalone/dragon.jsを読むHTMLの例が無い").not.toBe("");
    expect(page, "standalone のHTMLの頁の例に<dg-の図が無い").toContain("<dg-");
    const htmlRead = dragon.htmlToDiagram(page, { lang: "en" });
    expect(htmlRead.ok, "standalone のHTMLの頁の<dg-の図をhtmlToDiagramで読めない").toBe(true);
  });

  // 早見表は同じ図を記法、JSON、HTMLの形の3通りで並べ、どれも同じ原本に読む
  it("skill-cheatsheet-shows-three-forms", () => {
    const text = read(CHEATSHEET);
    const section =
      text
        .split(/^## /mu)
        .find(
          (part) =>
            fences(part, "dragon").length > 0 &&
            fences(part, "json").length > 0 &&
            fences(part, "html").length > 0,
        ) ?? "";
    expect(section, "早見表にdragon、json、htmlの3通りを同じ節へ並べた例が無い").not.toBe("");
    const notation = fences(section, "dragon")[0] ?? "";
    const jsonText = fences(section, "json")[0] ?? "";
    const html = fences(section, "html")[0] ?? "";
    const parsed = api("parseNotation")(notation, { lang: "en" });
    const json = api("readDiagram")(jsonText === "" ? undefined : JSON.parse(jsonText), {
      lang: "en",
    });
    const htmlRead = dragon.htmlToDiagram(html, { lang: "en" });
    expect(parsed.ok, "早見表のdragonの囲みを記法として読めない").toBe(true);
    expect(json.ok, "早見表のjsonの囲みをreadDiagramで読めない").toBe(true);
    expect(htmlRead.ok, "早見表のhtmlの囲みをhtmlToDiagramで読めない").toBe(true);
    if (!parsed.ok || !json.ok || !htmlRead.ok) return;
    expect(
      [parsed.diagram, json.diagram, htmlRead.diagram],
      "早見表の3通りが同じ図に読めない",
    ).toEqual([parsed.diagram, parsed.diagram, parsed.diagram]);
  });
});
