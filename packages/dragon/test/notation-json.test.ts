import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { parseNotation, printJson, printNotation, readDiagram } from "./all-kinds";
import { checkText } from "../src/check";
import vocabulary from "../src/notation-json-vocabulary";
import { drawOverview } from "../src/render/draw";
import shortForms from "./fixtures/short-json-forms.json";
import "./built-globals";

function drawnParts(source: Parameters<typeof drawOverview>[0]) {
  const { svg, layout } = drawOverview(source, { lang: "en" });
  const scope = /class="dg dg-([^ "]+)/u.exec(svg)?.[1];
  const drawing = scope ? svg.replaceAll(scope, "fixture-scope") : svg;
  let shape = drawing
    .replace(/ (?:data-(?!tone\b)[\w-]+|aria-[\w-]+)="[^"]*"/gu, "")
    .replace(/<title>[^<]*<\/title>/gu, "")
    .replace(/<style>[\s\S]*?<\/style>/gu, "");
  const ids = [...shape.matchAll(/ id="([^"]+)"/gu)];
  for (const [i, [, id]] of ids.entries()) {
    const ref = `drawing-reference-${i}`;
    shape = shape.replaceAll(`id="${id}"`, `id="${ref}"`).replaceAll(`#${id})`, `#${ref})`);
  }
  return {
    width: layout.width,
    height: layout.height,
    // The overview comparison keeps paint attributes and geometry. The generated
    // scope, interaction ids and animation CSS can differ for equivalent inputs.
    drawing: shape,
  };
}

it.each(shortForms)("$name short form draws the notation example", ({ json, notation }) => {
  const authored = readDiagram(json, { lang: "en" });
  const written = parseNotation(notation, { lang: "en" });
  if (!authored.ok || !written.ok) throw new Error(JSON.stringify({ authored, written }));
  expect(drawnParts(authored.diagram)).toEqual(drawnParts(written.diagram));
});

