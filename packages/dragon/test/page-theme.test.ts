/**
 * 説明の頁の明暗 (#4086)。
 *
 * 説明の頁 (`layout: guide`) は、パソコンの表示がダークでも、頁の地と字、再生する図、章の地図と全体像の止め絵をライトの色で描く。
 * 話題を2つ以上持つ頁はヘッダーに、ヘッダーを持たない話題が1つの頁は左の目次の頭に明暗の切り替えを持つ。
 * 切り替えを押すと頁と図がそろってダークになり、もう一度押すとライトに戻る。選んだ明暗は端末の頁の記録 (`localStorage`) に残し、開き直しても残る。
 * ダークを選んだ頁を印刷すると、頁と図はライトの色で刷られ、印刷を終えると画面はダークに戻る。
 *
 * 書き出したHTMLの形は頁を開かずに確かめ、押す動きと描いた色は`http://localhost/`に置いた Chromium で測る。
 * 頁を開いて押して待つ仕事は file を読み込む段 (`at-load.ts`) で済ませ、件は記した値を確かめる (#3816)。
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import type { Page } from "playwright-core";
import { describe, expect, it } from "vitest";

import { atLoad } from "./at-load";
import { SITE, withSite } from "./cdn-page-support";
import {
  expectWritten,
  exportPageTool,
  type PageExport,
  tempDir,
  writeFiles,
} from "./page-export-support";
import { ACTION_LIMIT_MS, inOrder, PAGE_LIMIT_MS, readUntil, within } from "./page-wait";

/** 頁が書き換わるのを待つ長さ */
const WAIT = 4_000;

/** 切り替えの釦の名前。今の明暗から替える先を言う */
const LABELS = {
  ja: { dark: "ダークにする", light: "ライトにする" },
  en: { dark: "Switch to dark", light: "Switch to light" },
} as const;

/** 図の塊 */
const figure = (lines: readonly string[]): string => ["```dragon", ...lines, "```"].join("\n");

/** 話題が2つの日本語の説明の頁。全体像の図の箱が話題を指し、1つ目の話題の問いは図を持つ */
const GUIDE_JA = `---
layout: guide
---

# 送金の止め方

${figure(["architecture 送金が通る道", "", "box agent as エージェント [link: #止める仕組み]", "box check as 確かめる所 [link: #止める仕組み]", "box record as 記録 [link: #記録]", "", "step 送る", "  agent -> check: 送金", "step 残す", "  check -> record: 結果"])}

## 止める仕組み

### 何を止めるのか [menu: 止める物]

> 規則に合わない送金を止める。

${figure(["architecture どこで止めるのか", "", "box agent as エージェント", "box check as 確かめる所", "", "step 送る", "  say エージェントが送金を確かめる所へ送る。", "  agent -> check: 送金"])}

## 記録

### どこに残すのか [menu: 残す場所]

> 確かめた結果を記録に残す。
`;

/** 日本語の頁と同じ数の話題と節を持つ英語の説明の頁 */
const GUIDE_EN = `---
layout: guide
---

# Stopping transfers

${figure(["architecture How a transfer goes", "", "box agent as Agent [link: #how-it-stops]", "box check as Checker [link: #how-it-stops]", "box record as Record [link: #records]", "", "step Send", "  agent -> check: transfer", "step Keep", "  check -> record: result"])}

## How it stops

### What is stopped? [menu: Stopped]

> A transfer that breaks a rule.

${figure(["architecture Where it stops", "", "box agent as Agent", "box check as Checker", "", "step Send", "  say The agent sends the transfer to the checker.", "  agent -> check: transfer"])}

## Records

### Where is it kept? [menu: Kept]

> In the record.
`;

/** 話題が1つの説明の頁。ヘッダーを持たない */
const ONE_JA =
  "---\nlayout: guide\n---\n\n# 一つの話題\n\n## 止める\n\n### 何を止めるのか\n\n> 送金を止める。\n";

/** 2つのfileを渡せる Nodeの入口の`exportPage` */
type PairExport = (
  files: string | readonly string[],
  options?: { outDir?: string },
) => Promise<PageExport>;

