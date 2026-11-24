/**
 * 量の目盛りのブロックの読み方 (#3880)。読む処理と書き戻す処理と日英の誤りの文を、入口に置く定義 (`block.ts`) と分けて持つ。
 *
 * `gauge` の行は最初の `step` より前に書き、宣言した目盛りは読んでいる記法の状態の `figure.gauges` に積む。
 * 目盛りの名札は箱や項目と同じ名札の並びから取り、`on` の箱と中身の帯の欄と列の図の見た目は全ての宣言を読んでから確かめる。
 * 段の中の `set` の行は、宣言した目盛りの名札を書いた行だけを読み、ほかの行は中身の帯のブロックに任せる。
 * 目盛りを宣言した図で、目盛りでも帯の欄でもない名札を書いた `set` の行は、その名札を挙げて断る。
 */
import { attrs, name, num } from "../../print-kit";
import { fail, readDeclared, skipSpaces } from "../../read-kit";
import type { SourceLine } from "../../tokenize";
import type { BlockReading, ParseState } from "../block";
import { GAUGE_ATTRS, GAUGE_KINDS, GAUGELESS_LINEUP, type Gauge, type GaugeSet } from "./block";

export interface GaugeMessages {
  /** 目盛りの置き場を持たない図の種類に `gauge` を書いた */
  gaugeKind: string;
  /** 列の図の層の見た目か階段の見た目に `gauge` を書いた */
  gaugeLineupShape: (shape: string) => string;
  /** `gauge` を段の中に書いた */
  gaugeInStep: string;
  /** `on` に宣言していない箱を書いた */
  gaugeNoBox: (box: string) => string;
  /** `limit` が 0 より大きい数でない */
  gaugeLimit: (id: string) => string;
  /** 目盛りの名札が中身の帯の欄の名前と同じ */
  gaugeFieldClash: (id: string) => string;
  /** `set` に宣言していない目盛りを書いた */
  gaugeUnknown: (id: string) => string;
  /** `set` の値が 0 以上の数でない */
  gaugeValue: (id: string) => string;
}

/** 0 以上の数の字。`-` で始まる字と、数でない字は当たらない */
const NUMBER = /^[0-9]+(\.[0-9]+)?$/u;

/** `gauge <名札> as <名前> [on: <箱>, limit: <数>, unit: <単位>, over: <字>]` の行 */
function readGauge(source: SourceLine, state: ParseState): void {
  const { m, figure } = state;
  if (!GAUGE_KINDS.includes(state.kind)) throw fail(source, 0, m.gaugeKind);
  if (state.current()) throw fail(source, 0, m.gaugeInStep);
  state.beforeSteps(source);
  const declared = readDeclared(source, "gauge", GAUGE_ATTRS, m);
  state.claim(source, declared.id, declared.idAt);
  const limit = declared.attrs.get("limit");
  if (limit && (!NUMBER.test(limit.value) || Number(limit.value) <= 0)) throw fail(source, limit.at, m.gaugeLimit(declared.id));
  const on = declared.attrs.get("on");
  const unit = declared.attrs.get("unit")?.value;
  const over = declared.attrs.get("over")?.value;
  const gauge: Gauge = {
    id: declared.id,
    name: declared.name ?? declared.id,
    ...(on ? { on: on.value } : {}),
    ...(limit ? { limit: Number(limit.value) } : {}),
    ...(unit !== undefined ? { unit } : {}),
    ...(over !== undefined ? { over } : {}),
  };
  (figure.gauges ??= []).push({ gauge, source, idAt: declared.idAt, ...(on ? { onAt: on.at } : {}) });
}

/** `set <名札>: <総量>` の行の名札と、名札の位置と、`:` の位置。名札は `"` で囲める */
function setTarget(source: SourceLine): { id: string; at: number; colon: number } {
  const text = source.text;
  const at = skipSpaces(text, "set".length);
  if (text[at] === '"') {
    const end = text.indexOf('"', at + 1);
    return { id: end < 0 ? text.slice(at + 1) : text.slice(at + 1, end), at, colon: end < 0 ? -1 : skipSpaces(text, end + 1) };
  }
  let colon = at;
  while (colon < text.length && text[colon] !== ":" && text[colon] !== "[") colon++;
  return { id: text.slice(at, colon).trim(), at, colon };
}

