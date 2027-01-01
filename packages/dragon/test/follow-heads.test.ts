// @vitest-environment jsdom
/**
 * 寄って追うシーケンス図で、頭の箱の列を窓の上端に貼る (#3118)。
 *
 * 頭の箱は図の上端に、段の線は図の下の方に在り、窓に両方は入らない。頭の箱の字の書き換えが窓の外で起き、見えなかった。
 * 頭の列を窓の上端に貼り、窓が横に動く時だけ一緒に動かす。線は頭の列の下の残りの高さで真ん中に見せる。
 * 頭の列は窓を切り抜く部品の中の `.dg-hd` で、地の四角 `.dg-hd-bg` の高さが頭の列の高さ、横に動かす部品が `.dg-hd > .dg-a`。
 * 頭の列の頭の箱は、アイコンを外した名前と下の字の 2 段にして、線を見せる高さを広げる (#3120)。
 * 窓の横の全体図の四角は、頭の列の下の線を見せる所だけを囲む (#3122)。
 * 窓が図の高さを全部見せる短いシーケンス図は頭の列を貼らず、図の頭の箱をそのまま見せ、箱の行を 2 重に映さない (#3834)。
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { api, exampleJson } from "./diagram-support";
import {
  CLASSIC_FOLLOW,
  type Diagramish,
  overflow,
  place,
  type Placed,
  releasePlaced,
  round,
} from "./follow-support";
import { draw } from "./render-support";
import "../src/kind-use/architecture";
import "../src/kind-use/sequence";
import "../src/render/look-all";

/** 編集画面の幅 390px (携帯) と 860px (記法と並べた時) の、図の枠の幅 */
const WIDTHS = [390, 560] as const;
/** oauth で頭の字が書き換わる段 (0 から数える) と、書き換わる箱と、書き換わった字 */
const SWAPS: [number, string, string][] = [
  [8, "アプリ", "トークンを持つ"],
  [10, "API", "データを返した"],
  [11, "ブラウザ", "ログイン済み"],
];
/**
 * oauth の頭の字が書き換わらない段で、窓が止まる左上 (図の上の位置)。
 * 頭の列の下の残りの高さで線を真ん中に見せる位置で、頭の列の高さの半分 (28px) だけ上に寄り、
 * 図の頭の箱の下 (図の上から 96px) から線を見せ始める位置と、図の下端で止まる。
 * 2 段の頭の列を貼る試しの形 (#3120) で、枠の幅ごとに測った `[段, x, y]`。
 * シーケンス図の行を詰めた形 (#3177) で測り直した。線が上に寄った分だけ窓も上で止まる。
 * 560px は図が低くなって右の全体図が太り、窓が 28px ほど狭くなるので、窓の左端が 14px ほど右へずれる。
 * 560px の段 10 は、窓が表を除いた図の下端で止まる高さ (#3270)
 * 一番左の箱の左に留まる札「challenge」にも図の枠の余白を取り、図の中身が 13.7px 右へ寄ったので、段 1 の外の窓の左端も 13.7px 右へずれた (#3515)
 * 等幅の字の … を普通の字の ... の幅で測るので (Tracelyth #236)、560px の段 1 の外の窓の左端が 1.43px 右へずれた (#3761)
 * 横の位置は承認済みの fix-40 の配布物で測り直した。段の高さは変わっていない。
 */
const UNDER: Record<number, [number, number, number][]> = {
  390: [
    [1, 0, 40],
    [2, 113.2, 40],
    [3, 53.93, 40],
    [4, 55.43, 119],
    [5, 55.43, 209],
    [6, 116, 281],
    [7, 133.93, 317],
    [8, 276.17, 368],
    [10, 204.69, 452],
  ],
  560: [
    [1, 0, 40],
    [2, 112.03, 40],
    [3, 52.76, 40],
    [4, 54.26, 69],
    [5, 54.26, 159],
    [6, 114.83, 231],
    [7, 132.76, 267],
    [8, 275, 318],
    [10, 203.51, 392],
  ],
};
/** 頭の列の高さと、頭の列の頭の箱の高さ (#3120) */
const STRIP_H = 56;
const HEAD_H = 40;
/** 枠の幅ごとの、頭の列の下の線を見せる高さ (#3120) */
const LINE_ROOM: Record<number, number> = { 390: 264, 560: 364 };

