/**
 * 手書き風の書体 `Yusei Magic` を、よく使う字から順に分けた woff2 と、その `@font-face` を書き出す。
 *
 * 分割前の字は 3.1MB あり、頁が丸ごと読むと最初の図の字が替わるまで待たせる。
 * 字の分け方は `Noto Sans JP` の package の範囲の表 (よく使う字ほど後ろの番号) を使い、番号をまとめて file の数を減らす。
 * 分割前の字は書き出しの切り出し (`src/export/fonts.ts`) が読むので残す。
 *
 * 使い方は `node packages/dragon/scripts/yusei-slices.mjs`。分割前の字を替えた時だけ回す。
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const assets = join(dirname(fileURLToPath(import.meta.url)), "../src/look/assets");
const require = createRequire(join(root, "package.json"));
const subsetFont = require("subset-font");
const noto = dirname(require.resolve("@fontsource-variable/noto-sans-jp/package.json"));
const ranges = JSON.parse(readFileSync(join(noto, "unicode.json"), "utf8"));
const font = readFileSync(join(assets, "YuseiMagic-Regular.ttf"));

const codesOf = (list) =>
  list.split(",").flatMap((part) => {
    const [from, to = from] = part.trim().replace(/^U\+/iu, "").split("-");
    const [first, last] = [from.replaceAll("?", "0"), to.replaceAll("?", "F")].map((x) => Number.parseInt(x, 16));
    return Array.from({ length: last - first + 1 }, (_, i) => first + i);
  });
const rangeOf = (codes) => {
  const spans = [];
  for (const code of [...codes].sort((a, b) => a - b)) {
    const last = spans.at(-1);
    if (last?.[1] === code - 1) last[1] = code;
    else spans.push([code, code]);
  }
  return spans.map(([a, b]) => (a === b ? `U+${a.toString(16)}` : `U+${a.toString(16)}-${b.toString(16)}`)).join(",");
};
const numbered = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => `[${from + i}]`);

/** TrueType の字の表 (`cmap` の形式 4 と 12) から、書体が形を持つ字の番号を読む */
function glyphCodes(ttf) {
  const tables = ttf.readUInt16BE(4);
  const entry = Array.from({ length: tables }, (_, i) => 12 + i * 16).find((at) => ttf.toString("latin1", at, at + 4) === "cmap");
  const cmap = ttf.readUInt32BE(entry + 8);
  const codes = new Set();
  for (let i = 0; i < ttf.readUInt16BE(cmap + 2); i += 1) {
    const at = cmap + ttf.readUInt32BE(cmap + 4 + i * 8 + 4);
    const format = ttf.readUInt16BE(at);
    if (format === 12)
      for (let k = 0; k < ttf.readUInt32BE(at + 12); k += 1) {
        const span = at + 16 + k * 12;
        for (let c = ttf.readUInt32BE(span); c <= ttf.readUInt32BE(span + 4); c += 1) codes.add(c);
      }
    if (format === 4) {
      const size = ttf.readUInt16BE(at + 6);
      for (let k = 0; k < size; k += 2) {
        const end = ttf.readUInt16BE(at + 14 + k);
        const start = ttf.readUInt16BE(at + 16 + size + k);
        for (let c = start; c <= end && c !== 0xffff; c += 1) codes.add(c);
      }
    }
  }
  return codes;
}

/** 1 つの file にまとめる番号。最初の file が英数字と仮名とよく使う漢字を持つ */
const groups = [
  ["latin", ...numbered(100, 119)],
  ...[90, 80, 70, 60].map((from) => numbered(from, from + 9)),
  ...Array.from({ length: 12 }, (_, i) => numbered(55 - i * 5, 59 - i * 5)),
  ["latin-ext", "vietnamese", "cyrillic"],
];

const has = glyphCodes(font);
const out = join(assets, "yusei");
mkdirSync(out, { recursive: true });
const taken = new Set();
const faces = [];
for (const [i, keys] of groups.entries()) {
  // 範囲の表に無い字は最後の file へ入れる
  const listed = i === groups.length - 1 ? [...has] : keys.flatMap((key) => codesOf(ranges[key]));
  const codes = [...new Set(listed)].filter((c) => has.has(c) && !taken.has(c));
  if (codes.length === 0) continue;
  codes.forEach((c) => taken.add(c));
  const file = `yusei-${String(i).padStart(2, "0")}.woff2`;
  const cut = await subsetFont(font, String.fromCodePoint(...codes), { targetFormat: "woff2" });
  writeFileSync(join(out, file), cut);
  faces.push(`@font-face {\n  font-family: "Yusei Magic";\n  font-weight: 400;\n  font-display: swap;\n  src: url("./yusei/${file}") format("woff2");\n  unicode-range: ${rangeOf(codes)};\n}`);
  console.log(file, codes.length, "字", Math.round(cut.length / 1024), "KB");
}
writeFileSync(join(assets, "yusei.css"), `${faces.join("\n")}\n`);
console.log("書体に在って分けた物に無い字", [...has].filter((c) => !taken.has(c)).length);
