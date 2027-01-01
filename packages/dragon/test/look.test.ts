/**
 * 見た目の値の表と色味と字 (#2985)。
 *
 * 従来の見た目の既定は紙と墨で、お金の流れ図では紺と生成りを使う。見た目を指定しない図は手書き風で描く。
 * 呼ぶ側は `colors` で色の値を渡し、名前で選んだ色味の色を上書きできる (#3198)。
 * 描く file は色の値と字の大きさを直接書かず、共通の値の表から読む。字は同梱した 2 つだけを使う。
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { changelogEntry } from "./changelog-support";
import { closestPair, type Sight } from "./color-vision";
import { api, exampleJson, smallSequence } from "./diagram-support";
import { MONO_STACK, SANS_STACK } from "./font-stacks";
import { ARCADE_COLORS, draw, figureClass, figureVars, type Lang } from "./render-support";
// src の全ての file を読んで確かめるので、どの file を変えてもこの検査が選ばれるよう、全ての種類を読む助けの file に型だけでつなぐ (#3763)
import type {} from "./all-kinds";
import "../src/kind-use/architecture";
import "../src/kind-use/sequence";

const PACKAGE = fileURLToPath(new URL("../", import.meta.url));
const SLOTS = ["c-blue", "c-amber", "c-green", "c-violet", "c-rose"];
const TEXT_COLORS = [
  "ink",
  "ink2",
  "mute",
  "t-blue",
  "t-amber",
  "t-green",
  "t-violet",
  "t-rose",
  "t-slate",
  "coint",
  "carry",
];
const GROUNDS = ["page", "bg", "surf", "sunk"];

/** WCAG 2 の相対輝度。色味の字と地は不透明な 6 桁の sRGB の値だけを持つ。 */
function relativeLuminance(color: string): number {
  const match = /^#([0-9a-f]{6})$/iu.exec(color);
  if (match === null) throw new Error(`6桁の不透明な色でない: ${color}`);
  const channels = [0, 2, 4].map(
    (offset) => Number.parseInt(match[1]?.slice(offset, offset + 2) ?? "", 16) / 255,
  );
  const linear = channels.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 0) + 0.0722 * (linear[2] ?? 0);
}

function contrast(first: string, second: string): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort(
    (a, b) => b - a,
  );
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}