/** mdを一時のdirに書いて書き出し、HTMLの字を返す。`pair`を渡すと2つの言葉の1組で書き出す。書き出せない時は判定の文で落とし、undefined を返す */
async function exportGuide(
  name: string,
  files: Readonly<Record<string, string>>,
  pair = false,
): Promise<string | undefined> {
  const exportPage = (await exportPageTool()) as unknown as PairExport | undefined;
  if (!exportPage) return undefined;
  const root = tempDir(name);
  writeFiles(root, files);
  const md = Object.keys(files).map((file) => join(root, file));
  const path = expectWritten(await exportPage(pair ? md : (md[0] ?? "")));
  return path === "" ? undefined : readFileSync(path, "utf8");
}

/** 書き出したHTMLの、見えている所に置いた明暗の切り替えの釦。ヘッダーか左の目次の中の、切り替えの名前を持つ釦を読む */
function switchOf(
  html: string | undefined,
): { label: string | null; inHead: boolean; inMenu: boolean } | null {
  if (!html) return null;
  const doc = new JSDOM(html).window.document;
  const names: readonly string[] = [
    LABELS.ja.dark,
    LABELS.ja.light,
    LABELS.en.dark,
    LABELS.en.light,
  ];
  const button = [...doc.querySelectorAll("body > header button, body > .pg-wrap button")].find(
    (b) => names.includes(b.getAttribute("aria-label") ?? ""),
  );
  return button
    ? {
        label: button.getAttribute("aria-label"),
        inHead: button.closest("header.pg-head") !== null,
        inMenu: button.closest("nav.pg-menu") !== null,
      }
    : null;
}

/** 2つの言葉の頁の、もう一方の言葉の中身 (`template#pg-lang-other`) に置いた切り替えの釦の名前 */
function otherSwitchLabel(html: string | undefined): string | null {
  if (!html) return null;
  const doc = new JSDOM(html).window.document;
  const other = doc.querySelector<HTMLTemplateElement>("template#pg-lang-other");
  const names: readonly string[] = [
    LABELS.en.dark,
    LABELS.en.light,
    LABELS.ja.dark,
    LABELS.ja.light,
  ];
  const button = [...(other?.content.querySelectorAll("header.pg-head button") ?? [])].find((b) =>
    names.includes(b.getAttribute("aria-label") ?? ""),
  );
  return button?.getAttribute("aria-label") ?? null;
}

/**
 * 頁の明暗の今の形。頁の地と字の明るさ (0から1)、見えている図ごとの種類 (止め絵は`still`、再生する図は`live`) と図の地 (`--bg`) と字 (`--ink`) と帯の枠の地の明るさ、
 * 根の`data-theme`、見えている切り替えの釦の名前を読む。図の色は図の SVG に色の変数を塗った四角を一時に足して読む
 */
const themeState = (page: Page) =>
  page.evaluate(() => {
    const vis = (el: Element | null): boolean =>
      el !== null && (el as HTMLElement).checkVisibility();
    const lum = (color: string): number => {
      const [r = 0, g = 0, b = 0] = (color.match(/[\d.]+/gu) ?? []).map(Number);
      const scale = color.startsWith("color(") ? 1 : 255;
      return Math.round(((0.2126 * r + 0.7152 * g + 0.0722 * b) / scale) * 100) / 100;
    };
    const figures = [...document.querySelectorAll<HTMLElement>(".dragon-figure")]
      .filter(vis)
      .map((f) => {
        // 再生する図は帯の釦の絵も svg で描くので、一番広い svg を図の本体として読む
        const area = (el: Element): number =>
          el.getBoundingClientRect().width * el.getBoundingClientRect().height;
        const svg = [
          ...(f.querySelector(".dragon-frame")?.shadowRoot ?? f).querySelectorAll(
            'svg[data-dragon="figure"]',
          ),
        ].sort((a, b) => area(b) - area(a))[0];
        if (!svg) return { kind: "none", bg: -1, ink: -1, frame: null };
        const probe = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        probe.setAttribute("style", "fill:var(--bg);stroke:var(--ink)");
        svg.appendChild(probe);
        const style = getComputedStyle(probe);
        // 帯つきの図は、帯の枠の地の明るさも読む
        const frame = f.querySelector<HTMLElement>(".dragon-frame");
        const out = {
          kind: f.classList.contains("dragon-still") ? "still" : "live",
          bg: lum(style.fill),
          ink: lum(style.stroke),
          frame: frame ? lum(getComputedStyle(frame).backgroundColor) : null,
        };
        probe.remove();
        return out;
      });
    const names = ["ダークにする", "ライトにする", "Switch to dark", "Switch to light"];
    const button = [...document.querySelectorAll("button")].find(
      (b) => vis(b) && names.includes(b.getAttribute("aria-label") ?? ""),
    );
    const body = getComputedStyle(document.body);
    return {
      theme: document.documentElement.getAttribute("data-theme"),
      page: { bg: lum(body.backgroundColor), ink: lum(body.color) },
      figures,
      label: button?.getAttribute("aria-label") ?? null,
    };
  });

