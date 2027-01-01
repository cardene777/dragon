/**
 * カタログの部品の頁 (#3166)。
 *
 * 道筋、部品の名前と説明、使える図の種類 (その図の頁への飛び先) と受け持つ記法の語の下に、
 * 部品を図の種類ごとに描いた図を並べる。どの図でも使える部品は時系列図と構成図の 2 つ、図の種類だけの部品は 1 つ。
 * 図の種類ごとに題、記法、編集画面へのリンクを左に、部品の図を右に置く。幅 1200 以下では記法を図の上に置く。
 * 部品の図は箱 2 つから 4 つの小さな図なので、使い方の頁の記法の例と同じく全体を止めて見せる。
 * 図の下には、その部品の語を使う見本の札を並べ、押すと図の頁でその見本を選んだ状態で開く (#3167)。
 * 部品「絵」の頁だけは、図の下に使える絵柄を全て形と名前で並べる。一覧は package の絵柄の表 (`ICONS`) から作り、形は package の `iconSvg` が描く (#3172)。
 * 部品の説明は、この頁だけが読む説明の表 (`blocks-desc.gen.ts`) から引く。頁の言葉 (`TEXT`) に入れると、見本帳が最初に読む塊に入るため (#3531)。
 * 設定 (属性の鍵) を受け持つ部品は、図の種類ごとの図の上に「書き方の違い」の節を置き、設定ごとに、設定を書いた記法の行を左に、
 * その行を初めて書いた段で止めた部品の図を右に並べる (#3616)。設定を上から順に読み比べられるようにするため。
 */
import { ICONS, iconSvg, NOTATION_WORDS, type Theme } from "@cardenelabs/dragon/light";
import type { ReactElement } from "react";

import { paintNotation } from "../editor/highlight";
import { exampleInfo, LATER_EXAMPLES } from "../examples";
import { toHash } from "../share";
import { CodeBlock } from "../site/CodeBlock";
import { Painted } from "../site/Painted";
import { useLater } from "../site/later";
import { LiveFigure } from "../site/LiveFigure";
import { follow, PATHS } from "../site/routes";
import { type Lang, TEXT } from "../text";
import { BLOCK_DESC } from "./blocks-desc.gen";
import type { Kind } from "./catalog";
import { LaterFailed } from "./LaterFailed";
import { LATER_SNIPPETS, type Part, samplesUsing, settingsOf, snippetOf, wordLabel } from "./parts";
import { CATALOG_TEXT } from "./text";

interface Props {
  part: Part;
  lang: Lang;
  theme: Theme;
  /** 図に使う色味 */
  palette: string;
}

