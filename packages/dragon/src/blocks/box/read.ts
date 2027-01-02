import { PLACE_ATTRS, boxPlacement } from "../../layout/placement-read";
import { moveText, sizeText } from "../../layout/placement";
import { appearanceValue, readBorder, paintValuesMessage } from "./appearance-read";
import { BOX_PAINT_KEYS, BOX_FILLS, BOX_PATTERNS, PAINT_COLORS, borderWords } from "./appearance";
import { invalidParent } from "./relations";
/**
 * `box` のブロックの読み方 (#3349)。読む処理と書き戻す処理と日英の誤りの文を、入口に置く定義 (`block.ts`) と分けて持つ。
 * 軽い入口は、後から読む図の種類の個別ブロックの読み方を、書いた図が使う時に読む
 */
import type { BlockReading } from "../block";
import { attrs, num, shown } from "../../print-kit";
import { fail, isOneOf, readDeclared } from "../../read-kit";
import type { Box, DiagramModel } from "../../schema";
import { readLook } from "../color/read";
import { declareRegion } from "../group/read";
import { LANE_ATTRS } from "../item/block";
import { LANE_MOST } from "../line/block";
import { urlOf } from "../link/read";

/**
 * 配管の図 (#3389) の箱は関係者で、種類は行から導くので、書ける属性は形を替える `icon` と、トークンの箱の名前の下の字 `note` (#3803)。
 * `note` はトークンの箱にだけ書け、トークンの箱かは `hold` の行を全て読んでから槽のブロックが確かめる
 */
export const PARTY_ATTRS = ["icon", "note", "color", ...BOX_PAINT_KEYS] as const;

/**
 * 持ち主ごとのカードの図 (#3846) の箱は持ち主の列で、書ける属性は見出しの名前の脇に出す `note` と、列で出す印の語 `mark`。
 * `mark` はほかの種類の図の箱には書けない
 */
export const COLUMN_ATTRS = ["note", "mark", "icon"] as const;

/** 列の図の箱の `order` に書ける並べ方。`none` は順番の無い置き場 (#3351) */
export const ORDERS = ["none"] as const;

/** 列の図の箱の `limit` に書ける値。1 から 1 列に並べられる札の数 (`LANE_MOST`) までの整数 (#3624) */
const LIMIT = /^[1-9][0-9]?$/u;

export interface BoxMessages {
  matchGroups: string;
  matchDirection: string;
  netSelfEdge: string;
  nestOnly: string;
  nestCycle: string;
  undeclaredBox: (id: string) => string;
  /** 線の端などの箱を書く所に、グループの名札を書いた (#4223) */
  groupForBox: (id: string) => string;
  /** 箱を宣言しない図で、線に出た名前 `id` が前に出た名前 `like` と 1 字だけ違う (#3438)。誤りでなく知らせの文 */
  similarBox: (id: string, like: string) => string;
  noBoxes: string;
  /** 列の図の箱だけの属性 (`order` と `limit`) を、別の種類の図の箱に書いた (#3351、#3624) */
  lineupOnlyAttr: (key: string) => string;
  /** 箱の `order` に `none` 以外を書いた */
  orderNone: string;
  /** 箱の `limit` に 1 から `most` までの整数でない値を書いた (#3624) */
  limitRange: (most: number) => string;
  /** 持ち主ごとのカードの図の箱だけの属性 (`mark`) を、別の種類の図の箱に書いた (#3846) */
  cardsOnlyAttr: (key: string) => string;
}

