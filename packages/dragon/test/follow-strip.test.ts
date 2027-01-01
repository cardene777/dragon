// @vitest-environment jsdom
/**
 * 寄って追う図の値の表を、窓と全体図の下に置く (#3270)。
 *
 * 表は図の一番下に在り、窓は動く物を追うので、値が変わる段でも表が窓に入らなかった。
 * 窓より広い表は最後の段でも右側が窓の外に出て、OAuth の見本は画面の幅 1280px でも最後の欄を読めなかった。
 * 全体図を窓の外へ出した (#3042) のと同じ理由で、表も窓の外に置き、窓は表を除いた図の中だけを動く。
 * 位置は SVG の値から読む。jsdom は配置を測れないが、表と窓は図の座標でそのまま書かれている。
 */
import { afterEach, describe, expect, it } from "vitest";
import { atLoad } from "./at-load";
import { exampleJson } from "./diagram-support";
import {
  CLASSIC_FOLLOW,
  type Diagramish,
  type Placed,
  place,
  releasePlaced,
} from "./follow-support";
import { draw, type Player, type Rect } from "./render-support";
import "../src/kind-use/architecture";
import "../src/kind-use/git";
import "../src/kind-use/lineup";
import "../src/kind-use/sequence";
import "../src/kind-use/state";
import "../src/kind-use/time";
import "../src/kind-use/tree";

/** 表を持つ見本。原本の `strip` を持つ物を全て挙げる */
const WITH_STRIP = ["oauth", "payment", "ccip", "finality", "withdraw", "merkle", "order", "rebase", "merge"] as const;
/** 携帯の幅と、幅 1024px と 1280px の画面の見本の枠の幅 */
const FRAMES = [321, 565, 778] as const;
/** 編集画面の幅 390px (携帯) と 860px (記法と並べた時) の、図の枠の幅 */
const WIDTHS = [390, 560] as const;
/** 表の内側の左の余白 (`LOOK.strip.pad`) */
const PAD = 12;
/** 欄が 1 行に収まる枠の幅 */
const ROOMY = 1200;

/**
 * 表を持たない見本の、窓の幅と高さと図の幅と高さ。`faff7039` の時の値で、枠の幅ごとに `[窓の幅, 窓の高さ, 図の幅, 図の高さ]` を並べる。
 * 表を持たない図の窓は、この課題で変えない。
 * 入札の図 (`auction`) は卓の形 (#3351) で、横に並べると箱の名前が読めない幅 390 と 560 の枠では縦に組んだ幅 372 の図を寄って追う
 * retry は 390 と 560 のどちらも、頭の箱の下から図の下端までが頭の列の下の残りより低いので、窓を 320 から 316 に詰め、頭の列の下に図の頭の箱の下の縁を映さない (#3834)
 */
const NO_STRIP: Record<string, Record<number, [number, number, number, number]>> = {
  api: { 390: [390, 306, 390, 457], 560: [440, 306, 440, 465] },
  auction: { 390: [372, 320, 372, 320], 560: [372, 320, 450, 320] },
  retry: { 390: [255.8, 316, 256, 316], 560: [255.8, 316, 379, 316] },
  wallet: { 390: [390, 320, 390, 465], 560: [560, 387, 560, 540] },
};

/** 電話の幅の枠。全体図を出す枠の幅の下限 (`LOOK.follow.narrow`、440px) より狭い */
const PHONE_FRAMES = [360, 390, 430] as const;
/** 窓と表の間 (`LOOK.mini.inset`) */
const INSET = 12;

/**
 * 表を持つ見本を電話の幅の枠に置いた時の、窓の幅と高さ。`5e84321b` の時の値で、全体図を出さなくしても変えない (#3274)。
 * payment は段 4 で一番右の箱の右で走り出しを待つ札「webhook」にも図の枠の余白を取り、図の幅が 404 から 413.1 になった (#3515)。
 * withdraw は、箱の形の区間の札を棒から離すため段の並びを札の半分だけ下げて図が 8px 伸びた値 (#3526)
 */