/**
 * 段 4 で線を 6 本引くシーケンス図。段 4 の線と札の並び (312px) は、頭の列の下の残りの高さ (224px) より高く、窓の高さ (320px) より低い。
 * 丸を窓に入れるかを窓の高さ全部で見ると、段 4 の丸が頭の列に隠れる
 */
const send = (from: string, to: string, label: string): Diagramish => ({ type: "edge", from, to, label, carry: { kind: "envelope" } });
const TALL: Diagramish = {
  version: 1,
  kind: "sequence",
  title: "1 段で線を 6 本引く",
  boxes: [
    { id: "A", name: "受け付け", color: "blue" },
    { id: "B", name: "仲立ち", color: "violet" },
    { id: "C", name: "台帳", color: "green" },
  ],
  steps: [
    { title: "頼む", body: "受け付けが仲立ちに頼む。", events: [send("A", "B", "頼む")] },
    { title: "記す", body: "仲立ちが台帳に記す。", events: [send("B", "C", "記す")] },
    { title: "返す", body: "台帳が受け付けに返す。", events: [send("C", "A", "返す")] },
    {
      title: "まとめて送る",
      body: "受け付けと仲立ちと台帳が 6 件をまとめて送り合う。",
      events: [send("A", "B", "1 件目"), send("B", "C", "2 件目"), send("C", "B", "3 件目"), send("B", "A", "4 件目"), send("A", "B", "5 件目"), send("B", "C", "6 件目")],
    },
    { title: "確かめる", body: "台帳が仲立ちに確かめる。", events: [send("C", "B", "確かめる")] },
    { title: "終える", body: "仲立ちが受け付けに終わりを返す。", events: [send("B", "A", "終える")] },
  ],
  sequence: { lifelines: ["A", "B", "C"] },
};

afterEach(releasePlaced);

interface Strip {
  el: Element;
  /** 頭の列の高さ */
  h: number;
  /** 頭の列を横に動かす部品 */
  mover: Element;
}

/** 窓の上端に貼った頭の列 */
function stripOf(p: Placed): Strip {
  const el = p.figure.querySelector('g[clip-path^="url(#dg-vp-"] > g.dg-hd');
  expect(el, `${p.name} / 枠の幅 ${p.width}px の窓に頭の列が無い`).not.toBeNull();
  const bg = el?.querySelector(":scope > rect.dg-hd-bg");
  const mover = el?.querySelector(":scope > g.dg-a");
  expect(bg, `${p.name} / 枠の幅 ${p.width}px の頭の列に地が無い`).not.toBeNull();
  expect(mover, `${p.name} / 枠の幅 ${p.width}px の頭の列に横に動かす部品が無い`).not.toBeNull();
  return { el: el as Element, h: Number(bg?.getAttribute("height")), mover: mover as Element };
}

/** 時刻 `t` 秒の頭の列の横と縦のずれ */
function stripShift(p: Placed, strip: Strip, t: number): [number, number] {
  const [x = 0, y = 0] = p.value(strip.mover, "transform", t) ?? [];
  return [x, y];
}

