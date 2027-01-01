// @vitest-environment jsdom
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseNotation } from "@cardenelabs/dragon";
import { expect, it } from "vitest";
import { EXAMPLES, exportIn, runCli, scratch } from "../../../test-support/prepare-tools";
import { KIND_FOLDERS } from "../src/kinds/index";
import { svgIdPart } from "../src/render/parts";
import { atLoad } from "./at-load";
import type {} from "./all-kinds";

const expectedKinds = Object.keys(KIND_FOLDERS).sort();
const namespace = "http://www.w3.org/2000/svg";

function sourceOf(file: string) {
  const lang = file.endsWith(".en.dragon") ? "en" : "ja";
  const parsed = parseNotation(readFileSync(join(EXAMPLES, file), "utf8"), { lang });
  if (!parsed.ok) throw new Error(`${file}: ${JSON.stringify(parsed.errors)}`);
  return { file, lang, diagram: parsed.diagram } as const;
}

function xmlOf(svg: string): Document {
  return new DOMParser().parseFromString(svg, "image/svg+xml");
}

async function exportedSvg(diagram: unknown, outDir: string, lang: "ja" | "en"): Promise<string> {
  const result = await exportIn(diagram, { outDir, name: "picture", formats: ["svg"], lang });
  const path = result.files.svg;
  if (!path) throw new Error("SVG が書き出されなかった");
  return readFileSync(path, "utf8");
}

const EXPORTED = await atLoad("日英の見本を各種類で SVG に書き出して読む", async () => {
  const targets = new Map<string, ReturnType<typeof sourceOf>>();
  for (const file of readdirSync(EXAMPLES).filter((name) => name.endsWith(".dragon"))) {
    const sample = sourceOf(file);
    const key = `${sample.lang}:${sample.diagram.kind}`;
    if (!targets.has(key)) targets.set(key, sample);
    if (
      sample.diagram.kind === "venn" ||
      file === "reply-ways.dragon" ||
      file === "reply-ways.en.dragon"
    )
      targets.set(file, sample);
  }
  const outDir = scratch("dragon-export-svg-xml-");
  const problems: string[] = [];
  const kinds = { ja: new Set<string>(), en: new Set<string>() };
  try {
    for (const { file, lang, diagram } of new Set(targets.values())) {
      kinds[lang].add(diagram.kind);
      const xml = xmlOf(await exportedSvg(diagram, outDir, lang));
      if (xml.documentElement.namespaceURI !== namespace || xml.documentElement.localName !== "svg")
        problems.push(`${file}: ${xml.documentElement.textContent}`);
    }
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
  return { kinds, problems };
});

const SPECIAL = await atLoad("名前に記号がある図を SVG に書き出す", async () => {
  const input = readFileSync(join(EXAMPLES, "hobbies.dragon"), "utf8").replace(
    "趣味の重なり",
    '読書 & 運動 <料理> "その他"',
  );
  const parsed = parseNotation(input);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const outDir = scratch("dragon-export-svg-special-");
  try {
    return await exportedSvg(parsed.diagram, outDir, "ja");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

const DESIGNS = await atLoad("命令で見た目を指定して SVG を書き出す", async () => {
  const outDir = scratch("dragon-export-design-");
  const input = join(EXAMPLES, "hobbies.dragon");
  const args = ["export", input, "--format", "svg", "--out", outDir];
  try {
    const plain = await runCli(args);
    const plainSvg = plain.code === 0 ? readFileSync(join(outDir, "hobbies.svg"), "utf8") : "";
    const classic = await runCli([...args, "--design", "classic"]);
    const classicSvg = classic.code === 0 ? readFileSync(join(outDir, "hobbies.svg"), "utf8") : "";
    const bad = await Promise.all(
      (["ja", "en"] as const).map((lang) =>
        runCli([...args, "--design", "unknown-style", "--lang", lang]),
      ),
    );
    const md = join(outDir, "guide.md");
    writeFileSync(md, "# Guide\n");
    const page = await runCli(["export", md, "--out", outDir, "--design", "classic"]);
    return { plain, classic, plainSvg, classicSvg, bad, page };
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

it("export-svg-example-kinds-are-xml-in-both-languages", () => {
  const { kinds, problems } = EXPORTED.get();
  expect([...kinds.ja].sort()).toEqual(expectedKinds);
  expect([...kinds.en].sort()).toEqual(expectedKinds);
  expect(problems).toEqual([]);
});

it("export-svg-keeps-symbols-and-resolves-distinct-mask-ids", () => {
  const xml = xmlOf(SPECIAL.get());
  expect(xml.documentElement.namespaceURI).toBe(namespace);
  expect(xml.documentElement.getAttribute("aria-label")).toBe('読書 & 運動 <料理> "その他"');
  const ids = [...xml.querySelectorAll('mask[id^="dg-picture-fill-"]')].map((mask) => mask.id);
  expect(ids).toHaveLength(1);
  expect(ids[0]?.endsWith("-" + svgIdPart("region-read&sport&cook"))).toBe(true);
  const masksUsed = [...xml.querySelectorAll("[mask]")].map((element) =>
    element.getAttribute("mask"),
  );
  for (const id of ids) expect(masksUsed).toContain(`url(#${id})`);
  const named = ["a&b", "a<b", 'a"b', "a-b", "a_b", svgIdPart("a&b")];
  expect(new Set(named.map(svgIdPart)).size).toBe(named.length);
});

it("export-cli-applies-classic-and-refuses-invalid-designs", () => {
  const { plain, classic, plainSvg, classicSvg, bad, page } = DESIGNS.get();
  expect(plain.code, plain.stderr).toBe(0);
  expect(classic.code, classic.stderr).toBe(0);
  expect(plainSvg.includes("data-picture-part=")).toBe(true);
  expect(classicSvg.includes("data-venn-set=")).toBe(true);
  expect(classicSvg.includes("data-picture-part=")).toBe(false);
  const [ja, en] = bad;
  expect(ja?.code).toBe(2);
  expect(en?.code).toBe(2);
  expect(ja?.stderr).toMatch(/^使えない値: --design unknown-style \(classic \/ handwritten\)/u);
  expect(en?.stderr).toMatch(/^Invalid value: --design unknown-style \(classic \/ handwritten\)/u);
  expect(page.code).toBe(2);
  expect(page.stderr).toMatch(
    /^Writing a page from an md takes only --out and --lang\. Options not available: --design/u,
  );
});
