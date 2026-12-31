import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { Blob, Face } from "harfbuzzjs";
import { expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { convert } = require("fontverter") as {
  convert(this: void, font: Buffer, format: "sfnt"): Promise<Buffer>;
};
const assets = new URL("../src/look/assets/", import.meta.url);

function codepoints(range: string): number[] {
  return range.split(",").flatMap((piece) => {
    const [from, to = from] = piece.trim().replace(/^U\+/iu, "").split("-");
    const a = parseInt(from!, 16);
    const b = parseInt(to!, 16);
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  });
}

it("ships disjoint unicode ranges and covers every mapped glyph in the original font", async () => {
  const css = readFileSync(new URL("yusei.css", assets), "utf8");
  const faces = [
    ...css.matchAll(/url\("\.\/yusei\/([^"]+)"\)[^;]+;\s*unicode-range:\s*([^;]+);/gu),
  ];
  expect(faces).toHaveLength(18);
  expect(readdirSync(new URL("yusei/", assets)).sort()).toEqual(
    faces.map((face) => face[1]).sort(),
  );
  const original = readFileSync(new URL("YuseiMagic-Regular.ttf", assets));
  const mapped = new Set(new Face(new Blob(original)).collectUnicodes());
  const seen = new Set<number>();
  const glyphs = new Set<number>();
  for (const [, name, range] of faces) {
    const font = readFileSync(new URL(`yusei/${name}`, assets));
    const actual = new Set(new Face(new Blob(await convert(font, "sfnt"))).collectUnicodes());
    const declared = new Set(codepoints(range!));
    // Font subsetting also keeps mirrored glyphs. CSS assigns each glyph to one
    // slice, even when the physical font also contains it in a second slice.
    expect(
      [...declared].filter((code) => !actual.has(code)),
      name,
    ).toEqual([]);
    for (const code of actual) glyphs.add(code);
    expect(
      [...declared].filter((code) => seen.has(code)),
      name,
    ).toEqual([]);
    for (const code of declared) seen.add(code);
  }
  expect(seen).toEqual(mapped);
  expect(glyphs).toEqual(seen);
});