describe("寄って追う時系列図で頭の列を窓の上端に貼る (#3118)", () => {
  it("follow-heads-show-swapped-text", () => {
    const out: string[] = [];
    for (const width of WIDTHS) {
      const p = place("oauth", "oauth.json", width);
      const strip = stripOf(p);
      for (const [s, id, word] of SWAPS) {
        const t = p.stillAt(s);
        const win = p.windowAt(s);
        const [sx, sy] = stripShift(p, strip, t);
        // 頭の列の箱は、図の頭の箱と同じ並びで描く。頭の列で描いた箱の四角を読む (図の頭の箱と高さが違う、#3120)
        const k = p.layout.boxes.findIndex((b) => b.id === id);
        const card = strip.mover.querySelectorAll("rect.dg-st")[k];
        expect(card, `枠の幅 ${width}px の頭の列に ${id} の箱が無い`).toBeDefined();
        const texts = [...strip.el.querySelectorAll("text")].filter((x) => x.textContent === word);
        expect(texts.length, `枠の幅 ${width}px の頭の列に「${word}」が無い`).toBeGreaterThan(0);
        const shown = Math.max(...texts.map((x) => p.opacity(x, t)));
        if (shown < 0.9) out.push(`枠の幅 ${width}px / 段 ${s + 1} の「${word}」の濃さが ${round(shown)}`);
        // 頭の列の中の箱の、窓の上での四角。窓の枠の内側で、頭の列の高さに収まる
        const n = (attr: string): number => Number(card?.getAttribute(attr));
        const at = { x: n("x") + sx, y: n("y") + sy, w: n("width"), h: n("height") };
        const over = overflow(at, { x: 0, y: 0, w: win.w, h: strip.h });
        if (over > 0.01) out.push(`枠の幅 ${width}px / 段 ${s + 1} の ${id} の箱が窓の上端の頭の列から ${round(over)}px 外れる`);
      }
    }
    expect(out, "書き換わった字が窓に見えない段").toEqual([]);
  });

  it("follow-heads-track-window-x", () => {
    const out: string[] = [];
    for (const width of WIDTHS) {
      const p = place("oauth", "oauth.json", width);
      const strip = stripOf(p);
      // 頭の列は、図の頭の箱を全部、図と同じ並びで持つ
      const names = [...strip.el.querySelectorAll("text.dg-sn")].map((x) => x.textContent);
      expect(names, `枠の幅 ${width}px の頭の列の箱の名前`).toEqual(p.layout.boxes.map((b) => b.name));
      for (let s = 0; s < p.steps; s++) {
        const t = p.stillAt(s);
        const win = p.windowAt(s);
        const [sx, sy] = stripShift(p, strip, t);
        if (Math.abs(sx + win.x) > 0.01) out.push(`枠の幅 ${width}px / 段 ${s + 1} の頭の列の横のずれ ${round(sx)} が窓の中身 ${round(-win.x)} と違う`);
        if (Math.abs(sy) > 0.01) out.push(`枠の幅 ${width}px / 段 ${s + 1} の頭の列が縦に ${round(sy)}px 動く`);
      }
    }
    expect(out, "頭の列が窓の中身と同じだけ横に動かない段").toEqual([]);
  });

  it("follow-badge-below-heads", () => {
    const out: string[] = [];
    for (const [name, source] of [
      ["oauth", "oauth.json"],
      ["線を 6 本引く段", TALL],
    ] as const) {
      for (const width of WIDTHS) {
        const p = place(name, source, width);
        const strip = stripOf(p);
        for (let s = 0; s < p.steps; s++) {
          const b = p.badgeAt(s);
          const win = p.windowAt(s);
          const under = { x: win.x, y: win.y + strip.h, w: win.w, h: win.h - strip.h };
          const over = overflow({ x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 }, under);
          if (over > 0.01) out.push(`${name} / 枠の幅 ${width}px / 段 ${s + 1} の丸が頭の列より下の窓から ${round(over)}px 外れる`);
        }
      }
    }
    expect(out, "番号の丸が頭の列に隠れるか窓から外れる段").toEqual([]);
  });

  it("follow-sequence-window-under-heads", () => {
    const moved: string[] = [];
    for (const width of WIDTHS) {
      const p = place("oauth", "oauth.json", width);
      for (const [step, x, y] of UNDER[width] ?? []) {
        const win = p.windowAt(step - 1);
        if (Math.abs(win.x - x) > 0.01 || Math.abs(win.y - y) > 0.01) moved.push(`枠の幅 ${width}px / 段 ${step} の窓が (${x}, ${y}) でなく (${round(win.x)}, ${round(win.y)})`);
      }
    }
    expect(moved, "頭の字が書き換わらない段の窓の位置").toEqual([]);
  });

  it("follow-heads-two-rows", () => {
    for (const width of WIDTHS) {
      const p = place("oauth", "oauth.json", width);
      const strip = stripOf(p);
      expect(strip.h, `枠の幅 ${width}px の頭の列の高さ`).toBe(STRIP_H);
      // 頭の箱はアイコンの地 (.dg-ic) も絵 (.dg-gl) も持たず、名前と下の字の 2 段
      expect(strip.el.querySelectorAll(".dg-ic, .dg-gl").length, `枠の幅 ${width}px の頭の列のアイコン`).toBe(0);
      const cards = [...strip.mover.querySelectorAll("rect.dg-st")];
      expect(cards.length, `枠の幅 ${width}px の頭の列の箱の数`).toBe(p.layout.boxes.length);
      expect(
        cards.map((c) => Number(c.getAttribute("height"))),
        `枠の幅 ${width}px の頭の列の箱の高さ`,
      ).toEqual(p.layout.boxes.map(() => HEAD_H));
      for (const c of cards) {
        const y = Number(c.getAttribute("y"));
        expect(y >= 0 && y + HEAD_H <= STRIP_H, `枠の幅 ${width}px の頭の列の箱 (y ${y}) が頭の列からはみ出す`).toBe(true);
      }
      // 箱ごとに、名前の基準線が下の字より上に在り、どちらも箱の中に在る
      for (const group of strip.mover.querySelectorAll(":scope > g")) {
        const y = Number(group.querySelector("rect.dg-st")?.getAttribute("y"));
        const name = group.querySelector("text.dg-sn");
        const subs = [...group.querySelectorAll('text[class^="dg-ss"]')].map((x) => Number(x.getAttribute("y")));
        const ny = Number(name?.getAttribute("y"));
        const inside = (v: number): boolean => v > y && v <= y + HEAD_H;
        expect(subs.length, `枠の幅 ${width}px の頭の列の「${name?.textContent}」に下の字が無い`).toBeGreaterThan(0);
        expect(inside(ny) && subs.every((v) => inside(v) && v > ny), `枠の幅 ${width}px の頭の列の「${name?.textContent}」の字 (名前 ${ny}、下の字 ${subs.join(", ")}) が箱 (${y} から ${y + HEAD_H}) の中に 2 段で並ばない`).toBe(true);
      }
    }
  });

  it("follow-heads-leave-line-room", () => {
    for (const width of WIDTHS) {
      const p = place("oauth", "oauth.json", width);
      const strip = stripOf(p);
      expect(p.windowAt(0).h - strip.h, `枠の幅 ${width}px の頭の列の下の線を見せる高さ`).toBe(LINE_ROOM[width]);
    }
  });

  it("follow-heads-cover-figure-heads", () => {
    const out: string[] = [];
    for (const width of WIDTHS) {
      const p = place("oauth", "oauth.json", width);
      const strip = stripOf(p);
      for (let s = 0; s < p.steps; s++) {
        const win = p.windowAt(s);
        for (const box of p.layout.boxes) {
          // 図の頭の箱の下端が、頭の列の下端より上に在れば、頭の列の地に隠れるか窓の上に出る
          const shown = box.y + box.h - (win.y + strip.h);
          if (shown > 0.01) out.push(`枠の幅 ${width}px / 段 ${s + 1} の図の ${box.id} の頭の箱が頭の列の下に ${round(shown)}px 見える`);
        }
      }
    }
    expect(out, "図の頭の箱が頭の列より下の窓に見える段").toEqual([]);
  });

  it("fixed-view-cards-match-layout", () => {
    // 箱の縁を描く部分は頭の列の箱と共に使う (#3120)。止めて見せる図の箱の縁は、置き場所の箱と同じ四角に在る
    for (const file of ["oauth.json", "ccip.json"]) {
      const { svg, layout } = draw("renderDiagram")(exampleJson(file), CLASSIC_FOLLOW);
      const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
      const cards = [...doc.querySelectorAll("rect.dg-st")].map((c) => ["x", "y", "width", "height"].map((a) => Number(c.getAttribute(a))));
      expect(cards, `${file} の止めて見せる図の箱の縁`).toEqual(layout.boxes.map((b) => [b.x, b.y, b.w, b.h].map(round)));
    }
  });

  it("fixed-view-has-no-heads-strip", () => {
    for (const file of ["oauth.json", "ccip.json"]) {
      const { svg } = draw("renderDiagram")(exampleJson(file));
      // 部品の見た目の CSS はどの図にも同じ字で入るので、字ではなく部品の有無を見る
      const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
      expect(doc.documentElement.getAttribute("data-view"), `${file} の止めて見せる図`).toBe("fixed");
      expect(doc.querySelector(".dg-hd"), `${file} の止めて見せる図に頭の列が在る`).toBeNull();
    }
  });
});

