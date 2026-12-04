/**
 * 物の集まりの図 (`stock`、#4178) の記法を読む処理と書き戻す処理と、原本の形との行き来。
 *
 * 記法は `stock <題> [look: zones]` か `stock <題> [shape: chain]` で始め、段より前に宣言の行
 * (`queue`、`table` と字下げした `row`、`pool`、`rule`、`item`、`event`) を、段 (`step` と `say`) の中に起きることの行
 * (`input`、`point`、`unlock`、`use`、`make`、`check`、`fail`、`refuse`、`line`、`pick`、`diff`、`set`、`note`) を書く。
 * 書き戻す時は、宣言の行を種類ごとに決まった順 (`docs/design/specs/stock-pairs.md`) に並べ、段の中の行は書いた順に並べる。
 *
 * 前の段か同じ段で使った物をもう一度 `use` する行と、宣言していない物を指す行は、行と列と理由を名指して読む時に断る。
 * 原本の JSON も同じ決まりで確かめ (`stockErrors`)、誤りは段の欄の場所 (`/steps/...`) で返す
 */
import { messagesFor } from "../messages";
import { markParsed } from "../parsed";
import type { Parsed } from "../parser";
import { attrs, name, shown } from "../print-kit";
import {
  type Attr,
  fail,
  ID,
  NotationError,
  readAttrs,
  readDeclared,
  readName,
  skipSpaces,
} from "../read-kit";
import type { Diagram, DiagramModel, FieldError, Step } from "../schema";
import { printSteps, readNamedIn, stepReader } from "../step-lines";
import { isBlankOrComment, type SourceLine, tokenize } from "../tokenize";
import { DEFAULT_LANG, type NotationLang } from "../words";
import { moneyOf } from "./amount";
import type {
  StockEventDecl,
  StockItem,
  StockRow,
  StockRule,
  StockSpec,
  StockStepEvent,
} from "./types";

/** 1 行目の頭の語 */
export const STOCK = "stock";

/** 段より前に書く宣言の行の頭の語。書き戻す順 */
const DECLS = ["queue", "table", "row", "pool", "rule", "item", "event"] as const;

/** 段の中に書く行の頭の語 */
const ACTS = [
  "input",
  "point",
  "unlock",
  "use",
  "make",
  "check",
  "fail",
  "refuse",
  "line",
  "pick",
  "diff",
  "set",
  "note",
] as const;

/** `pick` の行の、今使われていない全ての物を指す語 */
const UNUSED = "unused";

interface StockMessages {
  head: string;
  badLine: (word: string) => string;
  declAfterStep: (word: string) => string;
  actBeforeStep: (word: string) => string;
  oneOnly: (word: string) => string;
  rowWithoutTable: string;
  idTwice: (id: string) => string;
  shape: (form: string) => string;
  badValue: (key: string, value: string, allowed: string) => string;
  badAmount: (value: string) => string;
  sayTwice: string;
  emptyStep: string;
  noSteps: string;
  unknownItem: (id: string) => string;
  usedTwice: (id: string, where: string) => string;
  unknownEvent: (id: string) => string;
  unknownInput: (id: string) => string;
  unknownRule: (id: string) => string;
  unknownRow: (id: string) => string;
  unknownQueue: (id: string) => string;
  unknownPool: (id: string) => string;
  unknownTarget: (id: string) => string;
  unknownPick: (id: string) => string;
  failWithoutCheck: string;
  /** 記法の行の番号 */
  line: (no: number) => string;
  /** 原本の段の出来事の場所 */
  at: (step: number, event: number) => string;
}

