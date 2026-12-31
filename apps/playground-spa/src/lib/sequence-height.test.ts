/**
 * 見本の時系列図が縦に詰まり、線の名前の札が線に食い込まない (#3177)。
 *
 * 部品「絵」の時系列図の見本 (英語) は、詰める前は高さ 302 だった。
 * 見本帳の部品の見本、使い方の頁の例、`packages/dragon/examples` の時系列図を全て描き、札が自分の線にも他の線にも食い込まないかを見る。
 * 札は線を隠すので、エンジンが返す重なりの一覧 (`overlaps`) には出ない。ここで置き場所から確かめる。
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { parseNotation, type Rendered, renderDiagram } from "@cardenelabs/dragon";
import { describe, expect, it } from "vitest";
import { DESIGNS } from "../../../../packages/dragon/src/look/design";
import { LOOK } from "../../../../packages/dragon/src/look/values";

import { casesNamed } from "../../../../packages/dragon/test/export-support";
import { app, partFigure, partFigureDirs, root } from "./playground-support";

type Rect = { x: number; y: number; w: number; h: number };
type Point = [number, number];

/** 見本の置き場。部品の図はブロックの置き場へ移した分も見る (#3345) */
const DIRS = [...partFigureDirs(), join(app, "src/docs/examples"), join(root, "packages/dragon/examples")];

function draw(dir: string, file: string, design?: keyof typeof DESIGNS): Rendered {
  const text = readFileSync(join(dir, file), "utf8");
  const lang = /\.en\.(dragon|json)$/.test(file) ? "en" : "ja";
  if (file.endsWith(".json"))
    return renderDiagram(JSON.parse(text), { lang, ...(design ? { design } : {}) });
  const parsed = parseNotation(text, { lang });
  if (!parsed.ok)
    throw new Error(`${file} を読めない: ${parsed.errors.map((e) => e.message).join(" / ")}`);
  return renderDiagram(parsed.diagram, { lang, ...(design ? { design } : {}) });
}

/** 見本の種類。描かずに、原本の JSON か記法を読んだ結果だけで決める (#3733) */
function kindOf(dir: string, file: string): string | undefined {
  const text = readFileSync(join(dir, file), "utf8");
  if (file.endsWith(".json")) return (JSON.parse(text) as { kind?: string }).kind;
  const parsed = parseNotation(text, { lang: /\.en\.dragon$/.test(file) ? "en" : "ja" });
  return parsed.ok ? parsed.diagram.kind : undefined;
}

/** 時系列図の見本。名前は repo の根からの path */
function sequenceExamples(): { dir: string; file: string; name: string }[] {
  const out: { dir: string; file: string; name: string }[] = [];
  for (const dir of DIRS)
    for (const file of readdirSync(dir).filter((f) => /\.(dragon|json)$/.test(f)).sort())
      if (kindOf(dir, file) === "sequence") out.push({ dir, file, name: relative(root, join(dir, file)) });
  return out;
}

/** 折れ線が四角の内側を通るか */
function crosses(rect: Rect, points: Point[]): boolean {
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1] as Point;
    const [bx, by] = points[i] as Point;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
    for (let k = 0; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n;
      const y = ay + ((by - ay) * k) / n;
      if (x > rect.x && x < rect.x + rect.w && y > rect.y && y < rect.y + rect.h) return true;
    }
  }
  return false;
}

describe("見本の時系列図を縦に詰める (#3177)", () => {
  it("icon-sequence-example-shorter", () => {
    const { layout } = draw(
      dirname(partFigure("icon.sequence.en.dragon")),
      "icon.sequence.en.dragon",
      "classic",
    );
    expect(layout.height, "部品「絵」の時系列図の見本 (英語) の高さ").toBeLessThanOrEqual(250);
  });

  it("icon-sequence-default-uses-only-the-caption-rows-and-paper-insets", () => {
    const file = "icon.sequence.en.dragon";
    const { layout } = draw(dirname(partFigure(file)), file);
    const { sequence } = LOOK;
    const { composition, type } = DESIGNS.handwritten;
    const unit = type.unit;
    const labelRoom = sequence.labelOffset + LOOK.label.h / 2;
    const pitch = Math.max(
      sequence.minPitch,
      composition.sequence.messages / unit,
      LOOK.gap + sequence.rowGap + labelRoom,
    );
    const rows = layout.edges.map((edge) => edge.points[0]![1]);
    expect(rows).toHaveLength(3);
    const first =
      Math.max(...layout.boxes.map((box) => box.y + box.h)) + sequence.firstRow + labelRoom;
    expect(rows[0]).toBeCloseTo(first);
    for (let row = 1; row < rows.length; row++)
      expect(rows[row]! - rows[row - 1]!).toBeCloseTo(pitch);
    expect(layout.height).toBeCloseTo(
      rows.at(-1)! + LOOK.gap + sequence.tail + composition.sequence.margin / unit,
    );
  });

  // 全ての見本を描いてから時系列図でない物を捨てると、混んだ機械で 1 件の上限 (10 秒) を超えた (#3733)。
  // 描く前に種類を読み、時系列図の見本だけを 1 件 1 見本で描く
  it("sequence-cases-follow-sequence-examples", ({ task }) => {
    const names = sequenceExamples().map(({ name }) => name);
    expect(names.length, "時系列図の見本が少なすぎる").toBeGreaterThanOrEqual(40);
    expect(casesNamed(task.file, "sequence-labels-clear-of-lines-in-every-example"), "時系列図の見本ごとの件").toEqual(names);
  });

  // 件の名前は `%s` で付ける。`$name` は 40 字を超える名前を切り詰める
  describe.for(sequenceExamples().map(({ name, dir, file }) => [name, dir, file] as const))("%s", ([, dir, file]) => {
    it("sequence-labels-clear-of-lines-in-every-example", () => {
      const { layout } = draw(dir, file);
      expect(layout.kind, `${file} を時系列図として描けない`).toBe("sequence");
      if (layout.kind !== "sequence") return;
      const found: string[] = [];
      for (const label of layout.labels) {
        for (const line of layout.edges) if (crosses(label, line.points)) found.push(`${file} 段 ${label.step + 1}: 札「${label.text}」が線 ${line.from} → ${line.to} (段 ${line.step + 1}) に食い込む`);
      }
      expect(found, `札が線に食い込む所 ${found.length} 件\n${found.join("\n")}`).toEqual([]);
    });
  });
});
