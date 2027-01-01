/**
 * 使い方の頁 (#3034)。
 *
 * 左の目次で選んだ節を1つだけ出す。開く節は `#` の後ろの名札で決まり、書かなければ最初の節を出す。
 * 目次の並びは `guide.ts`、見出しと画面の字は `words.ts`、節の中身は `Section.tsx` が持つ。
 */
import type { ReactElement } from "react";

import { EXAMPLE_TEXTS } from "../examples";
import { useLater } from "../site/later";
import { follow, navigate, PATHS, useHash } from "../site/routes";
import { type Lang, TEXT } from "../text";
import { CHAPTERS, type GuideSection } from "./guide";
import { titleOf } from "./guide-rows";
import { type Look, Section } from "./Section";
import { DOCS_WORDS } from "./words";
import "./docs.css";

const ORDER: readonly GuideSection[] = CHAPTERS.flatMap((chapter) => [...chapter.sections]);
const hrefOf = (id: GuideSection): string => `${PATHS.docs}#${id}`;

function chapterName(id: (typeof CHAPTERS)[number]["id"], lang: Lang): string {
  return id === "start" || id === "write" || id === "tools"
    ? DOCS_WORDS[lang].chapters[id]
    : TEXT[lang].kindGroups[id].name;
}

function Contents({ lang, now }: { lang: Lang; now: GuideSection }): ReactElement {
  const words = DOCS_WORDS[lang];
  return (
    <nav className="docs-contents" data-docs="contents" aria-label={words.contents}>
      <label className="docs-jump">
        <span>{words.contents}</span>
        <select value={now} onChange={(e) => navigate(`${PATHS.docs}#${e.currentTarget.value}`)}>
          {CHAPTERS.map((chapter) => (
            <optgroup key={chapter.id} label={chapterName(chapter.id, lang)}>
              {chapter.sections.map((id) => (
                <option key={id} value={id}>
                  {titleOf(id, lang)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {CHAPTERS.map((chapter) => (
        <div key={chapter.id} className="docs-chapter" data-docs="chapter">
          <span className="docs-chapter-name">{chapterName(chapter.id, lang)}</span>
          <ul>
            {chapter.sections.map((id) => (
              <li key={id}>
                <a
                  href={hrefOf(id)}
                  data-docs="contents-link"
                  aria-current={id === now ? "page" : undefined}
                  onClick={(e) => follow(e)}
                >
                  {titleOf(id, lang)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function Docs({ lang, theme, palette }: Look): ReactElement {
  // 図の種類の節はカタログの見本を使うので、届いてから描き直す
  useLater(EXAMPLE_TEXTS);
  const hash = decodeURIComponent(useHash().slice(1));
  const now = ORDER.find((id) => id === hash) ?? "start";
  const i = ORDER.indexOf(now);
  const words = DOCS_WORDS[lang];
  const turns = [
    { side: "previous", label: words.previous, to: ORDER[i - 1] },
    { side: "next", label: words.next, to: ORDER[i + 1] },
  ];
  return (
    <div className="docs">
      <Contents lang={lang} now={now} />
      <div className="docs-main">
        <Section id={now} lang={lang} theme={theme} palette={palette} />
        <nav className="docs-turns" data-docs="turns">
          {turns.map(
            ({ side, label, to }) =>
              to && (
                <a
                  key={side}
                  className="docs-turn"
                  data-side={side}
                  href={hrefOf(to)}
                  onClick={(e) => follow(e)}
                >
                  <span>{label}</span>
                  <strong>{titleOf(to, lang)}</strong>
                </a>
              ),
          )}
        </nav>
      </div>
    </div>
  );
}
