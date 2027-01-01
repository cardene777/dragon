import { NOTATION_WORDS } from "@cardenelabs/dragon/light";

import { paintNotation, type Span } from "./highlight";
import { paintJavaScript, spanLines } from "./highlight-script";

/** HTMLの要素名、属性名、属性値、本文 */
export type HtmlRole = "html-tag" | "html-attr" | "html-value" | "html-text";

const role = (text: string, value: HtmlRole): Span<HtmlRole>[] =>
  text ? [{ text, role: value }] : [];

/** 囲みの外に在るタグの閉じ括弧。無ければ -1 */
function tagEnd(line: string, from: number): number {
  let quote = "";
  for (let i = from; i < line.length; i += 1) {
    const char = line[i] ?? "";
    if (quote && char === quote) quote = "";
    else if (!quote && (char === '"' || char === "'")) quote = char;
    else if (!quote && char === ">") return i;
  }
  return -1;
}

function paintTag(line: string, open: number, close: number): Span[] {
  const out: Span[] = [{ text: "<", role: "punct" }];
  let at = open + 1;
  if (line[at] === "/") {
    out.push({ text: "/", role: "punct" });
    at += 1;
  }
  const name = at;
  while (at < close && !/[\s/>]/u.test(line[at] ?? "")) at += 1;
  out.push(...role(line.slice(name, at), "html-tag"));
  while (at < close) {
    const gap = at;
    while (at < close && /[\s/]/u.test(line[at] ?? "")) at += 1;
    out.push({ text: line.slice(gap, at) });
    if (at >= close) break;
    const attr = at;
    while (at < close && !/[\s=/>]/u.test(line[at] ?? "")) at += 1;
    out.push(...role(line.slice(attr, at), "html-attr"));
    const beforeEqual = at;
    while (at < close && /\s/u.test(line[at] ?? "")) at += 1;
    out.push({ text: line.slice(beforeEqual, at) });
    if (line[at] !== "=") continue;
    out.push({ text: "=", role: "punct" });
    at += 1;
    const afterEqual = at;
    while (at < close && /\s/u.test(line[at] ?? "")) at += 1;
    out.push({ text: line.slice(afterEqual, at) });
    const quote = line[at];
    if (quote !== '"' && quote !== "'") {
      const value = at;
      while (at < close && !/\s/u.test(line[at] ?? "")) at += 1;
      out.push(...role(line.slice(value, at), "html-value"));
      continue;
    }
    const value = at;
    at += 1;
    while (at < close) {
      if (line[at] === quote) {
        at += 1;
        break;
      } else at += 1;
    }
    out.push(...role(line.slice(value, at), "html-value"));
  }
  out.push({ text: ">", role: "punct" });
  return out;
}

const MARKUP = /<!--|<\/?[a-z][\w-]*(?=[\s/>]|$)|<!doctype(?=[\s>]|$)/giu;
const DRAGON_CLASS = /(?:^|\s)dragon(?:\s|$)/u;

function* htmlSpans(text: string): Iterable<Span> {
  const markup = new RegExp(MARKUP);
  let from = 0;
  for (let match = markup.exec(text); match; match = markup.exec(text)) {
    const { index: open } = match;
    yield* role(text.slice(from, open), "html-text");
    if (match[0] === "<!--") {
      const close = text.indexOf("-->", markup.lastIndex);
      from = close < 0 ? text.length : close + 3;
      yield { text: text.slice(open, from), role: "comment" };
    } else {
      const close = tagEnd(text, markup.lastIndex);
      if (close < 0) {
        yield* role(text.slice(open), "html-text");
        return;
      }
      const tag = paintTag(text, open, close);
      yield* tag;
      from = close + 1;
      const name = match[0].slice(1).toLowerCase();
      const notation = name === "dragon-diagram" || (name === "pre" && hasDragonClass(tag));
      if (notation || name === "script") {
        const ending = new RegExp(`</${name}(?=[\\s/>])`, "giu");
        ending.lastIndex = from;
        const to = ending.exec(text)?.index ?? text.length;
        const body = text.slice(from, to);
        const lines = notation ? paintNotation(body, NOTATION_WORDS) : paintJavaScript(body);
        for (const [i, line] of lines.entries()) {
          if (i > 0) yield { text: "\n" };
          yield* line;
        }
        from = to;
      }
    }
    markup.lastIndex = from;
  }
  yield* role(text.slice(from), "html-text");
}

function hasDragonClass(tag: readonly Span[]): boolean {
  const start = tag.findIndex(
    (span) => span.role === "html-attr" && span.text.toLowerCase() === "class",
  );
  if (start < 0) return false;
  const value = tag
    .slice(start + 1)
    .find((span) => span.role === "html-attr" || span.role === "html-value");
  return value?.role === "html-value" && DRAGON_CLASS.test(value.text.replace(/^["']|["']$/gu, ""));
}

/** HTMLを行ごとに役で分ける */
export function paintHtml(text: string): Span[][] {
  return spanLines(htmlSpans(text));
}
