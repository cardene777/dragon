/**
 * 見本の運ぶ物が、箱の絵柄と字と段の番号と矢印の先を隠さない (#3176)。
 *
 * 見本帳の部品の見本、使い方の頁の例、`packages/dragon/examples` の見本を全て描き、運ぶ物を 2 つの時刻で見る。
 * 段の止め絵では着いて留まる運ぶ物を、走り出す前の時刻では出発を待つ運ぶ物を見る。
 * 落ちる時は、見本の名前と段と、何を隠したかを 1 件 1 行で出す。
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseNotation, type Rendered, renderDiagram } from "@cardenelabs/dragon";
import { JSDOM } from "jsdom";
import { afterAll, describe, expect, it, vi } from "vitest";

import {
  carried,
  carrierRect,
  overlap,
  waiting,
} from "../../../../packages/dragon/test/carrier-support";
import { motionFrom } from "../../../../packages/dragon/test/motion-support";
import { LOOK } from "../../../../packages/dragon/src/look/values";
import { charsOf, fontFaces } from "../../../../packages/dragon/src/export/fonts";
import type { BreakFinder } from "../../../../packages/dragon/src/render/breaks";
import type { Ink } from "../../../../packages/dragon/src/render/ink";
import { atLoad } from "../../../../packages/dragon/test/at-load";
import { fileChromium } from "../../../../packages/dragon/test/page-needs";
import type { Rect } from "../../../../packages/dragon/test/render-support";
import { app, partFigure, partFigureNames, root } from "./playground-support";

const DOCS = join(app, "src/docs/examples");
const PACKAGE = join(root, "packages/dragon/examples");
const { window } = new JSDOM("");
vi.stubGlobal("DOMParser", window.DOMParser);
afterAll(() => {
  vi.unstubAllGlobals();
  window.close();
});

const langOf = (file: string): "ja" | "en" => (/\.en\.(dragon|json)$/.test(file) ? "en" : "ja");

function draw(source: unknown, lang: "ja" | "en", design?: "classic") {
  let ink: Ink[] = [];
  const findBreaks: BreakFinder = (drawn) => {
    ink = drawn.inks;
    return [];
  };
  const options = { lang, findBreaks, ...(design ? { design } : {}) };
  const rendered = renderDiagram(source, options);
  return { rendered, ink };
}

function sourceOf(dir: string, file: string): unknown {
  const text = readFileSync(join(dir, file), "utf8");
  const lang = langOf(file);
  if (file.endsWith(".json")) return JSON.parse(text) as unknown;
  const parsed = parseNotation(text, { lang });
  if (!parsed.ok)
    throw new Error(`${file} を読めない: ${parsed.errors.map((e) => e.message).join(" / ")}`);
  return parsed.diagram;
}

/** 描く見本の file。部品の図は前の置き場と同じ名前 (`catalog/parts/<file>`) で数える (#3345、#3348) */
interface Source {
  name: string;
  dir: string;
  file: string;
}

/**
 * 描く見本の全て。検査は見本ごとに分ける (#3410)。
 * 組ごとに 1 件で描くと (#3381)、`packages/dragon/examples` の組が混んだ機械で 1 件の上限 (10 秒) に迫った
 */
function sources(): Source[] {
  const parts = partFigureNames()
    .sort()
    .map((file) => ({ name: `catalog/parts/${file}`, dir: dirname(partFigure(file)), file }));
  const listed = (label: string, dir: string): Source[] =>
    readdirSync(dir)
      .filter((f) => /\.(dragon|json)$/.test(f))
      .sort()
      .map((file) => ({ name: `${label}/${file}`, dir, file }));
  return [...parts, ...listed("docs/examples", DOCS), ...listed("examples", PACKAGE)];
}

/** 角丸の四角は、内側の芯と半径を足した形で交差を調べる。 */
function roundedOverlap(a: Rect, ra: number, b: Rect, rb: number): boolean {
  const r = ra + rb;
  if (r === 0) return overlap(a, b);
  const x = Math.max(0, a.x + ra - (b.x + b.w - rb), b.x + rb - (a.x + a.w - ra));
  const y = Math.max(0, a.y + ra - (b.y + b.h - rb), b.y + rb - (a.y + a.h - ra));
  return Math.hypot(x, y) < r;
}