const MESSAGES: Record<NotationLang, StockMessages> = {
  ja: {
    head: "物の集まりの図は 1 行目を stock <題> で始める",
    badLine: (word) =>
      `物の集まりの図に ${word} の行は書けない。宣言は ${DECLS.join(" / ")}、段の中は ${ACTS.join(" / ")} の行を書く`,
    declAfterStep: (word) =>
      `${word} の行が最初の step より後に在る。宣言の行は最初の step より前に書く`,
    actBeforeStep: (word) =>
      `${word} の行が最初の step より前に在る。段の中の行は step の行の下に書く`,
    oneOnly: (word) => `${word} の行は 1 つの図に 1 つまで`,
    rowWithoutTable: "row の行は table の行の下に字下げして書く",
    idTwice: (id) => `名札 ${id} を 2 度使った。名札は図の中で 1 つにする`,
    shape: (form) => `行の形が違う。${form} の形で書く`,
    badValue: (key, value, allowed) => `${key} に ${value} は書けない。書けるのは ${allowed}`,
    badAmount: (value) => `金額 ${value} は数と単位で書く (0.5 BTC)`,
    sayTwice: "1 つの段に say の行は 1 つまで",
    emptyStep: "step の後に段の題を書く",
    noSteps: "物の集まりの図に step の行が無い。段を 1 つ以上書く",
    unknownItem: (id) => `物 ${id} を宣言していない。item の行で宣言するか、前の行の make で作る`,
    usedTwice: (id, where) => `物 ${id} は ${where} の use で使った。物は 1 度だけ使える`,
    unknownEvent: (id) => `出来事 ${id} を宣言していない。event の行で宣言する`,
    unknownInput: (id) => `入力 ${id} が無い。前の行の input で書く`,
    unknownRule: (id) => `規則 ${id} を宣言していない。rule の行で宣言する`,
    unknownRow: (id) => `表の行 ${id} を宣言していない。table の下の row の行で宣言する`,
    unknownQueue: (id) => `順番の帯 ${id} を宣言していない。queue の行で宣言する`,
    unknownPool: (id) => `入れ物 ${id} を宣言していない。pool の行で宣言する`,
    unknownTarget: (id) => `${id} は入れ物でも表でもない。note は pool か table の名札に書く`,
    unknownPick: (id) =>
      `物か表の行 ${id} を宣言していない。pick は item か row の名札か unused を書く`,
    failWithoutCheck: "fail の行は同じ段の check の行の後に書く",
    line: (no) => `${no} 行目`,
    at: (step, event) => `段 ${step + 1} の ${event + 1} 番目の行`,
  },
  en: {
    head: "A stock diagram starts its first line with stock <title>",
    badLine: (word) =>
      `A stock diagram cannot have a ${word} line. Declare with ${DECLS.join(" / ")}, and write ${ACTS.join(" / ")} lines in steps`,
    declAfterStep: (word) =>
      `The ${word} line comes after the first step. Write declarations before the first step`,
    actBeforeStep: (word) =>
      `The ${word} line comes before the first step. Write it under a step line`,
    oneOnly: (word) => `A stock diagram takes at most one ${word} line`,
    rowWithoutTable: "Write row lines indented under the table line",
    idTwice: (id) => `The id ${id} is used twice. Give each part its own id`,
    shape: (form) => `The line is not in the right form. Write ${form}`,
    badValue: (key, value, allowed) => `${key} cannot be ${value}. It takes ${allowed}`,
    badAmount: (value) => `Write the amount ${value} as a number and a unit (0.5 BTC)`,
    sayTwice: "A step takes at most one say line",
    emptyStep: "Write the step title after step",
    noSteps: "The stock diagram has no step line. Write one or more steps",
    unknownItem: (id) =>
      `Item ${id} is not declared. Declare it with an item line or make it on an earlier line`,
    usedTwice: (id, where) =>
      `Item ${id} was already used by the use on ${where}. An item can be used only once`,
    unknownEvent: (id) => `Event ${id} is not declared. Declare it with an event line`,
    unknownInput: (id) => `There is no input ${id}. Write it with an input line first`,
    unknownRule: (id) => `Rule ${id} is not declared. Declare it with a rule line`,
    unknownRow: (id) =>
      `Table row ${id} is not declared. Declare it with a row line under the table`,
    unknownQueue: (id) => `Queue ${id} is not declared. Declare it with a queue line`,
    unknownPool: (id) => `Pool ${id} is not declared. Declare it with a pool line`,
    unknownTarget: (id) =>
      `${id} is neither the pool nor the table. Write the id of the pool or the table after note`,
    unknownPick: (id) =>
      `Item or table row ${id} is not declared. Write item or row ids, or unused, after pick`,
    failWithoutCheck: "Write a fail line after a check line in the same step",
    line: (no) => `line ${no}`,
    at: (step, event) => `line ${event + 1} of step ${step + 1}`,
  },
};

/** 段の中の行の形。誤りの文に書く */
const FORMS: Record<(typeof ACTS)[number], string> = {
  input: "input <id> of <event> -> <item> [proof: <proof>]",
  point: "point <event>: <item>, <item>",
  unlock: "unlock <input>",
  use: "use <event>: <item>, <item>",
  make: "make <event>: <id> as <name> [amount: <amount>, lock: <lock>]",
  check: "check <event>",
  fail: "fail <rule>: <value> [stop]",
  refuse: "refuse <event>: <reason>",
  line: "line <queue>: <event>, <event>",
  pick: "pick <item>, <item> [sum: <name>]",
  diff: "diff <event>: <name>",
  set: "set <row>: <value> [by: <event>]",
  note: "note <pool or table>: <text>",
};

