/**
 * 試す図の舞台 (#3593) の記法を読む処理と書き戻す処理。
 *
 * 舞台は `try` で始まり、部品の行 (`route` や `queue`) を持たず、`group`、`box`、`answer`、`wait` のどれかの行を持つ記法。部品の行の図とは別の読み方で、ブロックの登録を通さずに読む。
 * 行は次の形で書く。どの行にも `[when: <欄> = <値> | <値>, <欄> != <値>]` を付けられる (付けられない行は `choose`、`press`、`wait`、`group`、`box`)。
 *
 * - `choose <欄>: <値> as <見せる字>, <値> [not: <欄>, start: <値>]`
 * - `press <釦の字> [keep]` と `wait <押す前の案内>`
 * - `group <帯の名前>` から `end` まで、字下げした `box <名札> as <名前> [over: <上の字>, note: <一言>, for: <選ぶ値>, rows: <行の数>]`
 * - `name <名札>: <名前>`
 * - `step <段の題>` の下に、字下げした `say <本文>`、`<名札> -> <名札>, <名札>: <札の字>`、`row <名札>: <台帳の行>`、`note <名札>: <状態の字> [color: <色>]`
 * - `answer <答えの一文> [tone: warn]` と、字下げした `say <理由>`
 * - 検査の場面 (#3597) は、帯の外に書いた `box` の行と、`inspect <箱>: <物> [from: <箱>, to: <箱>, key: <字>, ok: <字>, ng: <字>, look: <見た目>]` から `end` まで、
 *   字下げした `test <名前>: <説明> [fail: <欄> = <値>, why: <落ちた理由>]` の行で書く。検査の場面の舞台は `group` と `step` の行を書けない
 *
 * 名札の所には箱の名札のほか、選んだ値を `for` に持つ箱を表す `{欄}` と、選ばれなかった値を `for` に持つ箱を表す `{ほか}` (`{others}`) を書ける。
 * 欄と値と名札と `{…}` の名前は、全ての行を読んでから行の順に確かめ、最初の誤りを行の誤りにする。
 */
import { FORMAT_VERSION } from "./model";
import { fail } from "./read-kit";
import type { Diagram } from "./schema";
import {
  OTHERS,
  STAGE_LOOKS,
  type StageAnswer,
  type StageBox,
  type StageColor,
  type StageCond,
  type StageGroup,
  type StageInspect,
  type StageLine,
  type StageLook,
  type StageName,
  type StagePick,
  type StagePress,
  type StageScene,
  type StageSpec,
  type StageTest,
  startPicks,
  waitingStep,
} from "./stage";
import type { StageReader } from "./stage-registry";
import { isBlankOrComment, type SourceLine } from "./tokenize";
import type { NotationLang } from "./words";

const COLORS: readonly StageColor[] = ["green", "amber", "slate", "blue", "violet", "rose"];

/** 誤りの文 */
interface StageMessages {
  badHead: (word: string) => string;
  needs: (word: string) => string;
  shape: (form: string) => string;
  boxOutside: string;
  groupUnclosed: (name: string) => string;
  endOutside: string;
  emptyGroup: (name: string) => string;
  sayOutside: string;
  lineOutside: string;
  badAttr: (key: string, allowed: readonly string[]) => string;
  attrShape: (raw: string) => string;
  attrTwice: (key: string) => string;
  badCond: (raw: string) => string;
  badColor: (value: string) => string;
  badTone: (value: string) => string;
  badRows: (value: string) => string;
  twice: (word: string, name: string) => string;
  unknownField: (field: string, fields: readonly string[]) => string;
  unknownValue: (value: string, field: string, values: readonly string[]) => string;
  unknownBox: (ref: string) => string;
  unknownFor: (value: string) => string;
  inspectTwice: string;
  inspectUnclosed: (at: string) => string;
  emptyInspect: (at: string) => string;
  testOutside: string;
  inspectMix: (word: string) => string;
  badLook: (value: string) => string;
  missingBox: (ref: string) => string;
}

const list = (items: readonly string[], sep: string): string => items.join(sep);