interface TextContact {
  box: string;
  text: string;
  style: string;
  at: number;
  message: string;
}

const TEXT_PAGE = await atLoad("運ぶ札と字の輪郭を測る頁を開く", async () => {
  const browser = await fileChromium();
  return browser.newPage();
});

/** 送り幅の表で触れた字は、同梱書体で実際に描いた矩形を測り直す。 */
async function overlappingText(svg: string, contacts: TextContact[]): Promise<string[]> {
  if (!contacts.length) return [];
  const faces = await fontFaces(charsOf(contacts.map(({ text }) => text)));
  const page = TEXT_PAGE.get();
  await page.setContent(`<style>${faces}</style>${svg}`);
  return page.evaluate(async (contacts) => {
    await document.fonts.ready;
    return contacts.flatMap(({ box, text, style, at, message }) => {
      for (const animation of document.getAnimations()) {
        animation.pause();
        animation.currentTime = at * 1000;
      }
      const group = [...document.querySelectorAll("g[style]")].find(
        (element) => element.getAttribute("style") === style,
      );
      const carried = group?.querySelector(".dg-env, .dg-car, .dg-coin, .dg-gl");
      const label = [...document.querySelectorAll("text")].find(
        (element) =>
          element.closest("[data-node]")?.getAttribute("data-node") === box &&
          element.textContent === text,
      );
      if (!carried || !label) throw new Error(`測る札か字が無い ${box} ${text}`);
      const a = carried.getBoundingClientRect();
      const b = label.getBoundingClientRect();
      return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
        ? [message]
        : [];
    });
  }, contacts);
}

/** 従来の描画で、止まった運ぶ物が隠した字と絵の輪郭を調べる。 */
async function hidden(name: string, rendered: Rendered, ink: Ink[]): Promise<string[]> {
  const m = motionFrom(rendered);
  const { timeline } = m.rendered;
  const kind = rendered.layout.kind;
  const out: string[] = [];
  const contacts: TextContact[] = [];
  const badgeFaces = [
    ...m.doc.querySelectorAll("circle.dg-bdp, circle.dg-bdp-g, circle.dg-bdf, .dg-sqb-on circle"),
  ];
  const hidesBadge = (r: Rect, radius: number, time: number): boolean =>
    badgeFaces.some((circle) => {
      if (m.opacity(circle, time) === 0) return false;
      const x = Number(circle.getAttribute("cx"));
      const y = Number(circle.getAttribute("cy"));
      const scale = circle.parentElement
        ? (m.value(circle.parentElement, "transform", time)?.[0] ?? 1)
        : 1;
      const size = Number(circle.getAttribute("r")) * scale;
      return roundedOverlap(
        r,
        radius,
        { x: x - size, y: y - size, w: size * 2, h: size * 2 },
        size,
      );
    });
  const boxParts = (id: string): Ink[] =>
    kind === "sequence" ? [] : ink.filter((part) => part.box === id);
  for (const c of carried(m)) {
    const body = c.g.querySelector(".dg-env, .dg-car, .dg-coin");
    const radius = Number(body?.getAttribute("rx") ?? body?.getAttribute("r") ?? 0);
    const hides = (r: Rect, part: Ink): boolean =>
      roundedOverlap(r, radius, part.rect, part.part?.kind === "icon" ? LOOK.box.iconRadius : 0);
    const checkBox = (box: string, r: Rect, at: number, phase: string): void => {
      for (const part of boxParts(box)) {
        if (!hides(r, part)) continue;
        const message = `${name} 段 ${c.step + 1}: ${box} ${phase}運ぶ物が${part.text}を隠す`;
        if (part.part?.kind === "icon") out.push(message);
        else
          contacts.push({
            box,
            text: part.text,
            style: c.g.getAttribute("style") ?? "",
            at,
            message,
          });
      }
    };
    const still = timeline.stills[c.step] as number;
    if (still >= c.arrive && still < c.end && m.opacity(c.g, still) > 0) {
      const r = carrierRect(m, c, still);
      checkBox(c.edge.to, r, still, "に着いた");
      if (hidesBadge(r, radius, still))
        out.push(`${name} 段 ${c.step + 1}: ${c.edge.to} に着いた運ぶ物が段の番号を隠す`);
      if (kind === "sequence" && c.edge.from !== c.edge.to) {
        const [ax] = c.edge.points[0] as [number, number];
        const [tx, ty] = c.edge.points[c.edge.points.length - 1] as [number, number];
        const tip = tx > ax ? { x: tx - 9, y: ty - 5, w: 9, h: 10 } : { x: tx, y: ty - 5, w: 9, h: 10 };
        if (overlap(r, tip)) out.push(`${name} 段 ${c.step + 1}: ${c.edge.to} に着いた運ぶ物が矢印の先を隠す`);
      }
    }
    const t = waiting(c);
    if (t === undefined || m.opacity(c.g, t) === 0) continue;
    const r = carrierRect(m, c, t);
    if (hidesBadge(r, radius, t))
      out.push(
        `${name} 段 ${c.step + 1}: ${c.edge.from} から出る運ぶ物が走り出す前に段の番号を隠す`,
      );
    checkBox(c.edge.from, r, t, "から出る前に");
  }
  return [...out, ...(await overlappingText(rendered.svg, contacts))];
}