type Theme = Awaited<ReturnType<typeof themeState>>;

/** 頁と図が全てライトか。地は明るく、字は暗い */
const allLight = (s: Theme): boolean =>
  s.page.bg > 0.5 &&
  s.page.ink < 0.5 &&
  s.figures.length > 0 &&
  s.figures.every((f) => f.bg > 0.5 && f.ink < 0.5 && (f.frame === null || f.frame > 0.5));
/** 頁と図が全てダークか。地は暗く、字は明るい */
const allDark = (s: Theme): boolean =>
  s.page.bg < 0.5 &&
  s.page.ink > 0.5 &&
  s.figures.length > 0 &&
  s.figures.every((f) => f.bg < 0.5 && f.ink > 0.5 && (f.frame === null || f.frame < 0.5));

/** 頁と図の明暗を、件で読む形に縮める。`light`、`dark`、混ざった時は`mixed` */
const look = (s: Theme | undefined): string =>
  !s ? "missing" : allLight(s) ? "light" : allDark(s) ? "dark" : "mixed";

/** 見えている図が全て描かれるまで待つ */
const figuresDrawn = (page: Page): Promise<unknown> =>
  page
    .waitForFunction(
      () => {
        const visible = (el: Element): boolean => (el as HTMLElement).checkVisibility();
        if ([...document.querySelectorAll("pre.dragon")].some(visible)) return false;
        const figures = [...document.querySelectorAll(".dragon-figure")].filter(visible);
        return (
          figures.length > 0 &&
          figures.every(
            (f) =>
              (f.querySelector(".dragon-frame")?.shadowRoot ?? f).querySelector("svg") !== null,
          )
        );
      },
      null,
      { timeout: WAIT },
    )
    .catch(() => undefined);

/** 頁の場所の名前を`place`に変え、図が描かれるまで待って明暗を読む */
async function openAt(
  page: Page,
  place: string,
  done: (s: Theme) => boolean = () => true,
): Promise<Theme> {
  await page.evaluate((to) => {
    location.hash = to === "" ? "" : `#${to}`;
  }, place);
  await figuresDrawn(page);
  return readUntil(
    () => themeState(page),
    (s) => s.figures.length > 0 && done(s),
    WAIT,
  );
}

/** 見えている切り替えの釦を押し、`done`が通るまで待って明暗を読む */
async function press(
  page: Page,
  label: string,
  done: (s: Theme) => boolean,
): Promise<Theme | undefined> {
  const button = page.locator(`button[aria-label="${label}"]:visible`);
  if ((await button.count()) === 0) return undefined;
  await button.first().click({ timeout: ACTION_LIMIT_MS });
  await figuresDrawn(page);
  return readUntil(() => themeState(page), done, WAIT);
}

const JA = await atLoad("話題が2つの日本語の説明の頁を書き出す", () =>
  exportGuide("theme-ja", { "notes.md": GUIDE_JA }),
);

/** `files`を置いた所で`notes.html`の頁を開いて`run`を回す */
const onSite = <T>(html: string, run: (page: Page) => Promise<T>) =>
  within(
    withSite({ "notes.html": html }, "notes.html", run, { width: 1200, height: 800 }),
    PAGE_LIMIT_MS,
    "説明の頁の仕事",
  );

