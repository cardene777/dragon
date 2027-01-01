import { describe, expect, it } from "vitest";
import "../src/kind-use/architecture";
import "../src/kind-use/cards";
import "../src/kind-use/chart";
import "../src/kind-use/time";
import "./built-globals";
import "../src/core";
import { readFileSync } from "node:fs";
import { detailTexts } from "../src/blocks/pop/detail-menu";
import { detailPosition } from "../src/blocks/pop/detail-position";
import { readerFacts } from "../src/blocks/pop/reader-fields";
import { comparisonFacts } from "../src/blocks/pop/comparison-fields";
import { progress, sentences } from "../src/blocks/pop/progress";
import { KIND_FOLDERS } from "../src/kinds/index";
import { toModel } from "../src/model";
import { parseNotation } from "../src/parser";
import { printNotation } from "../src/printer";
import { VALIDATOR } from "../src/schemas/validator";
import { paintNotation } from "../src/syntax-highlight";
import { NOTATION_WORDS } from "../src/words";

const notation = `architecture 注文
group store as 店
box web as 画面
box api as 受付
box stock as 在庫
end
strip 注文: 番号, 品物, 代金, 状態
about api: 注文を受ける（空欄は返す。）。次に在庫を調べる。
about store: 注文を扱う。
about web -> api: 画面から注文を渡す。番号が付く。
step 注文する
  say 画面から注文する。
  web -> api: 注文
  set 番号: 42
  set 品物: 靴
  set 代金: 8800円
step 在庫を調べる
  say 受け付けて在庫を調べる。靴が見つかる。
  web -> api
  api -> stock: 在庫
  set 品物: 靴1足
  set 状態: 受付
step 戻す
  say 在庫が画面に戻る。
  stock -> web
  set 品物: 靴2足
`;

const parse = (text = notation) => {
  const result = parseNotation(text, { lang: "ja" });
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.diagram;
};