/** 箱の宣言の行。使う人が足した箱のブロックの箱は、行の頭にそのブロックの名前 (`+<名前>`) を書く (#3399) */
const declareBox = (b: Box): string =>
  `${b.block ?? "box"} ${b.id}${shown(b.id, b.name)}${attrs(
    [
      ["note", b.sub],
      // 札で見せる図の札の下の例 (#3877)
      ["example", b.example],
      ["color", b.color],
      ["fill", b.fill],
      ["pattern", b.pattern],
      ["border", borderWords(b.border)],
      ["icon", b.icon],
      ["link", b.link],
      ["order", b.order],
      ["limit", num(b.limit)],
      // 回り続ける図の手順の長さ (#3638) と、列の図の階段の見た目の層の時間 (#3640)
      ["time", b.time],
      // 持ち主ごとのカードの図の列で出す印の語 (#3846)
      ["mark", b.mark],
      ["in", b.parent],
      ["amount", b.amount],
      ["size", sizeText(b.size)],
      ["move", moveText(b.move)],
    ],
    b.main ? ["main"] : [],
  )}`;

/**
 * 区画と箱の宣言の塊。塊どうしは空行で区切る。
 * 箱は JSON の並びのまま書き、同じ区画の箱が続く所を 1 つの `group … end` にする。区画の箱が飛び飛びの時は同じ `group` を開き直す。
 * 区画の並びが箱の現れる順と違う時と、箱の無い区画がある時は、先に全ての区画を中の無い `group … end` で宣言してから開き直す
 */
function declarations(diagram: DiagramModel): string[] {
  const regions = diagram.regions ?? [];
  const runs: { region?: string; boxes: Box[] }[] = [];
  for (const b of diagram.boxes) {
    const last = runs.at(-1);
    if (last && last.region === b.region) last.boxes.push(b);
    else runs.push({ ...(b.region !== undefined ? { region: b.region } : {}), boxes: [b] });
  }
  if (regions.some((region) => region.parent)) {
    const byId = new Map(regions.map((region) => [region.id, region]));
    const wrap = (id: string | undefined, content: string[]): string => {
      const ancestors = new Set<string>();
      while (id && !ancestors.has(id)) {
        ancestors.add(id);
        content = [`group ${id}`, ...content.map((line) => `  ${line}`), "end"];
        id = byId.get(id)?.parent;
      }
      return content.join("\n");
    };
    return [
      ...regions.map((region) => wrap(region.parent, [declareRegion(region), "end"])),
      ...runs.map((run) => wrap(run.region, run.boxes.map(declareBox))),
    ];
  }
  const opened = [
    ...new Set(runs.flatMap((run) => (run.region === undefined ? [] : [run.region]))),
  ];
  const inOrder =
    opened.length === regions.length && opened.every((id, i) => regions[i]?.id === id);
  const declared = new Set<string>();
  const blocks: string[] = [];
  if (!inOrder) {
    for (const r of regions) {
      blocks.push(`${declareRegion(r)}\nend`);
      declared.add(r.id);
    }
  }
  for (const run of runs) {
    const lines = run.boxes.map(declareBox);
    if (run.region === undefined) {
      blocks.push(lines.join("\n"));
      continue;
    }
    const region = regions.find((r) => r.id === run.region);
    const open = declared.has(run.region) || !region ? `group ${run.region}` : declareRegion(region);
    declared.add(run.region);
    blocks.push([open, ...lines.map((line) => `  ${line}`), "end"].join("\n"));
  }
  return blocks;
}

