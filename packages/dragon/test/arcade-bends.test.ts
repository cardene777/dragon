// @vitest-environment jsdom
/**
 * arcade の色味で描いた図の線の折れ目を、bitsumi の記事の図と同じ直角にする (#3358)。
 *
 * 角を落とす色味 (`corner` の `cut`) では、45 度以上曲がる線の折れ目を丸めずに直角で描き、
 * 点で区切って描いた曲線 (git の枝の線、同じ箱へ戻る輪) の緩い曲がりは半径 12 の丸めのまま残す。
 * 線と矢じりの継ぎ目は尖らせ、絵柄の線の継ぎ目と、線の端は丸いまま残す。
 * clear、paper、night の線は今の形のまま変えない。
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  BEND,
  FILES,
  OTHERS,
  SQUARE_FROM,
  STROKES,
  THEMES,
  byClass,
  figureOf as renderedFigureOf,
  isGlyph,
  linePrint,
  linesOf,
  near,
  rulesIn,
  strokeOf,
  type Curve,
  type Point,
} from "./bends-support";
import { atLoad } from "./at-load";
import { changelogEntry } from "./changelog-support";

const ROOT = process.cwd();
const figureOf = (...args: [string, string, (typeof THEMES)[number]]) =>
  renderedFigureOf(...args, "classic");
const at = ([x, y]: Point): string => `(${x}, ${y})`;
const length = (a: Point, b: Point): number => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** paper と arcade で描いた同じ見本の線の組 */
interface LinePair {
  cls: string;
  paper: Curve[];
  arcade: ReturnType<typeof linesOf>[number];
}

/**
 * paper と arcade で描いた同じ見本の線を、class と描いた順で組にする。paper で丸めた曲がりを持つ class だけを見る。
 * 線の数が paper と違う class は組にせず、違いを `unpaired` に返す
 */
function linePairs(file: string, theme: (typeof THEMES)[number]): { pairs: LinePair[]; unpaired: string[] } {
  const paper = byClass(linesOf(figureOf(file, "paper", theme)));
  const arcade = byClass(linesOf(figureOf(file, "arcade", theme)));
  const pairs: LinePair[] = [];
  const unpaired: string[] = [];
  for (const [cls, lines] of paper) {
    if (!lines.some((line) => line.curves.length > 0)) continue;
    const others = arcade.get(cls) ?? [];
    if (others.length !== lines.length) unpaired.push(`${file} の ${theme} を arcade で描いた ${cls} の線の数が ${others.length} (paper は ${lines.length})`);
    else lines.forEach((line, i) => pairs.push({ cls, paper: line.curves, arcade: others[i] as ReturnType<typeof linesOf>[number] }));
  }
  return { pairs, unpaired };
}

const sameCurve = (a: Curve, b: Curve): boolean => near(a.from, b.from) && near(a.at, b.at) && near(a.to, b.to);

/** class ごとの、効いている線の端 */
const caps = (root: Element): Record<string, string> => {
  const rules = rulesIn(root);
  const out: Record<string, string> = {};
  for (const el of root.querySelectorAll(STROKES)) {
    const cls = el.getAttribute("class");
    if (cls) out[cls] = [...new Set([...(out[cls]?.split(" ") ?? []), strokeOf(el, "stroke-linecap", rules)])].sort().join(" ");
  }
  return out;
};

/** 線を持つ見本。見本ごとの検査が線を読めていることを、この見本で確かめる */
const WITH_LINES = "oauth.json";

/** 見本を paper と arcade で描いて読んだ物 */
interface Drawn {
  pairs: LinePair[];
  unpaired: string[];
  /** class ごとの効いている線の端 */
  caps: { paper: Record<string, string>; arcade: Record<string, string> };
  /** arcade で描いた線の継ぎ目 */
  joins: { glyph: boolean; name: string; join: string }[];
}

// 件ごとに見本を paper と arcade で描くと、混んだ機械で 1 件の上限 (10 秒) を超えた (#3738)。
// 全ての見本と明暗を file を読み込む段で 1 度だけ描いて読み、件はその結果を読む。キーは `明暗 見本`
const DRAWN = await atLoad("全ての見本を paper と arcade の明暗で描く", () =>
  new Map(
    THEMES.flatMap((theme) =>
      FILES.map((file): [string, Drawn] => {
        const arcade = figureOf(file, "arcade", theme);
        const rules = rulesIn(arcade);
        return [
          `${theme} ${file}`,
          {
            ...linePairs(file, theme),
            caps: { paper: caps(figureOf(file, "paper", theme)), arcade: caps(arcade) },
            joins: [...arcade.querySelectorAll(STROKES)].map((el) => ({
              glyph: isGlyph(el, arcade),
              name: `${el.localName}.${el.getAttribute("class") ?? "(class 無し)"}`,
              join: strokeOf(el, "stroke-linejoin", rules),
            })),
          },
        ];
      }),
    ),
  ),
);

