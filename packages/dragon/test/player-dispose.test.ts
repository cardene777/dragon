// @vitest-environment jsdom
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { KIND_FOLDERS } from "../src/kinds/index";
import type { Player } from "../src/player";
import { mountDiagram, parseNotation } from "./all-kinds";

const EXAMPLES = join(process.cwd(), "packages/dragon/examples");

interface Sample {
  file: string;
  kind: string;
  diagram: Parameters<typeof mountDiagram>[1];
  steps: number;
  hasScenes: boolean;
  tryScenes: boolean;
}

interface Notation {
  file: string;
  text: string;
}

const files = readdirSync(EXAMPLES).sort();
const notations: Notation[] = files
  .filter((name) => name.endsWith(".dragon") && !name.endsWith(".en.dragon"))
  .map((file) => ({ file, text: readFileSync(join(EXAMPLES, file), "utf8") }));
for (const file of files.filter((name) => name.endsWith(".md") && !name.endsWith(".en.md"))) {
  const text = readFileSync(join(EXAMPLES, file), "utf8");
  let block = 0;
  for (const match of text.matchAll(/^```dragon\s*\r?\n([\s\S]*?)^```\s*$/gmu)) {
    block += 1;
    notations.push({ file: `${file}#dragon-${block}`, text: match[1] ?? "" });
  }
}

/** 種類ごとに、その種類で書いた名前順の最初の日本語の見本。種類は登録簿から引き、手で並べない */
const samplesByKind = new Map<string, Sample>();
const samples: Sample[] = [];
for (const { file, text } of notations) {
  const parsed = parseNotation(text);
  if (!parsed.ok) {
    if (file.endsWith(".dragon"))
      throw new Error(
        `${file} の記法を読めない: ${parsed.errors.map((error) => error.message).join(" / ")}`,
      );
    continue;
  }
  const kind = parsed.diagram.kind ?? "architecture";
  const sample = {
    file,
    kind,
    diagram: parsed.diagram,
    steps: parsed.diagram.scenes
      ? Math.max(
          parsed.diagram.steps.length,
          ...parsed.diagram.scenes.list.map(
            (scene) => parsed.diagram.steps.length + scene.steps.length,
          ),
        )
      : parsed.diagram.steps.length,
    hasScenes: parsed.diagram.scenes !== undefined,
    tryScenes: parsed.diagram.try?.shape === "scenes",
  };
  samples.push(sample);
  if (!samplesByKind.has(kind) && file.includes("#dragon-") === false)
    samplesByKind.set(kind, sample);
}

const kindSamples = Object.keys(KIND_FOLDERS)
  .sort()
  .map((kind) => {
    const sample = samplesByKind.get(kind);
    if (!sample) throw new Error(`${kind} の日本語の見本が packages/dragon/examples に無い`);
    return sample;
  });
const sceneSample = samples.find(({ hasScenes }) => hasScenes);
if (!sceneSample) throw new Error("場面を持つ日本語の見本が packages/dragon/examples に無い");
const tryScenesSample = samples.find(({ tryScenes }) => tryScenes);
if (!tryScenesSample)
  throw new Error("[shape: scenes] の日本語の見本が packages/dragon/examples に無い");
const SAMPLES = [
  ...kindSamples,
  ...[sceneSample, tryScenesSample].filter(
    ({ file }) => !kindSamples.some((sample) => sample.file === file),
  ),
];

function prefersReducedMotion(): void {
  window.matchMedia = (query: string) => ({
    matches: query.includes("prefers-reduced-motion") && query.includes("reduce"),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
}

function mount(sample: Sample, onStep: (step: number) => void): Player {
  const host = document.createElement("div");
  document.body.append(host);
  return mountDiagram(host, sample.diagram, { pausedAt: 0, onStep });
}

beforeEach(prefersReducedMotion);

afterEach(() => {
  document.body.innerHTML = "";
});

describe("破棄した再生の部品の段操作 (#4137)", () => {
  it("player-destroy-silences-steps", () => {
    const increased: string[] = [];
    for (const sample of SAMPLES) {
      let calls = 0;
      const player = mount(sample, () => calls++);
      const beforeDestroy = calls;
      player.destroy();
      player.next();
      player.goTo(1);
      if (calls !== beforeDestroy) increased.push(`${sample.kind} (+${calls - beforeDestroy})`);
    }
    expect(
      increased,
      `破棄後の next() と goTo(1) で onStep が増えた種類: ${increased.join(", ")}`,
    ).toEqual([]);
  });

  it("player-steps-before-destroy", () => {
    const silent: string[] = [];
    // `[shape: scenes]` のシミュレーション図は `next` と `goTo` が操作を持たないため、破棄前の段操作の検査から外す。
    for (const sample of SAMPLES.filter(({ steps, tryScenes }) => steps >= 2 && !tryScenes)) {
      let calls = 0;
      const player = mount(sample, () => calls++);
      const afterMount = calls;
      player.next();
      const afterNext = calls;
      player.goTo(1);
      if (afterNext === afterMount) silent.push(`${sample.kind} next()`);
      if (calls === afterNext) silent.push(`${sample.kind} goTo(1)`);
      player.destroy();
    }
    expect(silent, `破棄前の段操作で onStep を呼ばない種類: ${silent.join(", ")}`).toEqual([]);
  });
});
