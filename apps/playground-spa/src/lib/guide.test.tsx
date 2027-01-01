// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseNotation, readDiagram } from "@cardenelabs/dragon";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { atLoad } from "../../../../packages/dragon/test/at-load";
import { Docs } from "../docs/Docs";
import { COMMANDS, DOCS } from "../docs/content";
import { CHAPTERS, GUIDES, pickLine, type GuideSection } from "../docs/guide";
import { exampleOf, moreRows, titleOf } from "../docs/guide-rows";
import { LATER_EXAMPLES, exampleText } from "../examples";
import { KIND_GROUPS } from "../kind-groups";
import { whenReady } from "../site/later";
import { TEXT, whenText, type Lang } from "../text";
import { app, root } from "./playground-support";

vi.mock("../site/LiveFigure", () => ({ LiveFigure: () => null }));
vi.mock("../site/FigureFace", () => ({ FigureFace: () => null }));

const LANGS = ["ja", "en"] as const;
const sections = CHAPTERS.flatMap(({ sections }) => [...sections]);
const ready = await atLoad("日英の見本と画面の言葉を読む", () =>
  Promise.all([whenText("en"), whenReady(LATER_EXAMPLES)]),
);

/** Attach an attribute without duplicating an attribute with the same name. */
function attribute(line: string, code: string): string {
  const option = code.slice(1, -1);
  const key = option.split(":")[0];
  const existing = /\[(.*)\]\s*$/u.exec(line);
  if (!existing) return `${line} ${code}`;
  const kept = existing[1]!
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.split(":")[0] !== key);
  return `${line.slice(0, existing.index).trimEnd()} [${[...kept, option].join(", ")}]`;
}

function withMore(id: GuideSection, example: string, code: string, lang: Lang): string {
  const chartExamples = {
    "[in: home]": "device-donut",
    "[curve: smooth]": "member-line",
    "[axis: zero]": "member-line",
    "[align: left]": "buy-funnel",
  } as const;
  if (id === "tree") {
    return `tree Proof\nleaf proof\n${code.startsWith("node ") ? code : "node root of proof"}\n`;
  }
  const alternate = chartExamples[code as keyof typeof chartExamples];
  const source = alternate
    ? exampleText(alternate, lang)!
    : id === "edges" && (code === "[async]" || code === "[main]")
      ? exampleOf("architecture", lang)!
      : example;
  if (id === "json") {
    const input = JSON.parse(source) as { boxes: { id: string }[] };
    const { rows } = JSON.parse(`{${code}}`) as { rows: string[][] };
    let index = 0;
    return JSON.stringify({
      ...input,
      rows: rows.map((row) => row.map(() => input.boxes[index++]!.id)),
    });
  }
  const rows = source.split("\n");
  const header = rows.findIndex((line) => line.trim() && !line.startsWith("//"));
  const step = rows.findIndex((line) => /^step /u.test(line));
  const box = rows.findIndex((line) => /^\s*box /u.test(line));
  if (code.startsWith("group ")) {
    rows.splice(box, 1, `${code.replace(/ … end$/u, "")}\n  ${rows[box]!.trim()}\nend`);
  } else if (code === "[pad: 40]") {
    rows.splice(box, 1, `group sample ${code}\n  ${rows[box]!.trim()}\nend`);
  } else if (code.startsWith("[")) {
    const line =
      id === "boxes" || (id === "layout" && code.startsWith("[move:"))
        ? box
        : id === "edges" || id === "layout"
          ? rows.findIndex((row) => /^\s*[^\s]+\s*->/u.test(row))
          : code === "[in: home]"
            ? rows.findIndex((row) => /^item /u.test(row))
            : header;
    if (code === "[in: home]") rows.splice(line, 1, `item home\n${attribute(rows[line]!, code)}`);
    else rows[line] = attribute(rows[line]!, code);
  } else if (code.startsWith("menu:")) {
    rows[rows.findIndex((line) => line.startsWith("menu:"))] = code;
  } else if (code.startsWith("act ")) {
    rows.splice(step + 1, 0, `  ${code}`);
  } else if (id === "flow") {
    // Start and finish are already in the example. Replace the row so it is only drawn once.
    rows[rows.findIndex((line) => line.trim() === code)] = `  ${code}`;
  } else {
    const existing = rows.findIndex((line) => line.startsWith(code.split(" ")[0] + " "));
    if (existing >= 0) rows[existing] = code;
    else rows.splice(step, 0, code);
  }
  return rows.join("\n");
}