const MESSAGES: Record<NotationLang, StageMessages> = {
  ja: {
    badHead: (word) => `舞台の図の行を ${word} で始められない。choose、press、wait、group、box、end、name、step、answer、say、row、note、inspect、test か <名札> -> <名札> で始める`,
    needs: (word) => `舞台の図に ${word} の行を書く`,
    shape: (form) => `${form} の形で書く`,
    boxOutside: "box の行は group と end の間に書く",
    groupUnclosed: (name) => `group ${name} を end で閉じる`,
    endOutside: "end の前に group の行を書く",
    emptyGroup: (name) => `group ${name} に box の行を 1 つ以上書く`,
    sayOutside: "say の行は step か answer の下に書く",
    lineOutside: "線と row と note の行は step の下に書く",
    badAttr: (key, allowed) => (allowed.length === 0 ? `この行に ${key} を書けない` : `この行に ${key} を書けない。${list(allowed, "、")} を書く`),
    attrShape: (raw) => `${raw} を読めない。属性は [<鍵>: <値>] の形で書く`,
    attrTwice: (key) => `${key} を 1 行に 2 度書けない`,
    badCond: (raw) => `${raw} を読めない。条件は <欄> = <値> | <値> か <欄> != <値> の形で書く`,
    badColor: (value) => `色 ${value} は無い。${list(COLORS, "、")} を書く`,
    badTone: (value) => `tone に ${value} を書けない。warn を書く`,
    badRows: (value) => `rows に ${value} を書けない。1 以上の整数を書く`,
    twice: (word, name) => `${word} ${name} は既に書いた`,
    unknownField: (field, fields) => `${field} は選ぶ欄に無い。欄は ${list(fields, "、")}`,
    unknownValue: (value, field, values) => `${value} は ${field} の値に無い。値は ${list(values, "、")}`,
    unknownBox: (ref) => `${ref} は箱の名札でも {欄} でも {ほか} でもない`,
    unknownFor: (value) => `for の ${value} はどの選ぶ欄の値にも無い`,
    inspectTwice: "inspect の行は 1 つの図に 1 つだけ書ける",
    inspectUnclosed: (at) => `inspect ${at} を end で閉じる`,
    emptyInspect: (at) => `inspect ${at} に test の行を 1 つ以上書く`,
    testOutside: "test の行は inspect と end の間に書く",
    inspectMix: (word) => `inspect の行を持つ図に ${word} の行を書けない`,
    badLook: (value) => `look に ${value} を書けない。${STAGE_LOOKS.join("、")} を書く`,
    missingBox: (ref) => `${ref} は box の行に無い`,
  },
  en: {
    badHead: (word) => `A stage line cannot start with ${word}. Start it with choose, press, wait, group, box, end, name, step, answer, say, row, note, inspect, test or <id> -> <id>`,
    needs: (word) => `Write a ${word} line in a stage diagram`,
    shape: (form) => `Write it as ${form}`,
    boxOutside: "Write box lines between group and end",
    groupUnclosed: (name) => `Close group ${name} with end`,
    endOutside: "Write a group line before end",
    emptyGroup: (name) => `Write at least one box line in group ${name}`,
    sayOutside: "Write say lines under a step or an answer",
    lineOutside: "Write lines, row and note under a step",
    badAttr: (key, allowed) => (allowed.length === 0 ? `${key} cannot be written on this line` : `${key} cannot be written on this line. Write ${list(allowed, ", ")}`),
    attrShape: (raw) => `${raw} cannot be read. Write an attribute as [<key>: <value>]`,
    attrTwice: (key) => `Write ${key} only once on a line`,
    badCond: (raw) => `${raw} cannot be read. Write a condition as <field> = <value> | <value> or <field> != <value>`,
    badColor: (value) => `There is no color ${value}. Write ${list(COLORS, ", ")}`,
    badTone: (value) => `tone cannot be ${value}. Write warn`,
    badRows: (value) => `rows cannot be ${value}. Write an integer of 1 or more`,
    twice: (word, name) => `${word} ${name} is already written`,
    unknownField: (field, fields) => `${field} is not a choose field. The fields are ${list(fields, ", ")}`,
    unknownValue: (value, field, values) => `${value} is not a value of ${field}. The values are ${list(values, ", ")}`,
    unknownBox: (ref) => `${ref} is not a box id, a {field} or {others}`,
    unknownFor: (value) => `${value} in for is not a value of any choose field`,
    inspectTwice: "Write only one inspect line in a diagram",
    inspectUnclosed: (at) => `Close inspect ${at} with end`,
    emptyInspect: (at) => `Write at least one test line in inspect ${at}`,
    testOutside: "Write test lines between inspect and end",
    inspectMix: (word) => `A diagram with an inspect line cannot have ${word} lines`,
    badLook: (value) => `look cannot be ${value}. Write ${STAGE_LOOKS.join(", ")}`,
    missingBox: (ref) => `${ref} is not written in a box line`,
  },
};