export const reading: BlockReading<BoxMessages> = {
  read: {
    // `box` の行。開いている `group` の中なら、その区画に置く
    box: (source, state) => {
      state.beforeSteps(source);
      const allowed =
        state.kind === "lineup"
          ? LANE_ATTRS
          : state.kind === "pipe"
            ? PARTY_ATTRS
            : state.kind === "cards"
              ? COLUMN_ATTRS
              : (state.attrs.box ?? []);
      const declared = readDeclared(
        source,
        "box",
        [...new Set([...allowed, ...PLACE_ATTRS.box])],
        {
          ...state.m,
          badAttr: (key, keys) =>
            key === "time"
              ? state.m.badAttr(key, keys)
              : paintValuesMessage("box", key, keys, state.lang),
        },
        ["main"],
      );
      state.claim(source, declared.id, declared.idAt);
      state.figure.firstBox ??= source;
      const fill = declared.attrs.get("fill");
      const pattern = declared.attrs.get("pattern");
      const border = declared.attrs.get("border");
      const atValue = ({ at, value }: { at: number; value: string }) => {
        const start = source.text.indexOf(":", at) + 1;
        return source.text.indexOf(value, start);
      };
      const paintColor = declared.attrs.get("color");
      if (state.kind === "pipe" && paintColor)
        appearanceValue(
          source,
          atValue(paintColor),
          "color",
          paintColor.value,
          PAINT_COLORS,
          state.lang,
        );
      const { note, ...look } = readLook(source, declared.attrs, state.m);
      const parent = declared.attrs.get("in");
      const amount = declared.attrs.get("amount");
      const nesting = parent ?? amount;
      if (nesting && !state.rules?.nestedBoxes) throw fail(source, nesting.at, state.m.nestOnly);
      if (parent) (state.figure.nesting ??= new Map()).set(declared.id, { source, at: parent.at });
      const noteAttr = declared.attrs.get("note");
      if (noteAttr && state.kind === "pipe") (state.figure.pipe.notes ??= []).push({ source, id: declared.id, at: noteAttr.at });
      // 札の下の例 (#3877) は、札で見せる図の note を持つ箱にだけ書ける。札を持たない箱の例は描く所が無いので断る
      const example = declared.attrs.get("example");
      if (example && !(state.pop && note !== undefined)) throw fail(source, example.at, state.m.exampleWithoutPop);
      const link = declared.attrs.get("link");
      const order = declared.attrs.get("order");
      if (order && state.kind !== "lineup") throw fail(source, order.at, state.m.lineupOnlyAttr("order"));
      if (order && !isOneOf(ORDERS, order.value)) throw fail(source, source.text.indexOf(order.value, order.at + "order".length), state.m.orderNone);
      // 上限の値の誤り (0、13、2.5、many) は、値でなく limit の語の所を指す。書けない図の種類に書いた誤りと同じ所を指すため
      const limit = declared.attrs.get("limit");
      if (limit && state.kind !== "lineup") throw fail(source, limit.at, state.m.lineupOnlyAttr("limit"));
      if (limit && (!LIMIT.test(limit.value) || Number(limit.value) > LANE_MOST)) throw fail(source, limit.at, state.m.limitRange(LANE_MOST));
      const group = state.figure.group;
      // 層の時間か手順の長さ (#3640、#3638)。書ける図の見た目と値は、列の図はチップのブロックが、回り続ける図は輪のブロックが確かめる
      const time = declared.attrs.get("time");
      const mark = declared.attrs.get("mark");
      if (mark && state.kind !== "cards") throw fail(source, mark.at, state.m.cardsOnlyAttr("mark"));
      state.figure.boxes.push({
        id: declared.id,
        name: declared.name ?? declared.id,
        ...(parent ? { parent: parent.value } : {}),
        ...(amount ? { amount: amount.value } : {}),
        ...(declared.attrs.has("main") ? { main: true } : {}),
        ...(note !== undefined ? { sub: note } : {}),
        ...(example ? { example: example.value } : {}),
        ...look,
        ...boxPlacement(source, declared.attrs, state),
        ...(fill
          ? { fill: appearanceValue(source, fill.at, "fill", fill.value, BOX_FILLS, state.lang) }
          : {}),
        ...(pattern
          ? {
              pattern: appearanceValue(
                source,
                atValue(pattern),
                "pattern",
                pattern.value,
                BOX_PATTERNS,
                state.lang,
              ),
            }
          : {}),
        ...(border
          ? { border: readBorder(source, atValue(border), border.value, state.lang) }
          : {}),
        ...(group ? { region: group.id } : {}),
        ...(link ? { link: urlOf(source, "link", link, state.m) } : {}),
        ...(order ? { order: order.value as (typeof ORDERS)[number] } : {}),
        ...(limit ? { limit: Number(limit.value) } : {}),
        ...(time ? { time: time.value } : {}),
        ...(mark ? { mark: mark.value } : {}),
      });
    },
  },
  settle: (state, head) => {
    const groups = state.figure.regions;
    if (
      state.rules?.groups !== undefined &&
      groups.length > 0 &&
      (groups.length !== state.rules.groups ||
        groups.some((group) => !state.figure.boxes.some((box) => box.region === group.id)) ||
        state.figure.boxes.some((box) => !box.region))
    )
      throw fail(head, 0, state.m.matchGroups);
    if (!state.figure.nesting) return;
    const boxes = new Map(state.figure.boxes.map((box) => [box.id, box]));
    for (const [id, { source, at }] of state.figure.nesting) {
      const error = invalidParent(id, boxes);
      if (error)
        throw fail(source, at, error.loop ? state.m.nestCycle : state.m.undeclaredBox(error.id));
    }
  },
  afterEdge: (edge, state, source) => {
    if (state.rules?.selfEdges === false && edge.from === edge.to)
      throw fail(source, 0, state.m.netSelfEdge);
    const [from, to] = state.figure.regions;
    if (!state.rules?.acrossGroups || !from || !to) return;
    if (
      !state.figure.boxes.some((box) => box.id === edge.from && box.region === from.id) ||
      !state.figure.boxes.some((box) => box.id === edge.to && box.region === to.id)
    )
      throw fail(source, 0, state.m.matchDirection);
  },
  print: { declare: declarations },
  messages: {
    ja: {
      matchGroups: "左右に箱を入れた group を2つ書く",
      matchDirection: "左の組の箱から右の組の箱へ線を引く",
      netSelfEdge: "1本の線で同じ箱の両端を結べない",
      nestOnly: "in と amount は範囲の図の箱に書く",
      nestCycle: "範囲を自分の内側に置けない",
      undeclaredBox: (id) => `${id} という箱は宣言していない`,
      groupForBox: (id) => `${id} はグループで、線は箱にだけつながる。${id} の中の箱を書くか、${id} を box で宣言する`,
      similarBox: (id, like) => `${id} は ${like} と1文字だけ違う別の箱になる。同じ箱なら名前を揃える`,
      noBoxes: "箱を1つ以上宣言する",
      lineupOnlyAttr: (key) => `${key} は lineup (担当表) の box にだけ書ける`,
      orderNone: "order には none だけを書ける。順番を持たない箱に書く",
      limitRange: (most) => `limit には1から ${most} までの整数を書く。その箱に並べられるカードの数の上限になる`,
      cardsOnlyAttr: (key) => `${key} は cards (受け渡し図) の box にだけ書ける`,
    },
    en: {
      matchGroups: "Declare two non-empty groups and put each box in a group",
      matchDirection: "Connect a box in the first group to a box in the second",
      netSelfEdge: "A network link must connect two different boxes",
      nestOnly: "in and amount are only available on a nest box",
      nestCycle: "A scope cannot contain itself",
      undeclaredBox: (id) => `No box named ${id} is declared`,
      groupForBox: (id) => `${id} is a group, and lines join boxes only. Name a box inside ${id}, or declare ${id} with box`,
      similarBox: (id, like) => `${id} differs from ${like} by one character and becomes another box. Use one name if they are the same box`,
      noBoxes: "Declare at least one box",
      lineupOnlyAttr: (key) => `${key} can be written only on box lines of lineup diagrams`,
      orderNone: "order takes only none. Write it on a box that holds chips in no order",
      limitRange: (most) => `limit takes a whole number from 1 to ${most}, the most chips the box holds`,
      cardsOnlyAttr: (key) => `${key} can be written only on box lines of owner card diagrams (cards)`,
    },
  },
};