/** 全体図を出す枠の幅。440px より狭い枠では縦長の全体図を出さない */
const MAP_WIDTHS = [560, 1000] as const;

/** 全体図の四角を、図の上の四角に直す。四角は全体図の倍率で縮め、窓と同じ時刻に動かして描く */
function overviewBoxAt(p: Placed, step: number): { x: number; y: number; w: number; h: number } {
  const vp = p.figure.querySelector(".dg-mm-vp");
  const world = p.figure.querySelector(".dg-mm-world");
  expect(vp, `${p.name} / 枠の幅 ${p.width}px の全体図に四角が無い`).not.toBeNull();
  expect(world, `${p.name} / 枠の幅 ${p.width}px の全体図に図の地が無い`).not.toBeNull();
  const n = (el: Element | null, name: string): number => Number(el?.getAttribute(name) ?? 0);
  const k = n(world, "width") / p.layout.width;
  // 窓を引いた段 (#3871) の四角は translate の後の scale で広がる。scale は四角の左上の位置にも掛かる
  const [tx = 0, ty = 0, s = 1] = p.value(vp as Element, "transform", p.stillAt(step)) ?? [];
  return {
    x: round((tx + s * n(vp, "x") - n(world, "x")) / k),
    y: round((ty + s * n(vp, "y") - n(world, "y")) / k),
    w: round((s * n(vp, "width")) / k),
    h: round((s * n(vp, "height")) / k),
  };
}

