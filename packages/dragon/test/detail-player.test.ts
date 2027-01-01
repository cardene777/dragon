// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/kind-use/architecture";
import "../src/kind-use/tree";
import "../src/blocks/pop/detail-all";
import { detailGlow, glowRows, isDetailArtwork } from "../src/blocks/pop/detail-glow";
import { menuPlace } from "../src/blocks/pop/detail-position";
import { findInfoLogo, infoLogoKey } from "../src/blocks/pop/info-logos";
import { printNotation } from "../src/printer";
import { parseNotation } from "../src/parser";
import { mountDiagram, type Player, type PlayerOptions } from "../src/player";
import { registerReading } from "../src/blocks/reading";
import { reading as leafReading } from "../src/blocks/leaf/read";
import { reading as nodeReading } from "../src/blocks/node/read";

const source = `architecture 注文の流れ
menu: below
group store as 店
box web as 画面
box api as 受付
box stock as 在庫
end
about api: 注文を受け付ける。
step 注文する
  web -> api: 注文
step 在庫を調べる
  api -> stock: 照会
step 返事をする
  stock -> web: 結果
`;

const players: Player[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("ResizeObserver", undefined);
  Object.defineProperty(SVGElement.prototype, "getBBox", {
    configurable: true,
    value: () => ({ x: 0, y: 0, width: 100, height: 60 }),
  });
});
afterEach(() => {
  for (const player of players.splice(0)) player.destroy();
  document.body.replaceChildren();
  Reflect.deleteProperty(SVGElement.prototype, "getBBox");
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function mount(options: PlayerOptions = {}) {
  const parsed = parseNotation(source, { lang: "ja" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const host = document.createElement("div");
  document.body.append(host);
  const player = mountDiagram(host, parsed.diagram, { lang: "ja", ...options });
  players.push(player);
  const panel = host.querySelector<HTMLElement>(".dg-detail-panel")!;
  const view = host.querySelector<HTMLElement>(".dg-detail-view")!;
  const live = host.querySelector<SVGSVGElement>(".dg-frame>svg")!;
  const button = host.querySelector<HTMLButtonElement>('[data-dragon="toggle"]')!;
  return {
    player,
    panel,
    button,
    view,
    host,
    time: () => Number(live.style.getPropertyValue("--at")),
    target: () => live.querySelector('[data-dt-hit="box:api"]')!,
  };
}

const click = (target: Element) =>
  target.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
const key = (target: EventTarget, name: string) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, composed: true }));

it("既定では全体図で止まり、ボタンと方向キーでは再生しない", () => {
  const { player, host, view, panel } = mount();
  expect(host.querySelector(".dg-play button")).toBeNull();
  expect(player.step).toBe(2);
  expect(player.playing).toBe(false);
  key(host.querySelector(".dg-player")!, "ArrowLeft");
  expect(player.step).toBe(2);
  const box = view.shadowRoot!.querySelector('[data-dt-hit="box:api"]')!;
  click(box);
  expect(panel.hidden).toBe(false);
  expect(view.parentElement?.dataset.place).toBe("below");
});

it("menu の記法を保存して読み戻せて、置く側の指定で上書きできる", () => {
  const parsed = parseNotation(source, { lang: "ja" });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  expect(parsed.diagram.menu).toBe("below");
  expect(printNotation(JSON.parse(JSON.stringify(parsed.diagram)))).toContain("menu: below");
  expect(parseNotation(source.replace("menu: below", "menu: above")).ok).toBe(false);
  const { view } = mount({ menu: "inside" });
  expect(view.parentElement?.dataset.place).toBe("inside");
  expect(menuPlace("auto", 1503)).toBe("below");
  expect(menuPlace("auto", 1504)).toBe("right");
});

it("同じ番号は一緒に進み、往復の帰りだけが後になる", () => {
  const make = (key: string, number: number, from: string, to: string) => ({
    key,
    number,
    from,
    to,
  });
  const rows = glowRows([
    make("last", 8, "stock", "queue"),
    make("out", 4, "api", "bank"),
    make("back", 4, "bank", "api"),
    make("other", 4, "api", "db"),
    make("first", 2, "web", "api"),
  ]);
  expect(rows.map((row) => row.map(({ key }) => key))).toEqual([
    ["first"],
    ["out", "other"],
    ["back"],
    ["last"],
  ]);
});

it("透明な線は色を変える対象から外し、線と矢じりを組にして光らせる", () => {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  document.body.append(svg);
  const path = (d: string) => {
    const element = document.createElementNS(ns, "path");
    element.setAttribute("d", d);
    Object.defineProperties(element, {
      getTotalLength: { value: () => 20 },
      getPointAtLength: { value: (at: number) => ({ x: at, y: 0 }) },
    });
    svg.append(element);
    return element;
  };
  const hit = path("M0 0L20 0");
  hit.setAttribute("data-dt-wire-target", "");
  expect(isDetailArtwork(hit)).toBe(false);

  const wires = [
    { key: "out", number: 1, from: "a", to: "b" },
    { key: "back", number: 1, from: "b", to: "a" },
  ];
  const strokes = wires.flatMap(({ key }) => [
    { path: path("M0 0L20 0"), keys: [key], tip: false, blocked: key === "out" },
    { path: path("M17 2L20 0L17 -2"), keys: [key], tip: true },
  ]);
  strokes[0]!.path.setAttribute("stroke-dasharray", "6 4");
  expect(strokes.every(({ path }) => isDetailArtwork(path))).toBe(true);
  const glow = detailGlow(window, strokes, []);
  glow.show(wires);
  vi.advanceTimersByTime(1400);
  expect(svg.querySelectorAll('[data-dt-glow="shaft"]')).toHaveLength(2);
  expect(
    svg
      .querySelector('[data-dt-glow="shaft"][data-dt-glow-edge="out"]')
      ?.getAttribute("stroke-dasharray"),
  ).toBe("6 4");
  const pen = svg.querySelector('[data-dt-glow="pen"][data-dt-glow-edge="out"]');
  expect(pen?.hasAttribute("data-dt-glow-blocked")).toBe(true);
  expect(pen?.hasAttribute("stroke-dasharray")).toBe(false);
  expect(svg.querySelectorAll('[data-dt-glow="tip"]:not([style*="hidden"])')).toHaveLength(2);
  expect(hit.getAttribute("style")).toBeNull();
  glow.clear();
  expect(svg.querySelectorAll("[data-dt-glow],[data-dt-glow-covered]")).toHaveLength(0);
});

describe("再生中の図の説明", () => {
  it("途中の止め絵から説明を開き、図の外でEscapeを押すと元の時刻へ戻る", () => {
    const { player, panel, button, view, target, time } = mount({
      pausedAt: 1,
      controls: "single",
    });
    const held = time();
    click(target());
    expect(panel.hidden).toBe(false);
    expect(panel.getAttribute("aria-label")).toBe("受付");
    expect(view.closest<HTMLElement>(".dg-detail")?.hidden).toBe(false);
    key(document.body, "Escape");
    expect(panel.hidden).toBe(true);
    expect(view.closest<HTMLElement>(".dg-detail")?.hidden).toBe(true);
    expect(player.step).toBe(1);
    expect(time()).toBe(held);
    expect(button.getAttribute("aria-label")).toBe("続ける");
  });

  it("再生中に押すとその時刻で止まり、説明を閉じても再生を始めない", () => {
    const { player, panel, button, target, time } = mount({ controls: "single" });
    button.click();
    vi.advanceTimersByTime(650);
    click(target());
    const held = time();
    expect(held).toBeCloseTo(0.65);
    expect(panel.hidden).toBe(false);
    expect(player.playing).toBe(false);
    key(document.body, "Escape");
    vi.advanceTimersByTime(500);
    expect(time()).toBe(held);
    expect(player.playing).toBe(false);
    button.click();
    expect(player.playing).toBe(true);
    expect(time()).toBe(held);
  });

  it("キーボードで段を送り、箱から説明を開き、再生の釦で閉じて続ける", () => {
    const { player, panel, button, host, target, time } = mount({ controls: "single" });
    expect(host.querySelectorAll(".dg-play button")).toHaveLength(1);
    expect(button.getAttribute("aria-label")).toBe("動かす");
    key(button, "Home");
    expect(player.step).toBe(0);
    key(button, "ArrowRight");
    expect(player.step).toBe(1);
    const held = time();
    key(target(), "Enter");
    expect(panel.hidden).toBe(false);
    button.click();
    expect(panel.hidden).toBe(true);
    expect(time()).toBe(held);
    expect(button.getAttribute("aria-label")).toBe("止める");
    vi.advanceTimersByTime(30_000);
    expect(button.getAttribute("aria-label")).toBe("動かす");
    button.click();
    expect(time()).toBe(0);
  });

  it("4つの釦を選んだ頁では今までの操作を使える", () => {
    const { host, player, button } = mount({ controls: "full" });
    expect(
      [...host.querySelectorAll<HTMLElement>(".dg-play button")].map((b) => b.dataset.dragon),
    ).toEqual(["restart", "prev", "toggle", "next"]);
    host.querySelector<HTMLButtonElement>('[data-dragon="restart"]')!.click();
    host.querySelector<HTMLButtonElement>('[data-dragon="next"]')!.click();
    expect(player.step).toBe(1);
    button.click();
    expect(player.playing).toBe(true);
  });
});

it("ロゴは名前全体で照合し、接頭辞と区切り文字を揃える", () => {
  const uri = "data:image/svg+xml,%3Csvg%2F%3E";
  const logos = { awssqs: uri, ethereum: uri, googleads: uri };
  for (const name of ["Amazon SQS", "aWs_S.Q-S", "SQS", "ERC-721", "EVM", "Google 広告"])
    expect(findInfoLogo(logos, name)).toBe(uri);
  expect(infoLogoKey("Google 広告")).toBe("googleads");
  expect(findInfoLogo(logos, "SQSキュー")).toBeUndefined();
});

it("閲覧者の選択が記法より優先され、ほかの図にもその場で反映される", () => {
  const a = mount();
  const b = mount();
  for (const diagram of [a, b])
    click(diagram.view.shadowRoot!.querySelector('[data-dt-hit="box:api"]')!);
  const right = a.panel.querySelector<HTMLButtonElement>('[data-menu-place="right"]')!;
  right.focus();
  click(right);
  expect(document.activeElement).toBe(right);
  expect(right.getAttribute("aria-pressed")).toBe("true");
  expect(b.view.parentElement?.dataset.place).toBe("right");
  click(a.panel.querySelector('[data-menu-place="below"]')!);
  window.localStorage?.removeItem("dragon-menu-place");
});

it("keeps classic tree stamps visible and opens handwritten tree details", () => {
  const text = `tree Teams
box Prize [note: Original note]
strip Progress: Status
step Teams
  say Set up the teams.
  leaf Design
  leaf Delivery
  node Company of Design, Delivery
step Result
  say Pick the team.
  Design -> Company [tag: Design]
  set Status: Done [tag: Done]
  note Prize: Delivered note`;
  registerReading("leaf", leafReading);
  registerReading("node", nodeReading);
  const parsed = parseNotation(text);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  for (const design of ["classic", "handwritten"] as const) {
    const host = document.createElement("div");
    document.body.append(host);
    players.push(mountDiagram(host, parsed.diagram, { design, controls: "none" }));
    const view = host.querySelector(".dg-detail-view")!.shadowRoot!;
    const classicStamp = view.querySelector("[data-stamped]");
    if (design === "classic") {
      expect(classicStamp).not.toBeNull();
      expect(classicStamp?.hasAttribute("data-dt-result")).toBe(false);
    } else {
      expect(classicStamp).toBeNull();
      expect(view.textContent).toContain("Original note");
      expect(view.textContent).not.toContain("Delivered note");
      click(view.querySelector('[data-dt-hit="box:Design"]')!);
      expect(host.querySelector<HTMLElement>(".dg-detail-panel")?.hidden).toBe(false);
    }
  }
});