/** 行の属性 1 つ。`at` は鍵の位置 */
interface Attr {
  value: string;
  at: number;
}

/** 行の本体と属性。`flags` は値を持たない属性 (`keep`) */
interface Split {
  main: string;
  attrs: Map<string, Attr>;
  flags: Set<string>;
}

/** 行の頭の語の後ろを、本体と行の終わりの `[…]` の属性に分ける。`when` の値の `,` の後ろの条件は `when` の続きとして読む */
function split(source: SourceLine, from: number, m: StageMessages): Split {
  const text = source.text;
  const attrs = new Map<string, Attr>();
  const flags = new Set<string>();
  const open = text.endsWith("]") ? text.lastIndexOf("[") : -1;
  if (open < from) return { main: text.slice(from).trim(), attrs, flags };
  let index = open + 1;
  let last: string | undefined;
  for (const raw of text.slice(open + 1, -1).split(",")) {
    const at = index + (raw.length - raw.trimStart().length);
    index += raw.length + 1;
    const piece = raw.trim();
    const pair = /^([A-Za-z]+)\s*:\s*(.*)$/u.exec(piece);
    if (pair) {
      const key = pair[1] as string;
      if (attrs.has(key)) throw fail(source, at, m.attrTwice(key));
      attrs.set(key, { value: (pair[2] as string).trim(), at });
      last = key;
    } else if ((last === "when" || last === "fail") && piece !== "") {
      const cont = attrs.get(last) as Attr;
      cont.value = `${cont.value}, ${piece}`;
    } else if (/^[a-z]+$/u.test(piece)) {
      flags.add(piece);
    } else {
      throw fail(source, at, m.attrShape(piece));
    }
  }
  return { main: text.slice(from, open).trim(), attrs, flags };
}

/** 書いてよい属性だけを書いたか */
function allow(source: SourceLine, split: Split, keys: readonly string[], flags: readonly string[], m: StageMessages): void {
  for (const [key, attr] of split.attrs) if (!keys.includes(key)) throw fail(source, attr.at, m.badAttr(key, [...keys, ...flags]));
  for (const flag of split.flags) if (!flags.includes(flag)) throw fail(source, source.text.lastIndexOf(flag), m.badAttr(flag, [...keys, ...flags]));
}

/** `<欄> = <値> | <値>, <欄> != <値>` */
function conds(source: SourceLine, attr: Attr, m: StageMessages): StageCond[] {
  return attr.value.split(",").map((raw) => {
    const found = /^(.+?)\s*(!=|=)\s*(.+)$/u.exec(raw.trim());
    if (!found) throw fail(source, attr.at, m.badCond(raw.trim()));
    const values = (found[3] as string).split("|").map((v) => v.trim());
    if (values.some((v) => v === "")) throw fail(source, attr.at, m.badCond(raw.trim()));
    return { field: (found[1] as string).trim(), op: found[2] as "=" | "!=", values };
  });
}

/** 行の条件。書かなければ持たない */
const whenOf = (source: SourceLine, split: Split, m: StageMessages): { when?: StageCond[] } => {
  const attr = split.attrs.get("when");
  return attr ? { when: conds(source, attr, m) } : {};
};