describe("寄って追う図の全体図の四角が、窓に見えている所を囲む (#3122)", () => {
  it("overview-frames-line-region", () => {
    // 頭の箱は窓の上の頭の列に常に出ているので、四角は頭の列の下の線を見せる所だけを囲む
    const out: string[] = [];
    for (const width of MAP_WIDTHS) {
      const p = place("oauth", "oauth.json", width);
      for (let s = 0; s < p.steps; s++) {
        const win = p.windowAt(s);
        const want = { x: round(win.x), y: round(win.y + STRIP_H), w: round(win.w), h: round(win.h - STRIP_H) };
        const got = overviewBoxAt(p, s);
        const off = Math.max(...(["x", "y", "w", "h"] as const).map((key) => Math.abs(got[key] - want[key])));
        if (off > 0.5) out.push(`枠の幅 ${width}px / 段 ${s + 1} の全体図の四角 ${JSON.stringify(got)} が、線を見せる所 ${JSON.stringify(want)} と違う`);
      }
    }
    expect(out, "全体図の四角が頭の列の下の線を見せる所を囲まない段").toEqual([]);
  });

  it("overview-clears-head-bars", () => {
    const out: string[] = [];
    for (const width of MAP_WIDTHS) {
      const p = place("oauth", "oauth.json", width);
      const bars = [...p.figure.querySelectorAll(".dg-mm-card")].map((c) => [Number(c.getAttribute("y")), Number(c.getAttribute("y")) + Number(c.getAttribute("height"))]);
      expect(bars.length, `枠の幅 ${width}px の全体図に頭の箱の帯が無い`).toBe(p.layout.boxes.length);
      const top = Math.min(...bars.map(([a]) => a as number));
      const bottom = Math.max(...bars.map(([, b]) => b as number));
      const vp = p.figure.querySelector(".dg-mm-vp") as Element;
      for (let s = 0; s < p.steps; s++) {
        const [, ty = 0] = p.value(vp, "transform", p.stillAt(s)) ?? [];
        const y1 = ty + Number(vp.getAttribute("y") ?? 0);
        const y2 = y1 + Number(vp.getAttribute("height"));
        for (const y of [y1, y2]) {
          if (y > top + 0.01 && y < bottom - 0.01) out.push(`枠の幅 ${width}px / 段 ${s + 1} の全体図の四角の線 (y ${round(y)}) が頭の箱の帯 (y ${round(top)} から ${round(bottom)}) を横切る`);
        }
      }
    }
    expect(out, "全体図の四角の線が頭の箱の帯を横切る段").toEqual([]);
  });

  it("overview-architecture-frames-window", () => {
    // 構成図は頭の列を持たないので、四角は窓の全体を囲む
    const out: string[] = [];
    for (const width of MAP_WIDTHS) {
      const p = place("ccip", "ccip.json", width);
      expect(p.figure.querySelector(".dg-hd"), `ccip / 枠の幅 ${width}px に頭の列が在る`).toBeNull();
      for (let s = 0; s < p.steps; s++) {
        const win = p.windowAt(s);
        const want = { x: round(win.x), y: round(win.y), w: round(win.w), h: round(win.h) };
        const got = overviewBoxAt(p, s);
        const off = Math.max(...(["x", "y", "w", "h"] as const).map((key) => Math.abs(got[key] - want[key])));
        if (off > 0.5) out.push(`枠の幅 ${width}px / 段 ${s + 1} の全体図の四角 ${JSON.stringify(got)} が、窓 ${JSON.stringify(want)} と違う`);
      }
    }
    expect(out, "構成図の全体図の四角が窓の全体を囲まない段").toEqual([]);
  });
});