const PHONE_WINDOW: Record<string, Record<number, [number, number]>> = {
  oauth: { 360: [360, 320], 390: [390, 320], 430: [430, 322.5] },
  payment: { 360: [360, 320], 390: [390, 320], 430: [413.1, 320] },
  ccip: { 360: [360, 320], 390: [390, 320], 430: [430, 322.5] },
  finality: { 360: [360, 320], 390: [390, 320], 430: [430, 322.5] },
  withdraw: { 360: [360, 205.1], 390: [390, 205.1], 430: [430, 205.1] },
  merkle: { 360: [360, 320], 390: [390, 320], 430: [430, 322.5] },
  order: { 360: [360, 320], 390: [390, 320], 430: [430, 322.5] },
  rebase: { 360: [360, 320], 390: [390, 320], 430: [430, 322.5] },
  merge: { 360: [360, 320], 390: [390, 320], 430: [430, 322.5] },
};

/**
 * 表を持つ見本を全体図を出す幅の枠に置いた時の、図の幅と高さ。`5e84321b` の時の値。
 * ccip は段 13 の線を箱と囲みの枠から余白だけ離して囲みが伸び、finality は区間の札を棒から離して段の並びが下がった値 (#3526)。
 * ccip は段 10 の名前を囲みの枠線から離して置くために帯の間が広がった値 (#3554)。
 * ccip の 560px は、等幅の字の … を普通の字の ... の幅で測り (Tracelyth #236)、値の表の欄の並びが変わった値 (#3761)
 */
const WIDE_FIGURE: Record<string, Record<number, [number, number]>> = {
  ccip: { 560: [560, 709], 778: [778, 725] },
  finality: { 560: [560, 732], 778: [728, 818] },
  order: { 560: [560, 683], 778: [778, 732] },
};

interface LaidStrip extends Rect {
  fields: { name: string; x: number; y: number; w: number }[];
  /** 状態遷移図の通った状態の欄。名前は欄の名前と同じ形で描かれる */
  trail?: { title: string; w: number };
}

const players: Player[] = [];
let restore: (() => void) | undefined;

afterEach(() => {
  for (const player of players.splice(0)) player.destroy();
  restore?.();
  restore = undefined;
  releasePlaced();
});

/** 図の中の四角の位置と大きさを、書かれた値から読む */
function rectOf(root: ParentNode, selector: string): Rect {
  const el = root.querySelector(selector);
  expect(el, `${selector} が図に無い`).not.toBeNull();
  const n = (attr: string): number => Number(el?.getAttribute(attr));
  return { x: n("x"), y: n("y"), w: n("width"), h: n("height") };
}

/** 図の座標で描かれた欄の名前。`x` と `y` は字の左端と基準線 */
function fieldNames(root: ParentNode): { name: string; x: number; y: number }[] {
  return [...root.querySelectorAll(".dg-fl")].map((el) => ({ name: el.textContent ?? "", x: Number(el.getAttribute("x")), y: Number(el.getAttribute("y")) }));
}

const stripOf = (layout: unknown): LaidStrip => {
  const strip = (layout as { strip?: LaidStrip }).strip;
  expect(strip, "図の配置に表が無い").toBeDefined();
  return strip as LaidStrip;
};

/** 枠の幅と見える高さを決めて、高さに収める寄って追う図を置く */
function mountFitted(file: string, width: number, height: number): SVGSVGElement {
  const proto = HTMLElement.prototype;
  Object.defineProperty(proto, "clientHeight", {
    configurable: true,
    get(this: HTMLElement) {
      return this.classList.contains("dg-frame") ? height : 0;
    },
  });
  restore = () => {
    delete (proto as { clientHeight?: number }).clientHeight;
  };
  const host = document.createElement("div");
  Object.defineProperty(host, "clientWidth", { value: width });
  document.body.appendChild(host);
  const diagram = { ...(structuredClone(exampleJson(file)) as Diagramish), view: "follow" };
  players.push(draw("mountDiagram")(host, diagram, { ...CLASSIC_FOLLOW, fitHeight: true }));
  const svg = host.querySelector<SVGSVGElement>('svg[data-dragon="figure"]');
  expect(svg, `${file} を描けない`).not.toBeNull();
  return svg as SVGSVGElement;
}

