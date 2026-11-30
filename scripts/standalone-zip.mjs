import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [version, outDir] = process.argv.slice(2);
if (!version || !outDir) {
  throw new Error("usage: node scripts/standalone-zip.mjs <version> <out dir>");
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "packages", "dragon", "dist", "standalone");
if (!existsSync(source)) {
  throw new Error("packages/dragon/dist/standalone is missing; run pnpm build:packages first");
}

const outputDir = resolve(outDir);
const output = join(outputDir, `dragon-standalone-${version}.zip`);
const temporary = mkdtempSync(join(tmpdir(), "dragon-standalone-zip-"));
try {
  mkdirSync(outputDir, { recursive: true });
  cpSync(source, join(temporary, "standalone"), { recursive: true });
  rmSync(output, { force: true });
  execFileSync("zip", ["-q", "-r", output, "standalone"], { cwd: temporary });
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
