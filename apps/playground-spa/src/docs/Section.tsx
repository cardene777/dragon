/**
 * 使い方の頁の節 (#3034)。
 *
 * 見出し、図、書く行と図に出る物の表、選べる形の絵、記法の全文、長い決まりの順に縦に積む。
 * 図の見本は `examples/` の file か、カタログの見本 (`guide.ts` の `example`) を読む。表の行はその見本から選ぶので、図と食い違わない。
 * 頁に置く節から後ろは手順の文なので、畳まずに出す。命令とコードの囲みは右上のコピーのボタンで写せる (#3701)。
 */
import {
  DEFAULT_DESIGN,
  DEFAULT_PALETTE,
  DESIGNS,
  htmlToDiagram,
  NOTATION_WORDS,
  PALETTES,
  type Theme,
} from "@cardenelabs/dragon/light";
import { Fragment, type ReactElement, type ReactNode, useState } from "react";

import { paintJson, paintNotation, type Span } from "../editor/highlight";
import { paintHtml } from "../editor/highlight-html";
import { exampleInfo, type ExampleKey, exampleText } from "../examples";
import { toHash } from "../share";
import { FigureFace } from "../site/FigureFace";
import { LiveFigure } from "../site/LiveFigure";
import { EMBEDDING_PATH, follow, PATHS } from "../site/routes";
import type { Lang } from "../text";
import { COMMANDS, DOCS, type SectionId, SECTIONS } from "./content";

const defaultDesign = DESIGNS[DEFAULT_DESIGN];
const exportPalette = "palette" in defaultDesign ? defaultDesign.palette : DEFAULT_PALETTE;
import { type Guide, type GuideSection, kindOfSection, TOOL_SECTIONS } from "./guide";
import { exampleOf, guideOf, lineRows, moreRows, titleOf } from "./guide-rows";
import { DOCS_WORDS } from "./words";

/** 手順の文を畳まずに出す節 */
const OPEN = new Set<string>(TOOL_SECTIONS);

const isLong = (id: GuideSection): id is SectionId => (SECTIONS as readonly string[]).includes(id);

/**
 * 本文の中の `` ` `` で囲んだ語を `<code>` にする。
 *
 * 本文は字として書くので、囲みの印をそのまま出すと画面に `` ` `` が見えてしまう。
 * 0 から数えて奇数番目が囲みの中身になる。
 */
function inline(text: string): ReactNode[] {
  return text
    .split("`")
    .map((part, i) => <Fragment key={i}>{i % 2 === 1 ? <code>{part}</code> : part}</Fragment>);
}

/** 囲みのコードを写すボタン (#3701)。写せたかをボタンの字で知らせる */
function CopyButton({ code, lang }: { code: string; lang: Lang }): ReactElement {
  const words = DOCS[lang].copy;
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const copy = (): void => {
    if (!navigator.clipboard) {
      setState("failed");
      return;
    }
    void navigator.clipboard.writeText(code).then(
      () => setState("done"),
      () => setState("failed"),
    );
  };
  return (
    <button type="button" className="docs-copy" data-docs="copy" onClick={copy} aria-live="polite">
      {state === "done" ? words.done : state === "failed" ? words.failed : words.label}
    </button>
  );
}

function Painted({ lines }: { lines: Span[][] }): ReactElement {
  return (
    <>
      {lines.map((spans, i) => (
        // 行は並びで決まり、入れ替わらない
        <Fragment key={i}>
          {i > 0 && "\n"}
          {spans.map((span, j) => (
            <span key={j} data-syn={span.role}>
              {span.text}
            </span>
          ))}
        </Fragment>
      ))}
    </>
  );
}

/** 表に出す1行の字。1行目だけは図の種類の語として色が付くので、ほかの行は2行目として塗る */
function Line({ code, id }: { code: string; id: GuideSection }): ReactElement {
  if (code.startsWith("[") || id === "json") return <code className="docs-code">{code}</code>;
  const first = code.split(" ")[0] === (kindOfSection(id) ?? "sequence");
  const lines = first
    ? paintNotation(code, NOTATION_WORDS)
    : paintNotation(`x\n${code}`, NOTATION_WORDS).slice(1);
  return (
    <code className="docs-code">
      <Painted lines={lines} />
    </code>
  );
}

interface TableProps {
  head?: readonly [string, string];
  rows: readonly (readonly [ReactNode, ReactNode])[];
  docs?: string;
}

