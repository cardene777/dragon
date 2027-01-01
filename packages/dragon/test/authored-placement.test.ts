import { expect, it } from "vitest";
import { parseNotation } from "../src/parser";
import { printNotation } from "../src/printer";
import { renderDiagram } from "../src/render/draw";
import { diagramToHtml, htmlToDiagram } from "../src/html-form/convert";
import { placementCheck } from "../src/layout/placement-check";
import { drawOverview } from "../src/render/draw";
import { placedWire } from "../src/layout/placement";
import "../src/kind-use/architecture";
import "../src/kind-use/flow";
import "../src/kind-use/state";
import "../src/kind-use/er";
import "../src/kind-use/net";
import "../src/core";
import "../src/render/pen-all";
import "../src/render/look-all";
import "./built-globals";

const example = `architecture Order
box a as Customer
box b as Shop
box c as Store
step Order
  a -> b: Order
step Record
  b -> c: Record
`;

function read(text: string) {
  const result = parseNotation(text, { lang: "en" });
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.diagram;
}

it("moves only the written box and its attached lines", () => {
  const original = renderDiagram(read(example)).layout;
  const moved = renderDiagram(
    read(example.replace("box a as Customer", "box a as Customer [move: down 60]")),
  ).layout;
  const box = (layout: typeof original, id: string) => layout.boxes.find((b) => b.id === id);
  expect(box(moved, "a")?.y).toBeGreaterThan(box(original, "a")!.y);
  expect(box(moved, "b")).toEqual(box(original, "b"));
  expect(box(moved, "c")).toEqual(box(original, "c"));
  expect(moved.edges.find((e) => e.from === "b")?.points).toEqual(
    original.edges.find((e) => e.from === "b")?.points,
  );
});

it("round-trips rows, gaps and edge settings", () => {
  const diagram = read(
    example
      .replace("step Order", "row a, b\nrow -, c\ngap across 130, down 84\nstep Order")
      .replace(
        "a -> b: Order",
        "a -> b: Order [out: bottom, in: right, via: left c, side: below, along: 20%]",
      ),
  );
  expect(read(printNotation(diagram))).toEqual(diagram);
  expect(htmlToDiagram(diagramToHtml(diagram), { lang: "en" })).toEqual({ ok: true, diagram });
});

it("round-trips nested groups and rejects disconnected spans", () => {
  const nested = example.replace(
    "box a as Customer\nbox b as Shop",
    "group store [pad: 12]\nbox a as Customer\ngroup counter [move: right 40]\nbox b as Shop\nend\nend",
  );
  const diagram = read(nested);
  expect(read(printNotation(diagram))).toEqual(diagram);
  expect(htmlToDiagram(diagramToHtml(diagram), { lang: "en" })).toEqual({ ok: true, diagram });
  expect(
    parseNotation(example.replace("step Order", "row a, b, a\nstep Order"), { lang: "en" }),
  ).toMatchObject({ ok: false, errors: [{ line: 5 }] });
});

it("keeps flow rows through the page export and aligns a choice with the other boxes", () => {
  const diagram = read(`flow Order
box first as Order
choice check as Available?
box last as Ship
row first, check, last
gap across 80
step Order
  first -> check
step Ship
  check -> last: Yes`);
  expect(read(printNotation(diagram))).toEqual(diagram);
  expect(diagram.placement).toEqual({
    rows: [{ cells: ["first", "check", "last"] }],
    gap: { across: 80 },
  });
  const { layout } = renderDiagram(diagram);
  expect(new Set(layout.boxes.map((box) => Math.round(box.cy))).size).toBe(1);
});

it("uses the same box dimensions in a small ungrouped architecture with and without rows", () => {
  const bare = renderDiagram(read(example)).layout;
  const placed = renderDiagram(
    read(example.replace("step Order", "row a, b, c\nstep Order")),
  ).layout;
  expect(placed.width).toBeCloseTo(bare.width);
  expect(placed.boxes.map(({ w, h }) => [w, h])).toEqual(bare.boxes.map(({ w, h }) => [w, h]));
});

it("honors upper ports when an above waypoint is shorter than the endpoint boxes", () => {
  const points = placedWire(
    { x: 0, y: 100, w: 80, h: 60 },
    { x: 250, y: 115, w: 80, h: 50 },
    { out: "top", in: "top", via: { side: "above", box: "middle" } },
    1,
    { x: 120, y: 145, w: 45, h: 40 },
  );
  expect(points[0]).toEqual([40, 100]);
  expect(points.at(-1)).toEqual([290, 115]);
  expect(points.slice(1, -1).every(([, y]) => y <= 97)).toBe(true);
});

it.each(["flow", "state", "net"])("keeps the other box coordinates in %s", (kind) => {
  const source = example.replace("architecture", kind);
  const before = renderDiagram(read(source)).layout;
  const after = renderDiagram(
    read(source.replace("box a as Customer", "box a as Customer [move: down 60]")),
  ).layout;
  const coordinates = (layout: typeof before) =>
    (layout.placementInspection?.boxes ?? layout.boxes).map(({ id, x, y, w, h }) => ({
      id,
      x,
      y,
      w,
      h,
    }));
  expect(coordinates(after).filter((b) => b.id !== "a")).toEqual(
    coordinates(before).filter((b) => b.id !== "a"),
  );
  expect(coordinates(after).find((b) => b.id === "a")).not.toEqual(
    coordinates(before).find((b) => b.id === "a"),
  );
});