/** 記法が物の集まりの図か。最初の空でない行の頭の語で見る */
export function isStockNotation(text: string): boolean {
  const head = tokenize(text).find((line) => !isBlankOrComment(line));
  return head !== undefined && /^stock(?:\s|\[|$)/u.test(head.text);
}

/** 行の頭の語 */
const headOf = (source: SourceLine): string => /^[^\s[]+/u.exec(source.text)?.[0] ?? "";

/** 段の中の行の、名札を書いた場所。欄の名前ごとに、1 つの名札は位置、並びは位置の並び */
type Spots = Record<string, number | number[]>;

/** 読んだ段の中の行と、その行と名札の場所 */
interface ReadAct {
  event: StockStepEvent;
  source: SourceLine;
  spots: Spots;
}

/** `at` から `,` で区切った名札の並びを、`[` の前か行の終わりまで読む。名札ごとの位置も返す */
function readIds(
  source: SourceLine,
  at: number,
  form: string,
  s: StockMessages,
): { ids: string[]; spots: number[]; rest: number } {
  const text = source.text;
  const open = text.indexOf("[", at);
  const end = open < 0 ? text.length : open;
  const ids: string[] = [];
  const spots: number[] = [];
  let i = at;
  for (;;) {
    const start = skipSpaces(text, i);
    const comma = text.indexOf(",", start);
    const stop = comma < 0 || comma > end ? end : comma;
    const id = text.slice(start, stop).trim();
    if (id === "" || !ID.test(id)) throw fail(source, start, s.shape(form));
    ids.push(id);
    spots.push(start);
    if (stop >= end) return { ids, spots, rest: end };
    i = stop + 1;
  }
}

/** `<word> <id>` の名札と、その後ろの位置 */
function readWordId(
  source: SourceLine,
  word: string,
  form: string,
  s: StockMessages,
): { id: string; at: number; rest: number } {
  const text = source.text;
  const at = skipSpaces(text, word.length);
  const id = /^[^\s:[,]+/u.exec(text.slice(at))?.[0];
  if (id === undefined || !ID.test(id)) throw fail(source, at, s.shape(form));
  return { id, at, rest: skipSpaces(text, at + id.length) };
}

/** `<word> <id>:` の名札と、`:` の次の位置 */
function readHead(
  source: SourceLine,
  word: string,
  form: string,
  s: StockMessages,
): { id: string; at: number; rest: number } {
  const read = readWordId(source, word, form, s);
  if (source.text[read.rest] !== ":") throw fail(source, read.rest, s.shape(form));
  return { ...read, rest: read.rest + 1 };
}

/** 行の終わりか `[` の前までの字。空なら形の誤り */
function readText(
  source: SourceLine,
  at: number,
  form: string,
  s: StockMessages,
  m: ReturnType<typeof messagesFor>,
): { value: string; rest: number } {
  const read = readName(source, at, m);
  if (read.value === "") throw fail(source, at, s.shape(form));
  return read;
}

/** `[...]` の属性。無ければ空 */
const attrsAt = (
  source: SourceLine,
  rest: number,
  allowed: readonly string[],
  m: ReturnType<typeof messagesFor>,
  flags: readonly string[] = [],
): Map<string, Attr> =>
  rest < source.text.length ? readAttrs(source, rest, allowed, m, flags) : new Map<string, Attr>();

/** 金額の属性。数と単位の形でなければ誤り */
function amountAttr(
  source: SourceLine,
  found: Attr | undefined,
  s: StockMessages,
): string | undefined {
  if (found === undefined) return undefined;
  if (moneyOf(found.value) === undefined) throw fail(source, found.at, s.badAmount(found.value));
  return found.value;
}

/** 段の中の行を 1 つ読む */
function readAct(
  source: SourceLine,
  word: (typeof ACTS)[number],
  s: StockMessages,
  m: ReturnType<typeof messagesFor>,
): ReadAct {
  const form = FORMS[word];
  const text = source.text;
  const end = (rest: number): void => {
    if (skipSpaces(text, rest) < text.length) throw fail(source, rest, s.shape(form));
  };
  switch (word) {
    case "input": {
      const head = readWordId(source, word, form, s);
      const of = /^of\s+(\S+?)\s*->\s*/du.exec(text.slice(head.rest));
      const eventAt = head.rest + (of?.indices?.[1]?.[0] ?? 0);
      if (!of || !ID.test(of[1] ?? "")) throw fail(source, head.rest, s.shape(form));
      const itemAt = head.rest + of[0].length;
      const item = /^[^\s[,]+/u.exec(text.slice(itemAt))?.[0];
      if (item === undefined || !ID.test(item)) throw fail(source, itemAt, s.shape(form));
      const read = attrsAt(source, skipSpaces(text, itemAt + item.length), ["proof"], m);
      const proof = read.get("proof")?.value;
      return {
        event: {
          type: "stock-input",
          id: head.id,
          event: of[1] ?? "",
          item,
          ...(proof !== undefined ? { proof } : {}),
        },
        source,
        spots: { id: head.at, event: eventAt, item: itemAt },
      };
    }
    case "point":
    case "use": {
      const head = readHead(source, word, form, s);
      const list = readIds(source, head.rest, form, s);
      end(list.rest);
      return {
        event: {
          type: word === "use" ? "stock-use" : "stock-point",
          event: head.id,
          items: list.ids,
        },
        source,
        spots: { event: head.at, items: list.spots },
      };
    }
    case "unlock": {
      const head = readWordId(source, word, form, s);
      end(head.rest);
      return { event: { type: "stock-unlock", input: head.id }, source, spots: { input: head.at } };
    }
    case "make": {
      const head = readHead(source, word, form, s);
      const declared = readDeclared(source, text.slice(0, head.rest), ["amount", "lock"], m);
      const amount = amountAttr(source, declared.attrs.get("amount"), s);
      const lock = declared.attrs.get("lock")?.value;
      return {
        event: {
          type: "stock-make",
          event: head.id,
          id: declared.id,
          name: declared.name ?? declared.id,
          ...(amount !== undefined ? { amount } : {}),
          ...(lock !== undefined ? { lock } : {}),
        },
        source,
        spots: { event: head.at, id: declared.idAt },
      };
    }
    case "check": {
      const head = readWordId(source, word, form, s);
      end(head.rest);
      return { event: { type: "stock-check", event: head.id }, source, spots: { event: head.at } };
    }
    case "fail": {
      const head = readWordId(source, word, form, s);
      let rest = head.rest;
      let value: string | undefined;
      if (text[rest] === ":") {
        const read = readName(source, rest + 1, m);
        if (read.value !== "") value = read.value;
        rest = read.rest;
      }
      if (rest < text.length && text[rest] !== "[") throw fail(source, rest, s.shape(form));
      const stop = attrsAt(source, rest, [], m, ["stop"]).has("stop");
      return {
        event: {
          type: "stock-fail",
          rule: head.id,
          ...(value !== undefined ? { value } : {}),
          ...(stop ? { stop: true as const } : {}),
        },
        source,
        spots: { rule: head.at },
      };
    }
    case "refuse":
    case "diff": {
      const head = readHead(source, word, form, s);
      const read = readText(source, head.rest, form, s, m);
      end(read.rest);
      const event: StockStepEvent =
        word === "refuse"
          ? { type: "stock-refuse", event: head.id, reason: read.value }
          : { type: "stock-diff", event: head.id, name: read.value };
      return { event, source, spots: { event: head.at } };
    }
    case "line": {
      const head = readHead(source, word, form, s);
      const list = readIds(source, head.rest, form, s);
      end(list.rest);
      return {
        event: { type: "stock-line", queue: head.id, events: list.ids },
        source,
        spots: { queue: head.at, events: list.spots },
      };
    }
    case "pick": {
      const at = skipSpaces(text, word.length);
      const list = readIds(source, at, FORMS.pick, s);
      const read = attrsAt(source, list.rest, ["sum"], m);
      const sum = read.get("sum")?.value;
      const unused = list.ids.length === 1 && list.ids[0] === UNUSED;
      const event: StockStepEvent = unused
        ? { type: "stock-pick", unused: true, ...(sum !== undefined ? { sum } : {}) }
        : { type: "stock-pick", items: list.ids, ...(sum !== undefined ? { sum } : {}) };
      return { event, source, spots: { items: list.spots } };
    }
    case "set": {
      const head = readHead(source, word, form, s);
      const read = readText(source, head.rest, form, s, m);
      const found = attrsAt(source, read.rest, ["by"], m);
      const by = found.get("by");
      return {
        event: {
          type: "stock-set",
          row: head.id,
          value: read.value,
          ...(by !== undefined ? { by: by.value } : {}),
        },
        source,
        spots: { row: head.at, ...(by !== undefined ? { by: by.at + 4 } : {}) },
      };
    }
    case "note": {
      const head = readHead(source, word, form, s);
      const read = readText(source, head.rest, form, s, m);
      end(read.rest);
      return {
        event: { type: "stock-note", target: head.id, text: read.value },
        source,
        spots: { target: head.at },
      };
    }
  }
}

/** 段の中の行が名札を指す誤り。`field` は出来事の欄、`index` は並びの何番目か */
interface Issue {
  step: number;
  event: number;
  field: string;
  index?: number;
  message: (s: StockMessages, where: (step: number, event: number) => string) => string;
}

/**
 * 段の中の行が指す名札を確かめる。宣言していない物と出来事と入力と規則と表の行と順番の帯を指す行と、
 * 前の段か同じ段で使った物をもう一度使う行と、check の後でない fail の行を、書いた順に返す
 */
function stepIssues(spec: StockSpec, steps: readonly Step[]): Issue[] {
  const issues: Issue[] = [];
  const items = new Set((spec.items ?? []).map((item) => item.id));
  const rows = new Set((spec.table?.rows ?? []).map((row) => row.id));
  const events = new Set((spec.events ?? []).map((event) => event.id));
  const rules = new Set((spec.rules ?? []).map((rule) => rule.id));
  const inputs = new Set<string>();
  const used = new Map<string, [number, number]>();
  const ids = new Set([
    ...items,
    ...rows,
    ...events,
    ...rules,
    ...[spec.queue?.id, spec.table?.id, spec.pool?.id].filter(
      (id): id is string => id !== undefined,
    ),
  ]);
  steps.forEach((step, s) => {
    let checked = false;
    (Array.isArray(step?.events) ? step.events : []).forEach((raw, e) => {
      const add = (field: string, message: Issue["message"], index?: number): void => {
        issues.push({
          step: s,
          event: e,
          field,
          ...(index !== undefined ? { index } : {}),
          message,
        });
      };
      const event = raw as StockStepEvent;
      const needEvent = (id: unknown): void => {
        if (typeof id === "string" && !events.has(id)) add("event", (m) => m.unknownEvent(id));
      };
      const needItems = (list: unknown, field = "items"): void => {
        if (Array.isArray(list))
          list.forEach(
            (id, k) =>
              typeof id === "string" && !items.has(id) && add(field, (m) => m.unknownItem(id), k),
          );
      };
      switch (event.type) {
        case "stock-input":
          needEvent(event.event);
          if (typeof event.item === "string" && !items.has(event.item))
            add("item", (m) => m.unknownItem(event.item));
          if (typeof event.id === "string") {
            if (ids.has(event.id)) add("id", (m) => m.idTwice(event.id));
            ids.add(event.id);
            inputs.add(event.id);
          }
          break;
        case "stock-point":
          needEvent(event.event);
          needItems(event.items);
          break;
        case "stock-unlock":
          if (typeof event.input === "string" && !inputs.has(event.input))
            add("input", (m) => m.unknownInput(event.input));
          break;
        case "stock-use":
          needEvent(event.event);
          if (Array.isArray(event.items))
            event.items.forEach((id, k) => {
              if (typeof id !== "string") return;
              if (!items.has(id)) return add("items", (m) => m.unknownItem(id), k);
              const first = used.get(id);
              if (first)
                return add("items", (m, where) => m.usedTwice(id, where(first[0], first[1])), k);
              used.set(id, [s, e]);
            });
          break;
        case "stock-make":
          needEvent(event.event);
          if (typeof event.id === "string") {
            if (ids.has(event.id)) add("id", (m) => m.idTwice(event.id));
            ids.add(event.id);
            items.add(event.id);
          }
          break;
        case "stock-check":
          needEvent(event.event);
          checked = true;
          break;
        case "stock-fail":
          if (!checked) add("rule", (m) => m.failWithoutCheck);
          else if (typeof event.rule === "string" && !rules.has(event.rule))
            add("rule", (m) => m.unknownRule(event.rule));
          break;
        case "stock-refuse":
        case "stock-diff":
          needEvent(event.event);
          break;
        case "stock-line":
          if (typeof event.queue === "string" && event.queue !== spec.queue?.id)
            add("queue", (m) => m.unknownQueue(event.queue));
          if (Array.isArray(event.events))
            event.events.forEach(
              (id, k) =>
                typeof id === "string" &&
                !events.has(id) &&
                add("events", (m) => m.unknownEvent(id), k),
            );
          break;
        case "stock-pick":
          if (Array.isArray(event.items))
            event.items.forEach(
              (id, k) =>
                typeof id === "string" &&
                !items.has(id) &&
                !rows.has(id) &&
                add("items", (m) => m.unknownPick(id), k),
            );
          break;
        case "stock-set":
          if (typeof event.row === "string" && !rows.has(event.row))
            add("row", (m) => m.unknownRow(event.row));
          if (typeof event.by === "string" && !events.has(event.by))
            add("by", (m) => m.unknownEvent(event.by as string));
          break;
        case "stock-note":
          if (
            typeof event.target === "string" &&
            event.target !== spec.pool?.id &&
            event.target !== spec.table?.id
          )
            add("target", (m) => m.unknownTarget(event.target));
          break;
      }
    });
  });
  return issues;
}

/** 物の集まりの図の記法を読む。誤りは行と列を名指して `lang` の言葉の文で断る */
export function readStock(text: string, lang: NotationLang = DEFAULT_LANG): Parsed {
  const s = MESSAGES[lang];
  const m = messagesFor(lang);
  const lines = tokenize(text).filter((line) => !isBlankOrComment(line));
  try {
    const head = lines[0];
    if (!head || !isStockNotation(head.text)) throw new NotationError(head?.line ?? 1, 1, s.head);
    const titled = readName(head, STOCK.length, m);
    const words =
      titled.rest < head.text.length
        ? readAttrs(head, titled.rest, ["look", "shape"], m)
        : new Map<string, Attr>();
    const look = words.get("look");
    if (look && look.value !== "zones")
      throw fail(head, look.at, s.badValue("look", look.value, "zones"));
    const shape = words.get("shape");
    if (shape && shape.value !== "chain")
      throw fail(head, shape.at, s.badValue("shape", shape.value, "chain"));
    const spec: StockSpec = {
      ...(look ? { look: "zones" as const } : {}),
      ...(shape ? { shape: "chain" as const } : {}),
    };
    const ids = new Set<string>();
    const pools: { source: SourceLine; at: number; pool: string }[] = [];
    const claim = (source: SourceLine, id: string, at: number): void => {
      if (ids.has(id)) throw fail(source, at, s.idTwice(id));
      ids.add(id);
    };
    const reader = stepReader({
      emptyStep: s.emptyStep,
      sayTwice: s.sayTwice,
      emptySay: s.shape("say <text>"),
    });
    const { steps } = reader;
    const acts: ReadAct[][] = [];
    for (const source of lines.slice(1)) {
      const word = headOf(source);
      if (reader.take(source, word, ACTS)) {
        if (word === "step") acts.push([]);
        continue;
      }
      const step = reader.current();
      if ((ACTS as readonly string[]).includes(word)) {
        if (!step) throw fail(source, 0, s.actBeforeStep(word));
        const act = readAct(source, word as (typeof ACTS)[number], s, m);
        step.events.push(act.event);
        acts.at(-1)?.push(act);
        continue;
      }
      if (!(DECLS as readonly string[]).includes(word)) throw fail(source, 0, s.badLine(word));
      if (step) throw fail(source, 0, s.declAfterStep(word));
      readDecl(source, word as (typeof DECLS)[number], spec, claim, pools, s, m);
    }
    if (steps.length === 0) throw fail(head, 0, s.noSteps);
    // 物の `in` は入れ物の名札。入れ物の行は物の行より後に書いてもよいので、全ての宣言を読んだ後に確かめる
    for (const { source, at, pool } of pools)
      if (pool !== spec.pool?.id) throw fail(source, at, s.unknownPool(pool));
    const issue = stepIssues(spec, steps)[0];
    if (issue) {
      const act = acts[issue.step]?.[issue.event];
      const spot = act?.spots[issue.field];
      const at = Array.isArray(spot) ? (spot[issue.index ?? 0] ?? 0) : (spot ?? 0);
      const where = (step: number, event: number): string =>
        s.line(acts[step]?.[event]?.source.line ?? 0);
      throw fail(act?.source ?? head, at, issue.message(s, where));
    }
    const title = titled.value === "" ? STOCK : titled.value;
    return { ok: true, diagram: markParsed(stockDiagramOf(title, spec, steps)) };
  } catch (error) {
    if (!(error instanceof NotationError)) throw error;
    return {
      ok: false,
      errors: [{ line: error.line, column: error.column, message: error.message }],
    };
  }
}

/** 段より前の宣言の行を 1 つ読み、宣言に足す */
function readDecl(
  source: SourceLine,
  word: (typeof DECLS)[number],
  spec: StockSpec,
  claim: (source: SourceLine, id: string, at: number) => void,
  pools: { source: SourceLine; at: number; pool: string }[],
  s: StockMessages,
  m: ReturnType<typeof messagesFor>,
): void {
  if (word === "row") {
    const table = spec.table;
    if (!table) throw fail(source, 0, s.rowWithoutTable);
    const text = source.text;
    // `row <名札> as <名前>: <値>` の名前は `:` の前まで。名前が無ければ名札を名前にする
    const named = /^row\s+([^\s:]+)(?:\s+as\s+([^:]+?))?\s*:\s*(.+)$/u.exec(text);
    const id = named?.[1];
    if (!named || id === undefined) throw fail(source, 0, s.shape("row <id> as <name>: <value>"));
    const idAt = skipSpaces(text, word.length);
    if (!ID.test(id)) throw fail(source, idAt, m.badId(id));
    claim(source, id, idAt);
    const row: StockRow = { id, name: (named[2] ?? id).trim(), value: (named[3] ?? "").trim() };
    table.rows.push(row);
    return;
  }
  if (word === "item") {
    // `item <名札> as <名前> in <入れ物> [...]` の `in` は名前の後ろに書く。名前を書かない物は名札の後ろに書く
    const declared = readNamedIn(source, word, ["amount", "lock", "note"], m);
    const { id, name: itemName, in: pool } = declared;
    claim(source, id, declared.idAt);
    if (pool !== undefined) pools.push({ source, at: declared.inAt, pool });
    const amount = amountAttr(source, declared.attrs.get("amount"), s);
    const lock = declared.attrs.get("lock")?.value;
    const note = declared.attrs.get("note")?.value;
    const item: StockItem = {
      id,
      name: itemName,
      ...(pool !== undefined ? { in: pool } : {}),
      ...(amount !== undefined ? { amount } : {}),
      ...(lock !== undefined ? { lock } : {}),
      ...(note !== undefined ? { note } : {}),
    };
    (spec.items ??= []).push(item);
    return;
  }
  const allowed: Record<Exclude<(typeof DECLS)[number], "row" | "item">, readonly string[]> = {
    queue: [],
    table: ["key", "value"],
    pool: ["note"],
    rule: [],
    event: ["note", "from"],
  };
  const declared = readDeclared(source, word, allowed[word], m);
  claim(source, declared.id, declared.idAt);
  const shownName = declared.name ?? declared.id;
  const note = declared.attrs.get("note")?.value;
  switch (word) {
    case "queue":
      if (spec.queue) throw fail(source, 0, s.oneOnly(word));
      spec.queue = { id: declared.id, name: shownName };
      return;
    case "table": {
      if (spec.table) throw fail(source, 0, s.oneOnly(word));
      const key = declared.attrs.get("key")?.value;
      const value = declared.attrs.get("value")?.value;
      spec.table = {
        id: declared.id,
        name: shownName,
        ...(key !== undefined ? { key } : {}),
        ...(value !== undefined ? { value } : {}),
        rows: [],
      };
      return;
    }
    case "pool":
      if (spec.pool) throw fail(source, 0, s.oneOnly(word));
      spec.pool = { id: declared.id, name: shownName, ...(note !== undefined ? { note } : {}) };
      return;
    case "rule": {
      const rule: StockRule = { id: declared.id, name: shownName };
      (spec.rules ??= []).push(rule);
      return;
    }
    case "event": {
      const from = declared.attrs.get("from");
      if (from && from.value !== "earlier")
        throw fail(source, from.at, s.badValue("from", from.value, "earlier"));
      const event: StockEventDecl = {
        id: declared.id,
        name: shownName,
        ...(note !== undefined ? { note } : {}),
        ...(from ? { earlier: true as const } : {}),
      };
      (spec.events ??= []).push(event);
      return;
    }
  }
}

/** 段の中の行を記法に書き戻す */
function printAct(event: StockStepEvent): string {
  switch (event.type) {
    case "stock-input":
      return `input ${event.id} of ${event.event} -> ${event.item}${attrs([["proof", event.proof]])}`;
    case "stock-point":
      return `point ${event.event}: ${event.items.join(", ")}`;
    case "stock-unlock":
      return `unlock ${event.input}`;
    case "stock-use":
      return `use ${event.event}: ${event.items.join(", ")}`;
    case "stock-make":
      return `make ${event.event}: ${event.id}${shown(event.id, event.name)}${attrs([
        ["amount", event.amount],
        ["lock", event.lock],
      ])}`;
    case "stock-check":
      return `check ${event.event}`;
    case "stock-fail":
      return `fail ${event.rule}${event.value === undefined ? "" : `: ${name(event.value)}`}${event.stop ? " [stop]" : ""}`;
    case "stock-refuse":
      return `refuse ${event.event}: ${name(event.reason)}`;
    case "stock-line":
      return `line ${event.queue}: ${event.events.join(", ")}`;
    case "stock-pick":
      return `pick ${event.unused ? UNUSED : (event.items ?? []).join(", ")}${attrs([["sum", event.sum]])}`;
    case "stock-diff":
      return `diff ${event.event}: ${name(event.name)}`;
    case "stock-set":
      return `set ${event.row}: ${name(event.value)}${attrs([["by", event.by]])}`;
    case "stock-note":
      return `note ${event.target}: ${name(event.text)}`;
  }
}

/** 物の集まりの図の原本を記法に書き戻す */
export function printStock(diagram: Pick<Diagram, "title" | "stock" | "steps">): string {
  const spec = diagram.stock;
  if (!spec) throw new Error("stock: the stock diagram has no stock field");
  const title = diagram.title === STOCK ? "" : ` ${name(diagram.title)}`;
  const lines = [
    `${STOCK}${title}${attrs([
      ["look", spec.look],
      ["shape", spec.shape],
    ])}`,
    "",
  ];
  const block = (rows: string[]): void => {
    if (rows.length > 0) lines.push(...rows, "");
  };
  block(spec.queue ? [`queue ${spec.queue.id}${shown(spec.queue.id, spec.queue.name)}`] : []);
  block(
    spec.table
      ? [
          `table ${spec.table.id}${shown(spec.table.id, spec.table.name)}${attrs([
            ["key", spec.table.key],
            ["value", spec.table.value],
          ])}`,
          ...spec.table.rows.map(
            (row) => `  row ${row.id}${row.name === row.id ? "" : ` as ${row.name}`}: ${row.value}`,
          ),
        ]
      : [],
  );
  block(
    spec.pool
      ? [
          `pool ${spec.pool.id}${shown(spec.pool.id, spec.pool.name)}${attrs([["note", spec.pool.note]])}`,
        ]
      : [],
  );
  block((spec.rules ?? []).map((rule) => `rule ${rule.id}${shown(rule.id, rule.name)}`));
  block(
    (spec.items ?? []).map((item) => {
      const named =
        item.name === item.id
          ? item.in === undefined
            ? ""
            : ` as ${name(item.name)}`
          : ` as ${name(item.name)}`;
      return `item ${item.id}${named}${item.in === undefined ? "" : ` in ${item.in}`}${attrs([
        ["amount", item.amount],
        ["lock", item.lock],
        ["note", item.note],
      ])}`;
    }),
  );
  block(
    (spec.events ?? []).map(
      (event) =>
        `event ${event.id}${shown(event.id, event.name)}${attrs([
          ["note", event.note],
          ["from", event.earlier ? "earlier" : undefined],
        ])}`,
    ),
  );
  lines.push(...printSteps(diagram.steps, (event) => printAct(event as StockStepEvent)));
  return lines.join("\n");
}

/** 宣言と段から組んだ版2の原本。物の集まりの図は宣言を根の `stock` の欄に持ち、ブロックの宣言の欄を使わない */
function stockDiagramOf(title: string, spec: StockSpec, steps: Step[]): Diagram {
  return { version: 2, kind: "stock", title, stock: spec, blocks: {}, steps };
}

/** 版2の原本にする */
export function stockDiagram(model: DiagramModel, version: number): Diagram {
  if (!model.stock) throw new Error("stock: the stock diagram has no stock field");
  return {
    version,
    kind: "stock",
    title: model.title,
    ...(model.view ? { view: model.view } : {}),
    stock: model.stock,
    blocks: {},
    steps: model.steps,
  };
}

/** 描く処理の形にする。箱を持たず、宣言を根の `stock` の欄のまま移す */
export function stockModel(diagram: Diagram): DiagramModel {
  return {
    version: 1,
    kind: "stock",
    title: diagram.title,
    ...(diagram.view ? { view: diagram.view } : {}),
    ...(diagram.stock ? { stock: diagram.stock } : {}),
    boxes: [],
    steps: diagram.steps,
  };
}

/**
 * 原本の形の決まりに書けない検査。宣言していない物と出来事と表の行を指す段の中の行と、もう一度使う物を、段の欄の場所で返す。
 * 入れ物の外を指す物の `in` と、2 度使った名札も返す。形に合わない原本は形の検査が断るので、ここでは読める所だけを見る
 */
export function stockErrors(diagram: Diagram, lang: NotationLang = DEFAULT_LANG): FieldError[] {
  const s = MESSAGES[lang];
  const spec = diagram.stock;
  if (!spec || typeof spec !== "object") return [];
  const errors: FieldError[] = [];
  const seen = new Set<string>();
  const claim = (id: unknown, pointer: string): void => {
    if (typeof id !== "string") return;
    if (seen.has(id)) errors.push({ pointer, message: s.idTwice(id) });
    seen.add(id);
  };
  if (spec.queue) claim(spec.queue.id, "/stock/queue/id");
  if (spec.table) {
    claim(spec.table.id, "/stock/table/id");
    (Array.isArray(spec.table.rows) ? spec.table.rows : []).forEach((row, i) =>
      claim(row?.id, `/stock/table/rows/${i}/id`),
    );
  }
  if (spec.pool) claim(spec.pool.id, "/stock/pool/id");
  (Array.isArray(spec.rules) ? spec.rules : []).forEach((rule, i) =>
    claim(rule?.id, `/stock/rules/${i}/id`),
  );
  (Array.isArray(spec.items) ? spec.items : []).forEach((item, i) => {
    claim(item?.id, `/stock/items/${i}/id`);
    if (typeof item?.in === "string" && item.in !== spec.pool?.id)
      errors.push({ pointer: `/stock/items/${i}/in`, message: s.unknownPool(item.in) });
  });
  (Array.isArray(spec.events) ? spec.events : []).forEach((event, i) =>
    claim(event?.id, `/stock/events/${i}/id`),
  );
  const steps = Array.isArray(diagram.steps) ? diagram.steps : [];
  for (const issue of stepIssues(
    {
      ...spec,
      items: Array.isArray(spec.items) ? spec.items : [],
      events: Array.isArray(spec.events) ? spec.events : [],
    },
    steps,
  )) {
    const tail = issue.index === undefined ? "" : `/${issue.index}`;
    errors.push({
      pointer: `/steps/${issue.step}/events/${issue.event}/${issue.field}${tail}`,
      message: issue.message(s, s.at),
    });
  }
  return errors;
}
