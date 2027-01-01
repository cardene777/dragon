import { describe, expect, it } from "vitest";

import type { Span } from "../editor/highlight";
import { paintHtml } from "../editor/highlight-html";
import { paintJavaScript, paintTerminal } from "../editor/highlight-script";

function tokens(paint: (text: string) => Span[][], text: string): Span[] {
  const lines = paint(text);
  expect(lines.map((line) => line.map((span) => span.text).join("")).join("\n")).toBe(text);
  return lines.flat().filter((span) => span.role);
}

describe("サイトに載せるコードの色付け", () => {
  it("preserves JavaScript and marks keywords, strings, multiline tokens, calls and literals", () => {
    const source = [
      'import { mount } from "example";\r',
      "const message = `a ${name}",
      "b`;",
      "/* 注釈",
      "   の続き */",
      "mount(message, 1.5e3, false, null); // end",
      "",
    ].join("\n");
    expect(tokens(paintJavaScript, source)).toEqual(
      expect.arrayContaining([
        { text: "import", role: "kind" },
        { text: "const", role: "kind" },
        { text: '"example"', role: "value" },
        { text: "`a ${name}", role: "value" },
        { text: "b`", role: "value" },
        { text: "/* 注釈", role: "comment" },
        { text: "   の続き */", role: "comment" },
        { text: "mount", role: "head" },
        { text: "1.5e3", role: "json-number" },
        { text: "false", role: "json-literal" },
        { text: "null", role: "json-literal" },
        { text: "(", role: "punct" },
        { text: "// end", role: "comment" },
      ]),
    );
  });

  it("preserves terminal input and marks each command and option", () => {
    const source =
      "  dragon export login.dragon --out=out\n\n\tpnpm --filter dragon --watch\npnpm add -D core\n--line <name>";
    expect(tokens(paintTerminal, source)).toEqual([
      { text: "dragon", role: "head" },
      { text: "--out", role: "key" },
      { text: "pnpm", role: "head" },
      { text: "--filter", role: "key" },
      { text: "--watch", role: "key" },
      { text: "pnpm", role: "head" },
      { text: "-D", role: "key" },
      { text: "--line", role: "key" },
    ]);
  });

  it("preserves HTML and paints notation and JavaScript inside their elements", () => {
    const source = [
      "<pre",
      '  class="sample dragon">architecture 見本',
      "  box a as 箱 [icon: user]</pre>",
      "<dragon-diagram>sequence Example</dragon-diagram>",
      '<pre class="other">architecture plain text</pre>',
      '<script type="module">const ok = 1 < 2; mount(ok);</script>',
      "<!-- <script>const hidden = true;</script> -->",
      "",
    ].join("\n");
    const spans = tokens(paintHtml, source);
    expect(spans.filter(({ role }) => role === "kind").map(({ text }) => text)).toEqual([
      "architecture",
      "sequence",
      "const",
    ]);
    expect(spans).toEqual(
      expect.arrayContaining([
        { text: "box", role: "head" },
        { text: "icon", role: "key" },
        { text: "user", role: "value" },
        { text: "mount", role: "head" },
        { text: "2", role: "json-number" },
        { text: "class", role: "html-attr" },
        { text: '"module"', role: "html-value" },
      ]),
    );
  });
});