/** `<名札>, <名札>: <字>` の名札と字。`:` が無ければ断る */
function refsAndText(source: SourceLine, main: string, form: string, m: StageMessages): { refs: string[]; text: string } {
  const colon = main.indexOf(":");
  const refs = colon < 0 ? [] : main.slice(0, colon).split(",").map((r) => r.trim());
  const text = colon < 0 ? "" : main.slice(colon + 1).trim();
  if (refs.length === 0 || refs.some((r) => r === "" || /\s/u.test(r)) || text === "") throw fail(source, 0, m.shape(form));
  return { refs, text };
}

/** 全ての行を読んでから確かめる名前 */
type Check = () => void;

/** 舞台の記法を読んで原本にする。誤りは行の誤り (`NotationError`) として投げる */
export function parseStage(lines: readonly SourceLine[], lang: NotationLang): Diagram {
  const m = MESSAGES[lang];
  const body = lines.filter((source) => !isBlankOrComment(source));
  const head = body[0] as SourceLine;
  const title = head.text.slice("try".length).trim();
  if (title === "") throw fail(head, 0, m.shape("try <題>"));
  const picks: StagePick[] = [];
  let press: StagePress | undefined;
  let wait: string | undefined;
  const groups: StageGroup[] = [];
  const names: StageName[] = [];
  const script: StageScene[] = [];
  const answers: StageAnswer[] = [];
  const checks: Check[] = [];
  let group: { group: StageGroup; source: SourceLine } | undefined;
  /** 帯の外に書いた箱と、その最初の行 */
  const loose: StageBox[] = [];
  let looseAt: SourceLine | undefined;
  let inspect: StageInspect | undefined;
  /** 閉じていない検査の場面 */
  let inspecting: SourceLine | undefined;
  /** 検査の場面の舞台に書けない行 (`group` と `step`) の最初の行 */
  let mixed: { source: SourceLine; word: string } | undefined;
  let current: { kind: "scene"; scene: StageScene } | { kind: "answer"; answer: StageAnswer } | undefined;
  const fieldsNow = (): string[] => picks.map((p) => p.field);

  // 条件の欄と値は全ての choose を読んでから確かめる
  const checkWhen = (source: SourceLine, when: StageCond[] | undefined): void => {
    if (!when) return;
    checks.push(() => {
      for (const c of when) {
        const pick = picks.find((p) => p.field === c.field);
        if (!pick) throw fail(source, Math.max(0, source.text.indexOf(c.field, source.text.lastIndexOf("["))), m.unknownField(c.field, fieldsNow()));
        const values = pick.values.map((v) => v.value);
        for (const value of c.values)
          if (!values.includes(value)) throw fail(source, Math.max(0, source.text.indexOf(value, source.text.lastIndexOf("["))), m.unknownValue(value, c.field, values));
      }
    });
  };
  // 字の所の `{…}` は欄か {ほか} を名指す
  const checkText = (source: SourceLine, text: string | undefined): void => {
    if (text === undefined) return;
    checks.push(() => {
      for (const found of text.matchAll(/\{([^{}]+)\}/gu)) {
        const key = found[1] as string;
        if (!(OTHERS as readonly string[]).includes(key) && !fieldsNow().includes(key)) throw fail(source, Math.max(0, source.text.indexOf(found[0])), m.unknownField(key, fieldsNow()));
      }
    });
  };
  // 名札の所は箱の名札か、`{欄}` か `{ほか}` を名指す
  const allIds = (): string[] => [...loose.map((b) => b.id), ...groups.flatMap((g) => g.boxes.map((b) => b.id))];
  const checkRefs = (source: SourceLine, refs: readonly string[]): void => {
    checks.push(() => {
      const ids = allIds();
      for (const ref of refs) {
        const brace = /^\{([^{}]+)\}$/u.exec(ref);
        const known = brace ? (OTHERS as readonly string[]).includes(brace[1] as string) || fieldsNow().includes(brace[1] as string) : ids.includes(ref);
        if (!known) throw fail(source, Math.max(0, source.text.indexOf(ref)), m.unknownBox(ref));
      }
    });
  };

  for (const source of body.slice(1)) {
    const text = source.text;
    const edge = /^(\S+)\s*->\s*/u.exec(text);
    const word = edge ? "->" : (text.split(/\s/u)[0] as string);
    const rest = word === "->" ? 0 : word.length;
    if (word !== "box" && word !== "end" && group) {
      if (group.group.boxes.length === 0) throw fail(group.source, 0, m.emptyGroup(group.group.name));
      throw fail(group.source, 0, m.groupUnclosed(group.group.name));
    }
    if (word !== "test" && word !== "end" && inspecting && inspect) {
      if (inspect.tests.length === 0) throw fail(inspecting, 0, m.emptyInspect(inspect.at));
      throw fail(inspecting, 0, m.inspectUnclosed(inspect.at));
    }
    if ((word === "group" || word === "step") && mixed === undefined) mixed = { source, word };
    if (word === "choose") {
      const s = split(source, rest, m);
      allow(source, s, ["not", "start"], [], m);
      const colon = s.main.indexOf(":");
      const field = colon < 0 ? "" : s.main.slice(0, colon).trim();
      const values = colon < 0 ? [] : s.main.slice(colon + 1).split(",").map((raw) => raw.trim());
      if (field === "" || values.length === 0 || values.some((v) => v === "")) throw fail(source, 0, m.shape("choose <欄>: <値> as <見せる字>, <値>"));
      if (picks.some((p) => p.field === field)) throw fail(source, rest + 1, m.twice("choose", field));
      const pick: StagePick = {
        field,
        values: values.map((raw) => {
          const as = /^(.+?)\s+as\s+(.+)$/u.exec(raw);
          return as ? { value: (as[1] as string).trim(), as: (as[2] as string).trim() } : { value: raw };
        }),
      };
      const not = s.attrs.get("not");
      const start = s.attrs.get("start");
      if (not) pick.not = not.value;
      if (start) pick.start = start.value;
      picks.push(pick);
      checks.push(() => {
        if (not && (not.value === field || !picks.some((p) => p.field === not.value))) throw fail(source, not.at, m.unknownField(not.value, fieldsNow().filter((f) => f !== field)));
        if (start && !pick.values.some((v) => v.value === start.value))
          throw fail(source, start.at, m.unknownValue(start.value, field, pick.values.map((v) => v.value)));
      });
    } else if (word === "press") {
      const s = split(source, rest, m);
      allow(source, s, [], ["keep"], m);
      if (s.main === "") throw fail(source, 0, m.shape("press <釦の字>"));
      if (press) throw fail(source, 0, m.twice("press", press.text));
      press = { text: s.main, ...(s.flags.has("keep") ? { keep: true as const } : {}) };
    } else if (word === "wait") {
      const said = text.slice(rest).trim();
      if (said === "") throw fail(source, 0, m.shape("wait <押す前の案内>"));
      wait = said;
    } else if (word === "group") {
      const name = text.slice(rest).trim();
      if (name === "") throw fail(source, 0, m.shape("group <帯の名前>"));
      const made: StageGroup = { name, boxes: [] };
      groups.push(made);
      group = { group: made, source };
    } else if (word === "end" && inspecting && inspect) {
      if (inspect.tests.length === 0) throw fail(inspecting, 0, m.emptyInspect(inspect.at));
      inspecting = undefined;
    } else if (word === "end") {
      if (!group) throw fail(source, 0, m.endOutside);
      if (group.group.boxes.length === 0) throw fail(group.source, 0, m.emptyGroup(group.group.name));
      group = undefined;
    } else if (word === "box") {
      const s = split(source, rest, m);
      allow(source, s, ["over", "note", "for", "rows"], [], m);
      const named = /^(\S+)(?:\s+as\s+(.+))?$/u.exec(s.main);
      if (!named || /[[\]「」=:,]/u.test(named[1] as string)) throw fail(source, 0, m.shape("box <名札> as <名前>"));
      const id = named[1] as string;
      if (allIds().includes(id)) throw fail(source, rest + 1, m.twice("box", id));
      const box: StageBox = { id };
      if (named[2] !== undefined) box.name = named[2].trim();
      for (const key of ["over", "note", "for"] as const) {
        const attr = s.attrs.get(key);
        if (attr) box[key] = attr.value;
      }
      const rows = s.attrs.get("rows");
      if (rows) {
        if (!/^[1-9]\d*$/u.test(rows.value)) throw fail(source, rows.at, m.badRows(rows.value));
        box.rows = Number(rows.value);
      }
      const forAttr = s.attrs.get("for");
      if (forAttr) checks.push(() => {
        if (!picks.some((p) => p.values.some((v) => v.value === forAttr.value))) throw fail(source, forAttr.at, m.unknownFor(forAttr.value));
      });
      if (group) group.group.boxes.push(box);
      else {
        loose.push(box);
        looseAt ??= source;
      }
    } else if (word === "inspect") {
      const s = split(source, rest, m);
      allow(source, s, ["from", "to", "key", "ok", "ng", "look"], [], m);
      if (inspect) throw fail(source, 0, m.inspectTwice);
      const { refs, text: item } = refsAndText(source, s.main, "inspect <名札>: <物>", m);
      if (refs.length !== 1) throw fail(source, 0, m.shape("inspect <名札>: <物>"));
      const made: StageInspect = { at: refs[0] as string, item, tests: [] };
      for (const key of ["from", "to", "key", "ok", "ng"] as const) {
        const attr = s.attrs.get(key);
        if (attr) made[key] = attr.value;
      }
      const look = s.attrs.get("look");
      if (look) {
        if (!(STAGE_LOOKS as readonly string[]).includes(look.value)) throw fail(source, look.at, m.badLook(look.value));
        made.look = look.value as StageLook;
      }
      inspect = made;
      inspecting = source;
      // 検査する箱と送る箱と返す箱は、帯の外の box の行に書いた箱を名指す
      checks.push(() => {
        const ids = loose.map((b) => b.id);
        for (const ref of [made.at, made.from, made.to]) {
          if (ref === undefined || ids.includes(ref)) continue;
          const head = source.text.indexOf(ref, ref === made.at ? rest : source.text.lastIndexOf("["));
          throw fail(source, Math.max(0, head), m.missingBox(ref));
        }
      });
    } else if (word === "test") {
      if (!inspecting || !inspect) throw fail(source, 0, m.testOutside);
      const s = split(source, rest, m);
      allow(source, s, ["fail", "why"], [], m);
      const colon = s.main.indexOf(":");
      const name = colon < 0 ? "" : s.main.slice(0, colon).trim();
      const said = colon < 0 ? "" : s.main.slice(colon + 1).trim();
      if (name === "" || said === "") throw fail(source, 0, m.shape("test <名前>: <説明>"));
      const test: StageTest = { name, text: said };
      const failed = s.attrs.get("fail");
      if (failed) test.fail = conds(source, failed, m);
      const why = s.attrs.get("why");
      if (why) test.why = why.value;
      inspect.tests.push(test);
      checkWhen(source, test.fail);
      checkText(source, test.why);
    } else if (word === "name") {
      const s = split(source, rest, m);
      allow(source, s, ["when"], [], m);
      const { refs, text: name } = refsAndText(source, s.main, "name <名札>: <名前>", m);
      if (refs.length !== 1) throw fail(source, 0, m.shape("name <名札>: <名前>"));
      const made: StageName = { box: refs[0] as string, name, ...whenOf(source, s, m) };
      names.push(made);
      checks.push(() => {
        if (!groups.some((g) => g.boxes.some((b) => b.id === made.box))) throw fail(source, rest + 1, m.unknownBox(made.box));
      });
      checkText(source, name);
      checkWhen(source, made.when);
    } else if (word === "step") {
      const said = text.slice(rest).trim();
      if (said === "") throw fail(source, 0, m.shape("step <段の題>"));
      const scene: StageScene = { title: said, lines: [] };
      script.push(scene);
      current = { kind: "scene", scene };
      checkText(source, said);
    } else if (word === "answer") {
      const s = split(source, rest, m);
      allow(source, s, ["tone", "when"], [], m);
      if (s.main === "") throw fail(source, 0, m.shape("answer <答えの一文>"));
      const tone = s.attrs.get("tone");
      if (tone && tone.value !== "warn") throw fail(source, tone.at, m.badTone(tone.value));
      const answer: StageAnswer = { text: s.main, ...(tone ? { tone: "warn" as const } : {}), ...whenOf(source, s, m) };
      answers.push(answer);
      current = { kind: "answer", answer };
      checkText(source, s.main);
      checkWhen(source, answer.when);
    } else if (word === "say") {
      const said = text.slice(rest).trim();
      if (!current || said === "") throw fail(source, 0, m.sayOutside);
      if (current.kind === "scene") current.scene.body = current.scene.body === undefined ? said : `${current.scene.body}\n${said}`;
      else current.answer.say = current.answer.say === undefined ? said : `${current.answer.say}\n${said}`;
      checkText(source, said);
    } else if (word === "->" || word === "row" || word === "note") {
      if (current?.kind !== "scene") throw fail(source, 0, m.lineOutside);
      const s = split(source, rest, m);
      let line: StageLine;
      if (word === "->") {
        allow(source, s, ["when"], [], m);
        const from = (edge as RegExpExecArray)[1] as string;
        const { refs, text: label } = refsAndText(source, s.main.slice(s.main.indexOf("->") + 2), "<名札> -> <名札>, <名札>: <札の字>", m);
        line = { type: "pass", from, to: refs, label, ...whenOf(source, s, m) };
        checkRefs(source, [from, ...refs]);
        checkText(source, label);
      } else if (word === "row") {
        allow(source, s, ["when"], [], m);
        const { refs, text: said } = refsAndText(source, s.main, "row <名札>, <名札>: <台帳の行>", m);
        line = { type: "ledger", at: refs, text: said, ...whenOf(source, s, m) };
        checkRefs(source, refs);
        checkText(source, said);
      } else {
        allow(source, s, ["color", "when"], [], m);
        const { refs, text: said } = refsAndText(source, s.main, "note <名札>, <名札>: <状態の字>", m);
        const color = s.attrs.get("color");
        if (color && !(COLORS as readonly string[]).includes(color.value)) throw fail(source, color.at, m.badColor(color.value));
        line = { type: "status", at: refs, text: said, ...(color ? { color: color.value as StageColor } : {}), ...whenOf(source, s, m) };
        checkRefs(source, refs);
        checkText(source, said);
      }
      checkWhen(source, line.when);
      current.scene.lines.push(line);
    } else {
      throw fail(source, 0, m.badHead(word));
    }
  }
  const last = body[body.length - 1] as SourceLine;
  if (group) throw fail(group.source, 0, group.group.boxes.length === 0 ? m.emptyGroup(group.group.name) : m.groupUnclosed(group.group.name));
  if (inspecting && inspect) throw fail(inspecting, 0, inspect.tests.length === 0 ? m.emptyInspect(inspect.at) : m.inspectUnclosed(inspect.at));
  if (inspect && mixed) throw fail(mixed.source, 0, m.inspectMix(mixed.word));
  if (!inspect && looseAt) throw fail(looseAt, 0, m.boxOutside);
  if (picks.length === 0) throw fail(last, 0, m.needs("choose"));
  if (!press) throw fail(last, 0, m.needs("press"));
  if (!inspect && groups.length === 0) throw fail(last, 0, m.needs("group"));
  for (const check of checks) check();

  const stage: StageSpec = {
    picks,
    press,
    ...(wait !== undefined ? { wait } : {}),
    groups,
    ...(loose.length > 0 ? { boxes: loose } : {}),
    ...(names.length > 0 ? { names } : {}),
    ...(inspect ? { inspect } : {}),
    script,
    answers,
  };
  return { version: FORMAT_VERSION, kind: "try", title, blocks: { stage }, steps: [waitingStep(stage, startPicks(stage))] };
}