/**
 * 箱 4 つと段 4 つの短いシーケンス図 (#3834)。幅 390px では図が枠に収まらず寄って追う形になり、図の高さは窓に収まる。
 * bitsumi の頁で箱の行が 2 重に映った図 (箱 3 つか 4 つ、段 4 つか 5 つ) と同じ形にする
 */
const SHORT_TEXT = [
  "sequence 提案が決まるまで",
  "",
  "box 提案者 as 提案する人 [note: 案を出す, color: slate, icon: user]",
  "box 委員会 as 運営の委員会 [note: 案を読む, color: blue, icon: app]",
  "box 投票 as 投票の場 [note: 票を数える, color: violet, icon: shield]",
  "box 網 as 網の運用者 [note: 案を入れる, color: green, icon: server]",
  "",
  "step 案を出す",
  "  say 提案する人が案を委員会へ出す。",
  "  提案者 -> 委員会: 案を出す",
  "",
  "step 投票にかける",
  "  say 委員会が案を読み、投票の場へ回す。",
  "  委員会 -> 投票: 投票を始める",
  "",
  "step 結果を返す",
  "  say 投票の場が票を数え、結果を委員会へ返す。",
  "  投票 -> 委員会: 賛成が多い [side: below]",
  "",
  "step 網へ入れる",
  "  say 委員会が網の運用者へ、決まった案を入れるよう頼む。",
  "  委員会 -> 網: 案を入れる",
  "",
].join("\n");

/** dragon記法を原本の JSON に読む */
function notation(name: string, text: string): Diagramish {
  const read = api("parseNotation")(text, { lang: "ja" });
  expect(read.ok, `${name} を読めない`).toBe(true);
  return (read as { diagram: Diagramish }).diagram;
}

/** 見本帳の時系列図の記法 (`src/blocks/<名前>/gallery/<名前>.sequence.dragon`) */
const gallery = (name: string): Diagramish =>
  notation(`${name}.sequence`, readFileSync(join(process.cwd(), `packages/dragon/src/blocks/${name}/gallery/${name}.sequence.dragon`), "utf8"));

/** 窓の上端に貼った頭の列の高さ。頭の列が無い時は 0 */
function stripHeight(p: Placed): number {
  const bg = p.figure.querySelector('g[clip-path^="url(#dg-vp-"] > g.dg-hd > rect.dg-hd-bg');
  return bg ? Number(bg.getAttribute("height")) : 0;
}

/**
 * 段 `step` の止め絵で窓に映る箱の行の数 (#3834)。窓の上端の頭の列が在れば 1 行と数え、
 * 図の頭の箱 (見た目を選んだシーケンス図は列の頭の下の器と札まで) が頭の列の下の窓に少しでも映れば、もう 1 行と数える
 */
function headRowsAt(p: Placed, step: number): number {
  const strip = stripHeight(p);
  const win = p.windowAt(step);
  const shelf = (p.layout as { shelf?: number }).shelf;
  const low = shelf ?? Math.max(...p.layout.boxes.map((b) => b.y + b.h));
  const high = Math.min(...p.layout.boxes.map((b) => b.y));
  const shown = low > win.y + strip + 0.01 && high < win.y + win.h - 0.01;
  return (strip > 0 ? 1 : 0) + (shown ? 1 : 0);
}

