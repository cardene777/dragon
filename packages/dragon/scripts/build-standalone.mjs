import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const standalone = join(root, "dist", "standalone");
const mode = process.argv[2];

if (mode === "clean") {
  rmSync(standalone, { recursive: true, force: true });
} else if (mode === "assets") {
  const fonts = join(standalone, "fonts");
  mkdirSync(fonts, { recursive: true });
  const css = [];
  for (const name of ["noto-sans-jp", "jetbrains-mono"]) {
    const source = join(root, "node_modules", "@fontsource-variable", name);
    const packageCss = readFileSync(join(source, "index.css"), "utf8");
    const files = [...packageCss.matchAll(/url\(\.\/files\/([^)]+\.woff2)\)/gu)].map(
      (match) => match[1],
    );
    for (const file of new Set(files)) cpSync(join(source, "files", file), join(fonts, file));
    cpSync(join(source, "LICENSE"), join(fonts, `${name}-LICENSE`));
    css.push(packageCss.replaceAll("url(./files/", "url(fonts/"));
  }
  const assets = join(root, "src", "look", "assets");
  const handwritten = readFileSync(join(assets, "yusei.css"), "utf8");
  for (const [, file] of handwritten.matchAll(/url\("\.\/yusei\/([^"]+\.woff2)"\)/gu)) {
    cpSync(join(assets, "yusei", file), join(fonts, file));
  }
  cpSync(join(assets, "YuseiMagic-OFL.txt"), join(fonts, "YuseiMagic-OFL.txt"));
  css.push(handwritten.replaceAll('"./yusei/', "fonts/").replaceAll('.woff2")', ".woff2)"));
  writeFileSync(join(standalone, "dragon.css"), css.join("\n"));
} else {
  throw new Error("usage: node scripts/build-standalone.mjs <clean|assets>");
}
