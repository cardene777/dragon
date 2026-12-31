/**
 * 部品の対応の図 (`pairs`、#4178) の記法を読む処理と書き戻す処理と、原本の形との行き来。
 *
 * 記法は `pairs <題> [look: middle]` で始め、段より前に列 (`side`、ちょうど 2 つ) と部品 (`part ... in <列>`) を、
 * 段の中に対 (`pair <左> = <右>: <文>`) と例 (`example <部品>: <前> -> <後>`) と違う所 (`differ <名前> [left: ..., right: ..., of: <左の部品>]`) を書く。
 * 列がちょうど 2 つでない記法と、宣言していない部品を指す行は、行と列と理由を名指して読む時に断る
 */
import { readIcon } from "../blocks/icon/read";
import { messagesFor } from "../messages";
import { markParsed } from "../parsed";
import { PAIR_ACTIONS as ACTS, PAIR_DECLARATIONS as DECLS } from "../kinds/pairs/kind";
import type { Parsed } from "../parser";
import { attrs, name, shown } from "../print-kit";
import { type Attr, fail, ID, NotationError, readAttrs, readName, skipSpaces } from "../read-kit";
import type { Diagram, DiagramModel, FieldError } from "../schema";
import { printSteps, readNamedIn, stepReader } from "../step-lines";
import { isBlankOrComment, type SourceLine, tokenize } from "../tokenize";
import { DEFAULT_LANG, type NotationLang } from "../words";
import type { PairsSpec, PairsStepEvent } from "./types";

/** 1 行目の頭の語 */
export const PAIRS = "pairs";

interface PairsMessages {
  head: string;
  badLine: (word: string) => string;
  declAfterStep: (word: string) => string;
  actBeforeStep: (word: string) => string;
  sides: (count: number) => string;
  partNeedsSide: (id: string) => string;
  unknownSide: (id: string) => string;
  unknownPart: (id: string) => string;
  idTwice: (id: string) => string;
  shape: (form: string) => string;
  badValue: (key: string, value: string, allowed: string) => string;
  differNeeds: string;
  sayTwice: string;
  emptyStep: string;
  noSteps: string;
}

const MESSAGES: Record<NotationLang, PairsMessages> = {
  ja: {
    head: "部品の対応の図は 1 行目を pairs <題> で始める",
    badLine: (word) =>
      `部品の対応の図に ${word} の行は書けない。宣言は side / part、段の中は pair / example / differ の行を書く`,
    declAfterStep: (word) =>
      `${word} の行が最初の step より後に在る。宣言の行は最初の step より前に書く`,
    actBeforeStep: (word) =>
      `${word} の行が最初の step より前に在る。段の中の行は step の行の下に書く`,
    sides: (count) =>
      `部品の対応の図の side の行が ${count} つ在る。side の行は左の列と右の列のちょうど 2 つを書く`,
    partNeedsSide: (id) => `部品 ${id} に列が無い。part <名札> as <名前> in <列> と書く`,
    unknownSide: (id) => `列 ${id} を宣言していない。side の行で宣言する`,
    unknownPart: (id) => `部品 ${id} を宣言していない。part の行で宣言する`,
    idTwice: (id) => `名札 ${id} を 2 度使った。名札は図の中で 1 つにする`,
    shape: (form) => `行の形が違う。${form} の形で書く`,
    badValue: (key, given, allowed) => `${key} に ${given} は書けない。書けるのは ${allowed}`,
    differNeeds: "differ の行は [left: <左の文>, right: <右の文>] を書く",
    sayTwice: "1 つの段に say の行は 1 つまで",
    emptyStep: "step の後に段の題を書く",
    noSteps: "部品の対応の図に step の行が無い。段を 1 つ以上書く",
  },
  en: {
    head: "A pairs diagram starts its first line with pairs <title>",
    badLine: (word) =>
      `A pairs diagram cannot have a ${word} line. Declare with side / part, and write pair / example / differ lines in steps`,
    declAfterStep: (word) =>
      `The ${word} line comes after the first step. Write declarations before the first step`,
    actBeforeStep: (word) =>
      `The ${word} line comes before the first step. Write it under a step line`,
    sides: (count) =>
      `The pairs diagram has ${count} side lines. Write exactly two side lines, the left column and the right column`,
    partNeedsSide: (id) => `Part ${id} has no column. Write part <id> as <name> in <side>`,
    unknownSide: (id) => `Side ${id} is not declared. Declare it with a side line`,
    unknownPart: (id) => `Part ${id} is not declared. Declare it with a part line`,
    idTwice: (id) => `The id ${id} is used twice. Give each part its own id`,
    shape: (form) => `The line is not in the right form. Write ${form}`,
    badValue: (key, given, allowed) => `${key} cannot be ${given}. It takes ${allowed}`,
    differNeeds: "Write [left: <left text>, right: <right text>] on a differ line",
    sayTwice: "A step takes at most one say line",
    emptyStep: "Write the step title after step",
    noSteps: "The pairs diagram has no step line. Write one or more steps",
  },
};