/** 2 列の表。早見の表と、書き出しの設定の表と、前の形と新しい形の対応表が同じ形を使う */
function Table({ head, rows, docs }: TableProps): ReactElement {
  return (
    <table className="docs-options" data-docs={docs}>
      {head && (
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {rows.map(([left, right], i) => (
          // 行は並びで決まり、入れ替わらない
          <tr key={i}>
            <td>{left}</td>
            <td>{right}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 使い方の頁が受け取る言葉と明暗と、上の帯で選んだ色味 */
export interface Look {
  lang: Lang;
  theme: Theme;
  palette: string;
}

/** 見本をカタログで開く行き先。まだ届いていない見本はカタログの一覧へ */
function sampleHref(key: ExampleKey, lang: Lang): string {
  const kind = exampleInfo(key, lang)?.kind;
  return kind === undefined ? PATHS.catalog : `${PATHS.catalog}/${kind}#${key}`;
}

/** 選べる形の絵。押すと、その見本をカタログで開く */
function Shapes({
  shapes,
  ...look
}: Look & { shapes: NonNullable<Guide["shapes"]> }): ReactElement {
  const { lang } = look;
  return (
    <ul className="docs-shapes" data-docs="shapes">
      {shapes.map(([code, key, ...text]) => (
        <li key={key}>
          <a href={sampleHref(key, lang)} onClick={(e) => follow(e)}>
            <FigureFace text={exampleText(key, lang)} {...look} />
            <span className="docs-shape-text">
              <code>{code}</code>
              <span>{inline(text[lang === "ja" ? 0 : 1])}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** 節の長い決まり。段落の後ろに、その段落の命令かコードを置く */
function Article({ id, lang }: { id: SectionId; lang: Lang }): ReactElement {
  const commands = COMMANDS[id] ?? [];
  return (
    <>
      {DOCS[lang].text[id].map((p, i) => {
        const command = commands[i];
        return (
          <Fragment key={p}>
            <p className="docs-sec-text" data-docs="text">
              {inline(p)}
            </p>
            {command != null && (
              <div className="docs-command-wrap">
                <pre className="docs-command" data-docs="command">
                  <code>{command}</code>
                </pre>
                <CopyButton code={command} lang={lang} />
              </div>
            )}
          </Fragment>
        );
      })}
    </>
  );
}

/** 見本の全文。写すボタンと、編集画面で開くリンクを上に置く */
function Source({ id, text, lang }: { id: GuideSection; text: string; lang: Lang }): ReactElement {
  const words = DOCS_WORDS[lang];
  const notation = id !== "json" && id !== "html";
  const painted: Span[][] = notation
    ? paintNotation(text, NOTATION_WORDS)
    : id === "json"
      ? paintJson(text)
      : paintHtml(text);
  return (
    <div className="docs-source" data-docs="example">
      <div className="docs-source-bar">
        <span>{words.source}</span>
        <CopyButton key={text} code={text} lang={lang} />
        {notation && (
          <a
            className="docs-open"
            data-docs="open-editor"
            href={`${PATHS.editor}${toHash(text)}`}
            onClick={(e) => follow(e)}
          >
            {words.editor}
          </a>
        )}
      </div>
      <pre className="docs-code" data-docs="example-code">
        <code>
          <Painted lines={painted} />
        </code>
      </pre>
    </div>
  );
}

export function Section({ id, ...look }: Look & { id: GuideSection }): ReactElement {
  const { lang } = look;
  const at = lang === "ja" ? 0 : 1;
  const words = DOCS_WORDS[lang];
  const guide = guideOf(id);
  const kind = kindOfSection(id);
  const example = exampleOf(id, lang);
  const html =
    id === "html" && example !== undefined ? htmlToDiagram(example, { lang }) : undefined;
  const figure = html?.ok ? JSON.stringify(html.diagram, null, 2) : example;
  const { options, rules, migration } = DOCS[lang];
  const lines = lineRows(id, lang).map(
    ({ code, text }) => [<Line key="code" code={code} id={id} />, inline(text)] as const,
  );
  const palettes = Object.keys(PALETTES)
    .map((name) => `\`${name}\``)
    .join(" / ");
  const links = [
    id === "boxes" && {
      docs: "icon-link",
      href: `${PATHS.catalog}/part/icon`,
      text: DOCS[lang].iconLink,
    },
    (id === "embed" || id === "html") && {
      docs: "embedding-link",
      href: EMBEDDING_PATH,
      text: words.embedding,
    },
    kind !== undefined && {
      docs: "samples",
      href: `${PATHS.catalog}/${kind}`,
      text: words.samples(titleOf(id, lang)),
    },
  ].filter((link) => link !== false);
  return (
    <article className="docs-sec" data-docs="section" data-section={id}>
      <header className="docs-sec-head">
        <h1>{titleOf(id, lang)}</h1>
        {guide && (
          <p className="docs-lead" data-docs="lead">
            {inline(guide.lead[at])}
          </p>
        )}
      </header>
      {id === "rules" && (
        <ol className="docs-rules" data-docs="rules">
          {rules.map((rule) => (
            <li key={rule} data-docs="rule">
              {inline(rule)}
            </li>
          ))}
        </ol>
      )}
      {figure !== undefined && (
        // 線の描き方の節の見本は手描きの線で描く (#3643)
        <LiveFigure
          key={id}
          className="docs-figure"
          notation={figure}
          json={id === "json" || id === "html"}
          {...look}
          {...(id === "line" ? { line: "pen" as const } : {})}
          still
        />
      )}
      {lines.length > 0 && <Table head={words.lines} rows={lines} docs="lines" />}
      {guide?.shapes && (
        <>
          <h2>{words.shapes}</h2>
          <Shapes shapes={guide.shapes} {...look} />
        </>
      )}
      {guide?.more && (
        <>
          <h2>{words.more}</h2>
          <Table
            rows={moreRows(id, lang).map(
              ({ code, text }) => [<Line key="code" code={code} id={id} />, inline(text)] as const,
            )}
            docs="more"
          />
        </>
      )}
      {example !== undefined && <Source id={id} text={example} lang={lang} />}
      {isLong(id) && OPEN.has(id) && <Article id={id} lang={lang} />}
      {isLong(id) && !OPEN.has(id) && (
        <details className="docs-details" data-docs="details">
          <summary>{words.details}</summary>
          <Article id={id} lang={lang} />
        </details>
      )}
      {id === "export" && (
        <Table
          head={options.head}
          rows={options
            .rows(palettes, exportPalette)
            .map(
              ([option, meaning]) => [<code key="option">{option}</code>, inline(meaning)] as const,
            )}
        />
      )}
      {id === "migrate" && (
        <Table
          head={migration.head}
          rows={migration.rows.map(([old, now]) => [inline(old), inline(now)] as const)}
          docs="migration"
        />
      )}
      {links.map(({ docs, href, text }) => (
        <a
          key={docs}
          className="docs-more-link"
          data-docs={docs}
          href={href}
          onClick={(e) => follow(e)}
        >
          {text}
        </a>
      ))}
    </article>
  );
}
