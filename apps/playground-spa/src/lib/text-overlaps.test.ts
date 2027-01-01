/**
 * 見本の字が重ならない (#3175)。
 *
 * 見本帳の部品の見本、使い方の頁の例、`packages/dragon/examples` の見本を全て描き、エンジンが返す重なりの一覧 (`overlaps`) が
 * 全ての段で 0 件かを見る。落ちる時は、見本の名前と段と重なる 2 つの字を 1 件 1 行で出す。
 * 重なっていた 3 つの見本 (使い方の状態遷移図の例、部品「運ぶ物」の構成図と状態遷移図) は、直した形を置き場所で確かめる。
 * 部品「運ぶ物」は同じ線を 2 つの段で通り、後の段の番号は前の段の番号と同じ所に置いて数字を入れ替える (#3184)。
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseNotation, type Rendered, renderDiagram } from "@cardenelabs/dragon";
import { describe, expect, it } from "vitest";

import "../../../../packages/dragon/src/kind-use/architecture";
import "../../../../packages/dragon/src/kind-use/state";
import { renderLayout } from "../../../../packages/dragon/src/render/svg";
import { drawOverview } from "../../../../packages/dragon/src/render/draw";
import { casesNamed } from "../../../../packages/dragon/test/export-support";
import { app, partFigure, partFigureNames, root } from "./playground-support";

type Rect = { x: number; y: number; w: number; h: number };
type Point = [number, number];

interface Example {
  name: string;
  rendered: Rendered;
}

const DOCS = join(app, "src/docs/examples");
const PACKAGE = join(root, "packages/dragon/examples");

const langOf = (file: string): "ja" | "en" => (/\.en\.(dragon|json)$/.test(file) ? "en" : "ja");

/** 見本を描く。`palette` を渡さなければ既定の色味で描く */
function draw(dir: string, file: string, palette?: string, design?: "classic"): Rendered {
  const text = readFileSync(join(dir, file), "utf8");
  const options = { lang: langOf(file), ...(palette ? { palette } : {}), design };
  if (file.endsWith(".json")) return renderDiagram(JSON.parse(text), options);
  const parsed = parseNotation(text, { lang: options.lang });
  if (!parsed.ok)
    throw new Error(`${file} を読めない: ${parsed.errors.map((e) => e.message).join(" / ")}`);
  return renderDiagram(parsed.diagram, options);
}

/** 部品の図を描く。部品の図はブロックの置き場の見本帳の分に在り、file の名前で引く (#3345、#3348) */
const drawPart = (file: string, palette?: string, design?: "classic"): Rendered =>
  draw(dirname(partFigure(file)), file, palette, design);

/** 見本の名前。描かずに置き場の file の名前だけを並べる (#3733) */
function exampleNames(): string[] {
  const names = partFigureNames().map((file) => `catalog/parts/${file}`);
  for (const [label, dir] of [["docs/examples", DOCS], ["examples", PACKAGE]] as const)
    for (const file of readdirSync(dir).filter((f) => /\.(dragon|json)$/.test(f)).sort()) names.push(`${label}/${file}`);
  return names;
}

/** 名前 (`exampleNames` の 1 つ) の見本を 1 つ描く。`palette` を渡さなければ既定の色味で描く (#3733) */
function drawExample(name: string, palette?: string): Rendered {
  const file = name.slice(name.lastIndexOf("/") + 1);
  if (name.startsWith("catalog/parts/")) return drawPart(file, palette);
  if (name.startsWith("docs/examples/")) return draw(DOCS, file, palette);
  if (name.startsWith("examples/")) return draw(PACKAGE, file, palette);
  throw new Error(`${name} の置き場が分からない`);
}

type Found = {
  kind?: string;
  step: number;
  texts?: [string, string];
  text?: string;
  line?: { from: string; to: string };
};

/** 見本ごとの重なりを 1 件 1 行にする。線が字を横切る所は、線の両端の名前で書く。 */
function overlapReport(list: Example[]): string[] {
  return list.flatMap(({ name, rendered }) =>
    (rendered.overlaps as Found[]).map((o) =>
      o.kind === "line" && o.line
        ? `${name} 段 ${o.step + 1}: ${o.text ?? ""} × 線 ${o.line.from} → ${o.line.to}`
        : `${name} 段 ${o.step + 1}: ${o.texts?.[0] ?? ""} × ${o.texts?.[1] ?? ""}`,
    ),
  );
}

