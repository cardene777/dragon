/**
 * 変換のスキル (`convert`) とHTMLだけで作るスキル (`html`) (#4210)。
 *
 * 図を描くスキル (`dragon`) の検査は `notation-skill.test.ts` が持つ。ここは、ほかの2つが書く例と命令が今のdragonで通ることを縛る。
 * 全ての図の種類を読むfileを増やさないよう、全ての種類を既に読んでいる `notation-skill.test.ts` が読む (#4217)。
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { KIND_FOLDERS } from "../src/kinds/index";
import { htmlToNotation, notationToHtml } from "../src/core";
import { checkText } from "../src/check";
import "./all-kinds";

const SKILLS = join(process.cwd(), "plugins/dragon/skills");
const NEW = ["convert", "html"] as const;
const read = (path: string): string => readFileSync(path, "utf8");
const files = (skill: string): string[] => {
  const references = join(SKILLS, skill, "references");
  return [
    join(SKILLS, skill, "SKILL.md"),
    ...(existsSync(references)
      ? readdirSync(references).map((name) => join(references, name))
      : []),
  ];
};
const fences = (text: string, lang: string): string[] =>
  [...text.matchAll(new RegExp(`^\`\`\`${lang}\\n([\\s\\S]*?)^\`\`\`$`, "gmu"))].map(
    (m) => m[1] ?? "",
  );
/** HTMLの囲みの中の、図の要素だけ */
const figures = (html: string): string[] =>
  [...html.matchAll(/<dg-([a-z]+) title=[\s\S]*?\n *<\/dg-\1>/gu)].map((m) => m[0]);

describe("プラグインのスキルを3つに揃える", () => {
  it("plugin-holds-three-skills", () => {
    expect(readdirSync(SKILLS).sort()).toEqual(["convert", "dragon", "html"]);
    for (const skill of NEW) {
      const head = /^---\nname: (\S+)\ndescription: (.+)\n---\n/u.exec(
        read(join(SKILLS, skill, "SKILL.md")),
      );
      expect(head?.[1], `${skill} の名前`).toBe(skill);
      expect(
        head?.[2]?.length ?? 0,
        `${skill} の説明が空か、スキルの説明の上限の1024字を超える`,
      ).toBeLessThanOrEqual(1024);
      expect(head?.[2], `${skill} の説明がいつ使うかを書かない`).toMatch(/Use when /u);
    }
  });

  it("convert-tells-which-html-opens-by-itself", () => {
    // `dragon convert`のHTMLは頁に入れる要素で、単体では図が出ない。開けるfileを頼まれた人がこれを渡していた (#4223)
    const text = read(join(SKILLS, "convert/SKILL.md"));
    expect(text).toMatch(/Opened by itself, it shows no diagram/u);
    const last = text.slice(text.indexOf("## Write the result in HTML"));
    expect(last, "HTMLを頼まれた時の節が、開けるfileの命令を先に書かない").toMatch(
      /dragon export order\.dragon --format html[\s\S]*dragon convert order\.dragon --out order\.html/u,
    );
  });

  it("new-skills-links-resolve", () => {
    for (const path of NEW.flatMap(files)) {
      const links = [...read(path).matchAll(/\]\((?!https?:|#)([^)#]+)[^)]*\)/gu)].map(
        (m) => m[1] ?? "",
      );
      expect(
        links.filter((link) => !existsSync(join(dirname(path), link))),
        `${relative(SKILLS, path)} の切れたリンク`,
      ).toEqual([]);
    }
  });

  it("new-skills-written-in-english", () => {
    for (const path of NEW.flatMap(files))
      expect(read(path), relative(SKILLS, path)).not.toMatch(
        /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u,
      );
  });

  it("convert-example-has-no-problem", () => {
    const sources = fences(read(join(SKILLS, "convert/SKILL.md")), "dragon");
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources)
      expect(
        checkText("example.dragon", source, "notation", "en", {
          layout: (step, said) => `Step ${step}: ${said}`,
        }),
      ).toEqual([]);
  });

  it("html-examples-read-as-diagrams", () => {
    const found = figures(fences(read(join(SKILLS, "html/SKILL.md")), "html").join("\n"));
    expect(found.length, "htmlスキルの例の図の数").toBe(2);
    for (const html of found)
      expect(htmlToNotation(html, { lang: "en" }), html.slice(0, 60)).toMatchObject({ ok: true });
  });

  it("html-reference-covers-every-kind", () => {
    const text = read(join(SKILLS, "html/references/kinds.md"));
    const headings = [...text.matchAll(/^## (\S+)$/gmu)].map((m) => m[1] ?? "");
    expect([...headings].sort()).toEqual(
      Object.keys(KIND_FOLDERS).sort(),
    );
    for (const html of fences(text, "html")) {
      const back = htmlToNotation(html, { lang: "en" });
      expect(back, html.slice(0, 60)).toMatchObject({ ok: true });
      if (!back.ok) continue;
      // 記法へ戻して、もう一度HTMLにしても同じ形になる
      const again = notationToHtml(back.notation, { lang: "en" });
      expect(again.ok && again.html.replace(/\n\n+/gu, "\n").trim(), html.slice(0, 60)).toBe(
        html.trim(),
      );
    }
  });
});