it("renders named nodes with their parent and preserves both through JSON", () => {
  const notation = `tree Team
node manager as Team lead
node service as Customer service in manager`;
  const parsed = parseNotation(notation, { lang: "en" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const restored = readDiagram(JSON.parse(printJson(parsed.diagram)), { lang: "en" });
  expect(restored.ok && restored.diagram).toEqual(parsed.diagram);
  const compact = {
    kind: "tree",
    title: "Team",
    nodes: [
      { id: "manager", name: "Team lead" },
      { id: "service", name: "Customer service", in: "manager" },
    ],
  };
  const fromJson = readDiagram(compact);
  if (!fromJson.ok) throw new Error(JSON.stringify(fromJson.errors));
  expect(JSON.parse(printJson(fromJson.diagram)).steps[0].nodes).toEqual(compact.nodes);
  expect(drawOverview(parsed.diagram).svg).toContain("Customer service");
  const mixed = parseNotation(notation + "\nnode team of manager", { lang: "en" });
  expect(mixed).toMatchObject({
    ok: false,
    errors: [expect.objectContaining({ line: 4, message: expect.stringContaining("Do not mix") })],
  });
});

const funnel = (attrs: string, itemAttrs = "") => `chart 来た人 [${attrs}]
item a as 来た人${itemAttrs}
item b as 買った人
step 集計
  say 来た人のうち3人が買った。
  set a: 1200000
  set b: 3`;

it("round-trips funnel alignment and both levels of fill patterns", () => {
  for (const align of ["", ", align: center", ", align: left"]) {
    const parsed = parseNotation(
      funnel("shape: funnel, pattern: grid" + align, " [pattern: none]"),
    );
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    if (align) expect(parsed.diagram.chart?.align).toBe(align.slice(", align: ".length));
    else expect(parsed.diagram.chart).not.toHaveProperty("align");
    expect(parsed.diagram.chart?.pattern).toBe("grid");
    expect(parsed.diagram.chart?.items[0]?.pattern).toBe("none");
    const restored = readDiagram(JSON.parse(printJson(parsed.diagram)));
    expect(restored.ok && restored.diagram).toEqual(parsed.diagram);
    expect(parseNotation(printNotation(parsed.diagram))).toEqual(parsed);
  }
});

it.each([
  ["shape: funnel, align: right", "", 1, "align は center、left のどれか"],
  ["shape: bar, align: left", "", 1, "align は [shape: funnel] のグラフにだけ書ける"],
  ["shape: bar, curve: smooth", "", 1, "curve は [shape: line] のグラフにだけ書ける"],
  ["shape: dots, pattern: grid", "", 1, "pattern は [shape: donut]"],
  ["shape: dots", " [pattern: grid]", 2, "pattern は [shape: donut]"],
])("rejects out-of-scope chart appearance %s %s", (attrs, itemAttrs, line, message) => {
  const parsed = parseNotation(funnel(attrs, itemAttrs), { lang: "ja" });
  expect(parsed.ok).toBe(false);
  expect(parsed.ok ? [] : parsed.errors).toContainEqual(
    expect.objectContaining({
      line,
      column: expect.any(Number),
      message: expect.stringContaining(message),
    }),
  );
});

it("rejects funnel alignment on bars and patterns on dots in JSON", () => {
  const parsed = parseNotation(
    funnel("shape: funnel, align: left, pattern: grid", " [pattern: none]"),
  );
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const json = JSON.parse(printJson(parsed.diagram));
  expect(readDiagram({ ...json, shape: "bar" }).ok).toBe(false);
  const { align: _align, ...chart } = json;
  expect(readDiagram({ ...chart, shape: "dots" }).ok).toBe(false);
});

const source = `architecture Order
box client as Customer [note: Picks a shoe]
group shop [pad: 20]
  box server [size: 200x90, move: right 20]
end
about client: A buyer.
row client, server
step Order
  client -> server: Order [side: above, along: 50%]`;

it("keeps tree leaf and node notes and colors through versionless JSON", () => {
  const parsed = parseNotation(`tree Team
step Start
  say Split the work.
  leaf design [note: Plans screens, color: blue]
  leaf delivery
step Join
  say Join the work.
  node team of design, delivery [note: Works together, color: green]`);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const restored = readDiagram(JSON.parse(printJson(parsed.diagram)));
  if (!restored.ok) throw new Error(JSON.stringify(restored));
  expect(restored.diagram).toEqual(parsed.diagram);
  expect(printNotation(restored.diagram)).toContain("note: Plans screens, color: blue");
  expect(printNotation(restored.diagram)).toContain("note: Works together, color: green");
});

it("round-trips a Git commit tag through versionless JSON", () => {
  const parsed = parseNotation(`git Release
branch main
step Release
  say Publish this version.
  commit R on main [hash: 6c1e2b8, note: Publish, tag: v2.4.0]`);
  expect(parsed.ok).toBe(true);
  if (!parsed.ok) return;
  const json = printJson(parsed.diagram);
  expect(json).toContain('"tag": "v2.4.0"');
  const restored = readDiagram(JSON.parse(json));
  expect(restored.ok && restored.diagram).toEqual(parsed.diagram);
  if (restored.ok) expect(printNotation(restored.diagram)).toContain("tag: v2.4.0");
});

it("keeps a table icon and a field description in authored JSON", () => {
  const text = `er Orders
table buyer as Buyer [icon: user]
  field id: 7 [key]
table order as Order [icon: cart]
  field buyer_id: 7 [ref: buyer.id]
about buyer: Order recipient.
about order: One row per order.
about buyer.id: Buyer number.
about order.buyer_id: The recipient.
step Look up a buyer
  say Find the recipient.
  order.buyer_id -> buyer.id`;
  const parsed = parseNotation(text);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const json = JSON.parse(printJson(parsed.diagram));
  expect(json.tables[0]).toMatchObject({ icon: "user", fields: [{ about: "Buyer number." }] });
  expect(json.tables[1]).toMatchObject({ icon: "cart", fields: [{ about: "The recipient." }] });
  const restored = readDiagram(json);
  expect(restored.ok && restored.diagram).toEqual(parsed.diagram);
  if (restored.ok)
    expect(printNotation(restored.diagram)).toContain("about order.buyer_id: The recipient.");
  expect(parseNotation(text.replace("about order.buyer_id", "about order.missing"))).toMatchObject({
    ok: false,
    errors: [{ message: "Table “order” has no field “missing”." }],
  });
});

it("round-trips placement and local descriptions through versionless JSON", () => {
  const parsed = parseNotation(source);
  expect(parsed.ok).toBe(true);
  if (!parsed.ok) return;
  const json = JSON.parse(printJson(parsed.diagram));
  expect(json.rows).toEqual([["client", "server"]]);
  expect(json.boxes[0].about).toBe("A buyer.");
  expect(json.groups[0].boxes[0].size).toEqual([200, 90]);
  expect(json.steps[0].lines[0]).toMatchObject({ text: "Order", along: "50%" });
  const read = readDiagram(json);
  expect(read.ok && read.diagram).toEqual(parsed.diagram);
  expect(JSON.parse(printJson(json, { formatVersion: 2 })).version).toBe(2);
});

it("reports writer paths and suggestions for independent errors", () => {
  const input = {
    kind: "architecture",
    title: "Shop",
    boxes: [{ id: "a" }, { id: "a" }, { id: "b" }],
    steps: [{ lines: [{ from: "a", to: "missing", sied: "above", side: "abvoe" }] }],
  };
  const errors = checkText("example.json", JSON.stringify(input), "json", "en");
  expect(errors).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        path: "boxes[1].id",
        message: expect.stringContaining("Duplicate"),
      }),
      expect.objectContaining({
        path: "steps[0].title",
        message: expect.stringContaining("Missing"),
      }),
      expect.objectContaining({
        path: "steps[0].lines[0].to",
        message: expect.stringContaining("Unknown id"),
      }),
      expect.objectContaining({ path: "steps[0].lines[0].sied", fix: "side" }),
      expect.objectContaining({ path: "steps[0].lines[0].side", fix: "above" }),
    ]),
  );
});