const TRAVEL = "[data-travel-on], [data-travel-dock]";
const attr = (el: Element, name: string): number => Number(el.getAttribute(name));

function cargoSize(body: Element): [number, number] {
  if (body.classList.contains("dg-gl")) return [LOOK.carrier.envW, LOOK.carrier.envW];
  if (body.tagName === "circle") return [2 * attr(body, "r"), 2 * attr(body, "r")];
  if (body.tagName === "rect") return [attr(body, "width"), attr(body, "height")];
  // 手描きに変えた札は寸法の代わりに輪郭の点を持つ。
  const points = [...(body.getAttribute("d") ?? "").matchAll(/(-?[\d.]+),(-?[\d.]+)/gu)];
  const size = (axis: number): number => {
    const values = points.map((point) => Number(point[axis]));
    return values.length > 0 ? Math.max(...values) - Math.min(...values) : 0;
  };
  return [size(1), size(2)];
}

/** 経路だけを走る札と、出発前や到着後に箱のそばで留まる札を、描いた動きから調べる。 */
function visibleCargo(rendered: Rendered, ink: Ink[]): { count: number; covered: string[] } {
  const { layout, timeline } = rendered;
  const m = motionFrom(rendered);
  const covered: string[] = [];
  const routes = [...m.doc.querySelectorAll(TRAVEL)];
  const translating = new Map<Element, Element>();
  for (const body of m.doc.querySelectorAll(".dg-car, .dg-env, .dg-coin, .dg-gl")) {
    if (body.closest(TRAVEL) || body.closest("[data-ref]")) continue;
    for (let layer = body.parentElement; layer; layer = layer.parentElement) {
      if ((m.value(layer, "transform", 0)?.length ?? 0) < 2) continue;
      if (!translating.has(layer)) translating.set(layer, body);
      break;
    }
  }
  for (const route of routes) {
    expect(route.getAttribute("style"), "運ぶ物の経路").toContain("offset-path:path(");
    expect(m.value(route, "offset-distance", 0)).toBeDefined();
    expect(m.opacity(route, 0), "出発前に経路の札が見える").toBe(0);
    expect(m.opacity(route, timeline.total), "到着後に経路の札が残る").toBe(0);
  }
  const waits = timeline.carriers.flatMap(({ start, depart }) =>
    depart - start > 0.05 ? [(start + depart) / 2] : [],
  );
  const atTimes = [...new Set([...timeline.stills, ...waits])];
  const boxParts = layout.kind === "sequence" ? [] : ink.filter((part) => part.box !== undefined);
  const numbers = ink.filter((part) => part.badge);
  for (const [layer, body] of translating) {
    const [w, h] = cargoSize(body);
    const radius = Number(body.getAttribute("rx") ?? body.getAttribute("r") ?? 0);
    expect(w * h, "運ぶ物の大きさを読めない").toBeGreaterThan(0);
    const shift =
      layer === body.parentElement
        ? []
        : (/^translate\((-?[\d.]+)[ ,]+(-?[\d.]+)\)$/u.exec(
            body.parentElement?.getAttribute("transform") ?? "",
          ) ?? []);
    for (const time of atTimes) {
      if (m.opacity(layer, time) <= 0.5) continue;
      const [x, y] = m.value(layer, "transform", time) ?? [];
      const adjacent = m.value(layer, "transform", time + 0.01);
      if (x === undefined || y === undefined || adjacent?.[0] !== x || adjacent?.[1] !== y)
        continue;
      const rect = {
        x: x + Number(shift[1] ?? 0) - w / 2,
        y: y + Number(shift[2] ?? 0) - h / 2,
        w,
        h,
      };
      for (const number of numbers)
        if (
          number.shown.some(([start, end]) => start <= time && time < end) &&
          overlap(rect, number.rect)
        )
          covered.push(`${time}秒に段${number.text}の番号`);
      for (const part of boxParts)
        if (
          part.shown.some(([start, end]) => start <= time && time < end) &&
          roundedOverlap(
            rect,
            radius,
            part.rect,
            part.part?.kind === "icon" ? LOOK.box.iconRadius : 0,
          )
        )
          covered.push(`${time}秒に${part.text}`);
    }
  }
  return { count: translating.size + routes.length, covered };
}