describe("窓に高さが収まる短い時系列図は頭の列を貼らず、箱の行を 2 重に映さない (#3834)", () => {
  it("follow-short-sequence-shows-figure-heads", () => {
    const p = place("短い時系列図", notation("短い時系列図", SHORT_TEXT), 390);
    expect(p.figure.querySelector('g[clip-path^="url(#dg-vp-"] > g.dg-hd'), "幅 390px の短い時系列図に頭の列が在る").toBeNull();
    // 図の頭の箱はアイコンを持ったまま窓の中身に在る
    const camera = p.figure.querySelector('g[clip-path^="url(#dg-vp-"] > g.dg-a');
    expect(camera?.querySelectorAll(".dg-ic").length ?? 0, "窓の中身の頭の箱のアイコン").toBeGreaterThanOrEqual(p.layout.boxes.length);
    // 窓は図の高さを全部見せ、縦に動かず横にだけ追う
    const wins = Array.from({ length: p.steps }, (_, s) => p.windowAt(s));
    const out = wins.flatMap((w, s) =>
      Math.abs(w.y) > 0.01 || w.h < p.layout.height - 0.01
        ? [
            `段 ${s + 1} の窓 (y ${round(w.y)}、高さ ${round(w.h)}) が図の高さ ${round(p.layout.height)} を全部見せない`,
          ]
        : [],
    );
    expect(out, "図の高さを全部見せない段").toEqual([]);
    expect(Math.max(...wins.map((w) => w.x)), "窓が横に動かない").toBeGreaterThan(0);
  });

  it("follow-short-sequence-single-head-row", () => {
    const p = place("短い時系列図", notation("短い時系列図", SHORT_TEXT), 390);
    const out: string[] = [];
    for (let s = 0; s < p.steps; s++) {
      const rows = headRowsAt(p, s);
      if (rows !== 1) out.push(`段 ${s + 1} の窓に箱の行が ${rows} 行映る`);
    }
    expect(out, "箱の行が 1 行でない段").toEqual([]);
  });

  it("follow-heads-never-doubled", () => {
    // 幅 390px で寄って追う形になる見本と見本帳のシーケンス図と、線の範囲が頭の列の下に収まる高い図 (retry)
    const figures: [string, string | Diagramish][] = [
      ["api.en", "api.en.json"],
      ["wallet", "wallet.json"],
      ["oauth", "oauth.json"],
      ["color.sequence", gallery("color")],
      ["icon.sequence", gallery("icon")],
      ["retry", "retry.json"],
    ];
    const out: string[] = [];
    for (const [name, source] of figures) {
      releasePlaced();
      const p = place(name, source, 390);
      for (let s = 0; s < p.steps; s++) {
        const rows = headRowsAt(p, s);
        if (rows !== 1) out.push(`${name} / 段 ${s + 1} の窓に箱の行が ${rows} 行映る`);
      }
    }
    expect(out, "箱の行が 2 重に映る段").toEqual([]);
  });

  it("follow-short-sequence-wide-stays-fixed", () => {
    const diagram = notation("短い時系列図", SHORT_TEXT);
    expect(draw("chooseView")(draw("renderDiagram")(diagram), 760).mode, "幅 760px の見せ方").toBe("fixed");
    const host = document.createElement("div");
    Object.defineProperty(host, "clientWidth", { value: 760 });
    document.body.appendChild(host);
    const player = draw("mountDiagram")(host, diagram);
    try {
      const svg = host.querySelector('svg[data-dragon="figure"]');
      expect(svg?.getAttribute("data-view"), "幅 760px の短い時系列図").toBe("fixed");
      expect(svg?.querySelector(".dg-hd"), "幅 760px の短い時系列図に頭の列が在る").toBeNull();
    } finally {
      player.destroy();
    }
  });

  it("follow-pipe-look-keeps-band", () => {
    // 見た目を選んだシーケンス図は、短い図でも列の頭と器を帯に留め、元の列の頭を帯の下に隠す (Tracelyth #86)
    const p = place(
      "pipe の短い時系列図",
      notation(
        "pipe の短い時系列図",
        SHORT_TEXT.replace("sequence 提案が決まるまで", "sequence 提案が決まるまで [shape: pipe]"),
      ),
      390,
    );
    expect(stripHeight(p), "pipe の見た目の短い時系列図に帯が無い").toBeGreaterThan(0);
    const out: string[] = [];
    for (let s = 0; s < p.steps; s++) {
      const rows = headRowsAt(p, s);
      if (rows !== 1) out.push(`段 ${s + 1} の窓に列の頭の行が ${rows} 行映る`);
    }
    expect(out, "列の頭の行が 1 行でない段").toEqual([]);
  });
});
