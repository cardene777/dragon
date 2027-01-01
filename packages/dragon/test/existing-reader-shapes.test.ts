import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parseNotation, printNotation } from "./all-kinds";
import { loadFor } from "../src/light-load";
import { toModel } from "../src/model";
import { drawOverview } from "../src/render/draw";
import { readerFacts } from "../src/blocks/pop/reader-fields";
import type { PartLayout } from "../src/blocks/box/picture";
import type { ErLayout } from "../src/kinds/er/layout";
import "./built-globals";

const options = { design: "handwritten", theme: "light", lang: "ja" } as const;
async function example(name: string) {
  const source = readFileSync(new URL(`../examples/${name}.dragon`, import.meta.url), "utf8");
  await loadFor(source);
  const parsed = parseNotation(source, { lang: "ja" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  expect(parseNotation(printNotation(parsed.diagram), { lang: "ja" })).toMatchObject({
    ok: true,
    diagram: parsed.diagram,
  });
  return parsed.diagram;
}

type Part = PartLayout["picture"][number];
const picture = (layout: object): Part[] => {
  const parts =
    (layout as PartLayout).picture ?? (layout as { reading?: PartLayout }).reading?.picture;
  expect(parts?.length).toBeGreaterThan(0);
  return parts;
};
const words = (parts: Part[]) => parts.flatMap((part) => part.words?.map(({ text }) => text) ?? []);

it("keeps the rewritten ER value, formula and previous value together", async () => {
  const diagram = await example("token-transfer");
  const drawn = drawOverview(diagram, options);
  const layout = drawn.layout as ErLayout;
  expect(
    layout.tables.find(({ id }) => id === "balances")?.rows.find(({ field }) => field === "残高")
      ?.changed,
  ).toBe("100 - 30 = 70 USDC");
  expect(drawn.svg).toContain("書き換わる値");
  expect(readerFacts(toModel(diagram), "ja").get("balances.残高")?.fields).toEqual(
    expect.arrayContaining([
      { name: "値", value: "70 USDC" },
      { name: "計算", value: "100 - 30 = 70 USDC" },
    ]),
  );
});

it("takes the item through the layers in order and keeps the final state", async () => {
  const diagram = await example("web-request");
  const parts = picture(drawOverview(diagram, options).layout);
  expect(parts.some(({ wire }) => wire?.arrow)).toBe(true);
  const arrivals = parts.flatMap(({ badge }) => (badge ? [badge.number] : []));
  expect(arrivals).toEqual([...arrivals].sort((a, b) => a - b));
  expect(arrivals.length).toBeGreaterThan(1);
  expect(words(parts)).toContain("30ミリ秒で書いた");
});

it("puts timed stairs in sequence and writes the total", async () => {
  const diagram = await example("video-publish");
  const parts = picture(drawOverview(diagram, options).layout);
  const x = parts.filter(({ id, box }) => id.endsWith("-bar") && box).map(({ box }) => box!.x);
  expect(x.length).toBeGreaterThan(2);
  expect(x).toEqual([...x].sort((a, b) => a - b));
  expect(words(parts.filter(({ id }) => id === "total")).join("")).toMatch(/4分.*3秒/u);
});

it("shows used cards, the sum, and a refusal with text inside its box", async () => {
  const parts = picture(drawOverview(await example("cafe-points"), options).layout);
  expect(parts.some(({ id, dashed }) => id.includes("/p1") && dashed)).toBe(true);
  expect(parts.some(({ id, wire }) => id.includes("/p1-strike") && wire)).toBe(true);
  expect(parts.some(({ id, words }) => id.endsWith("-total") && words?.length)).toBe(true);
  const refused = parts.find(
    ({ mark, words }) =>
      mark?.type === "fail" && words?.some(({ text }) => text.includes("会員でない")),
  );
  expect(refused?.box).toBeDefined();
  for (const line of refused?.words ?? [])
    expect(line.cy).toBeLessThan(refused!.box!.y + refused!.box!.h);
});

it.each(["day-hours", "phone-storage"])(
  "draws %s with values and shares in white boxes",
  async (name) => {
    const parts = picture(drawOverview(await example(name), options).layout);
    expect(parts.filter(({ tone, box }) => tone === "paper" && box).length).toBeGreaterThan(1);
    expect(words(parts).some((text) => text.includes("%"))).toBe(true);
    expect(words(parts).some((text) => text.includes(name === "day-hours" ? "時間" : "GB"))).toBe(
      true,
    );
  },
);

it("gives the Venn dot sheet overlaps and an unassigned region", async () => {
  const parts = picture(drawOverview(await example("wallet-dots"), options).layout);
  expect(words(parts).join(" ")).toContain("どれにも入らない");
  expect(words(parts)).toContain("3つ全部");
  expect(parts.some(({ detailId, dot }) => detailId === "n&d&v" && dot)).toBe(true);
});

it("keeps milestone and task rows apart", async () => {
  const parts = picture(drawOverview(await example("shop-opening"), options).layout);
  expect(words(parts)).toEqual(expect.arrayContaining(["内装", "引き渡し", "営業中"]));
  const rows = parts.filter(({ id }) => id.startsWith("row-")).map(({ box }) => box!);
  expect(rows.length).toBeGreaterThan(2);
  for (const [i, box] of rows.slice(1).entries())
    expect(box.y).toBeGreaterThan(rows[i]!.y + rows[i]!.h);
});

it("draws reached and future cells, the span and the milestone arrow", async () => {
  const parts = picture(drawOverview(await example("withdraw"), options).layout);
  expect(parts.some(({ id, tone }) => id.startsWith("提出-") && tone === "role")).toBe(true);
  expect(parts.some(({ id, dashed }) => id.startsWith("提出-") && dashed)).toBe(true);
  expect(parts.some(({ id, box, dashed }) => id.startsWith("span-") && box && !dashed)).toBe(true);
  expect(parts.some(({ id, wire }) => id.startsWith("gap-") && wire?.arrow)).toBe(true);
  expect(words(parts)).toContain("引き出す");
});

it("puts clock boundaries and one full turn on the ring", async () => {
  const parts = picture(drawOverview(await example("focus-clock"), options).layout);
  expect(parts.filter(({ area }) => area)).toHaveLength(4);
  expect(words(parts)).toEqual(expect.arrayContaining(["25分", "30分", "40分", "1時間", "1周"]));
});

it.each([
  "login-all-paths",
  "hd-wallet",
  "swap-two-hops",
  "library-loan",
  "nft-sale",
  "order-total",
  "auction",
  "clinic",
  "rollup-batch",
  "contract-audit",
  "release-flow",
  "l2-finality",
  "note-transfer",
])("renders the existing %s example through the overview", async (name) =>
  expect(drawOverview(await example(name), options).svg).toMatch(/^<svg\b/u),
);

it.each(["api", "payment", "retry", "wallet"])("centers the below labels in %s", async (name) => {
  const diagram = await example(name);
  const { layout } = drawOverview(diagram, options);
  const below = toModel(diagram).steps.flatMap((step, s) =>
    step.events.flatMap((event, e) =>
      event.type === "edge" && event.labelSide === "below" ? [[s, e]] : [],
    ),
  );
  expect(below.length).toBeGreaterThan(0);
  for (const [step, event] of below) {
    const edge = layout.edges.find((part) => part.step === step && part.event === event);
    const label = layout.labels.find((part) => part.step === step && part.event === event);
    expect(label?.numbered).toBe(true);
    expect(label!.y).toBeGreaterThan(edge!.points[0]![1]);
    expect(label!.x + label!.w / 2).toBeGreaterThan(
      Math.min(edge!.points[0]![0], edge!.points.at(-1)![0]),
    );
    expect(label!.x + label!.w / 2).toBeLessThan(
      Math.max(edge!.points[0]![0], edge!.points.at(-1)![0]),
    );
  }
});