describe("色味", () => {
  it("palette-defaults-to-paper", () => {
    const resolvePalette = draw("resolvePalette");
    const renderDiagram = draw("renderDiagram");

    expect(resolvePalette().id).toBe("paper");
    expect(resolvePalette("night").id).toBe("night");
    // 外した墨と朱の名前を渡しても、既定の紙と墨で描く
    expect(resolvePalette("ink").id).toBe("paper");

    const plain = renderDiagram(smallSequence(), { design: "classic" });
    expect(plain.palette).toBe("paper");
    expect(plain.svg).toContain(resolvePalette("paper").light["c-blue"]);
    expect(renderDiagram(smallSequence(), { design: "classic", palette: "ink" }).palette).toBe(
      "paper",
    );
  });

  it("uses the handwritten palette for the default appearance", () => {
    const { svg, palette } = draw("renderDiagram")(smallSequence(), { theme: "light" });
    expect(palette).toBe("handwritten");
    const expected = draw("resolvePalette")("handwritten").light;
    const vars = figureVars(svg);
    for (const name of ["page", "bg", "ink"]) expect(vars[name]).toBe(expected[name]);
  });

  it("palettes-keep-cvd-separation", () => {
    const palettes = draw("PALETTES");
    const classic = ["arcade", "clear", "night", "paper", "sea"];
    expect(Object.keys(palettes).sort()).toEqual([...classic, "handwritten"].sort());

    const floors: Record<Sight, number> = { normal: 15, protan: 6, deutan: 6, tritan: 6 };
    for (const name of classic) {
      const palette = draw("resolvePalette")(name);
      for (const theme of ["light", "dark"] as const) {
        const colors = SLOTS.map((slot) => palette[theme][slot] ?? "");
        for (const [sight, floor] of Object.entries(floors) as [Sight, number][]) {
          const { distance, pair } = closestPair(colors, sight);
          expect(distance, `${palette.id} ${theme} ${sight} ${pair.join(" と ")}`).toBeGreaterThanOrEqual(floor);
        }
      }
    }
  });

  it("palettes-text-contrast-at-least-4-5", () => {
    const failures: string[] = [];
    for (const palette of Object.values(draw("PALETTES"))) {
      for (const theme of ["light", "dark"] as const) {
        const colors = palette[theme];
        for (const textName of TEXT_COLORS) {
          const text = colors[textName];
          if (text === undefined) continue;
          for (const groundName of GROUNDS) {
            const ground = colors[groundName];
            if (ground === undefined) continue;
            const ratio = contrast(text, ground);
            if (ratio < 4.5)
              failures.push(
                `${palette.id} ${theme} ${textName} ${text} / ${groundName} ${ground}: ${ratio.toFixed(2)}`,
              );
          }
        }
      }
    }
    expect(failures, `4.5に届かない字と地の組\n${failures.join("\n")}`).toEqual([]);
  });

  it("charcoal quantities use readable ink and distinct nested faces", () => {
    const { light, dark } = draw("resolvePalette")("hand-dark-charcoal");
    const levels = [
      dark["quantity-nest-0"],
      dark["quantity-nest-1"],
      dark["quantity-nest-2"],
      dark["quantity-nest-focus"],
    ].map((color) => color!);
    expect(light["quantity-value-ink"]).toBeUndefined();
    expect(contrast(dark["quantity-value-ink"]!, dark.bg!)).toBeGreaterThanOrEqual(4.5);
    expect(levels.map(relativeLuminance)).toEqual(
      levels.map(relativeLuminance).sort((a, b) => a - b),
    );
    expect(new Set(levels).size).toBe(levels.length);
    for (const face of levels) expect(contrast(dark.ink!, face)).toBeGreaterThanOrEqual(4.5);
  });

  // 紙と墨の青の役は、見本で選んだ深い青緑を、緑の区画と見分けられる暗さへ寄せた値にする (#4057)
  it("paper-light-blue-role-is-teal", () => {
    const paper = draw("resolvePalette")("paper");
    expect([paper.light["c-blue"], paper.light["t-blue"]], "紙と墨の明るい表示の青の役の線と字").toEqual(["#26706e", "#1a504f"]);
  });

  // 暗い表示は、明るい表示の青緑と同じ役を、黒地から浮く淡い青緑で描く (#4057)
  it("paper-dark-blue-role-is-pale-teal", () => {
    const paper = draw("resolvePalette")("paper");
    expect([paper.dark["c-blue"], paper.dark["t-blue"]], "紙と墨の暗い表示の青の役の線と字").toEqual(["#86d0cc", "#a3dcd9"]);
  });

  it("paper-figure-draws-teal-first", () => {
    const parsed = api("parseNotation")(TEAL_NOTATION, { lang: "ja" });
    expect(parsed.ok, "記法を読めない").toBe(true);
    if (!parsed.ok) return;
    const { svg, palette } = draw("renderDiagram")(parsed.diagram, { design: "classic" });
    expect(palette, "色味を書かない図の色味").toBe("paper");
    // 色を書かない1番目の区画は、配る順の1番目の青の役を読む
    expect(svg, "1番目の区画の色").toMatch(/data-node="受付" style="--c:var\(--c-blue\);--ct:var\(--t-blue\)"/u);
    // 説明の印の丸も青の役を読む
    expect(svg, "説明の印の丸").toContain('class="dg-nbc"');
    expect(svg, "説明の印の丸の塗り").toContain(".dg-nbc{fill:var(--c-blue)}");
    // 図の色の変数は、青の役に暗めの青緑を持つ
    expect(svg, "図の色の変数").toContain("--c-blue:#26706e");
  });
});

