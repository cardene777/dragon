/**
 * 早見の表 (`guide.ts`) と見本から、書く行と図に出る物の組を作る。
 *
 * 使い方の頁と編集画面の棚が同じ組を出すので、見本の引き方と行の選び方をここに1つだけ持つ。
 * 編集画面はこの file を後から読む塊で読み、最初に読む script には入れない。
 */
import { exampleText } from "../examples";
import systemJa from "../home/demos/system.dragon?raw";
import systemEn from "../home/demos/system.en.dragon?raw";
import talkJa from "../home/demos/talk.dragon?raw";
import talkEn from "../home/demos/talk.en.dragon?raw";
import { kindSection } from "../kind-groups";
import { type Lang, TEXT } from "../text";
import {
  type Guide,
  GUIDES,
  type GuideSection,
  type Kind,
  kindOfSection,
  pickLine,
  WRITE_SECTIONS,
} from "./guide";
import { DOCS_WORDS, type NamedSection } from "./words";

/** 節の例の file の字。file の名前は `<節>[.en].dragon`、JSON の節は `json[.en].json` */
const FILES = import.meta.glob<string>("./examples/*", {
  query: "?raw",
  import: "default",
  eager: true,
});
/** 概要の頁の窓と同じ見本を使う節 */
const SHARED: Partial<Record<GuideSection, Record<Lang, string>>> = {
  architecture: { ja: systemJa, en: systemEn },
  sequence: { ja: talkJa, en: talkEn },
};

/** 書く行と、図に出る物の説明 */
export interface Row {
  code: string;
  text: string;
}

export const guideOf = (id: GuideSection): Guide | undefined =>
  id in GUIDES ? GUIDES[id as keyof typeof GUIDES] : undefined;

/** 節の例の字。例を持たない節は `undefined` */
export function exampleOf(id: GuideSection, lang: Lang): string | undefined {
  const example = guideOf(id)?.example;
  if (example !== undefined) return exampleText(example, lang)?.trimEnd();
  const shared = SHARED[id]?.[lang];
  if (shared !== undefined) return shared.trimEnd();
  const extension = id === "json" ? "json" : id === "html" ? "html" : "dragon";
  return FILES[`./examples/${id}${lang === "en" ? ".en" : ""}.${extension}`]?.trimEnd();
}

export function titleOf(id: GuideSection, lang: Lang): string {
  const kind = kindOfSection(id);
  return kind === undefined
    ? DOCS_WORDS[lang].sections[id as NamedSection]
    : TEXT[lang].shelf.kinds[kind];
}

/** 節の見本から選んだ行 */
export function lineRows(id: GuideSection, lang: Lang): Row[] {
  const at = lang === "ja" ? 0 : 1;
  const example = exampleOf(id, lang);
  if (example === undefined) return [];
  return (guideOf(id)?.lines ?? []).flatMap(([selector, ...text]) => {
    const code = pickLine(example, selector);
    return code === undefined ? [] : [{ code, text: text[at] ?? "" }];
  });
}

/** 節の見本に無い書き方 */
export function moreRows(id: GuideSection, lang: Lang): Row[] {
  const at = lang === "ja" ? 0 : 1;
  return (guideOf(id)?.more ?? []).map(([code, ...text]) => ({
    code: code.split("|")[at] ?? code,
    text: text[at] ?? "",
  }));
}

/** 編集画面の棚に出す節。いま開いている図の種類を先に、どの図でも使える書き方をその後に並べる */
export function shelfSections(
  kind: Kind | undefined,
  lang: Lang,
): { id: GuideSection; title: string; rows: Row[] }[] {
  const at = lang === "ja" ? 0 : 1;
  const ids: GuideSection[] = [
    ...(kind === undefined ? [] : [kindSection(kind)]),
    ...WRITE_SECTIONS,
  ];
  return ids.map((id) => ({
    id,
    title: titleOf(id, lang),
    rows: [
      ...lineRows(id, lang),
      ...moreRows(id, lang),
      ...(guideOf(id)?.shapes ?? []).map(([code, , ...text]) => ({ code, text: text[at] ?? "" })),
    ],
  }));
}