// 表を持つ見本を枠の幅ごとに件の中で置くと、混んだ機械で 1 件の上限 (10 秒) を超えた (#3738)。
// file を読み込む段で置いて片付け、件は置いた図を読む。片付けは図を置き場から外すだけで、図の中身は残る。キーは `見本 枠の幅`
const PLACED = await atLoad("表を持つ見本を枠の幅ごとに置く", () => {
  const at = (names: readonly string[], widths: readonly number[]): Map<string, Placed> =>
    new Map(names.flatMap((name) => widths.map((width): [string, Placed] => [`${name} ${width}`, place(name, `${name}.json`, width)])));
  const placed = { frames: at(WITH_STRIP, FRAMES), phones: at([...new Set([...WITH_STRIP, ...Object.keys(PHONE_WINDOW)])], PHONE_FRAMES) };
  releasePlaced();
  return placed;
});

describe("寄って追う図の値の表を窓の外に置く (#3270)", () => {
  it("follow-strip-whole-in-figure", () => {
    const out: string[] = [];
    for (const name of WITH_STRIP) {
      for (const width of FRAMES) {
        const placed = PLACED.get().frames.get(`${name} ${width}`) as Placed;
        const label = `${name} / 枠の幅 ${width}px`;
        const figureWidth = Number(placed.figure.getAttribute("width"));
        const table = rectOf(placed.figure, ".dg-strip");
        if (table.x < 0 || table.x + table.w > figureWidth) out.push(`${label} の表が図の幅 ${figureWidth}px から外れる (${table.x} から ${table.x + table.w})`);
        const strip = stripOf(placed.layout);
        const laid = [...strip.fields, ...(strip.trail ? [{ name: strip.trail.title, w: strip.trail.w }] : [])];
        const drawn = fieldNames(placed.figure);
        expect(drawn.length, `${label} の欄の数が配置と違う`).toBe(laid.length);
        for (const field of drawn) {
          const w = laid.find((f) => f.name === field.name)?.w ?? Number.POSITIVE_INFINITY;
          if (field.x < table.x || field.x + w > table.x + table.w) out.push(`${label} の欄 ${field.name} が表の横から外れる`);
          if (field.y < table.y || field.y > table.y + table.h) out.push(`${label} の欄 ${field.name} が表の縦から外れる`);
        }
      }
    }
    expect(out, "表か欄が図の幅の外に在る").toEqual([]);
  });

  it("follow-strip-below-window", () => {
    for (const name of ["oauth", "ccip"]) {
      for (const width of WIDTHS) {
        const { figure } = place(name, `${name}.json`, width);
        const label = `${name} / 枠の幅 ${width}px`;
        expect(figure.querySelector('g[clip-path^="url(#dg-vp-"] .dg-strip'), `${label} の表が窓の中身と一緒に動く`).toBeNull();
        const table = rectOf(figure, ".dg-strip");
        const win = rectOf(figure, ".dg-vp-frame");
        expect(table.y, `${label} の表が窓に重なる`).toBeGreaterThanOrEqual(win.y + win.h);
        if (figure.querySelector(".dg-mm-bg")) {
          const overview = rectOf(figure, ".dg-mm-bg");
          expect(table.y, `${label} の表が全体図に重なる`).toBeGreaterThanOrEqual(overview.y + overview.h);
        }
      }
    }
  });

  it("follow-window-stops-above-strip", () => {
    const out: string[] = [];
    for (const name of WITH_STRIP) {
      for (const width of FRAMES) {
        const placed = PLACED.get().frames.get(`${name} ${width}`) as Placed;
        const bottom = stripOf(placed.layout).y;
        for (let s = 0; s < placed.steps; s++) {
          const win = placed.windowAt(s);
          if (win.y + win.h > bottom + 0.01) out.push(`${name} / 枠の幅 ${width}px / 段 ${s + 1} の窓が表の無い図の下端 ${bottom} を超える (${win.y + win.h})`);
        }
        // 全体図は、窓が動く範囲だけを映す
        if (placed.figure.querySelector(".dg-mm-world")) {
          const world = rectOf(placed.figure, ".dg-mm-world");
          if (Math.abs(world.h / world.w - bottom / placed.layout.width) > 0.01) out.push(`${name} / 枠の幅 ${width}px の全体図が表の無い図の比でない`);
        }
      }
    }
    expect(out, "窓か全体図が表の在った所まで映す").toEqual([]);
  });

  it("follow-strip-fits-height", () => {
    const cases = [
      ["oauth", 560, 500],
      ["ccip", 560, 700],
      ["ccip", 390, 800],
    ] as const;
    for (const [name, width, height] of cases) {
      const svg = mountFitted(`${name}.json`, width, height);
      const label = `${name} / 枠 ${width} × ${height}px`;
      const table = rectOf(svg, ".dg-strip");
      expect(Number(svg.getAttribute("height")), `${label} の図が見える高さを超える`).toBeLessThanOrEqual(height);
      expect(table.y + table.h, `${label} の表が見える高さの外に出る`).toBeLessThanOrEqual(height);
    }
  });

  it("follow-strip-wraps-by-width", () => {
    const roomy = place("oauth", "oauth.json", ROOMY).figure;
    const inOneRow = fieldNames(roomy);
    const title = roomy.querySelector(".dg-sh");
    expect(new Set(inOneRow.map((f) => f.y)).size, "広い枠で欄が 1 行に収まらない").toBe(1);
    expect(inOneRow[0]?.x, "広い枠で欄が題の右に並ばない").toBeGreaterThan(Number(title?.getAttribute("x")));

    const narrow = place("oauth", "oauth.json", FRAMES[0]).figure;
    const stacked = fieldNames(narrow);
    const table = rectOf(narrow, ".dg-strip");
    const narrowTitle = narrow.querySelector(".dg-sh");
    expect(new Set(stacked.map((f) => f.y)).size, "狭い枠で欄が折り返さない").toBeGreaterThan(1);
    // 表の四角は 0.5px 内側に書かれる
    expect(stacked[0]?.x, "狭い枠で欄が左端から始まらない").toBeCloseTo(table.x - 0.5 + PAD, 1);
    expect(stacked[0]?.y, "狭い枠で欄が題の下に並ばない").toBeGreaterThan(Number(narrowTitle?.getAttribute("y")));
  });

  it("follow-strip-step-badge-on-strip", () => {
    // Gitのブランチ図は、表の値だけが変わる段の番号の丸を表の隅に置く
    const source = structuredClone(exampleJson("rebase.json")) as Diagramish;
    const steps = source.steps as Diagramish[];
    steps.push({ title: "値だけ変える", body: "表の値だけが変わる。", events: [{ type: "strip", field: "HEAD", value: "feature" }] });
    const placed = place("rebase", source, FRAMES[1]);
    const last = placed.steps - 1;
    const dot = placed.badgeAt(last);
    const table = rectOf(placed.figure, ".dg-strip");
    expect(dot.x - dot.r, "番号の丸の左が図の端で切れる").toBeGreaterThanOrEqual(0);
    expect(dot.x, "番号の丸が表の横から外れる").toBeGreaterThanOrEqual(table.x);
    expect(dot.x, "番号の丸が表の横から外れる").toBeLessThanOrEqual(table.x + table.w);
    expect(dot.y, "番号の丸が表の縦から外れる").toBeGreaterThanOrEqual(table.y);
    expect(dot.y, "番号の丸が表の縦から外れる").toBeLessThanOrEqual(table.y + table.h);
    expect(placed.figure.querySelector(`g[clip-path^="url(#dg-vp-"] g.dg-bd[data-step="${last}"]`), "番号の丸が窓の中身と一緒に動く").toBeNull();
    expect(placed.windowAt(last), "表の値だけが変わる段で窓が動く").toEqual(placed.windowAt(last - 1));
  });

  it("fixed-figure-keeps-strip-in-figure", () => {
    for (const name of WITH_STRIP) {
      const { svg, layout } = draw("renderDiagram")(exampleJson(`${name}.json`), CLASSIC_FOLLOW);
      const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
      const laid = stripOf(layout);
      const table = rectOf(doc, ".dg-strip");
      // 図の値は小数第 1 位に丸めて書かれる
      expect(table.x, `${name} の止めて見せる図の表の左端が変わった`).toBeCloseTo(laid.x + 0.5, 1);
      expect(table.y, `${name} の止めて見せる図の表の上端が変わった`).toBeCloseTo(laid.y + 0.5, 1);
      expect(table.w, `${name} の止めて見せる図の表の幅が変わった`).toBeCloseTo(laid.w - 1, 1);
      expect(table.h, `${name} の止めて見せる図の表の高さが変わった`).toBeCloseTo(laid.h - 1, 1);
    }
  });

  it("follow-no-strip-window-kept", () => {
    for (const [name, sizes] of Object.entries(NO_STRIP)) {
      for (const width of WIDTHS) {
        const { figure } = place(name, `${name}.json`, width);
        const win = rectOf(figure, 'clipPath[id^="dg-vp-"] rect');
        const size = [win.w, win.h, Number(figure.getAttribute("width")), Number(figure.getAttribute("height"))];
        expect(size, `${name} / 枠の幅 ${width}px の窓か図の大きさが変わった`).toEqual(sizes[width]);
      }
    }
  });
});