/** 色を書かない区画1つに、説明を持つ箱を置いた図 (#4057) */
const TEAL_NOTATION =
  "architecture 受け付けの流れ [note: pop]\n\ngroup 受付 as 受け付け\n  box 店 [note: 代金を確かめる]\n  box 銀行\nend\n\n" +
  "step 頼む\n  say 店が銀行に代金を頼む。\n  店 -> 銀行: 代金\n";

/** 仮名と漢字。英語の断りの文に入らない */
const KANA_KANJI = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;
/** 図の名前の class に色と並んで書く、色でない変数 (字と 1 周の長さ) */
const NOT_COLORS = new Set(["sans", "mono", "T"]);

/** `colors` を渡して小さな時系列図を描いた時の断りの文。描けた時は空 */
function colorsRefusal(colors: Record<string, unknown>, lang?: Lang): string {
  try {
    draw("renderDiagram")(smallSequence(), { colors: colors as Record<string, string>, ...(lang ? { lang } : {}) });
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  return "";
}

describe("色の値 (#3198)", () => {
  it("render-colors-override-palette", () => {
    const renderDiagram = draw("renderDiagram");
    for (const theme of ["light", "dark"] as const) {
      const base = draw("resolvePalette")("paper")[theme];
      const rendered = renderDiagram(smallSequence(), {
        design: "classic",
        palette: "paper",
        theme,
        colors: ARCADE_COLORS,
      });
      const vars = figureVars(rendered.svg);
      for (const [name, value] of Object.entries(ARCADE_COLORS)) expect(vars[name], `${theme} の ${name}`).toBe(value);
      // 渡さない色 (影、硬貨、混ぜる割合など) は紙と墨の値のまま残る
      const kept = Object.entries(base).filter(([name]) => !Object.hasOwn(ARCADE_COLORS, name));
      expect(kept.length, "渡さない色が無い").toBeGreaterThan(0);
      for (const [name, value] of kept) expect(vars[name], `${theme} の ${name}`).toBe(value);
      expect(rendered.palette).toBe("paper");
      // 色を渡さない図と同じ頁に並べても、渡した色はこの図にだけ効く (変数を書く class の名前が分かれる)
      expect(figureClass(rendered.svg)).toBeDefined();
      expect(figureClass(rendered.svg)).not.toBe(
        figureClass(
          renderDiagram(smallSequence(), { design: "classic", palette: "paper", theme }).svg,
        ),
      );
    }
  });

  it("render-colors-reject-unknown-or-unsafe", () => {
    // 既定は英語なので、日本語の断りの文は ja を渡して確かめる (#3338)
    expect(colorsRefusal({ glow: "#39ff14" }, "ja"), "色味に無い名前").toMatch(/^図を描けない: .*glow/u);
    // 宣言を抜ける `;` と `}`、属性を抜ける `"`、要素を抜ける `<`、後ろの宣言を呑む閉じない括弧、外の file を読む `url(`、空と字でない値
    for (const value of ["#000;--ink:red", '#000" onload="x', "</style><script>", "red}", "rgb(0 0 0", "url(a.svg#b)", "", 12]) {
      expect(colorsRefusal({ "c-green": value }, "ja"), `${JSON.stringify(value)} を描いた`).toMatch(/^図を描けない: .*c-green/u);
    }
    // 断りの文は渡した言葉で出し、誤った名前を全て挙げる
    const english = colorsRefusal({ glow: "#39ff14", bg: "red;" }, "en");
    expect(english, "英語の断りの文の頭").toMatch(/^Cannot draw the diagram: /u);
    expect(english).toContain("glow");
    expect(english).toContain("bg");
    expect(english, "英語の断りの文に仮名か漢字がある").not.toMatch(KANA_KANJI);
  });

  it("render-colors-absent-keeps-palette", () => {
    const renderDiagram = draw("renderDiagram");
    const palettes = draw("PALETTES");
    for (const palette of Object.values(palettes)) {
      for (const theme of ["light", "dark"] as const) {
        const rendered = renderDiagram(smallSequence(), {
          design: "classic",
          palette: palette.id,
          theme,
        });
        const vars = figureVars(rendered.svg);
        for (const [name, value] of Object.entries(palette[theme])) expect(vars[name], `${palette.id} ${theme} の ${name}`).toBe(value);
        expect(Object.keys(vars).filter((name) => !NOT_COLORS.has(name)).sort(), `${palette.id} ${theme} の色の名前`).toEqual(Object.keys(palette[theme]).sort());
        expect(rendered.palette).toBe(palette.id);
      }
    }
    expect(
      figureVars(renderDiagram(smallSequence(), { design: "classic" }).svg).bg,
      "名前を書かない時の地",
    ).toBe(palettes.paper?.light.bg);
  });
});

/** 描く file の一覧。置き場所と描画と動きと見せ方の file と、図の種類の置き場の並べ方とブロックの置き場の描き方 (#3345)。 */
function drawingFiles(): string[] {
  const src = join(PACKAGE, "src");
  const files: string[] = [];
  for (const dir of ["render", "layout"]) {
    const path = join(src, dir);
    expect(statSync(path, { throwIfNoEntry: false })?.isDirectory(), `src/${dir} が無い`).toBe(true);
    for (const name of readdirSync(path)) if (name.endsWith(".ts")) files.push(join(path, name));
  }
  for (const [dir, name] of [
    ["kinds", "layout.ts"],
    ["blocks", "draw.ts"],
  ] as const) {
    const path = join(src, dir);
    if (!statSync(path, { throwIfNoEntry: false })?.isDirectory()) continue;
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const file = join(path, entry.name, name);
      if (entry.isDirectory() && statSync(file, { throwIfNoEntry: false })?.isFile()) files.push(file);
    }
  }
  for (const name of ["timeline.ts", "view.ts", "player.ts"]) {
    const path = join(src, name);
    expect(statSync(path, { throwIfNoEntry: false })?.isFile(), `src/${name} が無い`).toBe(true);
    files.push(path);
  }
  return files;
}

