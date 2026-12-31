import { describe, expect, it } from "vitest";
import { parseNotation, printNotation, validateDiagram } from "../src/core";
import "../src/kind-use/cycle";
import "./built-globals";

const lines = (head = "", edge = "") => `cycle お店${head}
box a as 用意 [icon: package]
box b as 渡す [icon: boxes]
step 渡す
  say 渡す。
  a -> b${edge}
`;

describe("運ぶ絵の記法", () => {
  for (const [caseName, source] of [
    ["先頭", lines(" [carry: package]")],
    ["線", lines("", " [carry: mail]")],
    ["両方", lines(" [carry: package]", " [carry: receipt]")],
    ["出発箱", lines(" [carry: from]")],
    ["出発箱を線で指定", lines("", " [carry: from]")],
    ["無し", lines(" [carry: package]", " [carry: none]")],
    ["硬貨と札", lines(" [carry: coin]", " [tag: 番号]")],
    ["絵柄集", lines(" [carry: tabler:box]")],
    [
      "自分の絵",
      lines(" [carry: +mark]").replace(
        "box a",
        'blocks 1\nblock +mark\n  base icon\n  shape path "M -8 0 L 8 0"\nend\nbox a',
      ),
    ],
  ] as const) {
    it(caseName, () => {
      const read = parseNotation(source);
      if (!read.ok) throw Error(JSON.stringify(read.errors));
      const json = JSON.parse(JSON.stringify(read.diagram));
      expect(validateDiagram(json)).toEqual({ ok: true });
      const output = printNotation(json);
      expect(output.split("\n").filter((line) => line.includes("[carry:"))).toEqual(
        source.split("\n").filter((line) => line.includes("[carry:")),
      );
      expect(parseNotation(output)).toEqual(read);
    });
  }
  for (const lang of ["ja", "en"] as const) {
    it(`絵が無い時の誤り ${lang}`, () => {
      const result = parseNotation(lines(" [carry: from]").replace(" [icon: package]", ""), {
        lang,
      });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors[0]!.message).toContain("carry: from");
    });
    it(`存在しない絵の誤り ${lang}`, () => {
      const result = parseNotation(lines("", " [carry: missing-carried-icon]"), { lang });
      expect(result.ok).toBe(false);
    });
  }
});
