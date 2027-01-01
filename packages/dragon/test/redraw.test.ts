import type {} from "./all-kinds";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { parseNotation } from "@cardenelabs/dragon";
import { expect, it } from "vitest";
import { EXAMPLES, runCli, scratch, withoutPlaywright } from "../../../test-support/prepare-tools";
import { EDGE_PLAYER_ROOM_CSS } from "../src/look/player-room";
import { esc } from "../src/render/parts";
import { atLoad } from "./at-load";
import { smallSequence } from "./diagram-data";

function example(file: string) {
  const parsed = parseNotation(readFileSync(join(EXAMPLES, file), "utf8"), { lang: "ja" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return parsed.diagram;
}

function oldHtml(diagram: { title: string }, lang = "ja", theme = "dark"): string {
  const source = JSON.stringify(diagram).replaceAll("<", "\\u003c");
  const look = JSON.stringify({ palette: "paper", theme, lang, line: "ruler" });
  return [
    "<!doctype html>",
    `<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">`,
    `<title>${esc(diagram.title)}</title>`,
    `<style>:root{--bg:#fff}html,body{margin:0}body{background:var(--bg)}${EDGE_PLAYER_ROOM_CSS}</style>`,
    '</head><body><div id="dragon"></div>',
    `<script type="application/json" id="dragon-diagram">${source}</script>`,
    '<script>"use strict";var DragonPlayer=(()=>{return {mountDiagram(){}}})();</script>',
    `<script>DragonPlayer.mountDiagram(document.getElementById("dragon"),JSON.parse(document.getElementById("dragon-diagram").textContent),${look});</script>`,
    "</body></html>",
  ].join("\n");
}

const cdnSrc = (version: string) =>
  `https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@${version}/dist/cdn/dragon.js`;

const CHECKED = await atLoad("書き出されたHTMLを命令で描き直す", async () => {
  const dir = realpathSync(scratch("dragon-redraw-test-"));
  const temp = join(dir, "temporary");
  const copies = join(dir, "copies");
  mkdirSync(temp);
  const run = (args: string[]) => runCli(args, { ...withoutPlaywright(), env: { TMPDIR: temp } });
  const put = (name: string, text: string) => {
    const file = join(dir, name);
    writeFileSync(file, text);
    return file;
  };
  const read = (file: string) => readFileSync(file, "utf8");
  try {
    const version = (await run(["--version"])).stdout.trim().split(".").slice(0, 2).join(".");
    const standalone = ["order.dragon", "swap.dragon", "reply-ways.dragon"].map((name) => {
      const diagram = example(name);
      const html = oldHtml(diagram);
      return { file: put(name.replace(".dragon", ".html"), html), kind: diagram.kind, html };
    });
    const legacy = smallSequence() as { title: string };
    const legacyFile = put("legacy.html", oldHtml(legacy, "en", "light"));
    const regenerated = await run(["redraw", ...standalone.map(({ file }) => file), legacyFile]);
    const outputs = standalone.map(({ file, kind, html }) => ({
      file,
      kind,
      before: html,
      after: read(file),
    }));
    const legacyOutput = read(legacyFile);
    const copyRun = await run([
      "redraw",
      legacyFile,
      "--out",
      copies,
      "--design",
      "classic",
      "--palette",
      "night",
      "--line",
      "ruler",
      "--theme",
      "dark",
      "--lang",
      "ja",
    ]);
    const copyPath = join(copies, "legacy.html");
    const copy = existsSync(copyPath) ? read(copyPath) : "";
    const originalAfterCopy = read(legacyFile);

    const first = cdnSrc("0.93");
    const second = cdnSrc("0.95.1");
    const expectedVersion = cdnSrc(version);
    const comment = `<!-- <script src="${first}"></script> -->`;
    const sampleScript = `<script>const example = '<script src="${second}">';</script>`;
    const cdnPage = (one: string, two: string) =>
      `\uFEFF<!doctype html>\r\n<p>筆者の文</p>\r\n${comment}\r\n${sampleScript}\r\n<SCRIPT type="module" src="${one}?v=foo&amp;r=bar"></SCRIPT>\r\n<script src='${two}' defer></script>\r\n`;
    const cdnFile = put("cdn.html", cdnPage(first, second));
    const refusals = [
      { file: put("plain.html", "<h1>手書きのページ</h1>"), reason: "No exported diagram" },
      {
        file: put(
          "edited.html",
          standalone[0]!.html.replace("</body>", "<aside>残す一文</aside></body>"),
        ),
        reason: "remove edited content",
      },
      {
        file: put("protected.html", `<script src="${first}" integrity="sha384-kept"></script>`),
        reason: "integrity attribute",
      },
      {
        file: put("diagram.offline.html", standalone[1]!.html),
        reason: "Run dragon embed again on the original HTML",
      },
      { file: join(dir, "missing.html"), reason: "No such HTML file" },
    ].map((row) => ({ ...row, original: existsSync(row.file) ? read(row.file) : undefined }));
    const partial = await run(["redraw", ...refusals.map(({ file }) => file), cdnFile]);
    const cdnOutput = read(cdnFile);
    const noChange = await run(["redraw", cdnFile]);
    const refusedCopyDir = join(dir, "refused-copy");
    const refusedCopy = await run(["redraw", refusals[1]!.file, "--out", refusedCopyDir]);
    const untouched = refusals.map((row) => ({
      ...row,
      after: existsSync(row.file) ? read(row.file) : undefined,
    }));

    const invalid = { title: "描けない", version: 2, kind: "state", steps: [{}] };
    const broken = oldHtml(invalid, "en");
    const brokenFile = put("bad-diagram.html", broken);
    const brokenRun = await run(["redraw", brokenFile]);
    const badOption = await run(["redraw", legacyFile, "--design", "unknown"]);
    const same = await run(["redraw", legacyFile, "--out", dir]);
    const helpEn = await run(["--help"]);
    const helpJa = await run(["--help", "--lang", "ja"]);
    return {
      regenerated,
      outputs,
      legacyFile,
      legacyOutput,
      copyRun,
      copy,
      copyPath,
      originalAfterCopy,
      partial,
      cdnFile,
      cdnOutput,
      cdnExpected: cdnPage(expectedVersion, expectedVersion),
      noChange,
      untouched,
      refusedCopy,
      refusedCopyLeft: existsSync(refusedCopyDir),
      broken,
      brokenAfter: read(brokenFile),
      brokenRun,
      temporaryLeft: readdirSync(temp),
      adjacentLeft: readdirSync(dir).filter((name) => name.startsWith(".dragon-redraw-")),
      badOption,
      same,
      helpEn,
      helpJa,
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

const settings = (html: string) =>
  html.slice(html.lastIndexOf("<script>DragonPlayer.mountDiagram("));

it("redraws legacy exports with the current font for state, pipe, and scenes", () => {
  const { regenerated, outputs, legacyFile } = CHECKED.get();
  expect(regenerated.code, regenerated.stderr).toBe(0);
  expect(regenerated.stderr).toBe("");
  expect(regenerated.stdout.trim().split("\n")).toEqual([
    ...outputs.map(({ file }) => file),
    legacyFile,
  ]);
  expect(outputs.map(({ kind }) => kind)).toEqual(["state", "pipe", "try"]);
  for (const { before, after } of outputs) {
    expect(after).not.toBe(before);
    expect(after).toContain('<html lang="ja">');
    expect(after).toContain('font-family:"Yusei Magic"');
    expect(settings(after)).toContain('"theme":"dark"');
    expect(settings(after)).toContain('"design":"handwritten"');
    expect(settings(after)).toContain('"line":"pen"');
  }
});

it("keeps the language and theme of versioned JSON when they have no overrides", () => {
  const { legacyOutput } = CHECKED.get();
  expect(legacyOutput).toContain('<html lang="en">');
  expect(settings(legacyOutput)).toContain('"theme":"light"');
  const json =
    /<script type="application\/json" id="dragon-diagram">([^<]+)<\/script>/u.exec(
      legacyOutput,
    )?.[1] ?? "";
  expect(JSON.parse(json)).toMatchObject({ kind: "sequence", title: "最小の時系列図" });
});

it("writes a copy with export appearance overrides and preserves the original bytes", () => {
  const { copyRun, copyPath, copy, originalAfterCopy, legacyOutput, same } = CHECKED.get();
  expect(copyRun.code, copyRun.stderr).toBe(0);
  expect(copyRun.stdout.trim()).toBe(copyPath);
  expect(originalAfterCopy).toBe(legacyOutput);
  expect(copy).toContain('<html lang="ja">');
  for (const pair of [
    '"design":"classic"',
    '"palette":"night"',
    '"line":"ruler"',
    '"theme":"dark"',
  ])
    expect(settings(copy)).toContain(pair);
  expect(same.code).toBe(1);
  expect(same.stderr).toContain("--out points to the original file");
});

it("updates both CDN versions with no other byte changes and no write for a current page", () => {
  const { partial, cdnFile, cdnOutput, cdnExpected, noChange } = CHECKED.get();
  expect(partial.stdout.trim()).toBe(cdnFile);
  expect(cdnOutput).toBe(cdnExpected);
  expect(noChange.code).toBe(0);
  expect(noChange.stdout).toBe(`${cdnFile}: Nothing to change\n`);
});

it("reports untouched refusals one per line and continues with the other files", () => {
  const { partial, untouched, refusedCopy, refusedCopyLeft } = CHECKED.get();
  expect(partial.code).toBe(1);
  const lines = partial.stderr.trim().split("\n");
  expect(lines).toHaveLength(untouched.length);
  untouched.forEach(({ file, reason, original, after }, index) => {
    expect(lines[index]).toContain(`${file}: `);
    expect(lines[index]).toContain(reason);
    expect(after).toBe(original);
  });
  expect(refusedCopy.code).toBe(1);
  expect(refusedCopy.stderr).toContain("remove edited content");
  expect(refusedCopyLeft).toBe(false);
});

it("keeps the original and removes staging files when rendering fails", () => {
  const { brokenRun, broken, brokenAfter, temporaryLeft, adjacentLeft } = CHECKED.get();
  expect(brokenRun.code).toBe(1);
  expect(brokenRun.stderr).toContain("Cannot draw the diagram");
  expect(brokenAfter).toBe(broken);
  expect(temporaryLeft).toEqual([]);
  expect(adjacentLeft).toEqual([]);
});

it("uses the export value checks and lists the command in both help languages", () => {
  const { badOption, helpEn, helpJa } = CHECKED.get();
  expect(badOption.code).toBe(2);
  expect(badOption.stderr).toContain("Invalid value: --design unknown");
  expect(helpEn.stderr).toContain("Usage: dragon redraw");
  expect(helpJa.stderr).toContain("使い方: dragon redraw");
});
