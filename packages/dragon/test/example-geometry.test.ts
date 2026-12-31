import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import "./built-globals";
import { drawOverview, parseNotation } from "./all-kinds";
import type { PartLayout, PicturePart } from "../src/blocks/box/picture";
import { numberLook } from "../src/blocks/step/image-number";
import type { Point } from "../src/layout/scene";
import { currentDesign } from "../src/look/design";
import { READER_LOOK } from "../src/look/typography";

const directories = [
  ["examples", new URL("../examples/", import.meta.url)],
  ["docs", new URL("../../../apps/playground-spa/src/docs/examples/", import.meta.url)],
] as const;
const files = directories.flatMap(([section, folder]) =>
  readdirSync(folder)
    .filter((name) => name.endsWith(".dragon"))
    .sort()
    .map((name) => [`${section}/${name}`, new URL(name, folder)] as const),
);

function meetsCircle(points: readonly Point[], [x, y]: Point, radius: number) {
  return points.slice(1).some(([bx, by], i) => {
    const [ax, ay] = points[i]!;
    const dx = bx - ax;
    const dy = by - ay;
    const length = dx * dx + dy * dy;
    const at =
      length === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / length));
    return Math.hypot(x - ax - at * dx, y - ay - at * dy) < radius - 0.01;
  });
}

const results = new Map<string, { names: string[]; badges: string[] }>();
function inspect(file: string, url: URL) {
  const saved = results.get(file);
  if (saved) return saved;
  const lang = file.endsWith(".en.dragon") ? "en" : "ja";
  const parsed = parseNotation(readFileSync(url, "utf8"), { lang });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const names: string[] = [];
  const badges: string[] = [];
  drawOverview(parsed.diagram, {
    lang,
    findBreaks({ layout, boxes, inks }) {
      if (!layout) return [];
      const scale = currentDesign().type?.unit ?? 1;
      for (const box of boxes) {
        if (box.icon || box.sub) continue;
        const words = inks.filter((word) => word.box === box.id && !word.boxed && !word.part);
        if (!words.length) continue;
        const x =
          (Math.min(...words.map(({ rect }) => rect.x)) +
            Math.max(...words.map(({ rect }) => rect.x + rect.w))) /
          2;
        const y =
          (Math.min(...words.map(({ rect }) => rect.y)) +
            Math.max(...words.map(({ rect }) => rect.y + rect.h))) /
          2;
        if (Math.abs(x - box.cx) * scale > 3 || Math.abs(y - box.cy) * scale > 4)
          names.push(
            `${box.name} (${((x - box.cx) * scale).toFixed(1)}, ${((y - box.cy) * scale).toFixed(1)})`,
          );
      }
      for (const { value, at, edge } of layout.imageNumbers ?? []) {
        const radius = numberLook().radius;
        for (const wire of layout.edges) {
          if (wire.step === edge?.step && wire.event === edge?.event) continue;
          if (meetsCircle(wire.points, at, radius))
            badges.push(`${value}: ${wire.from} → ${wire.to}`);
        }
      }
      const parts =
        (layout as Partial<PartLayout> & { presentation?: { picture: PicturePart[] } }).presentation
          ?.picture ??
        (layout as Partial<PartLayout>).picture ??
        [];
      const visible = parts.filter((p) => !p.replayOnly);
      for (const part of visible) {
        if (!part.badge) continue;
        for (const other of visible) {
          if (
            !other.wire ||
            part === other ||
            (part.edgeTarget && part.edgeTarget === other.wire.detail)
          )
            continue;
          if (
            meetsCircle(
              other.wire.points,
              [part.badge.x, part.badge.y],
              READER_LOOK.parts.number.diameter / (2 * scale),
            )
          )
            badges.push(`${part.badge.number}: ${other.wire.detail ?? other.id}`);
        }
      }
      return [];
    },
  });
  const result = { names, badges };
  results.set(file, result);
  return result;
}

it.each(files)("centres single-name boxes in %s", (file, url) => {
  expect(inspect(file, url).names).toEqual([]);
});

it.each(files)("keeps other wires away from edge numbers in %s", (file, url) => {
  expect(inspect(file, url).badges).toEqual([]);
});