it("keeps the other tables and row connections in ER", () => {
  const source = `er Order
table a as Customer
  field id: 7 [key]
table b as Purchase
  field id: 8 [key]
  field customer: 7 [ref: a.id]
table c as Record
  field purchase: 8 [ref: b.id]
step Join
  say Join the tables.
  b.customer -> a.id
  c.purchase -> b.id`;
  const before = renderDiagram(read(source)).layout;
  const after = renderDiagram(
    read(source.replace("table a as Customer", "table a as Customer [move: down 60]")),
  ).layout;
  const tables = (layout: typeof before) => layout.placementInspection!.boxes;
  expect(tables(after).filter((b) => b.id !== "a")).toEqual(
    tables(before).filter((b) => b.id !== "a"),
  );
  expect(tables(after).find((b) => b.id === "a")).not.toEqual(
    tables(before).find((b) => b.id === "a"),
  );
});

it("checks a caption fix against the same layout before reporting it", () => {
  const source = `architecture Shop
box 画面 as 利用者の画面 [note: 靴を選ぶ, icon: user]
group 店 as 店の中 [note: 自社で動かす, icon: cart]
  box 受付 as 注文の受付 [note: 注文を受ける, icon: server]
  box 在庫 as 在庫の仕組み [note: 残りを数える, icon: box]
  box 記録 as 注文の記録 [note: 注文を残す, icon: db]
end
box 決済 as 決済のサービス [note: カードで払う, icon: card]
row 画面, 受付, 在庫
row 決済, 記録, -
step 残りを見る
  在庫 -> 画面: 残りの数
step 注文する
  画面 -> 受付: 注文する
step 靴と代金を確かめる
  受付 -> 在庫: 取り置く
  受付 -> 決済: 代金を頼む [along: 80%]
step 注文を残す
  受付 -> 記録: 残す`;
  const before = placementCheck(read(source), "ja");
  expect(before.issues).toEqual([
    {
      step: 3,
      message: expect.stringContaining("代金を頼む"),
      fix: "[side: above, along: 50%]",
      target: { from: "受付", to: "決済" },
    },
  ]);
  const after = placementCheck(read(source.replace("[along: 80%]", before.issues[0]!.fix!)), "ja");
  expect(after.issues).toEqual([]);
  expect(after.coordinates.boxes).toEqual(before.coordinates.boxes);
  expect(after.coordinates.lines).toEqual(before.coordinates.lines);
});

const narrowCaption = `architecture Order
box a as Customer
group shop as Shop
box b as Intake
box c as Inventory
end
box d as Payment
row a, b, c, d
step Order
  a -> b: Send the signed order to the queue
step Check
  b -> c: Stock
step Finish
  c -> d: Charge`;

it("widens only the authored grid gap that cannot fit the caption and number", () => {
  const { coordinates, issues } = placementCheck(read(narrowCaption), "en");
  const [a, b, c, d] = coordinates.boxes;
  const separation = (left: NonNullable<typeof a>, right: NonNullable<typeof a>) =>
    right.x - left.x - left.w;
  expect(separation(a!, b!)).toBeGreaterThan(separation(b!, c!));
  expect(separation(b!, c!)).toBeCloseTo(separation(c!, d!));
  expect(issues).toEqual([]);
});

it("uses a written gap as the floor and grows only the crowded track", () => {
  const fixed = narrowCaption
    .replace("step Order", "gap across 106\nstep Order")
    .replace("c -> d: Charge", "c -> d: OK");
  const { coordinates, issues } = placementCheck(read(fixed), "en");
  const [a, b, c, d] = coordinates.boxes;
  expect(b!.x - a!.x - a!.w).toBeGreaterThan(c!.x - b!.x - b!.w);
  expect(c!.x - b!.x - b!.w).toBeCloseTo(d!.x - c!.x - c!.w);
  expect(issues).toEqual([]);
});

it("keeps a caption number away from the bend of its own line", () => {
  const text = `architecture 靴の店で注文を受ける
box client as お客さん [icon: user]
group shop as 店の仕組み [pad: 24]
  box order as 注文の受付 [icon: server, size: 220x110]
  group store as 店の記録
    box stock as 在庫 [icon: box, move: down 18]
  end
end
box payment as 決済 [icon: card]
row client, order, stock
row -, payment, -
gap across 110, down 80
step 受ける
  client -> order: 注文する
step 数える
  order -> stock: 在庫は？ [out: right, in: left, along: 55%]
step 払う
  order -> payment: 支払いを頼む`;
  const check = (input: string) => {
    const diagram = read(input);
    const { layout } = drawOverview(diagram, { lang: "ja", design: "handwritten" });
    return placementCheck(diagram, "ja", undefined, layout);
  };
  expect(check(text).issues).toEqual([]);
  const pinned = check(text.replace("along: 55%", "side: above, along: 55%"));
  expect(pinned.issues).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ step: 2, target: { from: "order", to: "stock" } }),
    ]),
  );
});
