/**
 * `tick` のブロックの読み方 (#3536)。読む処理と書き戻す処理と日英の誤りの文を、入口に置く定義 (`block.ts`) と分けて持つ。
 * 軽い入口は、後から読む図の種類の個別ブロックの読み方を、書いた図が使う時に読む
 */
import { attrs, num } from "../../print-kit";
import { type Attr, fail, readDeclared } from "../../read-kit";
import type { SourceLine } from "../../tokenize";
import { needed, refer, valueAt } from "../../try-read";
import type { BlockReading, ParseState } from "../block";

/** 目盛りの数。2 以上の整数 */
const COUNT = /^([2-9]|[1-9][0-9]+)$/u;

/** 量。0 以上の数 */
const AMOUNT = /^(0|[1-9][0-9]*)(\.[0-9]+)?$/u;

export interface TickMessages {
  tickShape: string;
  /** `count` が 2 以上の整数でない */
  tickCount: string;
  /** `from`、`gain`、`most` が 0 以上の数でない (`most` は 0 も断る) */
  tickAmount: (key: string) => string;
  /** 時間軸の最後の目盛りより先へ時刻を進める釦 */
  tickEnd: (part: string, count: number) => string;
  /** 時間軸へ送る費用 (2 つ目の欄の値) が数でない */
  tickCost: (part: string, value: string) => string;
}

/** 属性 `attr` を 0 以上の数として読む。`positive` なら 0 も断る */
function amountOf(source: SourceLine, attr: Attr, key: string, state: ParseState, positive = false): number {
  if (!AMOUNT.test(attr.value) || (positive && Number(attr.value) === 0)) throw fail(source, valueAt(source, attr), state.m.tickAmount(key));
  return Number(attr.value);
}

/** `tick <名札> [count: <数>, unit: <単位>, from: <量>, gain: <量>, most: <量>, no: <エラーの名前>, into: <記録の列>]` の行 */
function readTick(source: SourceLine, state: ParseState): void {
  const { m } = state;
  if (state.current()) throw fail(source, 0, m.tryPartInStep("tick"));
  const declared = readDeclared(source, "tick", state.attrs.tick ?? [], m);
  if (declared.name !== undefined) throw fail(source, 0, m.tickShape);
  state.declare(source, declared.id, declared.idAt);
  const open = source.text.indexOf("[");
  const end = open < 0 ? source.text.length : open;
  const read = declared.attrs;
  const count = needed(source, read, "tick", "count", end, state);
  if (!COUNT.test(count.value)) throw fail(source, valueAt(source, count), m.tickCount);
  const from = amountOf(source, needed(source, read, "tick", "from", end, state), "from", state);
  const gain = amountOf(source, needed(source, read, "tick", "gain", end, state), "gain", state);
  const mostAttr = read.get("most");
  const most = mostAttr ? amountOf(source, mostAttr, "most", state, true) : undefined;
  const no = needed(source, read, "tick", "no", end, state);
  const into = needed(source, read, "tick", "into", end, state);
  refer(source, into, ["log"], state);
  const unit = read.get("unit")?.value;
  state.figure.try.parts.push({
    type: "tick",
    id: declared.id,
    count: Number(count.value),
    ...(unit !== undefined ? { unit } : {}),
    from,
    gain,
    ...(most !== undefined ? { most } : {}),
    no: no.value,
    into: into.value,
  });
}

export const reading: BlockReading<TickMessages> = {
  read: { tick: readTick },
  print: {
    part: (part) =>
      part.type === "tick"
        ? `tick ${part.id}${attrs([
            ["count", num(part.count)],
            ["unit", part.unit],
            ["from", num(part.from)],
            ["gain", num(part.gain)],
            ["most", part.most === undefined ? undefined : num(part.most)],
            ["no", part.no],
            ["into", part.into],
          ])}`
        : "",
  },
  messages: {
    ja: {
      tickShape: "tick は tick <名札> [count: <目盛りの数>, from: <最初の量>, gain: <1 目盛りで溜まる量>, no: <エラーの名前>, into: <記録の列>] の形で書く。unit と most は省ける",
      tickCount: "count は 2 以上の整数にする",
      tickAmount: (key) => `${key} は 0 以上の数にする${key === "most" ? " (0 は書けない)" : ""}`,
      tickEnd: (part, count) => `${part} の時間軸は ${count} 目盛りで、最後の目盛りより先へは時刻を進められない`,
      tickCost: (part, value) => `${part} へ送る 2 つ目の欄の値は費用の数にする (${value} は数でない)`,
    },
    en: {
      tickShape: "Write a tick as tick <id> [count: <ticks>, from: <first amount>, gain: <amount per tick>, no: <error name>, into: <log>]. unit and most are optional",
      tickCount: "count is a whole number of 2 or more",
      tickAmount: (key) => `${key} is a number of 0 or more${key === "most" ? " (not 0)" : ""}`,
      tickEnd: (part, count) => `The time axis ${part} has ${count} ticks, so time cannot move past the last tick`,
      tickCost: (part, value) => `The second field sent to ${part} is the cost, a number (${value} is not a number)`,
    },
  },
};
