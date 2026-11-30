/**
 * `press` のブロックの読み方 (#3349)。読む処理と書き戻す処理と日英の誤りの文を、入口に置く定義 (`block.ts`) と分けて持つ。
 * 軽い入口は、後から読む図の種類の個別ブロックの読み方を、書いた図が使う時に読む
 */
import { attrs, num } from "../../print-kit";
import { type Attr, fail, readDeclared } from "../../read-kit";
import type { SourceLine } from "../../tokenize";
import { faultOf, needed, refer, valueAt } from "../../try-read";
import type { BlockReading, ParseState } from "../block";

const PUSH = /^press\s+(\S+)\s*$/du;

/** 釦が取り出す件数。1 以上の整数 */
const COUNT = /^[1-9][0-9]*$/u;

export interface PressMessages {
  pressShape: string;
  /** 釦の置き場所 `at` に釦を名指した */
  pressAt: (id: string) => string;
  badTake: string;
  /** `take` に並べた件数の数が `from` の待ち行列の数 `queues` と合わない (#4052) */
  takeCount: (queues: number) => string;
  /** `from` に待ち行列 `queue` を 2 度書いた (#3453) */
  fromTwice: (queue: string) => string;
}

/**
 * `from` の値の、`,` で区切った待ち行列の名札と位置 (#3453)。2 つ以上の待ち行列は `"` で囲んで書くので、属性は囲みの中を 1 つの値で渡す。
 * 同じ待ち行列を 2 度書かない
 */
function fromQueues(source: SourceLine, attr: Attr, state: ParseState): Attr[] {
  const { m } = state;
  const queues: Attr[] = [];
  let from = valueAt(source, attr);
  for (const piece of attr.value.split(",")) {
    const value = piece.trim();
    const at = value === "" ? from : source.text.indexOf(value, from);
    if (value === "") throw fail(source, at, m.pressShape);
    if (queues.some((q) => q.value === value)) throw fail(source, at, m.fromTwice(value));
    queues.push({ value, at });
    from = at + value.length;
  }
  return queues;
}

/**
 * `take` の値の、`,` で区切った件数 (#4052)。待ち行列ごとの件数は `"` で囲んで書くので、属性は囲みの中を 1 つの値で渡す。
 * どの件数も 1 以上の整数で、違えばその件数の位置を名指して断る
 */
function takeCounts(source: SourceLine, attr: Attr, state: ParseState): number[] {
  const { m } = state;
  const counts: number[] = [];
  let from = valueAt(source, attr);
  for (const piece of attr.value.split(",")) {
    const value = piece.trim();
    const at = value === "" ? from : source.text.indexOf(value, from);
    if (!COUNT.test(value)) throw fail(source, at, m.badTake);
    counts.push(Number(value));
    from = at + value.length;
  }
  return counts;
}

/**
 * 最初の step より前の `press <名札> [from: <待ち行列>, into: <機械の列か記録の列>, take: <数>, at: <部品>]` の行。
 * `from` に `"<待ち行列>, <待ち行列>"` と 2 つ以上の待ち行列を並べた釦は、原本の `from` に名札の配列を持つ (#3453)。1 つなら今どおり名札の字を持つ。
 * `take` に `"<数>, <数>"` と待ち行列ごとの件数を `from` と同じ順に並べた釦は、原本の `take` に数の配列を持つ。1 つなら今どおり数を持つ (#4052)
 */
function readPress(source: SourceLine, state: ParseState): void {
  const { m } = state;
  const declared = readDeclared(source, "press", state.attrs.press ?? [], m);
  if (declared.name !== undefined) throw fail(source, 0, m.pressShape);
  state.declare(source, declared.id, declared.idAt);
  const read = declared.attrs;
  const rest = source.text.indexOf("[");
  const at = rest < 0 ? source.text.length : rest;
  const from = needed(source, read, "press", "from", at, state);
  const into = needed(source, read, "press", "into", at, state);
  const take = needed(source, read, "press", "take", at, state);
  const takes = takeCounts(source, take, state);
  const froms = fromQueues(source, from, state);
  if (takes.length > 1 && takes.length !== froms.length) throw fail(source, valueAt(source, take), m.takeCount(froms.length));
  for (const queue of froms) refer(source, queue, ["queue"], state);
  refer(source, into, ["chain", "log"], state);
  const place = read.get("at");
  if (place) {
    refer(source, place, ["route", "queue", "chain", "log", "ask"], state);
    if (place.value === declared.id) throw fail(source, valueAt(source, place), m.pressAt(place.value));
  }
  state.figure.try.parts.push({
    type: "press",
    id: declared.id,
    from: froms.length === 1 ? (froms[0]?.value ?? from.value) : froms.map((q) => q.value),
    into: into.value,
    take: takes.length === 1 ? (takes[0] ?? Number(take.value)) : takes,
    ...(place ? { at: place.value } : {}),
  });
}

/** 段の中の `press <釦>` の行。空の待ち行列から取り出す釦と、2 つ以上の待ち行列のどれかが `take` 件に満たない釦は押せない */
function readPush(source: SourceLine, state: ParseState): void {
  const { m } = state;
  const step = state.inStep(source);
  const found = PUSH.exec(source.text);
  const id = found?.[1];
  if (!found || id === undefined) throw fail(source, 0, m.pressShape);
  const at = found.indices?.[1]?.[0] ?? 0;
  const declared = state.figure.try.parts.find((p) => p.id === id);
  if (!declared) throw fail(source, at, m.undeclaredPart(id));
  if (declared.type !== "press") throw fail(source, at, m.wrongPart(id, ["press"]));
  const fault = state.figure.try.run?.press(id).fault;
  if (fault) throw faultOf(source, fault, state, [], id);
  step.events.push({ type: "press", press: id });
}

export const reading: BlockReading<PressMessages> = {
  read: {
    press: (source, state) => (state.current() ? readPush(source, state) : readPress(source, state)),
  },
  print: {
    part: (part) =>
      part.type === "press"
        ? `press ${part.id}${attrs([
            ["from", typeof part.from === "string" ? part.from : part.from.join(", ")],
            ["into", part.into],
            ["take", typeof part.take === "number" ? num(part.take) : part.take.join(", ")],
            ["at", part.at],
          ])}`
        : "",
    events: {
      press: (e) => `press ${e.press}`,
    },
  },
  messages: {
    ja: {
      pressShape:
        'press は最初の step より前なら press <名札> [from: <待ち行列>, into: <機械の列か記録の列>, take: <数>]、step の中なら press <名札> の形で書く。from に 2 つ以上の待ち行列を書く時は from: "<待ち行列>, <待ち行列>" と囲む',
      pressAt: (id) => `${id} は釦なので、釦の置き場所にできない`,
      badTake: "take は 1 以上の整数にする",
      takeCount: (queues) => `take に待ち行列ごとの件数を並べる時は、from の待ち行列と同じ ${queues} つを書く`,
      fromTwice: (queue) => `${queue} は from にもう書いた`,
    },
    en: {
      pressShape:
        'Write press as press <id> [from: <queue>, into: <chain or log>, take: <count>] before the first step, or as press <id> inside a step. Wrap two or more queues in from as from: "<queue>, <queue>"',
      pressAt: (id) => `${id} is a button, so a button cannot be placed at it`,
      badTake: "take is a whole number of 1 or more",
      takeCount: (queues) => `When take lists a count for each queue, write ${queues} counts, as many as the queues in from`,
      fromTwice: (queue) => `${queue} is already in from`,
    },
  },
};