describe("図の項目の説明", () => {
  it("read, validate, and print info for a box, group, and edge with an async flag", () => {
    const text = notation
      .replace(
        "step 注文する",
        "info api If it stops: Order intake stops.\ninfo store Data: stock, orders\ninfo web->api Manual: https://example.test/guide\nstep 注文する",
      )
      .replace("web -> api: 注文", "web -> api: 注文 [tag: #42, side: below, async]");
    const diagram = parse(text);
    expect(VALIDATOR.check(diagram, "ja")).toEqual({ ok: true });
    expect(diagram.info?.map(({ title }) => title)).toEqual(["If it stops", "Data", "Manual"]);
    expect(toModel(diagram).steps[0]?.events[0]).toMatchObject({
      type: "edge",
      async: true,
      labelSide: "below",
    });
    const printed = printNotation(diagram);
    expect(parse(printed)).toEqual(diagram);
    expect(
      paintNotation(
        "info web->api Manual: https://example.test/guide\nweb -> api [async]",
        NOTATION_WORDS,
      ).flat(),
    ).toEqual(
      expect.arrayContaining([
        { text: "info", role: "head" },
        { text: "Manual", role: "key" },
        { text: "async", role: "key" },
      ]),
    );
  });

  it("rejects unknown and duplicate info targets on the offending line", () => {
    for (const lines of [
      "info missing Guide: data",
      "info api Guide: first\ninfo api Guide: second",
    ]) {
      const text = notation.replace("step 注文する", lines + "\nstep 注文する");
      const expectedLine = text
        .split("\n")
        .reduce((last, line, i) => (line.startsWith("info ") ? i + 1 : last), 0);
      const parsed = parseNotation(text, { lang: "ja" });
      expect(parsed.ok).toBe(false);
      if (!parsed.ok) expect(parsed.errors[0]?.line).toBe(expectedLine);
    }
  });

  it("保有中と引き渡し済みを分け、札には保有者を出す", () => {
    const diagram = parse(`cards チケットの受け渡し
box seller as 売り手
box buyer as 買い手
item ticket as チケット in seller [amount: 1枚]
item money as 代金 in buyer [amount: 500円]
step 渡す
  say チケットと代金を渡す。
  item ticket in buyer
  item money in seller
`);
    const details = comparisonFacts(toModel(diagram), "transaction", "ja");
    expect(details.get("seller")?.neighbors).toEqual([
      { heading: "保有中", ids: ["money"] },
      { heading: "引き渡し済み", ids: ["ticket"] },
    ]);
    expect(details.get("buyer")?.neighbors).toEqual([
      { heading: "保有中", ids: ["ticket"] },
      { heading: "引き渡し済み", ids: ["money"] },
    ]);
    expect(details.get("money")?.neighbors).toEqual(
      expect.arrayContaining([
        { heading: "現在の保有者", ids: ["seller"] },
        { heading: "以前の保有者", ids: ["buyer"] },
      ]),
    );
  });

  it("箱と囲みと線の説明をJSONと記法に戻しても保つ", () => {
    const first = parse();
    expect(first.about?.map(({ id }) => id)).toEqual(["api", "store", "web->api"]);
    const json = JSON.parse(JSON.stringify(first));
    expect(VALIDATOR.check(json, "ja")).toEqual({ ok: true });
    expect(parse(printNotation(json))).toEqual(first);
    expect(
      VALIDATOR.check({ ...json, about: [{ id: "unknown", text: "Not a target" }] }, "en"),
    ).toMatchObject({
      ok: false,
      errors: [{ pointer: "/about/0/id" }],
    });
  });

  it("無い対象と二重に書いた対象を行番号付きで知らせる", () => {
    expect(
      parseNotation(notation.replace("about api:", "about missing:"), { lang: "ja" }),
    ).toMatchObject({
      ok: false,
      errors: [{ line: 8, message: expect.stringContaining("missing") }],
    });
    expect(
      parseNotation(notation.replace("about store:", "about api:"), { lang: "en" }),
    ).toMatchObject({
      ok: false,
      errors: [{ line: 9, message: expect.stringContaining("already exists") }],
    });
  });

  it("種類が番号の対象と見出しを名乗る", () => {
    const figure = toModel(parse());
    const a = KIND_FOLDERS.architecture;
    const c = KIND_FOLDERS.cycle;
    expect(a.imageNumbering).toBe("edge-step");
    expect(c.imageNumbering).toBe("ordered-box");
    expect(a.detail?.targets).toEqual(["box", "edge", "group"]);
    expect(KIND_FOLDERS.chart.detail).toMatchObject({ headings: "quantity", targets: ["box"] });
    expect(KIND_FOLDERS.chart).not.toHaveProperty("imageNumbering");
    expect(detailTexts(figure, a.detail!, "ja")).toEqual(
      expect.arrayContaining(["役割", "接続元", "接続先", "進み具合"]),
    );
    expect(detailTexts(figure, c.detail!, "en")).toEqual(
      expect.arrayContaining(["Previous step", "Next step"]),
    );
  });

  it("割合の輪は数を重ねず、時間は日付と長さの単位を使い分ける", () => {
    const chart = toModel(
      parse(`chart 返品の理由 [shape: donut]
item size as 大きさ
item other as そのほか
step 数える
  say 異なる理由を数える。
  set size: 56
  set other: 44`),
    );
    expect(readerFacts(chart, "ja").get("size")?.fields).toEqual([
      { name: "割合", value: "56%" },
      { name: "順位", value: "1位" },
    ]);
    const clock = toModel(
      parse(`time 注文を用意する
scale 日目 1d 5 [from: 1]
task pack as 箱に詰める 1
step 終わり
  say 送り出す。`),
    );
    expect(readerFacts(clock, "ja").get("pack")?.fields).toEqual([
      { name: "開始", value: "2日目" },
      { name: "終了", value: "2日目" },
      { name: "長さ", value: "1日" },
    ]);
  });

  it("関わる線の本数で説明を選び、付け先にだけ値の小さい札を出す", () => {
    const figure = toModel(parse());
    const stages = progress(figure, { kind: "box", id: "api" });
    expect(
      stages.map(({ here, text, values }) => [here, text, values.map(({ name }) => name)]),
    ).toEqual([
      [true, "画面から注文を渡す。", ["番号", "品物", "代金"]],
      [true, "受け付けて在庫を調べる。", []],
      [false, "", []],
    ]);
    expect(progress(figure, { kind: "edge", step: 1, event: 1 }).map(({ here }) => here)).toEqual([
      false,
      true,
      false,
    ]);
    expect(sentences("注文を受ける（空欄は返す。）。次に在庫を調べる。")).toEqual([
      "注文を受ける（空欄は返す。）。",
      "次に在庫を調べる。",
    ]);
  });

  it("最後の欄を優先し、変わった欄が3つ以上なら代わりの状態を出さない", () => {
    expect(
      progress(toModel(parse()), { kind: "box", id: "web" }).map(({ status, labelStatus }) => [
        status?.name,
        status?.value,
        labelStatus,
      ]),
    ).toEqual([
      [undefined, undefined, false],
      ["状態", "受付", false],
      ["品物", "靴2足", true],
    ]);
  });

  it("線が無いOnRampとOffRampの段も色を付け、sayの最初の文を出す", () => {
    const ccip = toModel(
      parse(readFileSync(new URL("../examples/ccip.dragon", import.meta.url), "utf8")),
    );
    for (const [id, step] of [
      ["OnRamp", 2],
      ["OffRamp", 10],
      ["ブロック", 5],
    ] as const) {
      const row = progress(ccip, { kind: "box", id }).find((row) => row.step === step);
      expect(row).toMatchObject({ here: true, text: sentences(ccip.steps[step]!.body)[0] });
    }
  });

  it("値の付け先や名指しされた箱を拾い、線の説明を進み具合に繰り返さない", () => {
    const model = toModel(parse());
    model.steps.push({
      title: "扱いを確認する",
      body: "在庫を確認した。記録も付けた。",
      events: [
        { type: "swap", box: "stock", text: "確認" },
        { type: "strip", field: "状態", value: "確認済" },
      ],
    });
    expect(progress(model, { kind: "box", id: "stock" }).at(-1)).toMatchObject({
      here: true,
      text: "在庫を確認した。",
    });
    expect(progress(model, { kind: "box", id: "web" }).at(-1)).toMatchObject({ here: true });
    expect(progress(model, { kind: "edge", step: 0, event: 0 })[0]).toMatchObject({
      here: true,
      text: "",
      values: expect.any(Array),
    });
  });
});

