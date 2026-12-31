import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { paintNotation } from "../src/syntax-highlight";
import { tokenize } from "../src/tokenize";
import { NOTATION_WORDS } from "../src/words";

it("names the line heads used in the examples", () => {
  const words = new Set([...NOTATION_WORDS.heads, ...NOTATION_WORDS.kinds]);
  const examples = new URL("../examples/", import.meta.url);
  const misses = new Set<string>();
  for (const file of readdirSync(examples).filter((name) => name.endsWith(".dragon"))) {
    let definition = false;
    let prose = -1;
    for (const line of tokenize(readFileSync(new URL(file, examples), "utf8"))) {
      const { text, indent } = line;
      if (!text || text.startsWith("//")) continue;
      if (prose >= 0 && indent > prose) continue;
      prose = -1;
      if (text.startsWith("block ")) definition = true;
      if (definition) {
        if (text === "end") definition = false;
        continue;
      }
      if (
        /^\S+\s*->|^\S+\s+(?:\+\S+|from)\s/u.test(text) ||
        text.startsWith("+") ||
        /^blocks\s/u.test(text)
      )
        continue;
      const head = /^[^\s:]+/u.exec(text)?.[0];
      if (!head || !words.has(head)) misses.add(`${file}:${line.line} ${head}`);
      if (head === "say" || head === "code") prose = indent;
    }
  }
  expect([...misses]).toEqual([]);
  for (const key of ["min", "max"]) expect(words.has(key)).toBe(false);
  expect(paintNotation("menu: below", NOTATION_WORDS)[0]?.[0]).toEqual({
    text: "menu",
    role: "head",
  });
});