describe("見本の運ぶ物が隠さない (#3176)", () => {
  /** 見本ごとの件が数えた、運ぶ物を持つか (1 か 0)。全ての見本の後の件が足して確かめる */
  const withCarriers: number[] = [];

  describe.for(sources())("$name", ({ name, dir, file }) => {
    it("carriers-clear-in-every-example", async () => {
      const source = sourceOf(dir, file);
      const lang = langOf(file);
      const { rendered, ink } = draw(source, lang);
      const current = visibleCargo(rendered, ink);
      withCarriers.push(Number(current.count > 0));
      expect(current.covered, `手書き風で運ぶ物が隠した物\n${current.covered.join("\n")}`).toEqual(
        [],
      );
      const carries =
        rendered.timeline.carriers.length > 0 ||
        rendered.layout.edges.some((edge) => edge.carry.kind !== "none");
      if (carries) {
        const classic = draw(source, lang, "classic");
        const found = await hidden(name, classic.rendered, classic.ink);
        expect(found, `従来の図で運ぶ物が隠した物 ${found.length} 件\n${found.join("\n")}`).toEqual(
          [],
        );
      }
    });
  });

  describe("運ぶ物を持つ見本の数", () => {
    it("carriers-clear-in-every-example", () => {
      expect(withCarriers.length, "描いた見本の数が見本の数と合わない (走査の空振り)").toBe(sources().length);
      expect(withCarriers.reduce((sum, n) => sum + n, 0), "運ぶ物を持つ見本が少なすぎる").toBeGreaterThanOrEqual(20);
    });
  });

  it("icon-state-example-describes-slot", () => {
    const ja = readFileSync(partFigure("icon.state.dragon"), "utf8");
    const en = readFileSync(partFigure("icon.state.en.dragon"), "utf8");
    expect(ja, "日本語の見本が、運ぶ物は絵柄の横の置き場に留まると書いていない").toContain("絵柄の横の置き場に留まる");
    expect(ja, "日本語の見本が、まだ絵の上に留まると書いている").not.toContain("絵の上に留まる");
    expect(en, "英語の見本が、運ぶ物は絵柄の横の置き場に留まると書いていない").toContain("slot beside the icon");
    expect(en, "英語の見本が、まだ絵の上に留まると書いている").not.toContain("rests on the icon");
  });
});
