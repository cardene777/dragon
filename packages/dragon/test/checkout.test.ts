// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { parts as checkoutParts } from "../src/kinds/checkout";
import { registerKind } from "../src/kinds/registry";
import { loadFor, mountDiagram, parseNotation, validatorLoaded, type Player } from "../src/light";
import "./built-globals";

const examples = ["purchase-shoes.dragon", "purchase-shoes.en.dragon"].map((file) => ({
  file,
  source: readFileSync(`${process.cwd()}/packages/dragon/examples/${file}`, "utf8"),
}));
const players: Player[] = [];
const originalAnimate = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "animate");

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    value: () => ({ finished: Promise.resolve(), cancel() {} }),
  });
});

afterEach(() => {
  for (const player of players.splice(0)) player.destroy();
  document.body.replaceChildren();
  if (originalAnimate) Object.defineProperty(HTMLElement.prototype, "animate", originalAnimate);
  else Reflect.deleteProperty(HTMLElement.prototype, "animate");
  vi.unstubAllGlobals();
});

async function parsedExample(sample = examples[0]!) {
  await loadFor(sample.source);
  const parsed = parseNotation(sample.source);
  expect(parsed.ok, `${sample.file}を読めない`).toBe(true);
  if (!parsed.ok) throw new Error(parsed.errors[0]?.message ?? `${sample.file}を読めない`);
  return parsed.diagram;
}

test("checkout-player-calls-on-step-on-mount", async () => {
  for (const sample of examples) {
    const diagram = await parsedExample(sample);
    const host = document.createElement("div");
    document.body.append(host);
    const seen: number[] = [];
    players.push(mountDiagram(host, diagram, { onStep: (step) => seen.push(step) }));
    expect(seen, `${sample.file}を置いた時に最初の段を1度だけ知らせない`).toEqual([0]);
  }
});

test("checkout-player-refuses-bad-speed", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const player = mountDiagram(host, await parsedExample());
  players.push(player);
  for (const speed of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(() => player.setSpeed(speed), `setSpeed(${String(speed)})を断らない`).toThrowError(
      new RangeError(`speed must be a finite number greater than 0, got ${String(speed)}`),
    );
  }
});

test("light-notation-path-mounts-checkout", async () => {
  expect(validatorLoaded(), "検査を始める前に原本の形の検査を読んでいた").toBe(false);
  const notation = checkoutParts.notation!;
  // Viteの遅延分割でcheckout側と軽い入口側の印集合が分かれる状態を、印の無い写しで再現する。
  registerKind("checkout", {
    parts: {
      ...checkoutParts,
      notation: {
        ...notation,
        read(text, lang, note) {
          const parsed = notation.read(text, lang, note);
          return parsed.ok ? { ...parsed, diagram: structuredClone(parsed.diagram) } : parsed;
        },
      },
    },
  });
  try {
    for (const sample of examples) {
      await loadFor(sample.source);
      const parsed = parseNotation(sample.source);
      expect(parsed.ok, `${sample.file}を読めない`).toBe(true);
      if (!parsed.ok) continue;
      const host = document.createElement("div");
      document.body.append(host);
      const player = mountDiagram(host, parsed.diagram);
      players.push(player);
      expect(
        host.shadowRoot?.querySelector("svg"),
        `${sample.file}を軽い入口で置けない`,
      ).not.toBeNull();
    }
  } finally {
    registerKind("checkout", { parts: checkoutParts });
  }
  expect(validatorLoaded(), "記法から読んだ購入を試す図を置くために原本の形の検査を読んだ").toBe(
    false,
  );
});