/** 折れ線が四角の内側を通るか。四角の縁から 1px 内側を内側とみなす。 */
function crosses(rect: Rect, points: Point[]): boolean {
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1] as Point;
    const [bx, by] = points[i] as Point;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
    for (let k = 0; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n;
      const y = ay + ((by - ay) * k) / n;
      if (x > rect.x + 1 && x < rect.x + rect.w - 1 && y > rect.y + 1 && y < rect.y + rect.h - 1)
        return true;
    }
  }
  return false;
}

/** 2 つの四角の隙間。重なる時は負になる。 */
function gap(a: Rect, b: Rect): number {
  const dx = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
  const dy = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
  return Math.max(dx, dy);
}

/** 点から折れ線までの最も近い距離。 */
function distanceToLine(p: Point, points: Point[]): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1] as Point;
    const [bx, by] = points[i] as Point;
    const len2 = (bx - ax) ** 2 + (by - ay) ** 2;
    const t =
      len2 === 0
        ? 0
        : Math.max(0, Math.min(1, ((p[0] - ax) * (bx - ax) + (p[1] - ay) * (by - ay)) / len2));
    best = Math.min(best, Math.hypot(p[0] - (ax + t * (bx - ax)), p[1] - (ay + t * (by - ay))));
  }
  return best;
}

