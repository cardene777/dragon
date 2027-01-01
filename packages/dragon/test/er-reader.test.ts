import { expect, it } from "vitest";
import "../src/kinds/basics";
import "../src/kind-use/er";
import "../src/render/look-all";
import { parseNotation } from "../src/parser";
import { drawOverview } from "../src/render/draw";
import type { ErLayout } from "../src/kinds/er/layout";
import { forksOf, piecesOf } from "../src/layout/shared-wires";

const example = `er Place an order
table buyer as Buyer [icon: user, size: 244x110]
  field id: 7 [key]
table order as Order
  field buyer_id: 7 [key, ref: buyer.id]
table line as Line item [move: down 18]
  field buyer_id: 7 [ref: buyer.id]
row order, buyer, line
gap across 125
step Read
  say Read the buyer and order.
  order.buyer_id -> buyer.id [out: left, in: right, via: below buyer]
  line.buyer_id -> buyer.id
`;

function view(text: string) {
  const read = parseNotation(text);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  const rendered = drawOverview(read.diagram, { design: "handwritten" });
  return { ...rendered, layout: rendered.layout as ErLayout };
}

it("respects authored table seats and puts cardinality marks on the chosen ports", () => {
  const { layout, svg } = view(example);
  const [buyer, order, line] = layout.tables;
  expect(order!.x).toBeLessThan(buyer!.x);
  expect(buyer!.x).toBeLessThan(line!.x);
  expect(buyer!.w * 1.5).toBeCloseTo(244);
  expect(line!.y - order!.y).toBeCloseTo(12);
  const route = layout.links.find((link) => link.from === "order.buyer_id")!;
  expect(route.single).toBe(true);
  expect(route.points[0]).toEqual([order!.x, order!.rows[0]!.cy]);
  expect(route.points.at(-1)?.[0]).toBeCloseTo(buyer!.x + buyer!.w);
  expect(route.points.at(-1)?.[1]).toBeCloseTo(buyer!.rows[0]!.cy);
  expect(Math.max(...route.points.map(([, y]) => y))).toBeGreaterThan(buyer!.y + buyer!.h);
  expect(svg).toContain("data-wire-layer");
  expect(svg).toContain("data-links");
});

it("shares the route to the same field and marks a junction", () => {
  const pieces = piecesOf("order.id", [
    {
      points: [
        [0, 0],
        [50, 0],
        [50, 30],
        [100, 30],
      ],
      pair: "payment.id>order.id",
    },
    {
      points: [
        [0, 60],
        [50, 60],
        [50, 30],
        [100, 30],
      ],
      pair: "line.order_id>order.id",
    },
  ]);
  expect(pieces.filter((piece) => piece.pairs.length === 2)).toMatchObject([
    {
      points: [
        [50, 30],
        [100, 30],
      ],
    },
  ]);
  expect(forksOf(pieces)).toMatchObject([
    { at: [50, 30], pairs: ["payment.id>order.id", "line.order_id>order.id"] },
  ]);
});