it("json-line-to-a-group-says-it-is-a-group", () => {
  const input = {
    kind: "architecture",
    title: "Shop",
    groups: [{ id: "zone", boxes: [{ id: "a" }] }],
    boxes: [{ id: "b" }],
    steps: [{ title: "Call", lines: [{ from: "b", to: "zone" }] }],
  };
  const messages = (lang: "ja" | "en"): string =>
    checkText("group.json", JSON.stringify(input), "json", lang)
      .map((error) => error.message)
      .join("\n");
  expect(messages("en")).toMatch(/zone is a group.*box inside zone/u);
  expect(messages("en")).not.toContain("Unknown id");
  expect(messages("ja")).toMatch(/zone はグループ.*中の箱/u);
});

const authored = {
  kind: "architecture",
  title: "Order",
  rows: [["-", "客", "受付"]],
  groups: [{ id: "店", boxes: [{ id: "客" }, { id: "受付", size: [200, 110] }] }],
  steps: [{ title: "Order", lines: [{ from: "客", to: "受付", side: "above" }] }],
};

type ErrorShape = {
  pointer: string;
  message?: unknown;
  fix?: string;
};
function singleError(input: unknown, issue: ErrorShape, lang: "ja" | "en" = "en") {
  const result = readDiagram(input, { lang });
  expect(result.ok ? [] : result.errors).toEqual([expect.objectContaining(issue)]);
}

it("points to the written row cell and suggests its nearest declared box", () => {
  singleError(
    { ...authored, rows: [["-", "客さん", "受付"]] },
    {
      pointer: "/rows/0/1",
      message: expect.stringContaining("客さん は 客 のことか"),
      fix: "客",
    },
    "ja",
  );
});

it("reports the unreadable nested array without checking references to its boxes", () => {
  singleError(
    { ...authored, groups: [{ id: "店", boxes: { id: "受付" } }] },
    {
      pointer: "/groups/0/boxes",
      message: expect.stringContaining("array"),
    },
  );
});

it("explains both size spellings and round-trips the compact spelling", () => {
  const withSize = (size: unknown) => ({
    ...authored,
    groups: [{ id: "店", boxes: [{ id: "客" }, { id: "受付", size }] }],
  });
  singleError(withSize("大"), {
    pointer: "/groups/0/boxes/1/size",
    message: expect.stringContaining("200x110"),
  });
  expect(readDiagram(withSize("200x110"))).toEqual(readDiagram(authored));
});

