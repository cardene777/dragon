/**
 * 種類が自分で記法を読む図 (物の集まりの図と部品の対応の図、#4178) が共に使う、段の行と `in` を持つ宣言の行の読み書き。
 *
 * 段は `step <題>` と字下げした `say <文>` で始め、say の下に深く字下げした行は本文の続きにする。
 * 本文が題と同じ段は say を書かない。宣言の行の `in <名札>` は名前の後ろに書き、名前を書かない行は名札の後ろに書く
 */
import type { Messages } from "./messages";
import { type Attr, fail, ID, readAttrs, readName, skipSpaces } from "./read-kit";
import type { Step } from "./schema";
import type { SourceLine } from "./tokenize";

/** `<word> <名札> as <名前> in <名札> [...]` の行を読んだ物。`inAt` は `in` の後ろの名札の位置 */
export interface NamedIn {
  id: string;
  idAt: number;
  name: string;
  in?: string;
  inAt: number;
  attrs: Map<string, Attr>;
}

/** `<word> <名札> as <名前> in <名札> [<属性>]` の行を読む。`as` と `in` と属性はどれも書かなくてよい */
export function readNamedIn(
  source: SourceLine,
  word: string,
  allowed: readonly string[],
  m: Messages,
): NamedIn {
  const text = source.text;
  const idAt = skipSpaces(text, word.length);
  const id = /^[^\s[]+/u.exec(text.slice(idAt))?.[0];
  if (id === undefined) throw fail(source, 0, m.needsId(word));
  if (!ID.test(id)) throw fail(source, idAt, m.badId(id));
  let rest = skipSpaces(text, idAt + id.length);
  let name = id;
  let inside: string | undefined;
  let inAt = 0;
  if (/^as\s/u.test(text.slice(rest))) {
    const named = readName(source, rest + 2, m);
    if (named.value === "") throw fail(source, rest, m.emptyName(id));
    name = named.value;
    rest = named.rest;
    const found = /\s+in\s+([^\s[]+)$/u.exec(name);
    if (found?.[1] !== undefined) {
      inside = found[1];
      inAt = text.lastIndexOf(found[1], rest);
      name = name.slice(0, found.index).trim();
    }
  } else {
    const bare = /^in\s+([^\s[]+)\s*/u.exec(text.slice(rest));
    if (bare?.[1] !== undefined) {
      inside = bare[1];
      inAt = skipSpaces(text, rest + 2);
      rest += bare[0].length;
    }
  }
  if (rest < text.length && text[rest] !== "[") throw fail(source, rest, m.afterId);
  const attrs = rest < text.length ? readAttrs(source, rest, allowed, m) : new Map<string, Attr>();
  return { id, idAt, name, ...(inside !== undefined ? { in: inside } : {}), inAt, attrs };
}

/** 段の読み方が誤りに使う文 */
export interface StepWords {
  emptyStep: string;
  sayTwice: string;
  emptySay: string;
}

/**
 * 段の行を 1 つずつ受け、段の題と本文を組む。`take` は step と say とその続きの行なら読んで `true` を返し、ほかの行は `false` を返す。
 * `current` は今の段で、最初の step より前は `undefined`
 */
export function stepReader(words: StepWords): {
  steps: Step[];
  take(source: SourceLine, word: string, acts: readonly string[]): boolean;
  current(): Step | undefined;
} {
  const steps: Step[] = [];
  let say: { indent: number; lines: string[] } | undefined;
  let said = false;
  return {
    steps,
    current: () => steps.at(-1),
    take(source, word, acts) {
      const step = steps.at(-1);
      // say の下に深く字下げして続けた行は、段の本文の続き
      if (
        step &&
        say &&
        source.indent > say.indent &&
        !acts.includes(word) &&
        word !== "step" &&
        word !== "say"
      ) {
        say.lines.push(source.text);
        step.body = say.lines.join("\n");
        return true;
      }
      say = undefined;
      if (word === "step") {
        const title = source.text.slice(word.length).trim();
        if (title === "") throw fail(source, 0, words.emptyStep);
        steps.push({ title, body: title, events: [] });
        said = false;
        return true;
      }
      if (word === "say" && step) {
        if (said) throw fail(source, 0, words.sayTwice);
        const body = source.text.slice(word.length).trim();
        if (body === "") throw fail(source, 0, words.emptySay);
        step.body = body;
        say = { indent: source.indent, lines: [body] };
        said = true;
        return true;
      }
      return false;
    },
  };
}

/** 段の題と本文と中の行を記法に書き戻す。本文が題と同じ段は say を書かない */
export function printSteps(
  steps: readonly Step[],
  printEvent: (event: Step["events"][number]) => string,
): string[] {
  const lines: string[] = [];
  for (const step of steps) {
    lines.push(`step ${step.title}`);
    if (step.body !== step.title) {
      const [first = "", ...rest] = step.body.split("\n");
      lines.push(`  say ${first}`, ...rest.map((line) => `    ${line}`));
    }
    for (const event of step.events) lines.push(`  ${printEvent(event)}`);
    lines.push("");
  }
  return lines;
}