export function PartPage({ part, lang, theme, palette }: Props): ReactElement {
  const t = TEXT[lang];
  const c = CATALOG_TEXT[lang];
  const text = t.site.catalog.parts[part.id];
  const desc = BLOCK_DESC[part.id][lang];
  // 見本の札は後から読む見本が届いてから並べる (#3246)
  const examples = useLater(LATER_EXAMPLES);
  const samples = examples.status === "ready" ? (samplesUsing(part) ?? []) : [];
  return (
    <div className="catalog-page" data-catalog="part">
      <div className="catalog-hero">
        <nav className="catalog-crumb" data-catalog="crumb" aria-label={c.crumb}>
          <a href={PATHS.home} onClick={(e) => follow(e)}>
            {t.site.nav.home}
          </a>
          <span aria-hidden="true">›</span>
          <a href={PATHS.catalog} onClick={(e) => follow(e)}>
            {t.site.screens.catalog.title}
          </a>
          <span aria-hidden="true">›</span>
          <span className="catalog-crumb-here" aria-current="page">
            {text.name}
          </span>
        </nav>
        <h1 className="catalog-title">{text.name}</h1>
        <p className="catalog-desc" data-catalog="desc">
          {desc}
        </p>
        <dl className="catalog-part-facts">
          <div className="catalog-part-fact">
            <dt>{c.partKinds}</dt>
            <dd className="catalog-part-kinds" data-catalog="part-kinds">
              {part.kinds.map((kind) => (
                <a key={kind} href={`${PATHS.catalog}/${kind}`} onClick={(e) => follow(e)}>
                  {t.shelf.kinds[kind]}
                </a>
              ))}
            </dd>
          </div>
          <div className="catalog-part-fact">
            <dt>{c.words}</dt>
            <dd className="catalog-part-words" data-catalog="part-words">
              {part.words.map((word) => (
                <code key={word}>{wordLabel(word)}</code>
              ))}
            </dd>
          </div>
        </dl>
      </div>

      {part.words.some((word) => word.startsWith("attr:")) && (
        <PartSettings part={part} lang={lang} theme={theme} palette={palette} />
      )}

      <div className="catalog-part-figures">
        {part.kinds.map((kind) => (
          <PartFigure key={kind} part={part} kind={kind} lang={lang} theme={theme} palette={palette} />
        ))}
      </div>

      {part.id === "icon" && <IconList lang={lang} />}

      <section className="catalog-section" data-catalog="part-samples" aria-label={c.partSamples}>
        <header className="catalog-section-head">
          <h2 className="catalog-section-title">{c.partSamples}</h2>
          <p className="catalog-section-lead">{c.partSamplesLead}</p>
        </header>
        {examples.status === "failed" && <LaterFailed lang={lang} />}
        <div className="catalog-part-grid" aria-busy={examples.status === "loading"}>
          {samples.map(({ key, kind }) => (
            <a
              key={key}
              className="catalog-part-card"
              data-catalog="part-sample"
              data-sample={key}
              href={`${PATHS.catalog}/${kind}#${key}`}
              onClick={(e) => follow(e)}
            >
              <span className="catalog-part-card-head">
                <span className="catalog-part-card-name">{exampleInfo(key, lang)?.title ?? key}</span>
                <span className="catalog-part-card-kind">{t.shelf.kinds[kind]}</span>
              </span>
              <span className="catalog-part-sample-about">{exampleInfo(key, lang)?.about}</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

/**
 * 使える絵柄の一覧。名前の順に並べ、形は図の中の印と同じ道筋と太さで package が描く。
 * 頁に差し込む字は package の絵柄の表から作った SVG だけで、人が書いた字を含まない
 */
function IconList({ lang }: { lang: Lang }): ReactElement {
  const c = CATALOG_TEXT[lang];
  const names = Object.keys(ICONS).sort();
  return (
    <section className="catalog-section" data-catalog="part-icons" aria-label={c.partIcons}>
      <header className="catalog-section-head">
        <h2 className="catalog-section-title">{c.partIcons}</h2>
        <p className="catalog-section-lead">{c.partIconsLead(names.length)}</p>
      </header>
      <ul className="catalog-icon-grid">
        {names.map((name) => (
          <li key={name} className="catalog-icon" data-icon={name}>
            <span className="catalog-icon-chip" dangerouslySetInnerHTML={{ __html: iconSvg(name) ?? "" }} />
            <code className="catalog-icon-name">{name}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 書き方の違いの節。設定ごとに、設定を書いた記法の行と、その行を初めて書いた段で止めた図を 1 行に並べる (#3616) */
function PartSettings({ part, lang, theme, palette }: Props): ReactElement {
  const t = TEXT[lang];
  const c = CATALOG_TEXT[lang];
  const later = useLater(LATER_SNIPPETS);
  useLater(LATER_EXAMPLES);
  const rows = later.status === "ready" ? (settingsOf(part, lang) ?? []) : [];
  return (
    <section className="catalog-section catalog-part-settings" data-catalog="part-settings" aria-label={c.partSettings}>
      <header className="catalog-section-head">
        <h2 className="catalog-section-title">{c.partSettings}</h2>
        <p className="catalog-section-lead">{c.partSettingsLead}</p>
      </header>
      {later.status === "failed" && <LaterFailed lang={lang} />}
      <div className="catalog-part-setting-list" aria-busy={later.status === "loading"}>
        {rows.map((row) => (
          <div key={row.word} className="catalog-part-setting" data-catalog="part-setting" data-word={row.word}>
            <div className="catalog-part-setting-text">
              <h3 className="catalog-part-setting-title">
                <code>{wordLabel(row.word)}</code>
                <span className="catalog-part-setting-kind">{t.shelf.kinds[row.kind]}</span>
              </h3>
              <pre className="catalog-part-setting-code">
                <code><Painted lines={paintNotation(row.lines.join("\n"), NOTATION_WORDS)} /></code>
              </pre>
            </div>
            <div className="catalog-part-setting-figure" data-catalog="part-setting-figure">
              <LiveFigure className="catalog-part-stage" notation={row.notation} lang={lang} theme={theme} palette={palette} pausedAt={row.step} whole />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** 図の種類ごとに題、記法、編集画面へのリンクと図を並べる。 */
function PartFigure({ part, kind, lang, theme, palette }: Props & { kind: Kind }): ReactElement {
  const t = TEXT[lang];
  const c = CATALOG_TEXT[lang];
  const later = useLater(LATER_SNIPPETS);
  const notation = later.status === "ready" ? snippetOf(part.id, kind, lang) : undefined;
  return (
    <section
      className="catalog-part-figure"
      data-catalog="part-figure"
      data-kind={kind}
      aria-label={t.shelf.kinds[kind]}
      aria-busy={later.status === "loading"}
    >
      <div className="catalog-part-figure-text">
        <h2 className="catalog-part-figure-title">{t.shelf.kinds[kind]}</h2>
        {notation !== undefined && (
          <>
            <CodeBlock
              lang={lang}
              language="notation"
              text={notation}
              lines={paintNotation(notation, NOTATION_WORDS)}
              className="catalog-part-source"
              pre={{ "data-catalog": "part-source", "aria-label": c.source }}
            />
            <a
              className="catalog-preview-link catalog-part-open"
              data-catalog="part-open-editor"
              href={`${PATHS.editor}${toHash(notation)}`}
              onClick={(e) => follow(e)}
            >
              {c.openEditor}
            </a>
          </>
        )}
      </div>
      {notation === undefined ? (
        <div className="catalog-part-stage" data-catalog="stage">
          {later.status === "failed" && <LaterFailed lang={lang} />}
        </div>
      ) : (
        <LiveFigure
          className="catalog-part-stage"
          notation={notation}
          lang={lang}
          theme={theme}
          palette={palette}
          whole
        />
      )}
    </section>
  );
}