const withoutComments = (code: string): string => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

describe("値の表", () => {
  it("renderers-read-values-from-one-table", () => {
    const files = drawingFiles();
    expect(files.length).toBeGreaterThan(4);
    for (const file of files) {
      const code = withoutComments(readFileSync(file, "utf8"));
      const where = file.slice(PACKAGE.length);
      expect(code.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g), `${where} に色の値`).toBeNull();
      expect(code.match(/\b(?:rgba?|hsla?|oklch)\(/g), `${where} に色の値`).toBeNull();
      expect(code.match(/\b\d+(?:\.\d+)?px\b/g), `${where} に字の大きさ`).toBeNull();
    }
    // 描く file のうち少なくとも置き場所と描画は、値の表から読む
    const readers = files.filter((file) => /from "(?:\.\.\/)+look\/values"/.test(readFileSync(file, "utf8")));
    expect(readers.length, "値の表を読む描く file が無い").toBeGreaterThanOrEqual(2);
  });
});

describe("字", () => {
  it("render-uses-bundled-fonts", () => {
    const fonts = draw("FONTS");
    expect(fonts).toEqual({ sans: "Noto Sans JP Variable", mono: "JetBrains Mono Variable" });

    // 字は package の依存として同梱し、package から解決できる
    const manifest = JSON.parse(readFileSync(join(PACKAGE, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
    };
    const require = createRequire(join(PACKAGE, "package.json"));
    for (const name of ["@fontsource-variable/noto-sans-jp", "@fontsource-variable/jetbrains-mono"]) {
      expect(manifest.dependencies?.[name], `${name} が依存に無い`).toBeDefined();
      expect(() => require.resolve(`${name}/package.json`), `${name} を解決できない`).not.toThrow();
    }

    const rendered = draw("renderDiagram")(smallSequence(), { design: "classic" });
    expect(rendered.fonts).toEqual(fonts);
    // 描いた SVG は字の変数を 1 度ずつ持ち、同梱した 2 つの字を先に名指して代わりの字と総称の字を並べる (#3847)。
    // 書き出す SVG も同じ並びを持ち、同梱した字を読まない頁でもブラウザの既定の字 (日本語では明朝) に落ちない。
    // 字を使う所はどれもその変数を読み、字の名前は変数の他に書かない
    const svg = rendered.svg;
    expect(svg.match(/--sans:/g)?.length, "--sans を名指す数").toBe(1);
    expect(svg.match(/--mono:/g)?.length, "--mono を名指す数").toBe(1);
    expect(/--sans:([^;}]+)/.exec(svg)?.[1], "描いた SVG の --sans の並び").toBe(SANS_STACK);
    expect(/--mono:([^;}]+)/.exec(svg)?.[1], "描いた SVG の --mono の並び").toBe(MONO_STACK);
    expect(svg).not.toMatch(/font-family\s*=/);
    for (const m of svg.matchAll(/font-family\s*:\s*([^;}]+)/g)) expect(m[1]?.trim()).toMatch(/^var\(--(sans|mono)\)$/);
    for (const m of svg.matchAll(/(?:^|[;{\s])font\s*:\s*([^;}]+)/g)) expect(m[1]?.trim()).toMatch(/var\(--(sans|mono)\)$/);
    const outside = svg.replace(`--sans:${SANS_STACK}`, "").replace(`--mono:${MONO_STACK}`, "");
    expect(outside, "字の変数の外に字の名前").not.toMatch(/Noto Sans|JetBrains|system-ui|sans-serif|monospace|Hiragino|Arial|Menlo|Consolas|Courier|Meiryo|Yu Gothic/);
  });

  it("font-stack-order-matches-decision", () => {
    // 字の並びは src の 1 か所 (`look/values.ts`) だけが持ち、帯、帯つきの図、止めて置く図、HTML の頁もその並びを読む (#3847)。
    // 並びが 2 つあると、図を置く形ごとに出る字が食い違う
    const src = join(PACKAGE, "src");
    const sources = readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((name) => /\.(?:ts|mjs)$/u.test(name))
      .map((name) => ({ name: `src/${name.replaceAll("\\", "/")}`, code: readFileSync(join(src, name), "utf8") }));
    expect(sources.filter(({ code }) => /--(?:sans|mono):/u.test(code)).map(({ name }) => name), "字の変数を定める file").toEqual(["src/look/values.ts"]);
    const values = sources.find(({ name }) => name === "src/look/values.ts")?.code ?? "";
    expect(values.match(/--sans:/gu)?.length, "look/values.ts が --sans を定める数").toBe(2);
    expect(
      sources.filter(({ code }) => code.includes("FONT_STACK_VARS")).map(({ name }) => name),
      "別の並びを読む file",
    ).toEqual([]);
    // 並びは同梱した字、代わりの字、総称の字の順。欧文の Arial を日本語のゴシックより先に置く
    const svg = draw("renderDiagram")(smallSequence(), { design: "classic" }).svg;
    expect(/--sans:([^;}]+)/.exec(svg)?.[1]).toBe(SANS_STACK);
    expect(/--mono:([^;}]+)/.exec(svg)?.[1]).toBe(MONO_STACK);
    const hand = draw("renderDiagram")(smallSequence()).svg;
    expect(/--sans:([^;}]+)/.exec(hand)?.[1]).toBe(`"Yusei Magic",${SANS_STACK}`);
    expect(/--mono:([^;}]+)/.exec(hand)?.[1]).toBe(`"Yusei Magic",${SANS_STACK}`);
  });

  it("rendered-text-at-least-10-5px", () => {
    // 字の大きさはどれも 10.5 以上にする (`look/values.ts` の `TYPE`)。小さい字は図を原寸で見ても読めない
    for (const name of ["oauth.json", "ccip.json", "intro.json"]) {
      const { svg } = draw("renderDiagram")(exampleJson(name), { design: "classic" });
      const sizes = [
        ...svg.matchAll(/(?:^|[;{\s])font\s*:\s*\d+\s+([\d.]+)px/g),
        ...svg.matchAll(/font-size\s*[:=]\s*"?([\d.]+)/g),
      ].map((m) => Number(m[1]));
      expect(sizes.length, `${name} の字の大きさ`).toBeGreaterThan(0);
      for (const size of sizes) expect(size, `${name} に ${size}px の字`).toBeGreaterThanOrEqual(10.5);
    }
  });
});

