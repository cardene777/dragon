/**
 * カタログの一覧 (#3033、#3166)。
 *
 * 道筋、見出し、説明の下に、図、コアブロック、個別ブロックの 3 段を並べる (#3350、#3614)。
 * 図の段を最初に置くのは、カタログを開いた最初の画面で、どんな図を描けるかを絵で見せるため (#3614)。
 * 図の段の札は、その種類の最初の見本の絵の下に、番号、件数、見出し、説明、`開く →` を並べる。
 * 部品の段の札は部品の表 (`parts.ts`) の並びで、部品の名前と受け持つ記法の語を出し、部品の頁へ向かう。
 * 説明の部品の数と分類の数と見本の数、札の件数は、表と分類に束ねた見本を数えて出す。
 */
import type { Theme } from "@cardenelabs/dragon/light";
import type { ReactElement } from "react";

import { GROUP_NAMES, KIND_GROUPS } from "../kind-groups";
import { EXAMPLE_KEYS, EXAMPLE_TEXTS, exampleText } from "../examples";
import { useLater } from "../site/later";
import { FigureFace } from "../site/FigureFace";
import { follow, PATHS } from "../site/routes";
import { type Lang, TEXT } from "../text";
import { type Kind, KINDS, samplesOf } from "./catalog";
import { isCommon, type Part, PARTS, wordLabel } from "./parts";
import { CATALOG_TEXT } from "./text";

type Section = "parts" | "kind-parts" | "kinds";

/** 図の種類の札の絵にする、その種類の最初の見本の記法。届く前は `undefined` */
function faceText(kind: Kind, lang: Lang): string | undefined {
  const first = samplesOf(kind)[0];
  return first && exampleText(first, lang);
}

export function CatalogIndex({
  lang,
  theme,
  palette,
}: {
  lang: Lang;
  theme: Theme;
  palette: string;
}): ReactElement {
  const t = TEXT[lang];
  const c = CATALOG_TEXT[lang];
  // 札の件数は全ての見本を図の種類で数えるので、後から読む見本が届いてから出す (#3246)
  const arrived = useLater(EXAMPLE_TEXTS).status === "ready";
  const head = (section: Section): ReactElement => (
    <header className="catalog-section-head">
      <h2 className="catalog-section-title">{c.sections[section].title}</h2>
      <p className="catalog-section-lead">{c.sections[section].lead}</p>
    </header>
  );
  return (
    <div className="catalog-page" data-catalog="index">
      <div className="catalog-hero">
        <nav className="catalog-crumb" data-catalog="crumb" aria-label={c.crumb}>
          <a href={PATHS.home} onClick={(e) => follow(e)}>
            {t.site.nav.home}
          </a>
          <span aria-hidden="true">›</span>
          <span className="catalog-crumb-here" aria-current="page">
            {t.site.screens.catalog.title}
          </span>
        </nav>
        <h1 className="catalog-title">{t.site.screens.catalog.title}</h1>
        <p className="catalog-desc" data-catalog="desc">
          {c.lead(PARTS.length, KINDS.length, EXAMPLE_KEYS.length)}
        </p>
      </div>

      <section className="catalog-section" data-catalog="section" data-section="kinds">
        {head("kinds")}
        {GROUP_NAMES.map((group) => (
          <div key={group} className="catalog-group" data-catalog="group">
            <header className="catalog-group-head">
              <h3>{t.kindGroups[group].name}</h3>
              <p>{t.kindGroups[group].about}</p>
            </header>
            <div className="catalog-index-grid">
              {KIND_GROUPS[group].map((kind) => (
                <a
                  key={kind}
                  className="catalog-index-card"
                  data-catalog="card"
                  href={`${PATHS.catalog}/${kind}`}
                  onClick={(e) => follow(e)}
                >
                  <FigureFace
                    text={faceText(kind, lang)}
                    lang={lang}
                    theme={theme}
                    palette={palette}
                  />
                  <div className="catalog-index-card-top">
                    <div className="catalog-index-card-head">
                      {arrived ? (
                        <span className="catalog-index-card-count" data-catalog="card-count">
                          {c.count(samplesOf(kind).length)}
                        </span>
                      ) : (
                        <span
                          className="catalog-index-card-count"
                          aria-hidden="true"
                          style={{ visibility: "hidden" }}
                        >
                          {c.count(0)}
                        </span>
                      )}
                    </div>
                    <h2 className="catalog-index-card-title">{t.shelf.kinds[kind]}</h2>
                    <p className="catalog-index-card-desc" data-catalog="card-desc">
                      {c.kinds[kind]}
                    </p>
                  </div>
                  <span className="catalog-index-card-link" data-catalog="card-open">
                    {c.open}
                  </span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="catalog-section" data-catalog="section" data-section="parts">
        {head("parts")}
        <div className="catalog-part-grid">
          {PARTS.filter(isCommon).map((part) => (
            <PartCard key={part.id} part={part} lang={lang} />
          ))}
        </div>
      </section>

      <section className="catalog-section" data-catalog="section" data-section="kind-parts">
        {head("kind-parts")}
        <div className="catalog-part-grid">
          {PARTS.filter((part) => !isCommon(part)).map((part) => (
            <PartCard key={part.id} part={part} lang={lang} />
          ))}
        </div>
      </section>
    </div>
  );
}

/** 部品の札。名前と、個別ブロックはその図の種類と、受け持つ記法の語を出し、部品の頁へ向かう */
export function PartCard({
  part,
  lang,
  name = "part-card",
}: {
  part: Part;
  lang: Lang;
  name?: string;
}): ReactElement {
  const t = TEXT[lang];
  const c = CATALOG_TEXT[lang];
  return (
    <a className="catalog-part-card" data-catalog={name} data-part={part.id} href={`${PATHS.catalog}/part/${part.id}`} onClick={(e) => follow(e)}>
      <span className="catalog-part-card-head">
        <span className="catalog-part-card-name">{t.site.catalog.parts[part.id].name}</span>
        {!isCommon(part) && (
          <span className="catalog-part-card-kind">
            {c.kindOnly(part.kinds.map((kind) => t.shelf.kinds[kind]).join("、"))}
          </span>
        )}
      </span>
      <span className="catalog-part-card-words">
        {[...new Set(part.words.map(wordLabel))].map((label) => (
          <code key={label}>{label}</code>
        ))}
      </span>
    </a>
  );
}