it("stops at an unknown kind and gives the same side suggestion in both readers", () => {
  singleError(
    { ...authored, kind: "architectur" },
    {
      pointer: "/kind",
      fix: "architecture",
    },
  );
  const input = {
    ...authored,
    steps: [{ title: "Order", lines: [{ from: "客", to: "受付", side: "top" }] }],
  };
  singleError(input, { pointer: "/steps/0/lines/0/side", fix: "above" });
  expect(checkText("order.json", JSON.stringify(input), "json", "en")).toEqual([
    expect.objectContaining({ path: "steps[0].lines[0].side", fix: "above" }),
  ]);
});

const examples = resolve(import.meta.dirname, "../examples");
const kindSamples = new Map<string, string>();
for (const file of readdirSync(examples).filter((file) => file.endsWith(".dragon"))) {
  const source = readFileSync(resolve(examples, file), "utf8");
  const kind = source
    .split("\n")
    .find((line) => line.trim() && !line.trimStart().startsWith("//"))
    ?.split(/\s/u)[0];
  if (kind && !kindSamples.has(kind)) kindSamples.set(kind, source);
}

it.each(vocabulary.kinds)(
  "reports the written array, unknown key and missing name for %s",
  (kind) => {
    const sample = parseNotation(kindSamples.get(kind)!);
    if (!sample.ok) throw new Error(JSON.stringify(sample.errors));
    const input = JSON.parse(printJson(sample.diagram));
    singleError(
      { ...input, steps: { title: "Wrong shape" } },
      {
        pointer: "/steps",
        message: expect.stringContaining("array"),
      },
    );
    singleError({ ...input, titul: input.title }, { pointer: "/titul", fix: "title" });
    singleError(
      {
        ...input,
        about: [...(input.about ?? []), { id: "not-a-declared-name", text: "Unknown." }],
      },
      {
        pointer: `/about/${input.about?.length ?? 0}/id`,
        message: expect.stringContaining("not-a-declared-name"),
      },
    );
  },
);

it.each(vocabulary.kinds)("explains an unfamiliar short JSON key on %s", (kind) => {
  const sample = parseNotation(kindSamples.get(kind)!);
  if (!sample.ok) throw new Error(JSON.stringify(sample.errors));
  const input = { ...JSON.parse(printJson(sample.diagram)), unsupported_field: true };
  expect(checkText("figure.json", JSON.stringify(input), "json", "en")).toEqual([
    expect.objectContaining({
      path: "unsupported_field",
      fix: expect.any(String),
      severity: "error",
    }),
  ]);
});

it("uses choice names when say is omitted", () => {
  const input = {
    kind: "flow",
    title: "A gate",
    boxes: [{ id: "code", name: "Enter the code" }],
    choices: [{ id: "ok", name: "Is it valid?" }],
    steps: [{ title: "Check", lines: [{ from: "code", to: "ok" }] }],
  };
  const result = readDiagram(input, { lang: "en" });
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  expect(result.diagram.steps[0]?.body).toContain("Enter the code → Is it valid?");
});

it("reports the same crowded routes in notation and short JSON with authored paths", () => {
  const source = readFileSync(
    new URL("./fixtures/layout/payment-bent.dragon", import.meta.url),
    "utf8",
  );
  const parsed = parseNotation(source, { lang: "ja" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const options = { layout: (_step: number, message: string) => message };
  const notation = checkText("diagram.dragon", source, "notation", "ja", options);
  const json = checkText("diagram.json", printJson(parsed.diagram), "json", "ja", options);
  expect(notation.some(({ layout }) => layout?.kind === "lines-close")).toBe(true);
  expect(json.map(({ layout }) => layout)).toEqual(notation.map(({ layout }) => layout));
  expect(json.every(({ path }) => path?.startsWith("steps["))).toBe(true);
});

it("keeps the nested writer path after sorting boxes against rows", () => {
  singleError(
    {
      ...authored,
      boxes: [{ id: "客" }],
      rows: [["受付", "客"]],
      groups: [{ id: "店", boxes: [{ id: "受付", note: 123 }] }],
    },
    { pointer: "/groups/0/boxes/0/note" },
  );
});
