import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import "./built-globals";
import { parseNotation } from "./all-kinds";
import { captionObstructions } from "../src/layout/caption-room";
import { drawOverview } from "../src/render/draw";

const fixtures = new URL("fixtures/blind/", import.meta.url);
const examples = readdirSync(fixtures)
  .filter((name) => name.endsWith(".dragon"))
  .sort();

describe("図の手引きだけで書いた見本", () => {
  it.each(examples)("%s を読めて、字が重ならない", (name) => {
    const source = readFileSync(new URL(name, fixtures), "utf8");
    const parsed = parseNotation(source, { lang: "ja" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));

    const overview = drawOverview(parsed.diagram, { lang: "ja" });
    expect(overview.svg).toContain("<svg");
    expect(captionObstructions(overview.layout)).toEqual([]);
    expect(overview.overlaps.filter((overlap) => overlap.kind === "texts")).toEqual([]);
  });
});