/** 段の中の `set <目盛り>: <総量>` の行。目盛りの名札でない行は読まずに false を返す */
function takeSet(source: SourceLine, state: ParseState): boolean {
  const { m, figure } = state;
  const gauges = figure.gauges ?? [];
  if (gauges.length === 0) return false;
  const { id, at, colon } = setTarget(source);
  const gauge = gauges.find((g) => g.gauge.id === id)?.gauge;
  if (!gauge) {
    if (figure.strip?.fields.includes(id)) return false;
    throw fail(source, at, m.gaugeUnknown(id));
  }
  const text = source.text;
  // 総量の後ろに属性 (`[tag: …]`) を書いた行と、数でない値と負の数は、総量の所を指して断る
  const written = text[colon] === ":" ? text.slice(colon + 1).trim() : "";
  if (!NUMBER.test(written)) throw fail(source, text[colon] === ":" ? skipSpaces(text, colon + 1) : at, m.gaugeValue(id));
  const event: GaugeSet = { type: "gauge", gauge: gauge.id, value: Number(written) };
  state.inStep(source).events.push(event);
  return true;
}

/** 全ての宣言を読んだ後に、`on` の箱と、中身の帯の欄の名前と、列の図の見た目を確かめる */
function settleGauges(state: ParseState): void {
  const { m, figure } = state;
  const shape = figure.lineup.shape;
  for (const { gauge, source, idAt, onAt } of figure.gauges ?? []) {
    if (state.kind === "lineup" && shape && GAUGELESS_LINEUP.includes(shape.value)) throw fail(source, 0, m.gaugeLineupShape(shape.value));
    if (gauge.on !== undefined && !figure.boxes.some((box) => box.id === gauge.on)) throw fail(source, onAt ?? 0, m.gaugeNoBox(gauge.on));
    if (figure.strip?.fields.includes(gauge.id)) throw fail(source, idAt, m.gaugeFieldClash(gauge.id));
  }
}

export const reading: BlockReading<GaugeMessages> = {
  read: {
    gauge: (source, state) => {
      readGauge(source, state);
    },
  },
  take: (source, state) => takeSet(source, state),
  settle: (state) => settleGauges(state),
  print: {
    events: { gauge: (e) => `set ${e.gauge}: ${e.value}` },
    figure: (diagram) =>
      (diagram.gauges ?? []).map(
        (g) => `gauge ${g.id} as ${name(g.name)}${attrs([["on", g.on], ["limit", num(g.limit)], ["unit", g.unit], ["over", g.over]])}`,
      ),
  },
  messages: {
    ja: {
      gaugeKind: "gauge (目盛り) は flow と lineup の図に置ける",
      gaugeLineupShape: (shape) => `gauge (目盛り) は lineup の ${shape} の見た目に置けない。帯を並べる見た目か stations の見た目に置く`,
      gaugeInStep: "gauge は最初の step より前に書く。段の中の値は set <目盛り>: <総量> で書く",
      gaugeNoBox: (box) => `on の ${box} という箱は宣言していない`,
      gaugeLimit: (id) => `${id} の limit は 0 より大きい数で書く`,
      gaugeFieldClash: (id) => `${id} は strip の欄と同じ名前なので、目盛りの名札に使えない`,
      gaugeUnknown: (id) => `${id} という目盛りは宣言していない。gauge ${id} as <名前> で宣言する`,
      gaugeValue: (id) => `set ${id}: <総量> の総量は 0 以上の数で書く`,
    },
    en: {
      gaugeKind: "gauge can be placed in flow and lineup diagrams",
      gaugeLineupShape: (shape) => `gauge cannot be placed in the ${shape} look of a lineup. Use the board look or the stations look`,
      gaugeInStep: "Write gauge before the first step. Write the amount of a step as set <gauge>: <total>",
      gaugeNoBox: (box) => `The box ${box} given to on is not declared`,
      gaugeLimit: (id) => `Write the limit of ${id} as a number above 0`,
      gaugeFieldClash: (id) => `${id} is also a strip field, so it cannot be the id of a gauge`,
      gaugeUnknown: (id) => `No gauge named ${id} is declared. Declare it with gauge ${id} as <name>`,
      gaugeValue: (id) => `Write the total in set ${id}: <total> as a number of 0 or more`,
    },
  },
};