describe.for(THEMES)("arcade の線 (%s)", (theme) => {
  it("default-lineup-keeps-its-heading-clipped-in-an-svg-document", () => {
    const svg = renderedFigureOf("auction.json", "arcade", theme);
    const clipped = [...svg.querySelectorAll(".dg-lb-heading[data-dg-fixed]")];
    expect(clipped.length).toBeGreaterThan(0);
    for (const heading of clipped) {
      const reference = heading.parentElement?.getAttribute("clip-path");
      const id = /^url\(#([^)]+)\)$/u.exec(reference ?? "")?.[1];
      expect(id, "見出しを切り抜く輪郭の参照").toBeDefined();
      expect(svg.querySelector(`clipPath[id="${id}"] [data-dg-clip]`)).not.toBeNull();
    }
  });

  // 検査は見本ごとに分ける (#3571)。全ての見本を 1 件で描くと、混んだ機械で 1 件の上限 (10 秒) を超える。角の検査の #3410 と同じ形
  describe.for(FILES)("%s", (file) => {
    it("arcade-draws-square-line-bends", () => {
      const { pairs, unpaired } = DRAWN.get().get(`${theme} ${file}`) as Drawn;
      expect(unpaired, "paper と arcade で数の違う線").toEqual([]);
      const wrong: string[] = [];
      for (const { cls, paper, arcade } of pairs) {
        for (const c of arcade.curves.filter((c) => c.turn >= SQUARE_FROM))
          wrong.push(`${file} の ${cls} が ${Math.round(c.turn)} 度の折れ目 ${at(c.at)} を丸めている`);
        for (const c of paper.filter((c) => c.turn >= SQUARE_FROM)) {
          const corner = arcade.corners.find((k) => near(k.at, c.at) && k.turn >= SQUARE_FROM);
          if (!corner) wrong.push(`${file} の ${cls} の折れ目 ${at(c.at)} で、前後の区間が直に交わっていない`);
        }
      }
      expect(wrong).toEqual([]);
    });

    it("arcade-keeps-round-line-ends", () => {
      const { paper, arcade } = (DRAWN.get().get(`${theme} ${file}`) as Drawn).caps;
      const shared = Object.fromEntries(Object.entries(arcade).filter(([cls]) => cls in paper));
      const expected = Object.fromEntries(Object.keys(shared).map((cls) => [cls, paper[cls]]));
      expect(shared, `${file} を arcade の ${theme} で描いた線の端`).toEqual(expected);
    });
  });

  it("arcade-line-examples-found", () => {
    // 見本ごとの検査は線を読めないと 1 件も確かめずに素通りする
    expect(FILES.length, "線を確かめる見本が無い (走査の空振り)").toBeGreaterThan(0);
    const root = figureOf(WITH_LINES, "arcade", theme);
    expect(linesOf(root).length, "線を 1 本も読めていない").toBeGreaterThan(0);
    expect(Object.values(caps(root)).filter((cap) => cap.includes("round")).length, "丸い端の線が 1 本も無い").toBeGreaterThan(0);
  });

  it("arcade-keeps-curves-smooth", () => {
    const wrong: string[] = [];
    let gentle = 0;
    for (const file of FILES) {
      const { pairs, unpaired } = DRAWN.get().get(`${theme} ${file}`) as Drawn;
      wrong.push(...unpaired);
      for (const { cls, paper, arcade } of pairs) {
        const before = paper.filter((c) => c.turn < SQUARE_FROM);
        const after = arcade.curves.filter((c) => c.turn < SQUARE_FROM);
        gentle += before.length;
        if (before.length !== after.length || !before.every((c, i) => sameCurve(c, after[i] as Curve)))
          wrong.push(`${file} の ${cls} の緩い曲がり ${before.length} 件が、arcade で同じ丸めになっていない (${after.length} 件)`);
        for (const c of after)
          if (length(c.from, c.at) > BEND + 0.1 || length(c.at, c.to) > BEND + 0.1)
            wrong.push(`${file} の ${cls} の曲がり ${at(c.at)} の丸めが半径 ${BEND} を超える`);
      }
    }
    expect(gentle, "点で区切った曲線の緩い曲がりが見本に 1 つも無い").toBeGreaterThan(0);
    expect(wrong).toEqual([]);
  });

  it("arcade-sharpens-line-and-arrow-joins", () => {
    const wrong: string[] = [];
    let [lines, glyphs] = [0, 0];
    for (const file of FILES) {
      for (const { glyph, name, join } of (DRAWN.get().get(`${theme} ${file}`) as Drawn).joins) {
        if (glyph) {
          glyphs++;
          if (join !== "round") wrong.push(`${file} の絵柄の線 ${name} の継ぎ目が丸くない (${join})`);
        } else {
          lines++;
          if (join === "round") wrong.push(`${file} の ${name} の継ぎ目が丸い`);
        }
      }
    }
    expect(lines, "線を 1 本も読めていない").toBeGreaterThan(0);
    expect(glyphs, "絵柄の線を 1 本も読めていない").toBeGreaterThan(0);
    // 同じ class の形は見本ごとに同じ規則で描くので、見本の名前を外して 1 行にまとめる
    expect([...new Set(wrong.map((w) => w.replace(/^\S+ の /u, "")))]).toEqual([]);
  });
});

/** 角を落とさない色味と明暗の組 */
const OTHER_CASES = OTHERS.flatMap((palette) => THEMES.map((theme) => ({ palette, theme })));

/**
 * 線の形を変える前の記録。
 * 競りの見本 (`auction.json`) の値は、#4060 で担当表のボードの帯の間の印 (`dg-lb-chev`) を描かなくした描き方で取り直した (#4076)。
 * 取り直す前と後で比べた線は、減った帯の間の印の4本の外は、道筋も継ぎ目も端も同じだった
 */
const before = JSON.parse(
  readFileSync(join(ROOT, "packages/dragon/test/fixtures/bends-before-arcade.json"), "utf8"),
) as Record<string, string>;

describe("線の形を変える前の記録 (#3358)", () => {
  it("bends-record-notes-lane-mark-retake", () => {
    // 記録の値を取り直した時は、読む所の注釈に、取り直した見本と理由と課題の番号を書く (#4076)
    const text = readFileSync(join(ROOT, "packages/dragon/test/arcade-bends.test.ts"), "utf8");
    const note = /\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*const before =/u.exec(text)?.[1] ?? "";
    for (const word of ["auction.json", "帯の間の印", "#4060", "#4076"]) expect(note, `記録を読む所の注釈が「${word}」を書かない`).toContain(word);
  });

  it("bends-record-lists-every-example", () => {
    expect(Object.keys(before).sort(), "線の形を変える前の記録と見本の file").toEqual(FILES);
  });
});

describe.for(OTHER_CASES)("$palette の線 ($theme)", ({ palette, theme }) => {
  // 見本ごとに分ける理由は上の arcade の線と同じ (#3571)
  describe.for(FILES)("%s", (file) => {
    it("other-palettes-keep-round-bends", () => {
      const root = figureOf(file, palette, theme);
      expect(linePrint(root), `${file} を ${palette} の ${theme} で描いた線の道筋と継ぎ目と端`).toBe(before[file]);
      for (const line of linesOf(root))
        for (const c of line.curves)
          expect(length(c.from, c.at), `${file} の ${line.cls} の曲がり ${at(c.at)} の丸め`).toBeLessThanOrEqual(BEND + 0.1);
    });
  });

  it("other-palettes-round-some-bends", () => {
    // 見本ごとの検査は丸めた折れ目を読めないと素通りする。1 つ見つかれば足りるので、見つけた所で止める
    const found = FILES.some((file) => linesOf(figureOf(file, palette, theme)).some((line) => line.curves.some((c) => c.turn >= SQUARE_FROM)));
    expect(found, `${palette} の ${theme} で丸めた 45 度以上の折れ目が 1 つも無い`).toBe(true);
  });
});

describe("変更の一覧 (#3358)", () => {
  it("changelog-lists-arcade-bends", () => {
    for (const file of ["CHANGELOG.md", "CHANGELOG.ja.md"])
      expect(changelogEntry(join(ROOT, file), 3358), `${file} に arcade の線の折れ目の項 (#3358) が無い`).not.toBe("");
  });
});
