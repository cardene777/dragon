import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { measured, px } from "../src/blocks/box/picture";
import { pipeReader } from "../src/layout/pipe/reader-layout";
import { withDesign, withReaderParts } from "../src/look/design";
import { READER_LOOK } from "../src/look/typography";
import { toModel } from "../src/model";
import { drawDiagram } from "../src/render/draw";
import { parseNotation } from "../src/parser";
import "../src/kind-use/pipe";
import "../src/core";
import "../src/render/look-all";
import "./built-globals";

const source = `pipe Transfer between two accounts
box payer as PaymentRouter [icon: router]
box payee as Receiver
box service as Service
box token as USDC
hold payer: 100 USDC
hold payee: 0 USDC
step Record the accounts
  say Record both accounts.
  payer -> service: Record
  return service: OK
  payee -> service: Record
  return service: OK
step Transfer
  say Send the funds to the receiver.
  move token: 100 payer -> payee
`;

function layoutFor(text = source) {
  return withDesign("handwritten", () =>
    withReaderParts(() => {
      const parsed = parseNotation(text, { lang: "en" });
      if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
      const layout = pipeReader(toModel(parsed.diagram), "en");
      if (!layout) throw new Error("The pipe layout is missing");
      return {
        layout,
        nameWidth: measured("PaymentRouter", "name"),
        inset: px(READER_LOOK.parts.box.padding),
      };
    }),
  );
}

describe("pipe boxes and amount labels", () => {
  it("lists the wire roles that appear and only uses call signatures as code", () => {
    const { layout } = layoutFor(
      source.replace("payee -> service: Record", "payee -> service: record()"),
    );
    expect(layout.wireLegend).toEqual([
      { label: "Money movement", color: "blue", width: READER_LOOK.operation.pipe.wire },
      { label: "Request" },
    ]);
    expect(
      layout.links.filter(({ movement }) => movement === "request").map(({ code }) => code),
    ).toEqual([undefined, "record()"]);
    expect(layout.links.filter(({ movement }) => movement === "money")).toHaveLength(1);
    const money = layout.links.find(({ movement }) => movement === "money")!;
    const terminal = layout.picture.find(
      ({ wire }) => wire?.width === READER_LOOK.operation.pipe.wire,
    )?.wire;
    expect(terminal?.points.at(-1)).toEqual(money.points.at(-1));
    expect(terminal?.points.at(-1)).toEqual(terminal?.penEnd);
  });
  it("reserves space for the icon before the heading without reducing the right inset", () => {
    const { layout, nameWidth, inset } = layoutFor();
    const plain = layoutFor(source.replace(" [icon: router]", "")).layout;
    const payer = layout.picture.find((part) => part.id === "payer")!;
    const caption = layout.picture.find((part) => part.id === "payer-name")!.words![0]!;
    const fields = layout.picture.find((part) => part.id === "payer-field-0")!.words!;

    expect(payer.box!.w).toBeGreaterThan(plain.picture.find((part) => part.id === "payer")!.box!.w);
    expect(caption.text).toBe("PaymentRouter");
    expect(caption.x + nameWidth).toBeLessThanOrEqual(fields[1]!.x + 1e-6);
    expect(fields[0]!.x - payer.box!.x).toBeCloseTo(inset);
    expect(payer.box!.x + payer.box!.w - fields[1]!.x).toBeCloseTo(inset);
  });

  it("centers only the amount pill on a vertical wire", () => {
    const { layout } = layoutFor();
    const link = layout.links.find((edge) => edge.label === "100 USDC")!;
    const pill = layout.picture.find((part) => part.words?.[0]?.text === link.label)!;
    const [start, end] = link.points;

    expect(start![0]).toBe(end![0]);
    expect(pill.box!.x + pill.box!.w / 2).toBeCloseTo(start![0]);
    expect(pill.badge!.x).toBeLessThan(pill.box!.x);
  });

  it("keeps step deltas separate from the closing balance in the picture", () => {
    const { layout } = layoutFor(
      source.replace(
        "move token: 100 payer -> payee",
        "move token: 70 payer -> payee\nstep Refund\n  say Return part of the funds.\n  move token: 20 payee -> payer",
      ),
    );
    const parts = layout.picture.filter(({ id }) => id.startsWith("payer-diff-0"));
    expect(parts.map(({ words }) => words?.[0]?.text)).toEqual(["−50", "−70", "+20"]);
    const balance = layout.picture.find(({ id }) => id === "payer-field-0")!.words!.at(-1);
    expect(balance?.replayValues).toEqual([
      { step: -1, text: "100" },
      { step: 1, text: "30", atEnd: true },
      { step: 2, text: "50", atEnd: true },
    ]);
  });

  it("draws the step numbers in the diagram's own font", () => {
    const parsed = parseNotation(source, { lang: "en" });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    const { svg } = drawDiagram(parsed.diagram, { lang: "en" });
    expect(svg).toContain("data-picture-number");
    for (const name of ["dg-picture-number", "dg-picture-number-main"])
      expect(svg).toMatch(new RegExp(`\\.${name} text\\{[^}]*font-family:var\\(--sans\\)`, "u"));
  });

  it("writes the name of a band without a color in the same ink as the other names", () => {
    const sample = readFileSync(new URL("../examples/aggregator.en.dragon", import.meta.url), "utf8");
    const inkOf = (text: string) =>
      layoutFor(text).layout.picture.find(
        (part) => part.beat === 0 && part.words?.some((word) => word.text === "Aggregator"),
      )!.wordInk;
    const colored = sample.replace("box agg as Aggregator", "box agg as Aggregator [icon: router]");
    expect(colored).not.toBe(sample);
    expect(inkOf(sample)).toBeUndefined();
    expect(inkOf(colored)).toBe("blue");
  });
});