describe("使い方の節と、棚で使う行", () => {
  it("opens one section named by each hash in both languages", () => {
    ready.get();
    const saved = location.href;
    const host = document.createElement("div");
    const page = createRoot(host);
    try {
      for (const lang of LANGS)
        for (const id of sections) {
          history.replaceState(null, "", `#${id}`);
          flushSync(() => page.render(<Docs lang={lang} theme="light" palette="handwritten" />));
          expect(
            [...host.querySelectorAll("[data-section]")].map((node) =>
              node.getAttribute("data-section"),
            ),
          ).toEqual([id]);
          expect(host.querySelector("article h1")?.textContent).toBe(titleOf(id, lang));
          expect(
            host
              .querySelector('[data-docs="contents-link"][aria-current="page"]')
              ?.getAttribute("href"),
          ).toMatch(new RegExp(`#${id}$`, "u"));
        }
    } finally {
      flushSync(() => page.unmount());
      history.replaceState(null, "", saved);
    }
  });

  it("selects every guide row once in both languages", () => {
    ready.get();
    const failures: string[] = [];
    for (const [id, guide] of Object.entries(GUIDES))
      for (const lang of LANGS) {
        const example = exampleOf(id as GuideSection, lang);
        const chosen = new Set<string>();
        for (const [selector] of guide.lines) {
          const line = example && pickLine(example, selector);
          if (!line || chosen.has(line)) failures.push(`${lang}/${id}: ${selector}`);
          if (line) chosen.add(line);
        }
      }
    expect(failures).toEqual([]);
  });

  it("reads the additional forms in the examples that demonstrate them", () => {
    ready.get();
    const failures: string[] = [];
    for (const id of sections)
      for (const lang of LANGS) {
        for (const { code } of moreRows(id, lang)) {
          const example = exampleOf(id, lang)!;
          const source = withMore(id, example, code, lang);
          const parsed =
            id === "json" ? readDiagram(JSON.parse(source)) : parseNotation(source, { lang });
          if (!parsed.ok) failures.push(`${lang}/${id} ${code}: ${JSON.stringify(parsed.errors)}`);
          else if (id !== "json")
            expect(source, `${id}/${lang}`).toContain(
              code.startsWith("[") ? code.slice(1, -1) : code.split(" … ")[0],
            );
        }
      }
    expect(failures).toEqual([]);
  });

  it("lists every kind exactly once", () => {
    const schema = JSON.parse(
      readFileSync(join(root, "packages/dragon/src/schemas/diagram.schema.json"), "utf8"),
    );
    const kinds = Object.values(KIND_GROUPS).flat();
    expect([...kinds].sort()).toEqual([...schema.properties.kind.enum].sort());
  });

  it("keeps the Japanese editor counts together", () => {
    expect(TEXT.ja.readable("box", 4, 2)).toBe("問題ありません (箱4個、ステップ2個)");
  });

  it("reads all home demos in both languages", () => {
    for (const name of ["system", "talk", "choice", "count", "asked"])
      for (const lang of LANGS) {
        const json = name === "asked";
        const source = readFileSync(
          join(
            app,
            "src/home/demos",
            `${name}${lang === "en" ? ".en" : ""}.${json ? "json" : "dragon"}`,
          ),
          "utf8",
        );
        const input = json ? readDiagram(JSON.parse(source)) : parseNotation(source, { lang });
        expect(input.ok ? [] : input.errors, `${name}/${lang}`).toEqual([]);
      }
  });

  it("keeps the four rules and published commands in sync with the README", () => {
    for (const lang of LANGS) {
      const readme = readFileSync(join(root, lang === "ja" ? "README.ja.md" : "README.md"), "utf8");
      const section = readme
        .split(lang === "ja" ? "\n## dragon記法\n" : "\n## Notation\n")[1]!
        .split("\n## ")[0]!;
      const rules = [...section.matchAll(/^[1-4]\. (.+)$/gmu)].map((match) => match[1]);
      expect(DOCS[lang].rules).toEqual(rules);
    }
    const packageReadme = readFileSync(join(root, "packages/dragon/README.ja.md"), "utf8");
    const placement = packageReadme.split("\n## ページに置く\n")[1]!.split("\n## ")[0]!;
    expect(placement).toContain(COMMANDS.place![0]!);
    const commandShape = (line: string) => line.replace(/^(dragon export )\S+/gmu, "$1<input>");
    const commands = COMMANDS.export!.flatMap((command) => command?.split("\n") ?? []);
    for (const line of commands) expect(commandShape(packageReadme)).toContain(commandShape(line));
  });
});