describe("電話の幅では、表を持つ寄って追う図に全体図を出さない (#3274)", () => {
  it("follow-strip-narrow-drops-overview", () => {
    const out: string[] = [];
    for (const name of WITH_STRIP) {
      for (const width of PHONE_FRAMES) {
        const { figure } = PLACED.get().phones.get(`${name} ${width}`) as Placed;
        const label = `${name} / 枠の幅 ${width}px`;
        if (figure.querySelector(".dg-mm-bg, .dg-mm-world, .dg-mm-vp, .dg-mm-t")) out.push(`${label} に全体図が在る`);
        // 表の四角は 0.5px 内側に書かれる。図の高さは端数を切り上げて書く
        const win = rectOf(figure, 'clipPath[id^="dg-vp-"] rect');
        const table = rectOf(figure, ".dg-strip");
        if (Math.abs(table.y - 0.5 - (win.h + INSET)) > 0.01) out.push(`${label} の表が窓の 12px 下に無い (${table.y - 0.5})`);
        const height = Number(figure.getAttribute("height"));
        if (height !== Math.ceil(table.y - 0.5 + table.h + 1)) out.push(`${label} の図の高さ ${height} が窓と表の高さでない`);
      }
    }
    expect(out, "電話の幅で全体図が場所を取る").toEqual([]);
  });

  it("follow-strip-narrow-keeps-window", () => {
    for (const [name, sizes] of Object.entries(PHONE_WINDOW)) {
      for (const width of PHONE_FRAMES) {
        const { figure } = PLACED.get().phones.get(`${name} ${width}`) as Placed;
        const win = rectOf(figure, 'clipPath[id^="dg-vp-"] rect');
        expect([win.w, win.h], `${name} / 枠の幅 ${width}px の窓の大きさが変わった`).toEqual(sizes[width]);
      }
    }
  });

  it("follow-strip-wide-keeps-overview", () => {
    for (const [name, sizes] of Object.entries(WIDE_FIGURE)) {
      for (const width of [560, 778]) {
        const { figure } = place(name, `${name}.json`, width);
        expect(figure.querySelector(".dg-mm-bg"), `${name} / 枠の幅 ${width}px に全体図が無い`).not.toBeNull();
        const size = [Number(figure.getAttribute("width")), Number(figure.getAttribute("height"))];
        expect(size, `${name} / 枠の幅 ${width}px の図の大きさが変わった`).toEqual(sizes[width]);
      }
    }
  });
});
