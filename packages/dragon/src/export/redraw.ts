import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { exportDiagram, type ExportOptions } from "./index";
import { redrawPage, RedrawRefusal } from "./redraw-page";

export type { RedrawProblem } from "./redraw-page";
export { RedrawRefusal } from "./redraw-page";

export type RedrawOptions = Pick<
  ExportOptions,
  "design" | "palette" | "line" | "theme" | "lang"
> & {
  outDir?: string;
};

function sourceFile(file: string): { path: string; bytes: Buffer } {
  try {
    const path = realpathSync(file);
    return { path, bytes: readFileSync(path) };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT")
      throw new RedrawRefusal("missing");
    throw error;
  }
}

function utf8(bytes: Buffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new RedrawRefusal("encoding");
  }
}

async function drawHtml(
  diagram: unknown,
  options: Omit<ExportOptions, "formats" | "name" | "outDir">,
): Promise<Buffer> {
  const outDir = mkdtempSync(join(tmpdir(), "dragon-redraw-"));
  try {
    const { files } = await exportDiagram(diagram, { ...options, outDir, formats: ["html"] });
    if (!files.html) throw new RedrawRefusal("unsupported");
    return readFileSync(files.html);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}

/** Return the written path. A CDN page already using this release needs no write. */
export async function redrawFile(
  file: string,
  options: RedrawOptions = {},
): Promise<string | undefined> {
  if (/\.offline\.html$/iu.test(file)) throw new RedrawRefusal("offline");
  const { path, bytes } = sourceFile(file);
  const { outDir, ...appearance } = options;
  const target = outDir === undefined ? path : resolve(outDir, basename(file));
  if (outDir !== undefined && existsSync(target) && realpathSync(target) === path)
    throw new RedrawRefusal("same-file");
  const page = redrawPage(utf8(bytes));
  if (page.kind === "cdn" && !page.changed) return;
  const content =
    page.kind === "cdn"
      ? page.html
      : await drawHtml(page.diagram, { ...page.settings, ...appearance });
  const dir = dirname(target);
  mkdirSync(dir, { recursive: true });
  const stage = mkdtempSync(join(dir, ".dragon-redraw-"));
  try {
    const next = join(stage, "page.html");
    writeFileSync(next, content);
    if (outDir === undefined) {
      chmodSync(next, statSync(path).mode & 0o777);
      if (realpathSync(file) !== path || !readFileSync(path).equals(bytes))
        throw new RedrawRefusal("changed");
    } else if (existsSync(target) && realpathSync(target) === path) {
      throw new RedrawRefusal("same-file");
    }
    renameSync(next, target);
    return target;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
