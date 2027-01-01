import type { Span } from "./highlight";

const JS_WORDS = new Set(
  "as async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch this throw try typeof var void while with yield".split(
    " ",
  ),
);

const JS_TOKEN =
  /(?<comment>\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(?<string>"(?:\\[\s\S]|[^"\\\r\n])*"?|'(?:\\[\s\S]|[^'\\\r\n])*'?|`(?:\\[\s\S]|[^`\\])*`?)|(?<number>(?:0[xX][\da-fA-F][\da-fA-F_]*|0[bB][01][01_]*|0[oO][0-7][0-7_]*|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)n?)|(?<word>[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*)|(?<punct>[()[\]{},.;:?])/gu;

function* scriptSpans(text: string): Iterable<Span> {
  const call = /\s*\(/uy;
  let from = 0;
  for (const match of text.matchAll(JS_TOKEN)) {
    if (match.index > from) yield { text: text.slice(from, match.index) };
    const token = match[0];
    const { comment, string, number, word, punct } = match.groups!;
    const end = match.index + token.length;
    call.lastIndex = end;
    let role: string | undefined;
    if (comment !== undefined) role = "comment";
    else if (string !== undefined) role = "value";
    else if (number !== undefined) role = "json-number";
    else if (word === "true" || word === "false" || word === "null") role = "json-literal";
    else if (word !== undefined && JS_WORDS.has(word)) role = "kind";
    else if (word !== undefined && call.test(text)) role = "head";
    else if (punct !== undefined) role = "punct";
    yield { text: token, role };
    from = end;
  }
  if (from < text.length) yield { text: text.slice(from) };
}

export function spanLines(spans: Iterable<Span>): Span[][] {
  let line: Span[] = [];
  const lines = [line];
  for (const { text, role } of spans) {
    for (const [i, part] of text.split("\n").entries()) {
      if (i > 0) {
        line = [];
        lines.push(line);
      }
      if (part !== "") line.push({ text: part, role });
    }
  }
  return lines;
}

export function paintJavaScript(text: string): Span[][] {
  return spanLines(scriptSpans(text));
}

const SHELL_TOKEN = /(?<option>(?<!\S)--?[a-z][\w-]*)(?=[\s=]|$)|(?<command>^\s*[^\s]+)/giu;

export function paintTerminal(text: string): Span[][] {
  return text.split("\n").map((line) => {
    const spans: Span[] = [];
    let from = 0;
    for (const match of line.matchAll(SHELL_TOKEN)) {
      const token = match[0].trimStart();
      const at = match.index + match[0].length - token.length;
      if (at > from) spans.push({ text: line.slice(from, at) });
      spans.push({ text: token, role: match.groups?.command ? "head" : "key" });
      from = at + token.length;
    }
    if (from < line.length) spans.push({ text: line.slice(from) });
    return spans;
  });
}