/** 属性を `[…]` に並べる。値の無い属性は書かない */
function attrs(pairs: readonly (readonly [string, string | undefined])[], flags: readonly string[] = []): string {
  const parts = [...flags, ...pairs.filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${v}`)];
  return parts.length === 0 ? "" : ` [${parts.join(", ")}]`;
}

const printWhen = (when: readonly StageCond[] | undefined): string | undefined =>
  when === undefined ? undefined : when.map((c) => `${c.field} ${c.op} ${c.values.join(" | ")}`).join(", ");

/** 箱の行。帯の中の箱は字下げする */
const boxLine = (b: StageBox, indent: string): string =>
  `${indent}box ${b.id}${b.name === undefined ? "" : ` as ${b.name}`}${attrs([
    ["over", b.over],
    ["note", b.note],
    ["for", b.for],
    ["rows", b.rows === undefined ? undefined : String(b.rows)],
  ])}`;

/** 舞台の欄を記法に書き戻す。読む処理と行き来して同じ原本になる形で書く */
export function printStage(title: string, stage: StageSpec): string {
  const blocks: string[][] = [[`try ${title}`]];
  blocks.push([
    ...stage.picks.map(
      (p) =>
        `choose ${p.field}: ${p.values.map((v) => (v.as === undefined ? v.value : `${v.value} as ${v.as}`)).join(", ")}${attrs([
          ["not", p.not],
          ["start", p.start],
        ])}`,
    ),
    `press ${stage.press.text}${stage.press.keep ? " [keep]" : ""}`,
    ...(stage.wait !== undefined ? [`wait ${stage.wait}`] : []),
  ]);
  if (stage.boxes !== undefined && stage.boxes.length > 0) blocks.push(stage.boxes.map((b) => boxLine(b, "")));
  if (stage.groups.length > 0) blocks.push(stage.groups.flatMap((g) => [`group ${g.name}`, ...g.boxes.map((b) => boxLine(b, "  ")), "end"]));
  if (stage.names !== undefined && stage.names.length > 0) blocks.push(stage.names.map((n) => `name ${n.box}: ${n.name}${attrs([["when", printWhen(n.when)]])}`));
  const inspect = stage.inspect;
  if (inspect !== undefined)
    blocks.push([
      `inspect ${inspect.at}: ${inspect.item}${attrs([
        ["from", inspect.from],
        ["to", inspect.to],
        ["key", inspect.key],
        ["ok", inspect.ok],
        ["ng", inspect.ng],
        ["look", inspect.look],
      ])}`,
      ...inspect.tests.map(
        (t) =>
          `  test ${t.name}: ${t.text}${attrs([
            ["fail", printWhen(t.fail)],
            ["why", t.why],
          ])}`,
      ),
      "end",
    ]);
  for (const scene of stage.script) {
    blocks.push([
      `step ${scene.title}`,
      ...(scene.body === undefined ? [] : scene.body.split("\n").map((said) => `  say ${said}`)),
      ...scene.lines.map((line) => {
        const when = printWhen(line.when);
        if (line.type === "pass") return `  ${line.from} -> ${line.to.join(", ")}: ${line.label}${attrs([["when", when]])}`;
        if (line.type === "ledger") return `  row ${line.at.join(", ")}: ${line.text}${attrs([["when", when]])}`;
        return `  note ${line.at.join(", ")}: ${line.text}${attrs([
          ["color", line.color],
          ["when", when],
        ])}`;
      }),
    ]);
  }
  if (stage.answers.length > 0)
    blocks.push(
      stage.answers.flatMap((a) => [
        `answer ${a.text}${attrs([
          ["tone", a.tone],
          ["when", printWhen(a.when)],
        ])}`,
        ...(a.say === undefined ? [] : a.say.split("\n").map((said) => `  say ${said}`)),
      ]),
    );
  return `${blocks.map((lines) => lines.join("\n")).join("\n\n")}\n`;
}

/** 舞台を読む処理と書き戻す処理の組。入口がこれを登録する (`stage-registry.ts`) */
export const STAGE_READER: StageReader = { parseStage, printStage };