const FORMS = {
  pair: "pair <left part> = <right part>: <text>",
  example: "example <part>: <before> -> <after>",
  differ: "differ <name> [left: <text>, right: <text>, of: <left part>]",
} as const;

/** 記法が部品の対応の図か。最初の空でない行の頭の語で見る */
export function isPairsNotation(text: string): boolean {
  const head = tokenize(text).find((line) => !isBlankOrComment(line));
  return head !== undefined && /^pairs(?:\s|\[|$)/u.test(head.text);
}

/** 行の頭の語 */
const headOf = (source: SourceLine): string => /^[^\s[]+/u.exec(source.text)?.[0] ?? "";

/** 段の中の行と、その行の部品の名札の場所。名札は欄の名前ごとの位置 */
interface ReadAct {
  event: PairsStepEvent;
  source: SourceLine;
  spots: Record<string, number>;
}

/** `at` から `stop` の字の前までの名札。名札の形でなければ形の誤り */
function idAt(
  source: SourceLine,
  at: number,
  stop: RegExp,
  form: string,
  p: PairsMessages,
): { id: string; at: number; rest: number } {
  const text = source.text;
  const start = skipSpaces(text, at);
  const id = stop.exec(text.slice(start))?.[0]?.trim();
  if (id === undefined || id === "" || !ID.test(id)) throw fail(source, start, p.shape(form));
  return { id, at: start, rest: skipSpaces(text, start + id.length) };
}

/** 段の中の行を 1 つ読む */
function readAct(
  source: SourceLine,
  word: (typeof ACTS)[number],
  p: PairsMessages,
  m: ReturnType<typeof messagesFor>,
): ReadAct {
  const text = source.text;
  const form = FORMS[word];
  if (word === "pair") {
    const left = idAt(source, word.length, /^[^\s=]+/u, form, p);
    if (text[left.rest] !== "=") throw fail(source, left.rest, p.shape(form));
    const right = idAt(source, left.rest + 1, /^[^\s:]+/u, form, p);
    if (text[right.rest] !== ":") throw fail(source, right.rest, p.shape(form));
    const said = text.slice(right.rest + 1).trim();
    if (said === "") throw fail(source, right.rest, p.shape(form));
    return {
      event: { type: "pairs-pair", left: left.id, right: right.id, text: said },
      source,
      spots: { left: left.at, right: right.at },
    };
  }
  if (word === "example") {
    const part = idAt(source, word.length, /^[^\s:]+/u, form, p);
    if (text[part.rest] !== ":") throw fail(source, part.rest, p.shape(form));
    const rest = text.slice(part.rest + 1);
    const arrow = rest.indexOf("->");
    const before = arrow < 0 ? "" : rest.slice(0, arrow).trim();
    const after = arrow < 0 ? "" : rest.slice(arrow + 2).trim();
    if (before === "" || after === "") throw fail(source, part.rest, p.shape(form));
    return {
      event: { type: "pairs-example", part: part.id, before, after },
      source,
      spots: { part: part.at },
    };
  }
  const named = readName(source, word.length, m);
  if (named.value === "") throw fail(source, 0, p.shape(form));
  const read =
    named.rest < text.length
      ? readAttrs(source, named.rest, ["left", "right", "of"], m)
      : new Map<string, Attr>();
  const left = read.get("left")?.value;
  const right = read.get("right")?.value;
  if (left === undefined || right === undefined) throw fail(source, named.rest, p.differNeeds);
  const of = read.get("of");
  const ofAt = of === undefined ? 0 : skipSpaces(text, text.indexOf(":", of.at) + 1);
  return {
    event: {
      type: "pairs-differ",
      name: named.value,
      left,
      right,
      ...(of !== undefined ? { of: of.value } : {}),
    },
    source,
    spots: { of: ofAt },
  };
}

/** 段の中の行が指す部品の誤り。`field` は出来事の欄 */
interface Issue {
  step: number;
  event: number;
  field: string;
  id: string;
}

/** 段の中の行が指す部品を確かめ、宣言していない部品を指す行を書いた順に返す */
function stepIssues(spec: Pick<PairsSpec, "parts">, steps: Diagram["steps"]): Issue[] {
  const parts = new Set((Array.isArray(spec.parts) ? spec.parts : []).map((part) => part?.id));
  const issues: Issue[] = [];
  steps.forEach((step, s) => {
    (Array.isArray(step?.events) ? step.events : []).forEach((raw, e) => {
      const event = raw as PairsStepEvent;
      const need = (field: string, id: unknown): void => {
        if (typeof id === "string" && !parts.has(id)) issues.push({ step: s, event: e, field, id });
      };
      if (event.type === "pairs-pair") {
        need("left", event.left);
        need("right", event.right);
      } else if (event.type === "pairs-example") need("part", event.part);
      else if (event.type === "pairs-differ") need("of", event.of);
    });
  });
  return issues;
}

/** 部品の対応の図の記法を読む。誤りは行と列を名指して `lang` の言葉の文で断る */
export function readPairs(text: string, lang: NotationLang = DEFAULT_LANG): Parsed {
  const p = MESSAGES[lang];
  const m = messagesFor(lang);
  const lines = tokenize(text).filter((line) => !isBlankOrComment(line));
  try {
    const head = lines[0];
    if (!head || !isPairsNotation(head.text)) throw new NotationError(head?.line ?? 1, 1, p.head);
    const titled = readName(head, PAIRS.length, m);
    const words =
      titled.rest < head.text.length
        ? readAttrs(head, titled.rest, ["look"], m)
        : new Map<string, Attr>();
    const look = words.get("look");
    if (look && look.value !== "middle")
      throw fail(head, look.at, p.badValue("look", look.value, "middle"));
    const spec: PairsSpec = { ...(look ? { look: "middle" as const } : {}), sides: [], parts: [] };
    const ids = new Set<string>();
    const claim = (source: SourceLine, id: string, at: number): void => {
      if (ids.has(id)) throw fail(source, at, p.idTwice(id));
      ids.add(id);
    };
    const placed: { source: SourceLine; at: number; side: string }[] = [];
    const reader = stepReader({
      emptyStep: p.emptyStep,
      sayTwice: p.sayTwice,
      emptySay: p.shape("say <text>"),
    });
    const acts: ReadAct[][] = [];
    for (const source of lines.slice(1)) {
      const word = headOf(source);
      if (reader.take(source, word, ACTS)) {
        if (word === "step") acts.push([]);
        continue;
      }
      const step = reader.current();
      if ((ACTS as readonly string[]).includes(word)) {
        if (!step) throw fail(source, 0, p.actBeforeStep(word));
        const act = readAct(source, word as (typeof ACTS)[number], p, m);
        step.events.push(act.event);
        acts.at(-1)?.push(act);
        continue;
      }
      if (!(DECLS as readonly string[]).includes(word)) throw fail(source, 0, p.badLine(word));
      if (step) throw fail(source, 0, p.declAfterStep(word));
      const declared = readNamedIn(source, word, word === "part" ? ["note", "icon"] : [], m);
      claim(source, declared.id, declared.idAt);
      if (word === "side") {
        if (declared.in !== undefined)
          throw fail(source, declared.inAt, p.shape("side <id> as <name>"));
        // 3 つ目の列は、その行で断る
        if (spec.sides.length >= 2) throw fail(source, 0, p.sides(spec.sides.length + 1));
        spec.sides.push({ id: declared.id, name: declared.name });
        continue;
      }
      if (declared.in === undefined)
        throw fail(source, declared.idAt, p.partNeedsSide(declared.id));
      placed.push({ source, at: declared.inAt, side: declared.in });
      const note = declared.attrs.get("note")?.value;
      const icon = readIcon(source, declared.attrs, m)?.value;
      spec.parts.push({
        id: declared.id,
        name: declared.name,
        side: declared.in,
        ...(note !== undefined ? { note } : {}),
        ...(icon !== undefined ? { icon } : {}),
      });
    }
    // 列が 2 つに足りない記法は、図の頭の行で断る
    if (spec.sides.length < 2) throw fail(head, 0, p.sides(spec.sides.length));
    for (const { source, at, side } of placed)
      if (!spec.sides.some((s) => s.id === side)) throw fail(source, at, p.unknownSide(side));
    if (reader.steps.length === 0) throw fail(head, 0, p.noSteps);
    const issue = stepIssues(spec, reader.steps)[0];
    if (issue) {
      const act = acts[issue.step]?.[issue.event];
      throw fail(act?.source ?? head, act?.spots[issue.field] ?? 0, p.unknownPart(issue.id));
    }
    const title = titled.value === "" ? PAIRS : titled.value;
    return {
      ok: true,
      diagram: markParsed({
        version: 2,
        kind: "pairs",
        title,
        pairs: spec,
        blocks: {},
        steps: reader.steps,
      }),
    };
  } catch (error) {
    if (!(error instanceof NotationError)) throw error;
    return {
      ok: false,
      errors: [{ line: error.line, column: error.column, message: error.message }],
    };
  }
}

/** 段の中の行を記法に書き戻す */
function printAct(event: PairsStepEvent): string {
  switch (event.type) {
    case "pairs-pair":
      return `pair ${event.left} = ${event.right}: ${event.text}`;
    case "pairs-example":
      return `example ${event.part}: ${event.before} -> ${event.after}`;
    case "pairs-differ":
      return `differ ${name(event.name)}${attrs([
        ["left", event.left],
        ["right", event.right],
        ["of", event.of],
      ])}`;
  }
}

/** 部品の対応の図の原本を記法に書き戻す */
export function printPairs(diagram: Pick<Diagram, "title" | "pairs" | "steps">): string {
  const spec = diagram.pairs;
  if (!spec) throw new Error("pairs: the pairs diagram has no pairs field");
  const title = diagram.title === PAIRS ? "" : ` ${name(diagram.title)}`;
  const lines = [`${PAIRS}${title}${attrs([["look", spec.look]])}`, ""];
  lines.push(...spec.sides.map((side) => `side ${side.id}${shown(side.id, side.name)}`), "");
  // 部品の名前は名札と同じでも書く。名札は記法の中の呼び名で、名前は図に出す字なので、同じ字でも役が違う (`part document as document`)
  lines.push(
    ...spec.parts.map(
      (part) =>
        `part ${part.id} as ${name(part.name)} in ${part.side}${attrs([
          ["note", part.note],
          ["icon", part.icon],
        ])}`,
    ),
    "",
  );
  lines.push(...printSteps(diagram.steps, (event) => printAct(event as PairsStepEvent)));
  return lines.join("\n");
}

/** 版2の原本にする */
export function pairsDiagram(model: DiagramModel, version: number): Diagram {
  if (!model.pairs) throw new Error("pairs: the pairs diagram has no pairs field");
  return {
    version,
    kind: "pairs",
    title: model.title,
    ...(model.view ? { view: model.view } : {}),
    pairs: model.pairs,
    blocks: {},
    steps: model.steps,
  };
}

/** 描く処理の形にする。箱を持たず、列と部品を根の `pairs` の欄のまま移す */
export function pairsModel(diagram: Diagram): DiagramModel {
  return {
    version: 1,
    kind: "pairs",
    title: diagram.title,
    ...(diagram.view ? { view: diagram.view } : {}),
    ...(diagram.pairs ? { pairs: diagram.pairs } : {}),
    boxes: [],
    steps: diagram.steps,
  };
}

/** 原本の形の決まりに書けない検査。宣言していない列を指す部品と、宣言していない部品を指す段の中の行を、欄の場所で返す */
export function pairsErrors(diagram: Diagram, lang: NotationLang = DEFAULT_LANG): FieldError[] {
  const p = MESSAGES[lang];
  const spec = diagram.pairs;
  if (!spec || typeof spec !== "object") return [];
  const errors: FieldError[] = [];
  const sides = new Set((Array.isArray(spec.sides) ? spec.sides : []).map((side) => side?.id));
  (Array.isArray(spec.parts) ? spec.parts : []).forEach((part, i) => {
    if (typeof part?.side === "string" && !sides.has(part.side))
      errors.push({ pointer: `/pairs/parts/${i}/side`, message: p.unknownSide(part.side) });
  });
  for (const issue of stepIssues(spec, Array.isArray(diagram.steps) ? diagram.steps : []))
    errors.push({
      pointer: `/steps/${issue.step}/events/${issue.event}/${issue.field}`,
      message: p.unknownPart(issue.id),
    });
  return errors;
}
