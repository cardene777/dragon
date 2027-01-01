import { MENU_PLACES } from "../blocks/pop/block";
import { cdnScript } from "../cdn-script";
import {
  attrOf,
  elementsOf,
  ownText,
  parseHtml,
  textOf,
  type HtmlElement,
} from "../html-form/html";
import { EDGE_PLAYER_ROOM_CSS, EXPORT_PAGE_ROOM_CSS } from "../look/player-room";
import type { ExportOptions } from "./index";

type PageSettings = Pick<
  ExportOptions,
  "lang" | "theme" | "controls" | "menu" | "titleOutside" | "description"
>;
export type RedrawProblem =
  | "unsupported"
  | "edited"
  | "integrity"
  | "offline"
  | "json"
  | "same-file"
  | "changed"
  | "missing"
  | "encoding";

export class RedrawRefusal extends Error {
  constructor(readonly problem: RedrawProblem) {
    super(problem);
  }
}

type Page =
  | { kind: "standalone"; diagram: unknown; settings: PageSettings }
  | { kind: "cdn"; html: string; changed: boolean };

const CDN =
  /^((?:https:)?\/\/cdn\.jsdelivr\.net\/npm\/@cardenelabs\/dragon@)([^/?#\s]+)(\/dist\/cdn\/[^\s]+)$/u;
const INERT = new Set([
  "template",
  "noscript",
  "svg",
  "math",
  "iframe",
  "xmp",
  "noembed",
  "noframes",
  "plaintext",
]);
const MOUNT =
  'DragonPlayer.mountDiagram(document.getElementById("dragon"),JSON.parse(document.getElementById("dragon-diagram").textContent),';
const LAYOUTS = ',{layouts:JSON.parse(document.getElementById("dragon-layouts").textContent)})';
const EMBEDDED_DATA = ["dragon-layouts", "dragon-icons", "dragon-info-logos"];

// The export shell is deliberately closed to additions. Parsing HTML alone would drop comments.
const SHELL = new RegExp(
  [
    "^\\s*<!doctype html>",
    '<html lang="(?:ja|en)">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    "<title>[^<]*</title>",
    "<style></style>",
    "</head>",
    "<body>",
    '<div id="dragon"></div>',
    '<script type="application/json" id="dragon-diagram"></script>',
    ...EMBEDDED_DATA.map((id) => `(?:<script type="application/json" id="${id}"></script>)?`),
    "<script></script>",
    "<script></script>",
    "</body>",
    "</html>\\s*$",
  ].join("\\s*"),
  "u",
);
const PAGE_STYLE = "html,body{margin:0}body{background:var(--bg)}" + EDGE_PLAYER_ROOM_CSS;
const PALETTE_STYLE =
  /^(?:@font-face\{[^{}]*\}\s*)*:root\{--[\w-]+:[^{};]+(?:;--[\w-]+:[^{};]+)*;?\}(?:@media\(prefers-color-scheme:dark\)\{:root\{--[\w-]+:[^{};]+(?:;--[\w-]+:[^{};]+)*;?\}\})?/u;

function scriptsOf(root: HtmlElement): HtmlElement[] {
  const scripts: HtmlElement[] = [];
  const next = [root];
  while (next.length) {
    const element = next.pop()!;
    if (element.name === "script") scripts.push(element);
    else if (!INERT.has(element.name)) next.push(...elementsOf(element).reverse());
  }
  return scripts;
}

function offsets(source: string) {
  const starts = [0];
  for (let end = source.indexOf("\n"); end >= 0; end = source.indexOf("\n", end + 1))
    starts.push(end + 1);
  return ({ line, column }: { line: number; column: number }) => starts[line - 1]! + column - 1;
}

interface Edit {
  from: number;
  to: number;
  text: string;
}

function edited(source: string, edits: Edit[]): string {
  let from = 0;
  const parts: string[] = [];
  for (const edit of edits.sort((a, b) => a.from - b.from)) {
    parts.push(source.slice(from, edit.from), edit.text);
    from = edit.to;
  }
  return parts.join("") + source.slice(from);
}

function cdnEdit(
  source: string,
  script: HtmlElement,
  offset: number,
  version: string,
): Edit | undefined {
  const found = CDN.exec(attrOf(script, "src") ?? "");
  if (!found) return;
  if (attrOf(script, "integrity") !== undefined) throw new RedrawRefusal("integrity");
  if (script.attrs.filter(([name]) => name === "src").length !== 1)
    throw new RedrawRefusal("edited");
  if (found[2] === version) return;
  const opening = /<script\b(?:[^>"']|"[^"]*"|'[^']*')*>/iuy;
  opening.lastIndex = offset;
  const tag = opening.exec(source)?.[0];
  const attributes = /\s+([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/dgu;
  const src = [...(tag ?? "").matchAll(attributes)].find(
    (match) => match[1]?.toLowerCase() === "src",
  );
  const span = src?.indices?.[2] ?? src?.indices?.[3] ?? src?.indices?.[4];
  if (!span) throw new RedrawRefusal("edited");
  const raw = CDN.exec(tag!.slice(...span));
  if (!raw || raw[2] !== found[2]) throw new RedrawRefusal("edited");
  const from = offset + span[0] + raw[1]!.length;
  return { from, to: from + raw[2]!.length, text: version };
}

function rawTexts(elements: HtmlElement[]): HtmlElement[] {
  return elements.filter((el) => el.name === "script" || el.name === "style");
}

function objectOf(json: unknown): Record<string, unknown> | undefined {
  return json !== null && typeof json === "object" && !Array.isArray(json)
    ? (json as Record<string, unknown>)
    : undefined;
}

function jsonOf(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new RedrawRefusal("json");
  }
}

function oldSettings(mount: string, withLayouts: boolean, lang: string): PageSettings {
  const prefix = withLayouts ? MOUNT + "Object.assign(" : MOUNT;
  const suffix = (withLayouts ? LAYOUTS : "") + ");";
  if (!mount.startsWith(prefix) || !mount.endsWith(suffix)) throw new RedrawRefusal("edited");
  const values = objectOf(jsonOf(mount.slice(prefix.length, -suffix.length)));
  if (!values) throw new RedrawRefusal("edited");
  const { theme, controls, menu, description, titleOutside, ...look } = values;
  const place = MENU_PLACES.find((place) => place === menu);
  if (
    Object.keys(look).some(
      (key) =>
        !["palette", "design", "line", "lang"].includes(key) || typeof look[key] !== "string",
    ) ||
    (theme !== undefined && theme !== "light" && theme !== "dark") ||
    (controls !== undefined &&
      controls !== "none" &&
      controls !== "one" &&
      controls !== "single" &&
      controls !== "full") ||
    (menu !== undefined && place === undefined) ||
    (description !== undefined && typeof description !== "boolean") ||
    (titleOutside !== undefined && typeof titleOutside !== "boolean")
  )
    throw new RedrawRefusal("edited");
  return {
    lang: lang === "ja" ? "ja" : "en",
    ...(theme === undefined ? {} : { theme }),
    ...(controls === undefined ? {} : { controls }),
    ...(place === undefined ? {} : { menu: place }),
    ...(description === undefined ? {} : { description }),
    ...(titleOutside === undefined ? {} : { titleOutside }),
  };
}

function standalone(source: string, root: HtmlElement, payload: HtmlElement): Page {
  const html = elementsOf(root).find((el) => el.name === "html");
  const parents = html ? elementsOf(html) : [];
  const head = elementsOf(parents.find((el) => el.name === "head") ?? root);
  const body = elementsOf(parents.find((el) => el.name === "body") ?? root);
  const offsetOf = offsets(source);
  const blanks = rawTexts([...head, ...body]).flatMap((el) =>
    el.children.flatMap((child) => {
      if (child.type !== "text") return [];
      const from = offsetOf(child);
      return [{ from, to: from + child.text.length, text: "" }];
    }),
  );
  if (!html || !SHELL.test(edited(source, blanks))) throw new RedrawRefusal("edited");
  const style = ownText(head.find((el) => el.name === "style")!);
  const suffix = style.replace(PALETTE_STYLE, "").trim();
  const player = ownText(body.at(-2)!).trim();
  if (
    (suffix !== PAGE_STYLE && suffix !== PAGE_STYLE + EXPORT_PAGE_ROOM_CSS) ||
    !/^(?:"use strict";\s*)?var DragonPlayer=\(\(\)=>\{/u.test(player) ||
    !player.endsWith("})();")
  )
    throw new RedrawRefusal("edited");
  const diagram = jsonOf(ownText(payload));
  const title = head.find((el) => el.name === "title")!;
  if (objectOf(diagram)?.title !== textOf(title)) throw new RedrawRefusal("edited");
  for (const script of body.filter((el) => EMBEDDED_DATA.includes(attrOf(el, "id") ?? "")))
    jsonOf(ownText(script));
  const settings = oldSettings(
    ownText(body.at(-1)!).trim(),
    body.some((el) => attrOf(el, "id") === "dragon-layouts"),
    attrOf(html, "lang") ?? "",
  );
  return { kind: "standalone", diagram, settings };
}

export function redrawPage(source: string): Page {
  const root = parseHtml(source);
  const scripts = scriptsOf(root);
  const payload = scripts.find((script) => attrOf(script, "id") === "dragon-diagram");
  if (payload) {
    if (scripts.some((script) => attrOf(script, "integrity") !== undefined))
      throw new RedrawRefusal("integrity");
    return standalone(source, root, payload);
  }
  const cdn = scripts.filter((script) => CDN.test(attrOf(script, "src") ?? ""));
  if (cdn.length === 0) throw new RedrawRefusal("unsupported");
  // The HTML-form reader treats these prefixes as raw-text end tags.
  if (/<\/(?:script|style|title|textarea)(?=[^\s>])/iu.test(source))
    throw new RedrawRefusal("edited");
  const version = CDN.exec(cdnScript())![2]!;
  const offsetOf = offsets(source);
  const edits = cdn.flatMap((script) => cdnEdit(source, script, offsetOf(script), version) ?? []);
  return { kind: "cdn", html: edited(source, edits), changed: edits.length > 0 };
}