/** パソコンの表示をダークにして全体像と章の地図と問いの頁を読み、切り替えを押してダークにし、印刷の形と開き直した後を読んでライトに戻す */
const FLOW = await atLoad(
  "パソコンの表示をダークにした説明の頁で、明暗の切り替えを押し、印刷の形と開き直した後を読む",
  async () => {
    const html = JA.get();
    if (!html) return undefined;
    return onSite(html, async (page) => {
      const step = inOrder();
      const osOver = await step(
        "パソコンの表示をダークにして頁を開き直し、全体像の頁を読む",
        async () => {
          await page.emulateMedia({ colorScheme: "dark" });
          await page.reload({ timeout: ACTION_LIMIT_MS });
          await figuresDrawn(page);
          return readUntil(
            () => themeState(page),
            (s) => s.figures.length > 0,
            WAIT,
          );
        },
      );
      const osMap = await step("1つ目の章の地図の頁を開き、明暗を読む", () =>
        openAt(page, "止める仕組み"),
      );
      const osPage = await step("1つ目の問いの頁を開き、明暗を読む", () =>
        openAt(page, "何を止めるのか"),
      );
      const darkPage = await step("切り替えを押してダークにし、問いの頁の明暗を読む", () =>
        press(page, LABELS.ja.dark, allDark),
      );
      const darkMap = await step("ダークのまま章の地図の頁を開き、明暗を読む", () =>
        openAt(page, "止める仕組み", allDark),
      );
      const darkOver = await step("ダークのまま全体像の頁を開き、明暗を読む", () =>
        openAt(page, "", allDark),
      );
      const printed = await step(
        "ダークのまま印刷の形にして明暗を読み、画面の形に戻して明暗を読む",
        async () => {
          await page.emulateMedia({ media: "print" });
          const paper = await readUntil(() => themeState(page), allLight, WAIT);
          await page.emulateMedia({ media: "screen" });
          const screen = await readUntil(() => themeState(page), allDark, WAIT);
          return { paper, screen };
        },
      );
      const reloaded = await step("頁を開き直し、問いの頁の明暗を読む", async () => {
        await page.goto(`${SITE}notes.html#${encodeURIComponent("何を止めるのか")}`, {
          timeout: ACTION_LIMIT_MS,
        });
        await page.reload({ timeout: ACTION_LIMIT_MS });
        await figuresDrawn(page);
        return readUntil(
          () => themeState(page),
          (s) => s.figures.length > 0 && allDark(s),
          WAIT,
        );
      });
      const back = await step("切り替えをもう一度押してライトに戻し、問いの頁の明暗を読む", () =>
        press(page, LABELS.ja.light, allLight),
      );
      return { osOver, osMap, osPage, darkPage, darkMap, darkOver, printed, reloaded, back };
    });
  },
);

/** 頁の記録を読み書きできない形で頁を開き、切り替えを押してから開き直す */
const NO_STORAGE = await atLoad(
  "頁の記録を読み書きできない形で説明の頁を開き、明暗の切り替えを押してから開き直す",
  async () => {
    const html = JA.get();
    if (!html) return undefined;
    return onSite(html, async (page) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.addInitScript(() => {
        Object.defineProperty(window, "localStorage", {
          configurable: true,
          get() {
            throw new DOMException("blocked", "SecurityError");
          },
        });
      });
      await page.goto(`${SITE}notes.html#${encodeURIComponent("何を止めるのか")}`, {
        timeout: ACTION_LIMIT_MS,
      });
      await page.reload({ timeout: ACTION_LIMIT_MS });
      await figuresDrawn(page);
      await readUntil(
        () => themeState(page),
        (s) => s.figures.length > 0,
        WAIT,
      );
      const pressed = await press(page, LABELS.ja.dark, allDark);
      await page.reload({ timeout: ACTION_LIMIT_MS });
      await figuresDrawn(page);
      const reloaded = await readUntil(
        () => themeState(page),
        (s) => s.figures.length > 0,
        WAIT,
      );
      return { pressed, reloaded, errors };
    });
  },
);

const EN = await atLoad("話題が2つの英語の説明の頁を書き出す", () =>
  exportGuide("theme-en", { "notes.md": GUIDE_EN }),
);
const ONE = await atLoad("話題が1つの説明の頁を書き出す", () =>
  exportGuide("theme-one", { "notes.md": ONE_JA }),
);
const PAIR = await atLoad("日本語と英語の1組の説明の頁を書き出す", () =>
  exportGuide("theme-pair", { "guide.md": GUIDE_JA, "guide.en.md": GUIDE_EN }, true),
);

