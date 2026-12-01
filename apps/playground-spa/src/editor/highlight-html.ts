import type { Span } from "./highlight";

/** HTMLの要素名、属性名、属性値、本文 */
export type HtmlRole = "html-tag" | "html-attr" | "html-value" | "html-text";

const plain = (text: string): Span<HtmlRole>[] => (text ? [{ text }] : []);
const role = (text: string, value: HtmlRole): Span<HtmlRole>[] =>
  text ? [{ text, role: value }] : [];

/** 囲みの外に在るタグの閉じ括弧。無ければ -1 */
function tagEnd(line: string, from: number): number {
  let quote = "";
  for (let i = from; i < line.length; i += 1) {
    const char = line[i] ?? "";
    if (quote && char === "\\") i += 1;
    else if (quote && char === quote) quote = "";
    else if (!quote && (char === '"' || char === "'")) quote = char;
    else if (!quote && char === ">") return i;
  }
  return -1;
}

/** 1行のHTMLを、字を変えずに要素名、属性名、属性値、本文へ分ける */
function paintLine(line: string): Span<HtmlRole>[] {
  const out: Span<HtmlRole>[] = [];
  let from = 0;
  while (from < line.length) {
    const open = line.indexOf("<", from);
    if (open < 0) {
      out.push(...role(line.slice(from), "html-text"));
      break;
    }
    out.push(...role(line.slice(from, open), "html-text"));
    const close = tagEnd(line, open + 1);
    if (close < 0) {
      out.push(...role(line.slice(open), "html-text"));
      break;
    }
    out.push(...plain("<"));
    let at = open + 1;
    if (line[at] === "/") {
      out.push(...plain("/"));
      at += 1;
    }
    const name = at;
    while (at < close && !/[\s/>]/u.test(line[at] ?? "")) at += 1;
    out.push(...role(line.slice(name, at), "html-tag"));
    while (at < close) {
      const gap = at;
      while (at < close && /[\s/]/u.test(line[at] ?? "")) at += 1;
      out.push(...plain(line.slice(gap, at)));
      if (at >= close) break;
      const attr = at;
      while (at < close && !/[\s=/>]/u.test(line[at] ?? "")) at += 1;
      out.push(...role(line.slice(attr, at), "html-attr"));
      const beforeEqual = at;
      while (at < close && /\s/u.test(line[at] ?? "")) at += 1;
      out.push(...plain(line.slice(beforeEqual, at)));
      if (line[at] !== "=") continue;
      out.push(...plain("="));
      at += 1;
      const afterEqual = at;
      while (at < close && /\s/u.test(line[at] ?? "")) at += 1;
      out.push(...plain(line.slice(afterEqual, at)));
      const quote = line[at];
      if (quote !== '"' && quote !== "'") continue;
      const value = at;
      at += 1;
      while (at < close) {
        if (line[at] === "\\") at += 2;
        else if (line[at] === quote) {
          at += 1;
          break;
        } else at += 1;
      }
      out.push(...role(line.slice(value, at), "html-value"));
    }
    out.push(...plain(">"));
    from = close + 1;
  }
  return out;
}

/** HTMLを行ごとに役で分ける */
export function paintHtml(text: string): Span<HtmlRole>[][] {
  return text.split("\n").map(paintLine);
}