describe("向きの印 (#4060)", () => {
  it("direction-marks-docs", () => {
    // 線に付かない細い線だけの小さな > を向きの印に使わない決まりを、見た目の決まりと変更の記録に書く
    const root = join(PACKAGE, "..", "..");
    const grammar = readFileSync(join(root, "docs/design/base/GRAMMAR.md"), "utf8");
    const placing = grammar.split(/^## /mu).find((s) => s.startsWith("置き方")) ?? "";
    expect(placing, "GRAMMAR.md に置き方の節が無い").not.toBe("");
    const rule = placing.split("\n").find((l) => l.startsWith("- ") && l.includes("向きの印")) ?? "";
    expect(rule, "置き方の節に向きの印の決まりの行が無い").not.toBe("");
    for (const word of ["`>`", "線に付かない", "塗った三角", "並び"]) expect(rule, `向きの印の決まりの行が「${word}」を書かない`).toContain(word);
    for (const [file, words] of [
      ["CHANGELOG.md", [/between (?:the )?lanes/iu, /filled triangle/iu]],
      ["CHANGELOG.ja.md", [/帯の間/u, /塗った三角/u]],
    ] as const) {
      // 版を出すと項は Unreleased から版の節へ移るので、課題の番号を持つ節を読む (#4082)
      const entry = changelogEntry(join(root, file), 4060);
      expect(entry, `${file} に (#4060) の項を持つ節が無い`).not.toBe("");
      for (const word of words) expect(entry, `${file} の (#4060) の項を持つ節が ${word} を書かない`).toMatch(word);
    }
  });

  it("player-step-icons-docs", () => {
    // 再生の帯の前へと次へのボタンも向きの印の決まりに入り、段送りの印で描くことを、見た目の決まりと変更の記録に書く (#4074)
    const root = join(PACKAGE, "..", "..");
    const grammar = readFileSync(join(root, "docs/design/base/GRAMMAR.md"), "utf8");
    const placing = grammar.split(/^## /mu).find((s) => s.startsWith("置き方")) ?? "";
    const rule = placing.split("\n").find((l) => l.startsWith("- ") && l.includes("向きの印")) ?? "";
    expect(rule, "置き方の節に向きの印の決まりの行が無い").not.toBe("");
    for (const word of ["再生の帯", "段送りの印", "縦の棒"]) expect(rule, `向きの印の決まりの行が「${word}」を書かない`).toContain(word);
    for (const [file, words] of [
      ["CHANGELOG.md", [/previous and next buttons/iu, /skip mark/iu]],
      ["CHANGELOG.ja.md", [/前へと次へのボタン/u, /段送りの印/u]],
    ] as const) {
      // 版を出すと項は Unreleased から版の節へ移るので、課題の番号を持つ節を読む (#4082)
      const entry = changelogEntry(join(root, file), 4074);
      expect(entry, `${file} に (#4074) の項を持つ節が無い`).not.toBe("");
      for (const word of words) expect(entry, `${file} の (#4074) の項を持つ節が ${word} を書かない`).toMatch(word);
    }
  });
});