const rect = (left: number, right: number, top = 0, bottom = 60) => ({ left, right, top, bottom });
const view = rect(0, 1100, 0, 500);
const menus = { left: rect(0, 340, 0, 400), right: rect(760, 1100, 0, 400) };

describe("説明メニューが隠す面積", () => {
  it("囲みの見出しと中の箱を比べ、隠す面積の小さい側に出す", () => {
    expect(
      detailPosition(view, menus, rect(365, 430), [rect(800, 960), rect(440, 600)], "group", 12),
    ).toEqual({ side: "left", shift: 0 });
    expect(detailPosition(view, menus, rect(370, 431, 450, 470), [], "group", 12).side).toBe(
      "right",
    );
  });

  it("線の話し手と受け手が両方入る位置まで、必要な分だけ寄せる", () => {
    expect(
      detailPosition(
        view,
        menus,
        rect(530, 582),
        [Object.create(rect(300, 450)), rect(710, 820)],
        "edge",
        12,
      ),
    ).toEqual({ side: "left", shift: 40 });
    expect(
      detailPosition(view, menus, rect(350, 400), [rect(65, 160), rect(620, 820)], "edge", 12),
    ).toEqual({ side: "right", shift: -60 });
    expect(
      detailPosition(view, menus, rect(350, 400), [rect(55, 160), rect(620, 820)], "edge", 12),
    ).toEqual({ side: "right", shift: -55 });
    expect(
      detailPosition(view, menus, rect(275, 320, 410, 460), [rect(275, 320, 410, 460)], "box", 12)
        .shift,
    ).toBe(0);
  });
});