describe("説明の頁の明暗 (#4086)", () => {
  it("guide-theme-stays-light-on-dark-os", () => {
    const seen = FLOW.get();
    if (!seen) return;
    const over = seen.osOver.get();
    expect(
      over.figures.map((f) => f.kind),
      "全体像の頁に見えている図の種類",
    ).toContain("live");
    expect(
      seen.osMap.get().figures.map((f) => f.kind),
      "章の地図の頁に見えている図の種類",
    ).toContain("still");
    expect(
      seen.osPage.get().figures.map((f) => f.kind),
      "問いの頁に見えている図の種類",
    ).toContain("live");
    expect(
      { over: look(over), map: look(seen.osMap.get()), page: look(seen.osPage.get()) },
      `パソコンの表示がダークの時の、全体像と章の地図と問いの頁の頁と図の明暗 (${JSON.stringify([over, seen.osMap.get(), seen.osPage.get()])})`,
    ).toEqual({ over: "light", map: "light", page: "light" });
  });

  it("guide-theme-switch-turns-page-and-figures-dark", () => {
    const seen = FLOW.get();
    if (!seen) return;
    const dark = seen.darkPage.get();
    expect(dark?.label, "ダークにした後の切り替えの釦の名前").toBe(LABELS.ja.light);
    expect(
      { page: look(dark), map: look(seen.darkMap.get()), over: look(seen.darkOver.get()) },
      `切り替えを押した後の、問いの頁と章の地図と全体像の頁と図の明暗 (${JSON.stringify([dark, seen.darkMap.get(), seen.darkOver.get()])})`,
    ).toEqual({ page: "dark", map: "dark", over: "dark" });
    const back = seen.back.get();
    expect(
      { look: look(back), label: back?.label },
      `もう一度押した後の頁と図の明暗と釦の名前 (${JSON.stringify(back)})`,
    ).toEqual({ look: "light", label: LABELS.ja.dark });
  });

  it("guide-theme-choice-survives-reload", () => {
    const seen = FLOW.get();
    if (!seen) return;
    const reloaded = seen.reloaded.get();
    expect(
      { look: look(reloaded), label: reloaded.label },
      `ダークを選んで開き直した頁の明暗と釦の名前 (${JSON.stringify(reloaded)})`,
    ).toEqual({ look: "dark", label: LABELS.ja.light });
    const blocked = NO_STORAGE.get();
    if (!blocked) return;
    expect(blocked.errors, "頁の記録を読み書きできない頁で出た誤り").toEqual([]);
    expect(look(blocked.pressed), "頁の記録を読み書きできない頁で切り替えを押した後の明暗").toBe(
      "dark",
    );
    expect(look(blocked.reloaded), "頁の記録を読み書きできない頁を開き直した後の明暗").toBe(
      "light",
    );
  });

  it("guide-theme-prints-light", () => {
    const seen = FLOW.get();
    if (!seen) return;
    const { paper, screen } = seen.printed.get();
    expect(
      { paper: look(paper), screen: look(screen) },
      `ダークを選んだ頁の印刷の形と、画面の形に戻した後の明暗 (${JSON.stringify([paper, screen])})`,
    ).toEqual({ paper: "light", screen: "dark" });
  });

  it("guide-theme-switch-in-every-guide", () => {
    expect(switchOf(JA.get()), "話題が2つの日本語の頁の切り替えの釦").toEqual({
      label: LABELS.ja.dark,
      inHead: true,
      inMenu: false,
    });
    expect(switchOf(EN.get()), "話題が2つの英語の頁の切り替えの釦").toEqual({
      label: LABELS.en.dark,
      inHead: true,
      inMenu: false,
    });
    expect(switchOf(ONE.get()), "ヘッダーを持たない話題が1つの頁の切り替えの釦").toEqual({
      label: LABELS.ja.dark,
      inHead: false,
      inMenu: true,
    });
    const pair = PAIR.get();
    expect(switchOf(pair), "2つの言葉を持つ頁の切り替えの釦").toEqual({
      label: LABELS.ja.dark,
      inHead: true,
      inMenu: false,
    });
    expect(otherSwitchLabel(pair), "2つの言葉を持つ頁の英語の中身の切り替えの釦の名前").toBe(
      LABELS.en.dark,
    );
  });
});