describe("見本の字が重ならない (#3175)", () => {
  it("state-side-label-clear-of-step-labels", () => {
    for (const file of ["state.dragon", "state.en.dragon"]) {
      const { layout } = draw(DOCS, file);
      const cancel = layout.paths
        .flatMap((p) => (p.label ? [p.label] : []))
        .find((l) => l.text === "取り消す" || l.text === "Cancel");
      expect(cancel, `${file} に通らない道の名前が無い`).toBeDefined();
      if (!cancel) continue;
      for (const label of layout.labels)
        expect(
          gap(cancel, label),
          `${file} の「${cancel.text}」が「${label.text}」に重なる`,
        ).toBeGreaterThan(0);
    }
  });

  it("state-step-label-clear-of-side-path", () => {
    for (const file of ["state.dragon", "state.en.dragon"]) {
      const { layout } = draw(DOCS, file);
      const start = layout.labels.find((l) => l.text === "注文を確定" || l.text === "Place order");
      const side = layout.paths.find(
        (p) => p.label?.text === "取り消す" || p.label?.text === "Cancel",
      );
      expect(start && side, `${file} に始まりの線の名前か通らない道が無い`).toBeTruthy();
      if (!start || !side) continue;
      expect(
        crosses(start, side.points),
        `${file} の「${start.text}」を通らない道の点線が横切る`,
      ).toBe(false);
    }
  });

  it("repeated-line-badges-share-one-spot", () => {
    for (const file of [
      "carry.architecture.dragon",
      "carry.architecture.en.dragon",
      "carry.state.dragon",
      "carry.state.en.dragon",
    ]) {
      const { layout } = drawPart(file, undefined, "classic");
      const lineOf = (step: number) => layout.edges.find((e) => e.step === step);
      let compared = 0;
      for (const a of layout.badges) {
        for (const b of layout.badges) {
          if (b.step <= a.step) continue;
          const ea = lineOf(a.step);
          const eb = lineOf(b.step);
          if (!ea || !eb || ea.from !== eb.from || ea.to !== eb.to) continue;
          compared++;
          expect(
            Math.hypot(b.x - a.x, b.y - a.y),
            `${file} の段の番号 ${b.step + 1} が、同じ線を通る段の番号 ${a.step + 1} と別の所に在る`,
          ).toBeLessThanOrEqual(0.5);
          expect(
            distanceToLine([b.x, b.y], eb.points),
            `${file} の段の番号 ${b.step + 1} が線の上に無い`,
          ).toBeLessThanOrEqual(0.5);
        }
      }
      expect(compared, `${file} に同じ線を 2 つの段で通る組が無い`).toBeGreaterThan(0);
    }
  });

  it("handwritten numbers follow the routes actually drawn in the overview", () => {
    for (const file of ["carry.architecture.dragon", "carry.architecture.en.dragon"]) {
      const options = { lang: langOf(file) };
      const parsed = parseNotation(readFileSync(partFigure(file), "utf8"), options);
      if (!parsed.ok) throw new Error(`${file} を読めない`);
      const { layout } = drawOverview(parsed.diagram, options);
      expect(layout.imageNumbers).toHaveLength(4);
      for (const number of layout.imageNumbers ?? []) {
        const edge = number.edge;
        expect(edge?.caption).toBe(true);
        if (!edge) throw new Error(`${file} 段 ${number.value} の線が無い`);
        const line = layout.edges.find(
          ({ step, event }) => step === edge.step && event === edge.event,
        );
        const label = layout.labels.find(
          ({ step, event }) => step === edge.step && event === edge.event,
        );
        if (!line || !label) throw new Error(`${file} 段 ${number.value} の線か名前が無い`);
        expect(distanceToLine(number.at, line.points)).toBeLessThanOrEqual(label.h);
        expect(number.at[0]).toBeLessThan(label.x);
        expect(number.at[1]).toBeCloseTo(label.y + label.h / 2);
      }
    }
    for (const file of ["carry.state.dragon", "carry.state.en.dragon"]) {
      const options = { lang: langOf(file) };
      const parsed = parseNotation(readFileSync(partFigure(file), "utf8"), options);
      if (!parsed.ok) throw new Error(`${file} を読めない`);
      const { layout } = drawOverview(parsed.diagram, options);
      const first = layout.edges.find(({ step }) => step === 0);
      const repeated = layout.edges.find(({ step }) => step === 2);
      expect(repeated?.points).toEqual(first?.points);
      const captions = layout.labels.filter(({ step }) => step === 0 || step === 2);
      expect(captions).toHaveLength(2);
      expect(captions.map(({ y, numbered }) => [y, numbered])).toEqual([
        [captions[0]?.y, true],
        [captions[0]?.y, true],
      ]);
    }
  });

  it("state-past-labels-on-one-line-clear", () => {
    for (const file of ["carry.state.dragon", "carry.state.en.dragon"]) {
      const { layout } = drawPart(file);
      layout.labels.forEach((a, i) => {
        for (const b of layout.labels.slice(i + 1))
          expect(gap(a, b), `${file} の「${a.text}」と「${b.text}」が重なる`).toBeGreaterThan(0);
      });
    }
  });

  // 件の名前は `%s` で付ける。`$name` は 40 字を超える名前を切り詰める
  describe.for(exampleNames())("%s", (name) => {
    it("overlaps-none-in-every-example", () => {
      expect(overlapReport([{ name, rendered: drawExample(name) }])).toEqual([]);
    });

    // arcade は角を落とすだけで置き場所を変えないため、同じ見本を arcade で描いても字が重ならない (#3344)
    it("overlaps-none-with-arcade-palette", () => {
      const rendered = drawExample(name, "arcade");
      expect(rendered.palette, `${name} を arcade で描けていない`).toBe("arcade");
      expect(overlapReport([{ name, rendered }])).toEqual([]);
    });
  });

  // 全ての見本を 1 件で描くと、混んだ機械で 1 件の上限 (10 秒) を超えた (#3733)。見本ごとの件に分ける
  it("overlaps-cases-follow-examples", ({ task }) => {
    const names = exampleNames();
    expect(names.length, "見本を 1 件も読めていない").toBeGreaterThan(100);
    expect(casesNamed(task.file, "overlaps-none-in-every-example"), "見本ごとの件").toEqual(names);
    expect(casesNamed(task.file, "overlaps-none-with-arcade-palette"), "arcade で描く見本ごとの件").toEqual(names);
  });

  it("overlaps-check-names-example-step-and-texts", () => {
    // 使い方の状態遷移図の例で、通らない道の名前を始まりの線の名前に重ねた見本を混ぜる
    const rendered = draw(DOCS, "state.dragon");
    const layout = structuredClone(rendered.layout);
    const start = layout.labels.find((l) => l.text === "注文を確定");
    const cancel = layout.paths
      .flatMap((p) => (p.label ? [p.label] : []))
      .find((l) => l.text === "取り消す");
    expect(start && cancel, "重ねる 2 つの名前が見つからない").toBeTruthy();
    if (!start || !cancel) return;
    Object.assign(cancel, { x: start.x, y: start.y });
    const crossed = renderLayout(rendered.diagram, layout, rendered.timeline);
    const report = overlapReport([{ name: "docs/examples/state.dragon", rendered: crossed }]);
    expect(
      report.some(
        (line) =>
          line.includes("docs/examples/state.dragon 段 1:") &&
          line.includes("取り消す") &&
          line.includes("注文を確定"),
      ),
      report.join("\n"),
    ).toBe(true);
  });
});
