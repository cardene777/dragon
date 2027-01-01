/**
 * 人が書く dragon記法と原本の JSON の行き来 (#2984、#3137)。
 *
 * 行の種類は行の頭の英語の語で決まり、矢印の行だけは箱の名札から始まる。
 * 鍵と値はコロンで区切り、属性は `[ ]` の中に `,` で並べる。
 * 入れ子は `group … end` だけで、段は次の `step` まで続く。
 * JSON から記法へは決まった並べ方で書き戻し、書き手の並べ方とコメントは保たない。
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { describe, expect, it } from "vitest";
import { atLoad } from "./at-load";
import { api, exampleJson, exampleText, type Json, type LineError, type Parsed, reversedKeys } from "./diagram-support";
import { draw } from "./render-support";
// 全ての種類の見本を描くので、全ての種類を読む (#3763)
import "./all-kinds";

const EXAMPLES = ["intro", "oauth", "ccip"] as const;

const firstError = (parsed: Parsed): LineError | undefined =>
  parsed.ok ? undefined : parsed.errors[0];

const edge = (from: string, to: string, extra: Record<string, Json> = {}): Json => ({ type: "edge", from, to, carry: { kind: "envelope" }, ...extra });

// 件の中で `git ls-files` を起こすと、混んだ機械で 1 件 10 秒の上限を超えうる (#3816)。file を読み込む段で 1 度だけ起こし、件はその結果を読む
const DRAGON_FILES = await atLoad("repo の .dragon の file を git で挙げる", () => {
  const trackedAndAdded = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z", "--", "*.dragon"],
    { encoding: "utf8" },
  )
    .split("\0")
    .filter(Boolean);
  const removed = new Set(
    execFileSync("git", ["ls-files", "--deleted", "-z", "--", "*.dragon"], {
      encoding: "utf8",
    }).split("\0"),
  );
  return [...new Set(trackedAndAdded)].filter((file) => !removed.has(file));
});

describe("記法から JSON へ", () => {
  it("notation-compiles-oauth-to-json", () => {
    const parse = api("parseNotation");
    expect(parse(exampleText("oauth.dragon"))).toEqual({ ok: true, diagram: exampleJson("oauth.json") });

    // 空行、字下げしたコメント、空白を含む日本語の名前
    const small = [
      "// コメントの行",
      "sequence 小さな図",
      "",
      "box 送る側 as 送る 側 の アプリ [note: メッセージを作る]",
      "box 受ける側 [note: 受け取る]",
      "",
      "  // 字下げしたコメント",
      "step 送る",
      "  say 送る側が受ける側へ送る。",
      "",
      "  送る側 -> 受ける側: 最初の 1 通",
    ].join("\n");
    expect(parse(small)).toEqual({
      ok: true,
      diagram: {
        version: 2,
        kind: "sequence",
        title: "小さな図",
        blocks: {
          box: [
            { id: "送る側", name: "送る 側 の アプリ", sub: "メッセージを作る" },
            { id: "受ける側", name: "受ける側", sub: "受け取る" },
          ],
        },
        steps: [{ title: "送る", body: "送る側が受ける側へ送る。", events: [edge("送る側", "受ける側", { label: "最初の 1 通" })] }],
      },
    });
  });

  it("notation-compiles-ccip-to-json", () => {
    const parse = api("parseNotation");
    expect(parse(exampleText("ccip.dragon"))).toEqual({ ok: true, diagram: exampleJson("ccip.json") });
  });

  it("notation-reads-every-line-kind", () => {
    const parse = api("parseNotation");
    const text = [
      "// 行の一覧の全ての種類",
      "architecture 全部の行 [view: follow]",
      "",
      "group 店 as 店側 [note: 受ける側, color: blue, icon: cart]",
      "  box レジ [note: 払う所]",
      "end",
      "box 客",
      // 同じ名札の group をもう一度開くと、同じ区画に箱を足す
      "group 店",
      "  box 倉庫 as 品物の倉庫",
      "end",
      // 行の頭の語と同じ綴りの名札
      "box end",
      "box step",
      "strip 注文: 番号, 状態",
      "",
      "step 頼む",
      "  say",
      "    客が注文する。",
      "    レジが受ける。",
      "  code POST /order",
      "  客 -> レジ: 注文 [tag: 42, side: below]",
      "  レジ -> 倉庫 [carry: coin]",
      "  倉庫 -> 客 [carry: none]",
      "  act レジ: 数える",
      "  note 倉庫: 品物を出した",
      "  set 番号: 42",
      "  set 状態: A -> B [tag: 受けた]",
      "  set 状態 [tag: 済]",
      "  end -> 客: 終わり",
      "  step -> 客",
      "step 送る",
      "  say 倉庫が送る。",
      "  倉庫 -> 客",
    ].join("\n");
    expect(parse(text)).toEqual({
      ok: true,
      diagram: {
        version: 2,
        kind: "architecture",
        title: "全部の行",
        view: "follow",
        blocks: {
          group: [{ id: "店", name: "店側", note: "受ける側", color: "blue", icon: "cart" }],
          box: [
            { id: "レジ", name: "レジ", sub: "払う所", region: "店" },
            { id: "客", name: "客" },
            { id: "倉庫", name: "品物の倉庫", region: "店" },
            { id: "end", name: "end" },
            { id: "step", name: "step" },
          ],
          strip: { title: "注文", fields: ["番号", "状態"] },
        },
        steps: [
          {
            title: "頼む",
            body: "客が注文する。\nレジが受ける。",
            code: "POST /order",
            events: [
              edge("客", "レジ", { label: "注文", carry: { kind: "tag", text: "42" }, labelSide: "below" }),
              edge("レジ", "倉庫", { carry: { kind: "coin" } }),
              edge("倉庫", "客", { carry: { kind: "none" } }),
              { type: "action", box: "レジ", label: "数える" },
              { type: "swap", box: "倉庫", text: "品物を出した" },
              { type: "strip", field: "番号", value: "42" },
              { type: "strip", field: "状態", value: "A -> B", tag: "受けた" },
              { type: "strip", field: "状態", tag: "済" },
              edge("end", "客", { label: "終わり" }),
              edge("step", "客"),
            ],
          },
          { title: "送る", body: "倉庫が送る。", events: [edge("倉庫", "客")] },
        ],
      },
    });

    // 開き直す group に名前か属性を書くと、最初の宣言と食い違うので誤りにする
    const reopened = ["architecture 開き直す", "group 店", "  box レジ", "end", "group 店 as 別の名前", "  box 倉庫", "end", "step 流す", "  say 流す。", "  レジ -> 倉庫"];
    expect(firstError(parse(reopened.join("\n")))).toMatchObject({ line: 5, column: 1 });
    expect(firstError(parse(reopened.map((l, i) => (i === 4 ? "group 店 [color: blue]" : l)).join("\n")))).toMatchObject({ line: 5, column: 1 });
  });

  it("notation-reads-quoted-and-spaced-values", () => {
    const parse = api("parseNotation");
    const text = [
      'sequence "題 [下書き]"',
      'box a as 送る 側 の アプリ [note: "東京, 大阪", icon: app]',
      'box b as "b[0] の箱" [note: "閉じ ] を含む"]',
      'box c as 引用 "の" 字 [note: "\\"引用\\" と \\\\ を含む"]',
      'strip "表: 一": "欄, 1", 欄2',
      "step 送る",
      "  say 送る。",
      '  a -> b: 最初の 1 通 [tag: "x, y"]',
      '  a -> c: "a[1]"',
      '  set 欄, 1: "v [1]" [tag: 済]',
    ].join("\n");
    expect(parse(text)).toEqual({
      ok: true,
      diagram: {
        version: 2,
        kind: "sequence",
        title: "題 [下書き]",
        blocks: {
          box: [
            { id: "a", name: "送る 側 の アプリ", sub: "東京, 大阪", icon: "app" },
            { id: "b", name: "b[0] の箱", sub: "閉じ ] を含む" },
            { id: "c", name: '引用 "の" 字', sub: '"引用" と \\ を含む' },
          ],
          strip: { title: "表: 一", fields: ["欄, 1", "欄2"] },
        },
        steps: [
          {
            title: "送る",
            body: "送る。",
            events: [
              edge("a", "b", { label: "最初の 1 通", carry: { kind: "tag", text: "x, y" } }),
              edge("a", "c", { label: "a[1]" }),
              { type: "strip", field: "欄, 1", value: "v [1]", tag: "済" },
            ],
          },
        ],
      },
    });
  });

  it("notation-reports-line-and-column", () => {
    const parse = api("parseNotation");
    const head = ["sequence 誤りのある図", "", "box 送る側", "box 受ける側", "", "step 送る", "  say 送る。"];
    const at = (line: string): LineError | undefined => firstError(parse([...head, line].join("\n")));

    // 宣言していない箱を行き先にした行は、その名前の位置を示す
    const undeclared = at("  送る側 -> 届け先: 最初の 1 通");
    expect(undeclared).toMatchObject({ line: 8, column: 10 });
    expect(undeclared?.message).toContain("届け先");

    // 行の頭の語が一覧に無い行は、その行の頭を示す
    expect(at("  送る側 => 受ける側")).toMatchObject({ line: 8, column: 3 });
    const unknown = firstError(parse(["sequence 誤りのある図", "participant 送る側"].join("\n")));
    expect(unknown).toMatchObject({ line: 2, column: 1 });
    expect(unknown?.message, "知らない行の頭の誤りが、書ける語を示さない").toContain("box");

    // コロンの無い属性と知らない属性の鍵は、属性の頭を示す
    const noColon = at("  送る側 -> 受ける側 [tag 1]");
    expect(noColon).toMatchObject({ line: 8, column: 16 });
    expect(noColon?.message).toContain(":");
    const badKey = at("  送る側 -> 受ける側 [colour: blue]");
    expect(badKey).toMatchObject({ line: 8, column: 16 });
    expect(badKey?.message).toContain("colour");
  });

  it("notation-rejects-unclosed-group", () => {
    const parse = api("parseNotation");
    const body = ["step 頼む", "  say 頼む。", "  レジ -> 倉庫"];

    // 次の step が来ても閉じていない group は、その group の行を示す
    const beforeStep = firstError(parse(["architecture 閉じない区画", "group 店", "  box レジ", "  box 倉庫", ...body].join("\n")));
    expect(beforeStep).toMatchObject({ line: 2, column: 1 });
    expect(beforeStep?.message).toContain("end");
    expect(beforeStep?.message).toContain("group 店");

    // file の終わりまで閉じていない group も同じ
    expect(firstError(parse(["architecture 閉じない区画", "box 客", "group 店", "  box レジ"].join("\n")))).toMatchObject({ line: 3, column: 1 });

    // 入れ子を使える構成図でも、閉じていない内側の区画の行を示す
    const nested = [
      "architecture 入れ子",
      "group 店",
      "  group 奥",
      "    box レジ",
      "    box 倉庫",
      ...body,
    ];
    const inner = firstError(parse(nested.join("\n")));
    expect(inner).toMatchObject({ line: 3, column: 3 });
    expect(inner?.message).toContain("group 奥");

    // 開いていない所の end は、その end の行を示す
    const stray = ["architecture 余る end", "box レジ", "box 倉庫", "end", ...body];
    expect(firstError(parse(stray.join("\n")))).toMatchObject({ line: 4, column: 1 });
  });

  it("notation-rejects-the-old-form", () => {
    // 既定は英語なので、前の形と呼ぶ日本語の文は ja を渡して確かめる (#3338)
    const parseNotation = api("parseNotation");
    const parse = (text: string): Parsed => parseNotation(text, { lang: "ja" });

    // 日本語の語で始まる前の形の file は、新しい形の図の種類の語で書いた行の形を示す。
    // 語の一覧を並べるだけの誤りと見分けるため、語の後ろに穴 (`<題>` など) を続けた形を探す
    const sequence = firstError(parse(["時系列図 古い図", "甲 = 甲「下の字」", "# 段", "> 本文。", "甲 : 考える"].join("\n")));
    expect(sequence).toMatchObject({ line: 1, column: 1 });
    expect(sequence?.message).toContain("sequence <");
    // 作り直す前の記法は、変更履歴と README と同じく「前の形」と呼ぶ (#3143)
    expect(sequence?.message).toContain("前の形の書き方");
    expect(sequence?.message).not.toContain("今の形");
    const architecture = firstError(parse(["", "構成図 古い図", "区画 店 = 店"].join("\n")));
    expect(architecture).toMatchObject({ line: 2, column: 1 });
    expect(architecture?.message).toContain("architecture <");

    // 新しい形の file に紛れた前の形の行は、新しい形の語で書いた行の形を示す
    const head = ["sequence 新しい図", "box 甲", "step 段", "  say 本文。"];
    for (const [line, word] of [
      ["  甲「書き換えた字」", "note"],
      ["  甲 : 考える", "act"],
      ["# 次の段", "step"],
      ["  > 続きの本文。", "say"],
      ["  帯 状態 = 済", "set"],
    ] as const) {
      const error = firstError(parse([...head, line].join("\n")));
      expect(error, `${line} が誤りにならない`).toMatchObject({ line: 5 });
      expect(error?.message, `${line} の誤りが ${word} の行の形を示さない`).toContain(`${word} <`);
      expect(error?.message, `${line} の誤りが前の形の行と呼ばない`).toContain("前の形の書き方");
    }
    const declared = firstError(parse(["sequence 新しい図", "甲 = 甲「下の字」"].join("\n")));
    expect(declared).toMatchObject({ line: 2, column: 1 });
    expect(declared?.message).toContain("box <");
  });

  it("every-dragon-file-parses", () => {
    const parse = api("parseNotation");
    // 共有のブロック集の定義の file (`packages/dragon/blocks/<名前>.dragon`) は図でなく定義なので、
    // shared-blocks.test.ts の shared-blocks-read-and-have-examples が readBlocks で読む (#3455)
    const files = DRAGON_FILES.get().filter(
      (file) => !/^packages\/dragon\/blocks\/[^/]+\.dragon$/u.test(file),
    );
    // 0 件で通らないように、repo の .dragon の file を数える
    expect(files.length, "git ls-files が .dragon の file を挙げない").toBeGreaterThan(0);
    const failed = files.flatMap((file) => {
      const parsed = parse(readFileSync(join(process.cwd(), file), "utf8"));
      return parsed.ok ? [] : [`${file}:${parsed.errors[0]?.line} ${parsed.errors[0]?.message}`];
    });
    expect(failed, `${files.length} 本のうち読めない file`).toEqual([]);
  });

  it("markdown-fence-extracts-every-diagram", () => {
    const extract = api("extractDiagrams");
    const markdown = [
      "# 説明", // 1
      "", // 2
      "```dragon", // 3
      "sequence 1 枚目", // 4
      "```", // 5
      "", // 6
      "```js", // 7
      "const a = 1;", // 8
      "```", // 9
      "", // 10
      "```dragon", // 11
      "architecture 2 枚目", // 12
      "```", // 13
    ].join("\n");
    // line は囲みの中身の 1 行目。記法の誤りの行を文書の行に直す時に足す
    expect(extract(markdown)).toEqual([
      { source: "sequence 1 枚目", line: 4 },
      { source: "architecture 2 枚目", line: 12 },
    ]);

    expect(extract("# 図の無い文書\n\n本文だけ")).toEqual([]);

    // 閉じていない囲みは、文書の終わりまでを中身にする (CommonMark と同じ)
    expect(extract("```dragon\nsequence 閉じていない")).toEqual([{ source: "sequence 閉じていない", line: 2 }]);
  });

  /** 図の種類ごとに、手引きの小節と README の描ける図の欄に出る呼び方。日本語と英語で持つ (#3317、#3881) */
  type Kind = "state" | "git" | "time" | "tree";
  const KIND_NAMES: Record<"ja" | "en", Record<Kind, string>> = {
    ja: { state: "状態遷移図", git: "Gitのブランチ図", time: "タイムライン", tree: "ツリー図" },
    en: {
      state: "State diagram",
      git: "Git branch diagram",
      time: "Timeline",
      tree: "Tree diagram",
    },
  };
  /** package の README 2 つ。記法の節の見出しと、行の頭の語を並べる文を言葉ごとに持つ (#3317) */
  const PACKAGE_READMES = [
    { path: "packages/dragon/README.ja.md", lang: "ja", notation: "dragon記法", words: /^行の先頭の単語は (.+) で/mu },
    { path: "packages/dragon/README.md", lang: "en", notation: "Notation", words: /^The words that start a line are (.+), and/mu },
  ] as const;
  const readRepo = (path: string): string => readFileSync(join(process.cwd(), path), "utf8");
  const sectionOf = (text: string, heading: string): string => text.split(new RegExp(`^## ${heading}$`, "mu"))[1]?.split(/^## /mu)[0] ?? "";

  /** package の README ごとに、記法の節の行の頭の語を並べる文を返す。全ての種類に効く決まりなので README に残る */
  const packageWords = (): { path: string; words: string }[] =>
    PACKAGE_READMES.map(({ path, notation, words }) => ({ path, words: words.exec(sectionOf(readRepo(path), notation))?.[1] ?? "" }));

  /** 記法の手引き 2 つ。図の種類ごとの節をまとめる見出しを言葉ごとに持つ。種類ごとの書き方は README から手引きへ移した (#3881) */
  const GUIDES = [
    { path: "packages/dragon/examples/quick-start.md", lang: "ja", kinds: "図の種類" },
    { path: "packages/dragon/examples/quick-start.en.md", lang: "en", kinds: "Diagram kinds" },
  ] as const;

  /** 手引きごとに、その種類の節の本文と、節から読めたその種類の最初の例を返す */
  const guideExamples = <T extends { kind?: string }>(kind: Kind): { path: string; part: string; example: T | undefined }[] =>
    GUIDES.map(({ path, lang, kinds }) => {
      const part = sectionOf(readRepo(path), kinds).split(new RegExp(`^### ${KIND_NAMES[lang][kind]}$`, "mu"))[1]?.split(/^#{2,3} /mu)[0] ?? "";
      expect(part, `${path} の ${kinds} の節に ### ${KIND_NAMES[lang][kind]} の小節が無い`).not.toBe("");
      const parse = api("parseNotation");
      const examples = api("extractDiagrams")(part).flatMap((fence) => {
        const parsed = parse(fence.source);
        return parsed.ok ? [parsed.diagram as T] : [];
      });
      return { path, part, example: examples.find((d) => d.kind === kind) };
    });

  /** repo の README 2 つの描ける図の欄が、その種類を挙げているかを確かめる */
  const expectRootListsKind = (kind: Kind): void => {
    const ja = sectionOf(readRepo("README.ja.md"), "描ける図");
    expect(ja).toContain(KIND_NAMES.ja[kind]);
    const en = sectionOf(readRepo("README.md"), "Diagram kinds");
    expect(en).toContain(KIND_NAMES.en[kind]);
  };

  it("readme-notation-examples-parse", () => {
    // 4 つの README は記法の節に決まり 4 つを並べ、同じ言葉の README どうしは同じ文で、dragon の囲みの例はどれも新しい形で読める (#3138、#3317)
    const extract = api("extractDiagrams");
    const parse = api("parseNotation");
    const rulesOf = (text: string, heading: string): string[] => [...sectionOf(text, heading).matchAll(/^\d+\. (.+)$/gmu)].map((m) => m[1] ?? "");
    const pairs = [
      { heading: "dragon記法", paths: ["README.ja.md", "packages/dragon/README.ja.md"] },
      { heading: "Notation", paths: ["README.md", "packages/dragon/README.md"] },
    ];
    for (const { heading, paths } of pairs) {
      const rules = paths.map((path) => {
        const text = readRepo(path);
        expect(rulesOf(text, heading), `${path} の ${heading} の節に決まりが 4 つ並ばない`).toHaveLength(4);
        const fences = extract(text);
        expect(fences.length, `${path} に dragon の囲みが無い`).toBeGreaterThan(0);
        const failed = fences.flatMap((fence) => {
          const parsed = parse(fence.source);
          return parsed.ok ? [] : [`${path}:${fence.line + (parsed.errors[0]?.line ?? 1) - 1} ${parsed.errors[0]?.message}`];
        });
        expect(failed, `${path} の読めない囲み`).toEqual([]);
        return rulesOf(text, heading);
      });
      expect(rules[1], `${paths.join(" と ")} で決まりの文が違う`).toEqual(rules[0]);
    }
    // 英語の README の決まりは、英語の書き方の手引きの決まりと同じ文
    expect(rulesOf(readRepo("README.md"), "Notation"), "README.md の決まりが英語の手引きと違う").toEqual(rulesOf(readRepo("packages/dragon/examples/quick-start.en.md"), "Rules"));
  });

  it("guide-notation-covers-state", () => {
    // 記法の手引き 2 つが状態遷移図 (#3163) の書き方を載せる。README は描ける図の欄と行の頭の語に挙げる (#3172、#3317、#3881)
    expectRootListsKind("state");
    for (const { path, words } of packageWords()) expect(words, `${path} の行の頭の語に state が無い`).toContain("`state`");

    // 手引きの状態遷移図の節は、`state` の行と `start` と `finish` の線の行を書き、始まりと終わりと通らない道を使う例を置く
    type StateDiagram = {
      kind?: string;
      blocks?: { path?: unknown[] };
      steps?: { events?: { from?: string; to?: string }[] }[];
    };
    for (const { path, part, example } of guideExamples<StateDiagram>("state")) {
      expect(part.includes("`state "), `${path} の状態遷移図の節に state の行が無い`).toBe(true);
      expect(part.includes("`start") && part.includes("finish`"), `${path} の状態遷移図の節に start と finish の線の行が無い`).toBe(true);
      expect(example, `${path} の状態遷移図の節に読める state の例が無い`).toBeDefined();
      const edges = (example?.steps ?? []).flatMap((s) => s.events ?? []);
      expect(edges.some((e) => e.from === "start"), `${path} の状態遷移図の例に start から出る線が無い`).toBe(true);
      expect(edges.some((e) => e.to === "finish"), `${path} の状態遷移図の例に finish へ入る線が無い`).toBe(true);
      expect(example?.blocks?.path?.length ?? 0, `${path} の状態遷移図の例に通らない道が無い`).toBeGreaterThan(0);
    }
  });

  it("guide-notation-covers-git", () => {
    // 記法の手引き 2 つがGitのブランチ図 (#3164) の書き方を載せる。README は描ける図の欄と行の頭の語に挙げる (#3202、#3317、#3881)
    expectRootListsKind("git");
    for (const { path, words } of packageWords()) for (const word of ["git", "branch", "commit"]) expect(words, `${path} の行の頭の語に ${word} が無い`).toContain(`\`${word}\``);

    // 手引きのGitのブランチ図の節は、`git` と `branch` と `commit` の行と、枝を切る `from` と札を動かす `HEAD ->` の行を書き、
    // 枝を切り、当て直し、merge commit を作り、札を動かす例を置く
    type GitDiagram = {
      kind?: string;
      steps?: { events?: { type?: string; copy?: string; merge?: string }[] }[];
    };
    for (const { path, part, example } of guideExamples<GitDiagram>("git")) {
      for (const word of ["git", "branch", "commit"]) expect(part.includes(`\`${word} `), `${path} の枝分かれの図の節に ${word} の行が無い`).toBe(true);
      expect(part.includes("from:") || part.includes("`from"), `${path} の枝分かれの図の節に枝を切る from の書き方が無い`).toBe(true);
      expect(part.includes("`HEAD ->"), `${path} の枝分かれの図の節に札を動かす HEAD -> の線の行が無い`).toBe(true);
      expect(example, `${path} の枝分かれの図の節に読める git の例が無い`).toBeDefined();
      const events = (example?.steps ?? []).flatMap((s) => s.events ?? []);
      expect(events.some((e) => e.type === "branch"), `${path} の枝分かれの図の例に枝を切る行が無い`).toBe(true);
      expect(events.some((e) => e.type === "commit" && e.copy !== undefined), `${path} の枝分かれの図の例に当て直しの commit が無い`).toBe(true);
      expect(events.some((e) => e.type === "commit" && e.merge !== undefined), `${path} の枝分かれの図の例に merge commit が無い`).toBe(true);
      expect(events.some((e) => e.type === "edge"), `${path} の枝分かれの図の例に札を動かす線が無い`).toBe(true);
    }
  });

  it("guide-notation-covers-time", () => {
    // 記法の手引き 2 つがタイムライン (#3165) の書き方を載せる。README は描ける図の欄と行の頭の語に挙げる (#3221、#3317、#3881)
    const heads = ["time", "scale", "period", "row", "point", "zoom", "mark", "span"];
    expectRootListsKind("time");
    for (const { path, words } of packageWords()) for (const word of heads) expect(words, `${path} の行の頭の語に ${word} が無い`).toContain(`\`${word}\``);

    // 手引きのタイムラインの節は、8 つの行と針を進める `now ->` の行を書き、針を進め、印の色を変え、範囲を出し、物差しを満たす例を置く
    type TimeDiagram = {
      kind?: string;
      blocks?: { strip?: { meters?: unknown[] } };
      steps?: { events?: { type?: string }[] }[];
    };
    for (const { path, part, example } of guideExamples<TimeDiagram>("time")) {
      for (const word of heads) expect(part.includes(`\`${word} `), `${path} の時間軸の図の節に ${word} の行が無い`).toBe(true);
      expect(part.includes("`now ->"), `${path} の時間軸の図の節に針を進める now -> の行が無い`).toBe(true);
      expect(example, `${path} の時間軸の図の節に読める time の例が無い`).toBeDefined();
      const events = (example?.steps ?? []).flatMap((s) => s.events ?? []);
      for (const type of ["now", "mark", "span"]) expect(events.some((e) => e.type === type), `${path} の時間軸の図の例に ${type} の行が無い`).toBe(true);
      expect(example?.blocks?.strip?.meters?.length ?? 0, `${path} の時間軸の図の例に物差しの欄が無い`).toBeGreaterThan(0);
    }
  });

  it("guide-notation-covers-tree", () => {
    // 記法の手引き 2 つがツリー図 (#3233) の書き方を載せる。README は描ける図の欄と行の頭の語に挙げる (#3235、#3317、#3881)
    const heads = ["tree", "leaf", "node"];
    expectRootListsKind("tree");
    for (const { path, words } of packageWords()) for (const word of heads) expect(words, `${path} の行の頭の語に ${word} が無い`).toContain(`\`${word}\``);

    // 手引きのツリー図の節は、3 つの行を書き、値を持つ葉と親の例を置く
    type TreeDiagram = { kind?: string; steps?: { events?: { type?: string; hash?: string }[] }[] };
    for (const { path, part, example } of guideExamples<TreeDiagram>("tree")) {
      for (const word of heads) expect(part.includes(`\`${word} `), `${path} の木の図の節に ${word} の行が無い`).toBe(true);
      expect(example, `${path} の木の図の節に読める tree の例が無い`).toBeDefined();
      const events = (example?.steps ?? []).flatMap((s) => s.events ?? []);
      for (const type of ["leaf", "node"]) expect(events.some((e) => e.type === type && e.hash !== undefined), `${path} の木の図の例に値を持つ ${type} の行が無い`).toBe(true);
    }
  });

  it("docs-describe-try-stage", () => {
    // 記法の手引き 2 つのシミュレーション図の小節が、舞台 (#3593) の行の書き方と、読める舞台の見本を持つ。種類ごとの書き方は README から手引きへ移した (#3881)
    const headings = { ja: "シミュレーション図", en: "Simulation" } as const;
    type StageDiagram = {
      kind?: string;
      blocks?: {
        stage?: {
          press?: { keep?: boolean };
          script?: { lines?: { when?: unknown[] }[] }[];
          answers?: unknown[];
        };
      };
    };
    for (const { path, lang, kinds } of GUIDES) {
      const section = sectionOf(readRepo(path), kinds);
      const part = section.split(new RegExp(`^### ${headings[lang]}$`, "mu"))[1]?.split(/^#{2,3} /mu)[0] ?? "";
      expect(part, `${path} の ${kinds} の節に ### ${headings[lang]} の小節が無い`).not.toBe("");
      for (const word of ["choose <", "press <", "wait <", "group <", "box <", "name <", "row <", "note <", "answer <", "[when: ", lang === "ja" ? "{ほか}" : "{others}"])
        expect(part, `${path} の試す図の小節に舞台の ${word} の書き方が無い`).toContain(word);
      for (const attr of ["as", "not", "start", "keep", "over", "for", "rows", "tone"]) expect(part, `${path} の試す図の小節に舞台の ${attr} の書き方が無い`).toContain(`\`${attr}`);
      const parse = api("parseNotation");
      const stages = api("extractDiagrams")(part).flatMap((fence) => {
        const parsed = parse(fence.source);
        const diagram = (parsed.ok ? parsed.diagram : {}) as StageDiagram;
        // 検査の場面 (#3597) の見本は docs-describe-try-inspect が数えるので、ここでは帯と段を持つ舞台だけを数える
        return diagram.blocks?.stage && !("inspect" in diagram.blocks.stage) ? [diagram.blocks.stage] : [];
      });
      expect(stages, `${path} の試す図の小節に読める舞台の見本が無い`).toHaveLength(1);
      const [stage] = stages;
      expect(stage?.press?.keep, `${path} の舞台の見本の press が keep を持たない`).toBe(true);
      expect((stage?.answers ?? []).length, `${path} の舞台の見本に answer の行が無い`).toBeGreaterThan(0);
      expect((stage?.script ?? []).flatMap((s) => s.lines ?? []).some((line) => (line.when ?? []).length > 0), `${path} の舞台の見本に [when: ] を付けた行が無い`).toBe(true);
    }
  });

  it("docs-describe-try-inspect", () => {
    // 記法の手引き 2 つのシミュレーション図の小節が、検査の場面 (#3597) の行の書き方と見た目の選び方と、読める検査の場面の見本を持つ。種類ごとの書き方は README から手引きへ移した (#3881)
    const headings = { ja: "シミュレーション図", en: "Simulation" } as const;
    type InspectDiagram = { blocks?: { stage?: { inspect?: { tests?: { fail?: unknown[] }[] } } } };
    for (const { path, lang, kinds } of GUIDES) {
      const section = sectionOf(readRepo(path), kinds);
      const part = section.split(new RegExp(`^### ${headings[lang]}$`, "mu"))[1]?.split(/^#{2,3} /mu)[0] ?? "";
      expect(part, `${path} の ${kinds} の節に ### ${headings[lang]} の小節が無い`).not.toBe("");
      for (const word of ["inspect <", "test <", "circuit", "paper", "iso"]) expect(part, `${path} の試す図の小節に検査の場面の ${word} の書き方が無い`).toContain(word);
      for (const attr of ["from", "to", "key", "ok", "ng", "look", "fail", "why"]) expect(part, `${path} の試す図の小節に検査の場面の ${attr} の書き方が無い`).toContain(`\`${attr}`);
      const parse = api("parseNotation");
      const inspects = api("extractDiagrams")(part).flatMap((fence) => {
        const parsed = parse(fence.source);
        const diagram = (parsed.ok ? parsed.diagram : {}) as InspectDiagram;
        return diagram.blocks?.stage?.inspect ? [diagram.blocks.stage.inspect] : [];
      });
      expect(inspects, `${path} の試す図の小節に読める検査の場面の見本が無い`).toHaveLength(1);
      expect((inspects[0]?.tests ?? []).some((t) => (t.fail ?? []).length > 0), `${path} の検査の場面の見本に fail を付けた test が無い`).toBe(true);
    }
  });

  it("readme-opens-with-catalog-install-and-first-diagram", () => {
    // 4 つの README は、何をする道具かの後に見本帳の場所、入れ方、最初の図の順に並び、もう 1 つの言葉の README へ link する (#3317)
    const CATALOG = "https://cardene777.github.io/dragon/";
    const readmes = [
      {
        path: "README.md",
        install: "## Install",
        first: "## A first diagram",
        other: "[日本語](README.ja.md)",
      },
      {
        path: "packages/dragon/README.md",
        install: "## Install",
        first: "## A first diagram",
        other:
          "[日本語](https://github.com/cardene777/dragon/blob/main/packages/dragon/README.ja.md)",
      },
      {
        path: "README.ja.md",
        install: "## 入れ方",
        first: "## 最初の図",
        other: "[English](README.md)",
      },
      {
        path: "packages/dragon/README.ja.md",
        install: "## 入れ方",
        first: "## 最初の図",
        other: "[English](README.md)",
      },
    ];
    for (const { path, install, first, other } of readmes) {
      const text = readRepo(path);
      const at = [
        text.indexOf(other),
        text.indexOf(CATALOG),
        text.indexOf(`${install}\n`),
        text.indexOf(`${first}\n`),
      ];
      expect(
        at.every((i) => i > 0),
        `${path} に言葉の link、見本帳、入れ方、最初の図のどれかが無い`,
      ).toBe(true);
      expect(
        [...at].sort((a, b) => a - b),
        `${path} の冒頭の並びが違う`,
      ).toEqual(at);
      // 最初の図は読める dragon の囲みを持つ
      const fence = api("extractDiagrams")(text.slice(at[3] ?? 0))[0];
      expect(
        fence !== undefined && api("parseNotation")(fence.source).ok,
        `${path} の最初の図が読めない`,
      ).toBe(true);
    }
  });
});

describe("JSON から記法へ", () => {
  /** 区画を持つ構成図。区画 (`group`) と箱 (`box`) だけを差し替えて使う */
  const architecture = (group: Json[], box: Json[]): Json => ({
    version: 2,
    kind: "architecture",
    title: "区画の並び",
    blocks: { group, box },
    steps: [{ title: "流す", body: "流す。", events: [edge("a", "b")] }],
  });

  it("roundtrip-keeps-json-identical", () => {
    const parse = api("parseNotation");
    const print = api("printNotation");
    for (const name of EXAMPLES.flatMap((key) => [key, `${key}.en`])) {
      const first = parse(exampleText(`${name}.dragon`));
      expect(first.ok, name).toBe(true);
      if (!first.ok) continue;
      expect(first.diagram, name).toEqual(exampleJson(`${name}.json`));
      expect(parse(print(first.diagram)), name).toEqual({ ok: true, diagram: first.diagram });
    }

    // 入れ子だけでは書けない区画の並び。同じ group を開き直して書き戻す
    const shapes: Record<string, Json> = {
      区画の箱が飛び飛び: architecture(
        [{ id: "r", name: "区画" }, { id: "s", name: "もう 1 つ", color: "green" }],
        [
          { id: "a", name: "入口", region: "r" },
          { id: "b", name: "外" },
          { id: "c", name: "奥", region: "r" },
          { id: "d", name: "出口", region: "s" },
        ],
      ),
      区画の並びが箱の現れる順と違う: architecture(
        [{ id: "s", name: "後" }, { id: "r", name: "先", note: "添え書き" }],
        [
          { id: "a", name: "入口", region: "r" },
          { id: "b", name: "出口", region: "s" },
        ],
      ),
      箱の無い区画: architecture(
        [{ id: "r", name: "区画" }, { id: "e", name: "空" }],
        [
          { id: "a", name: "入口", region: "r" },
          { id: "b", name: "出口", region: "r" },
        ],
      ),
      本文の途中の空の行: {
        version: 2,
        kind: "sequence",
        title: "長い本文",
        blocks: {
          box: [
            { id: "a", name: "a" },
            { id: "b", name: "b" },
          ],
        },
        steps: [{ title: "送る", body: "1 行目。\n\n3 行目。\n4 行目。", events: [edge("a", "b")] }],
      },
    };
    for (const [label, json] of Object.entries(shapes)) {
      expect(parse(print(json)), label).toEqual({ ok: true, diagram: json });
    }
  });

  it("examples-notation-matches-json", () => {
    // 原本の JSON を持つ見本は全て、記法がその原本と同じ図として読め、原本を書き戻した記法を読み直しても同じ原本になる (#3438)。
    // 書き戻す時に宣言や段を省いても、見本の図が変わらないことを確かめる
    const parse = api("parseNotation");
    const print = api("printNotation");
    const dir = join(process.cwd(), "packages/dragon/examples");
    const names = readdirSync(dir)
      .filter((file) => file.endsWith(".dragon") && existsSync(join(dir, file.replace(/\.dragon$/u, ".json"))))
      .map((file) => file.replace(/\.dragon$/u, ""));
    expect(names.length, "原本の JSON を持つ見本を 1 つも数えていない").toBeGreaterThan(0);
    const differ = names.flatMap((name) => {
      const json = exampleJson(`${name}.json`);
      const read = parse(exampleText(`${name}.dragon`));
      const again = parse(print(json));
      return [
        ...(read.ok && isDeepStrictEqual(read.diagram, json) ? [] : [`${name}.dragon が原本と違う図になる`]),
        ...(again.ok && isDeepStrictEqual(again.diagram, json) ? [] : [`${name}.json を書き戻して読み直すと原本と違う`]),
      ];
    });
    expect(differ, `${names.length} の見本のうち原本と合わない物`).toEqual([]);
  });

  it("print-matches-the-printed-fixtures", () => {
    const print = api("printNotation");
    for (const name of EXAMPLES) {
      const fixture = readFileSync(join(process.cwd(), "packages/dragon/test/fixtures/printed", `${name}.dragon`), "utf8");
      expect(print(exampleJson(`${name}.json`)), name).toBe(fixture);
    }
  });

  it("print-quotes-only-when-needed", () => {
    const parse = api("parseNotation");
    const print = api("printNotation");
    const json: Json = {
      version: 2,
      kind: "sequence",
      title: "引用符の要る所",
      blocks: {
        box: [
          { id: "a", name: "a[0]", sub: "東京, 大阪" },
          { id: "b", name: "閉じ ] だけ", sub: "閉じ ] を含む", icon: "app" },
          { id: "c", name: '"引用" で始まる', sub: 'say "hi"' },
          { id: "d", name: "そのまま", sub: "空白 を 含む 字" },
        ],
      },
      steps: [
        {
          title: "送る",
          body: "送る。",
          events: [edge("a", "b", { label: "f[1]", carry: { kind: "tag", text: "x, y" } }), edge("b", "c", { label: "普通の名前", carry: { kind: "tag", text: "1 通" } })],
        },
      ],
    };
    const lines = print(json).split("\n");
    expect(lines).toEqual(
      expect.arrayContaining([
        'box a as "a[0]" [note: "東京, 大阪"]',
        'box b as 閉じ ] だけ [note: "閉じ ] を含む", icon: app]',
        'box c as "\\"引用\\" で始まる" [note: say "hi"]',
        "box d as そのまま [note: 空白 を 含む 字]",
        '  a -> b: "f[1]" [tag: "x, y"]',
        "  b -> c: 普通の名前 [tag: 1 通]",
      ]),
    );
    expect(lines[0], "引用符の要らない題を囲む").toBe("sequence 引用符の要る所");
    expect(parse(print(json))).toEqual({ ok: true, diagram: json });
  });

  it("print-is-stable", () => {
    const print = api("printNotation");
    for (const name of ["oauth.json", "ccip.json"]) {
      const json = exampleJson(name);
      expect(print(json), name).toBe(print(json));
      // 欄の並び順だけが違う同じ内容の JSON は、同じ文字列になる
      expect(print(reversedKeys(json)), name).toBe(print(json));
    }
  });
});

describe("箱の飛び先と段の出典 (#3199)", () => {
  const README = "https://github.com/cardene777/dragon/blob/main/README.md";
  const REPO = "https://github.com/cardene777/dragon";
  /** 飛び先を持つ箱と持たない箱、出典を 2 つ持つ段と持たない段を並べた図 */
  const linked = [
    "architecture 飛び先と出典",
    "box 入口 [note: 受け付ける, link: /diagrams/entry]",
    `box 外 as 外の仕組み [link: ${REPO}]`,
    "box 出口",
    "step 流す",
    "  say 入口から出口へ流す。",
    `  source dragon の README [url: ${README}]`,
    "  source 中の仕組み [url: /diagrams/entry]",
    "  入口 -> 出口",
    "step 返す",
    "  say 出口から入口へ返す。",
    "  出口 -> 入口",
  ].join("\n");

  /** SVG の `<a>` ごとの飛び先と、中に描いた箱の名前 */
  const anchorsOf = (svg: string): { href: string; names: string[] }[] =>
    [...svg.matchAll(/<a\b[^>]*\bhref="([^"]*)"[^>]*>(.*?)<\/a>/gsu)].map((m) => ({
      href: m[1] ?? "",
      names: [...(m[2] ?? "").matchAll(/<text class="dg-sn"[^>]*>([^<]*)<\/text>/gu)].map((n) => n[1] ?? ""),
    }));

  it("notation-box-link", () => {
    const parsed = api("parseNotation")(linked);
    expect(parsed.ok, JSON.stringify(firstError(parsed))).toBe(true);
    if (!parsed.ok) return;
    expect((parsed.diagram as { blocks: { box: Json[] } }).blocks.box).toEqual([
      { id: "入口", name: "入口", sub: "受け付ける", link: "/diagrams/entry" },
      { id: "外", name: "外の仕組み", link: REPO },
      { id: "出口", name: "出口" },
    ]);

    // 描いた図では、飛び先を持つ箱だけが、その飛び先への link になる
    const anchors = anchorsOf(draw("renderDiagram")(parsed.diagram).svg).sort((a, b) => a.href.localeCompare(b.href));
    expect(anchors).toEqual([
      { href: "/diagrams/entry", names: ["入口"] },
      { href: REPO, names: ["外の仕組み"] },
    ]);

    // タイムライン (#3165) の拡大の帯の箱も、タイムラインを描く部品が飛び先への link にする。
    // 印の列と同じ名札の箱は線が届いた列 (目盛り 0) にだけ描き、届かない列は点線の枠だけを置く
    const time = api("parseNotation")(
      ["time 飛び先", "scale slot 12s 3", "row ブロック", "zoom 0-2", `box 提案者 [link: /diagrams/proposer]`, `box ブロック [link: ${REPO}]`, "step 送る", "  say 提案者からブロックへ送る。", "  提案者 -> ブロック [at: 0]", "  now -> 0"].join("\n"),
    );
    expect(time.ok, JSON.stringify(firstError(time))).toBe(true);
    if (!time.ok) return;
    const proposer = { href: "/diagrams/proposer", names: ["提案者"] };
    expect(anchorsOf(draw("renderDiagram")(time.diagram).svg)).toEqual([proposer, { href: REPO, names: ["ブロック"] }, proposer, proposer]);
  });

  it("notation-link-source-roundtrip", () => {
    const parse = api("parseNotation");
    const print = api("printNotation");
    const first = parse(linked);
    expect(first.ok, JSON.stringify(firstError(first))).toBe(true);
    if (!first.ok) return;
    const printed = print(first.diagram);
    expect(printed.split("\n")).toEqual(
      expect.arrayContaining([
        "box 入口 [note: 受け付ける, link: /diagrams/entry]",
        `box 外 as 外の仕組み [link: ${REPO}]`,
        `  source dragon の README [url: ${README}]`,
        "  source 中の仕組み [url: /diagrams/entry]",
      ]),
    );
    expect(parse(printed)).toEqual({ ok: true, diagram: first.diagram });

    // `,` か `]` を含む URL と、`[` を含む出典の名前は `"` で囲んで書き戻す
    const json: Json = {
      version: 2,
      kind: "sequence",
      title: "囲む飛び先と出典",
      blocks: {
        box: [
          { id: "a", name: "a", link: "/diagrams/a?tab=1,2" },
          { id: "b", name: "b", link: `${REPO}/issues?q=[x]` },
        ],
      },
      steps: [
        {
          title: "送る",
          body: "送る。",
          sources: [
            { name: "仕様 [下書き]", url: `${REPO}/issues?q=a,b` },
            { name: "中の仕組み", url: "/diagrams/a" },
          ],
          events: [edge("a", "b")],
        },
      ],
    };
    expect(parse(print(json))).toEqual({ ok: true, diagram: json });
  });

  it("notation-link-rejects-unsafe-url", () => {
    const parse = api("parseNotation");
    const withLink = (url: string): string =>
      [
        "architecture 飛び先の形",
        `box 入口 [link: "${url}"]`,
        "box 出口",
        "step 流す",
        "  say 流す。",
        "  入口 -> 出口",
      ].join("\n");
    const withSource = (url: string): string =>
      [
        "architecture 出典の形",
        "box 入口",
        "box 出口",
        "step 流す",
        "  say 流す。",
        `  source 出典 [url: "${url}"]`,
        "  入口 -> 出口",
      ].join("\n");

    // 頁を移る形 (`/` で始まる path と、http:// と https:// の URL) は受ける
    for (const url of ["/diagrams/entry", "/", `http://github.com/cardene777/dragon`, REPO]) {
      expect(
        parse(withLink(url)).ok,
        `飛び先 ${url} を受けない: ${JSON.stringify(firstError(parse(withLink(url))))}`,
      ).toBe(true);
      expect(
        parse(withSource(url)).ok,
        `出典 ${url} を受けない: ${JSON.stringify(firstError(parse(withSource(url))))}`,
      ).toBe(true);
    }

    // それ以外の形は、書いた行の番号を付けて断り、書ける形を示す
    for (const url of [
      "javascript:alert(1)",
      "JavaScript:alert(1)",
      "data:text/html,<script>x</script>",
      "vbscript:msgbox(1)",
      "diagrams/entry",
      "ftp://github.com/cardene777/dragon",
    ]) {
      for (const lang of ["ja", "en"] as const) {
        const box = firstError(parse(withLink(url), { lang }));
        expect(box, `${lang} 飛び先 ${url} を断らない`).toMatchObject({ line: 2 });
        expect(box?.message, `${lang} 飛び先 ${url} の誤りが書ける形を示さない`).toContain(
          "http://",
        );
        expect(box?.message, `${lang} 飛び先 ${url} の誤りが書ける形を示さない`).toContain(
          "https://",
        );
        const source = firstError(parse(withSource(url), { lang }));
        expect(source, `${lang} 出典 ${url} を断らない`).toMatchObject({ line: 6 });
        expect(source?.message, `${lang} 出典 ${url} の誤りが書ける形を示さない`).toContain(
          "http://",
        );
        expect(source?.message, `${lang} 出典 ${url} の誤りが書ける形を示さない`).toContain(
          "https://",
        );
      }
    }
  });

  it("notation-without-link-unchanged", () => {
    const parse = api("parseNotation");
    const render = draw("renderDiagram");
    for (const name of EXAMPLES.flatMap((key) => [key, `${key}.en`])) {
      const parsed = parse(exampleText(`${name}.dragon`));
      expect(parsed.ok, name).toBe(true);
      if (!parsed.ok) continue;
      // 飛び先と出典を書かない図は、原本にも欄を足さず、link を持たない SVG を描く
      expect(parsed.diagram, name).toEqual(exampleJson(`${name}.json`));
      const { blocks, steps } = parsed.diagram as { blocks: { box?: Json[] }; steps: Json[] };
      expect((blocks.box ?? []).filter((box) => Object.hasOwn(box as object, "link")), `${name} の箱`).toEqual([]);
      expect(steps.filter((step) => Object.hasOwn(step as object, "sources")), `${name} の段`).toEqual([]);
      expect(render(parsed.diagram).svg, name).not.toMatch(/<a[\s>]/u);
    }
  });
});
