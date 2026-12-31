import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { drawOverview, parseNotation } from "./all-kinds";
import { exportDiagram } from "../src/export/index";

function example(name: string) {
  const source = readFileSync(new URL(`../examples/${name}.dragon`, import.meta.url), "utf8");
  const parsed = parseNotation(source, { lang: "ja" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return parsed.diagram;
}

it.each(["canton-checks", "purchase-quantity"])(
  "exports the reader title size for %s",
  async (name) => {
    const input = example(name);
    const dir = mkdtempSync(join(tmpdir(), "dragon-export-heading-"));
    const size = (svg: string) =>
      /<text [^>]*fill="var\(--ink\)" font-family="var\(--sans\)" font-size="([^"]+)"/u.exec(
        svg,
      )?.[1];
    try {
      const { files } = await exportDiagram(input, { outDir: dir, formats: ["svg"], lang: "ja" });
      const expected = size(drawOverview(input, { lang: "ja" }).svg);
      expect(expected).toBeDefined();
      expect(size(readFileSync(files.svg!, "utf8"))).toBe(expected);
    } finally {
      rmSync(dir, { recursive: true });
    }
  },
);
