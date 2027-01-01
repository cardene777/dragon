import { expect, it } from "vitest";
import "../src/kind-use/state";
import "./built-globals";
import "../src/core";
import "../src/render/look-all";
import { parseNotation } from "../src/parser";
import { drawOverview } from "../src/render/draw";
import { readerUnit } from "../src/blocks/box/reader";

const state = `state Order
box waiting as Waiting
box paid as Paid
box checked as Checked
box cancelled as Cancelled [color: amber]
waiting -> cancelled: Cancel
step Begin
  start -> waiting
step Pay
  waiting -> paid: Pay
step Check
  paid -> checked: Check
step End
  checked -> finish`;

function picture(text = state) {
  const read = parseNotation(text, { lang: "en" });
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return drawOverview(read.diagram, { design: "handwritten", lang: "en" });
}

it("keeps the untaken route and its destination distinct from visited states", () => {
  const { layout } = picture();
  expect(layout.paths).toMatchObject([{ from: "waiting", to: "cancelled" }]);
  expect(layout.boxes.find(({ id }) => id === "cancelled")).toMatchObject({
    off: true,
    color: "amber",
  });
  expect(layout.wireLegend?.map(({ dashed }) => !!dashed)).toEqual([false, true]);
  expect(layout.ends).toEqual(
    expect.arrayContaining([expect.objectContaining({ kind: "finish", text: "End" })]),
  );
});

it("reserves authored states and terminals before filling seats and routing a waypoint", () => {
  const { layout } = picture(
    state
      .replace(
        "step Begin",
        "row start, waiting, paid\nrow -, checked, finish\ngap across 88, down 76\nstep Begin",
      )
      .replace("box paid as Paid", "box paid as Paid [size: 200x100]")
      .replace(
        "waiting -> paid: Pay",
        "waiting -> paid: Pay [out: bottom, in: bottom, via: below checked, side: below, along: 50%]",
      ),
  );
  const waiting = layout.boxes.find(({ id }) => id === "waiting")!;
  const paid = layout.boxes.find(({ id }) => id === "paid")!;
  const checked = layout.boxes.find(({ id }) => id === "checked")!;
  const start = layout.ends.find(({ kind }) => kind === "start")!;
  const finish = layout.ends.find(({ kind }) => kind === "finish")!;
  const line = layout.edges.find(({ from, to }) => from === "waiting" && to === "paid")!;
  expect(start.x).toBeLessThan(waiting.cx);
  expect(start.y).toBeCloseTo(waiting.cy);
  expect(finish.x).toBeGreaterThan(checked.cx);
  expect(finish.y).toBeCloseTo(checked.cy);
  expect(checked.cx).toBeCloseTo(waiting.cx);
  expect(checked.y - paid.y - paid.h - (paid.h - checked.h) / 2).toBeCloseTo(readerUnit(76));
  expect(paid.w).toBeCloseTo(readerUnit(200));
  expect(paid.h).toBeCloseTo(readerUnit(100));
  expect(line.points[0]![0]).toBeCloseTo(waiting.cx);
  expect(line.points[0]![1]).toBeCloseTo(waiting.y + waiting.h);
  expect(line.points.at(-1)![0]).toBeCloseTo(paid.cx);
  expect(line.points.at(-1)![1]).toBeCloseTo(paid.y + paid.h);
  expect(Math.max(...line.points.map(([, y]) => y))).toBeGreaterThan(checked.y + checked.h);
  expect(layout.labels.find(({ text }) => text === "Pay")?.side).toBe("below");
});

it("moves only the named state and leaves a side-only override out of routing", () => {
  const withTwoEnds = state.replace("step Begin", "cancelled -> finish\nstep Begin");
  const before = picture(withTwoEnds).layout;
  const moved = picture(
    withTwoEnds.replace("box waiting as Waiting", "box waiting as Waiting [move: down 20]"),
  ).layout;
  expect(moved.boxes.filter(({ id }) => id !== "waiting")).toEqual(
    before.boxes.filter(({ id }) => id !== "waiting"),
  );
  expect(moved.edges.find(({ from }) => from === "paid")).toEqual(
    before.edges.find(({ from }) => from === "paid"),
  );
  expect(moved.paths[0]?.points).not.toEqual(before.paths[0]?.points);
  const caption = picture(
    withTwoEnds.replace("waiting -> paid: Pay", "waiting -> paid: Pay [side: below]"),
  ).layout;
  expect(before.ends.filter(({ kind }) => kind === "finish")).toHaveLength(2);
  expect(caption.ends).toEqual(before.ends);
  expect(caption.boxes).toEqual(before.boxes);
  expect(caption.edges.map(({ points }) => points)).toEqual(
    before.edges.map(({ points }) => points),
  );
  expect(caption.labels.find(({ text }) => text === "Pay")?.side).toBe("below");
  const early = picture(
    state.replace("waiting -> paid: Pay", "waiting -> paid: Pay [side: below, along: 20%]"),
  ).layout;
  const late = picture(
    state.replace("waiting -> paid: Pay", "waiting -> paid: Pay [side: below, along: 80%]"),
  ).layout;
  expect(early.edges.map(({ points }) => points)).toEqual(late.edges.map(({ points }) => points));
  expect(early.labels.find(({ text }) => text === "Pay")!.x).toBeLessThan(
    late.labels.find(({ text }) => text === "Pay")!.x,
  );
});

it("keeps a loop attached to its state when it moves or names an exit and entrance", () => {
  const loop = state.replace("step End", "step Verify\n  checked -> checked: Verify\nstep End");
  const before = picture(loop).layout;
  const moved = picture(
    loop.replace("box checked as Checked", "box checked as Checked [move: down 30]"),
  ).layout;
  const route = (layout: typeof before) =>
    layout.edges.find(({ from, to }) => from === "checked" && to === "checked")!.points;
  expect(route(moved).map(([x]) => x)).toEqual(route(before).map(([x]) => x));
  for (const [i, [, y]] of route(moved).entries())
    expect(y - route(before)[i]![1]).toBeCloseTo(readerUnit(30));
  const top = picture(
    loop.replace("checked -> checked: Verify", "checked -> checked: Verify [out: top, in: top]"),
  ).layout;
  const box = top.boxes.find(({ id }) => id === "checked")!;
  expect(route(top)[0]![1]).toBeCloseTo(box.y);
  expect(route(top).at(-1)![1]).toBeCloseTo(box.y);
  expect(Math.min(...route(top).map(([, y]) => y))).toBeLessThan(box.y);
});
