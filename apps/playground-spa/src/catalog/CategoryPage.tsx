/**
 * カタログの分類の頁 (#3033)。0.35.0 より前のサイトの分類の頁 (`pages/CategoryPage.tsx`) と同じ形にする。
 *
 * 左に検索と見本の一覧、右に選んだ見本 1 つを置く。右の見本は帯、段の札、動く図、段の本文を持つ。
 * 帯は図を組み込んだ先と同じ帯の頭 (`@cardenelabs/dragon/header`) で作り、1 行目に段の鱗の印と見本の題と、
 * コード、エディタ、コピー、エクスポート、拡大のボタンを並べ、2 行目に色味の切替と、縮小と拡大と全体に合わせるを置く (#3713)。
 * 携帯の幅では部品を指で押せる大きさ (44px) にし、編集画面と同じく全体に合わせるの釦を出さず、
 * 倍率を縮小と拡大の間の釦にして、押すと全体に合わせる (#3067)。
 * 図とコードはどちらも残したまま、帯のコードのボタンで表示だけを入れ替え、切り替えるたびに図を描き直さない。
 * コードの側は記法と JSON の切替と写す釦と本文を持ち、帯の拡大のボタンは画面を覆う重ね窓に同じ図を大きく出す。
 * 色味の切替は「サイトと同じ」と色味の表の全ての色味で、この頁の図だけを替える。帯の色味が替わると「サイトと同じ」に戻る。
 * 前の頁にあった cdl だけの道具 (パターン、描き方、速さ) は、今の記法に無いので置かない。
 * 2 面の下には、この図の種類で使える部品の札を部品の表の並びで置き、部品の頁へ飛べるようにする (#3166)。
 * 経路の `#` の後ろに分類の見本の名前がある時 (`/catalog/sequence#payment`) は、その見本を選んだ状態で開く (#3167)。
 */
import { diagramToHtml } from "@cardenelabs/dragon/light";
import { createFigureHeader, type FigureHeader } from "@cardenelabs/dragon/header";
import {
  type Diagram,
  NOTATION_WORDS,
  parseNotation,
  readDiagram,
  renderDiagram,
  type Theme,
} from "@cardenelabs/dragon/light";
import {
  type CSSProperties,
  Fragment,
  type ReactElement,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { type ExportFigure, ExportMenu, exportFigureIn } from "../editor/ExportMenu";
import { ZOOM_RANGE, ZOOM_STEP, zoomed } from "../editor/fit";
import { paintHtml } from "../editor/highlight-html";
import { paintJson, paintNotation, type Span } from "../editor/highlight";
import { useFittedFigure } from "../editor/useFittedFigure";
import { EXAMPLE_TEXTS, type ExampleKey, exampleInfo, exampleText } from "../examples";
import { kindSection } from "../kind-groups";
import { toHash } from "../share";
import { useLater } from "../site/later";
import { KindState } from "../site/KindState";
import { useReadings } from "../site/kinds";
import { follow, PATHS } from "../site/routes";
import { SITE_PALETTES } from "../site/site-colors";
import { usePhone } from "../site/usePhone";
import { useRoom } from "../site/useRoom";
import { type Lang, TEXT } from "../text";
import { type Kind, samplesOf } from "./catalog";
import { PartCard } from "./CatalogIndex";
import { LaterFailed } from "./LaterFailed";
import { partsOf } from "./parts";
import { inputsOf } from "./inputs";
import { CATALOG_TEXT } from "./text";

type View = "figure" | "code";
type Source = "notation" | "json" | "html";

/** 色味の切替で「サイトと同じ」を表す値 */
const SAME = "site";

/** 見本の記法を読み、検査を通した図。読めない見本は `null` */
function diagramOf(text: string): Diagram | null {
  const parsed = parseNotation(text);
  if (!parsed.ok) return null;
  const read = readDiagram(parsed.diagram);
  return read.ok ? read.diagram : null;
}

/** 見本の記法。右の見本と拡大の重ね窓は後から読む見本が届いた後にだけ置くので、届いた記法を読む */
const sampleText = (key: ExampleKey, lang: Lang): string => exampleText(key, lang) ?? "";

/** 経路の `#` の後ろが名指す見本。分類に無い名前なら `null` */
function sampleFromHash(keys: readonly ExampleKey[]): ExampleKey | null {
  const name = decodeURIComponent(location.hash.slice(1));
  return keys.find((key) => key === name) ?? null;
}

/** 見本の名前か説明か鍵に、検索の語が含まれるか。大文字と小文字を見分けない */
function matches(key: ExampleKey, lang: Lang, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q === "") return true;
  const info = exampleInfo(key, lang);
  return [info?.title ?? "", info?.about ?? "", key].some((s) => s.toLowerCase().includes(q));
}

interface Props {
  kind: Kind;
  lang: Lang;
  theme: Theme;
  /** 上の帯で選んだ色味 */
  palette: string;
}

/**
 * 分類の頁。分類に載る見本は全ての見本を読んで図の種類で決めるので、後から読む見本が届いてから一覧と右の見本を出す (#3246)。
 * 届く前は道筋と名前と説明と、右の図の枠だけを出し、枠の高さを先に取って届いた時に頁が跳ねないようにする
 */
export function CategoryPage(props: Props): ReactElement {
  const later = useLater(EXAMPLE_TEXTS);
  return later.status === "ready" ? (
    <CategoryContent {...props} />
  ) : (
    <CategoryPending kind={props.kind} lang={props.lang} failed={later.status === "failed"} />
  );
}

/** 道筋と分類の名前と説明。見本の数は届いた後だけ出す */
function CategoryHero({
  kind,
  lang,
  counts,
}: {
  kind: Kind;
  lang: Lang;
  counts: { total: number; shown: number } | null;
}): ReactElement {
  const t = TEXT[lang];
  const c = CATALOG_TEXT[lang];
  const kindName = t.shelf.kinds[kind];
  return (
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
          {kindName}
        </span>
      </nav>
      <h1 className="catalog-title">{kindName}</h1>
      <p className="catalog-desc" data-catalog="desc">
        {c.kinds[kind]}
      </p>
      <div className="catalog-meta">
        {counts ? (
          <>
            <span className="catalog-count" data-catalog="count">
              {c.total(counts.total)}
            </span>
            {counts.shown !== counts.total && (
              <span className="catalog-count catalog-count-filter">{c.showing(counts.shown)}</span>
            )}
          </>
        ) : (
          <span className="catalog-count" aria-hidden="true" style={{ visibility: "hidden" }}>
            {c.total(0)}
          </span>
        )}
        <a
          className="catalog-docs"
          data-catalog="docs"
          href={`${PATHS.docs}#${kindSection(kind)}`}
          onClick={(e) => follow(e)}
        >
          {c.howTo}
        </a>
      </div>
    </div>
  );
}

/** 後から読む見本が届く前の分類の頁。読めなかった時は図の枠に読み直す釦を出す */
function CategoryPending({
  kind,
  lang,
  failed,
}: {
  kind: Kind;
  lang: Lang;
  failed: boolean;
}): ReactElement {
  const c = CATALOG_TEXT[lang];
  return (
    <div className="catalog-page" data-catalog="category" data-later={failed ? "failed" : "loading"}>
      <CategoryHero kind={kind} lang={lang} counts={null} />
      <div className="catalog-body">
        <aside className="catalog-sidebar" data-catalog="sidebar" aria-label={c.list} />
        <section className="catalog-preview" data-catalog="preview" aria-label={c.preview} aria-busy={!failed}>
          <article className="catalog-preview-card">
            <div className="catalog-preview-stage pg-figure" data-catalog="stage">
              {failed && <LaterFailed lang={lang} />}
            </div>
          </article>
        </section>
      </div>
    </div>
  );
}

function CategoryContent({ kind, lang, theme, palette: sitePalette }: Props): ReactElement {
  const c = CATALOG_TEXT[lang];
  const keys = samplesOf(kind);
  const parts = partsOf(kind);
  const inputs = inputsOf(kind);
  const [query, setQuery] = useState("");
  // 部品の頁の見本の札から来た時は、`#` の後ろの見本を選んだ状態で開く。分類を移ると頁ごと置き直すので、開いた時に 1 度だけ読む
  const [picked, setPicked] = useState<ExampleKey | null>(() => sampleFromHash(keys));
  const [view, setView] = useState<View>("figure");
  const [source, setSource] = useState<Source>("notation");
  /*
   * この頁で選んだ色味を、選んだ時の帯の色味と組で持つ。
   * 帯の色味が替わると組が食い違うので、戻す処理を別に書かずに「サイトと同じ」へ戻る。
   */
  const [chosen, setChosen] = useState<{ site: string; palette: string } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const choice = chosen?.site === sitePalette ? chosen.palette : SAME;
  const palette = choice === SAME ? sitePalette : choice;
  const filtered = keys.filter((key) => matches(key, lang, query));
  // 検索で一覧から外れても、選んだ見本は右に残す
  const current = picked !== null && keys.includes(picked) ? picked : keys[0];

  return (
    <div className="catalog-page" data-catalog="category">
      <CategoryHero kind={kind} lang={lang} counts={{ total: keys.length, shown: filtered.length }} />

      <div className="catalog-body">
        <aside className="catalog-sidebar" data-catalog="sidebar" aria-label={c.list}>
          <div className="catalog-search-wrap">
            <span className="catalog-search-icon" aria-hidden="true" />
            <input
              type="text"
              className="catalog-search"
              data-catalog="search"
              placeholder={c.search}
              aria-label={c.searchLabel}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query !== "" && (
              <button type="button" className="catalog-search-clear" data-catalog="search-clear" aria-label={c.clearSearch} onClick={() => setQuery("")}>
                ×
              </button>
            )}
          </div>
          <div className="catalog-list" role="list">
            {filtered.length === 0 ? (
              <p className="catalog-list-empty" data-catalog="empty">
                {c.nothing}
              </p>
            ) : (
              filtered.map((key) => (
                <button
                  key={key}
                  type="button"
                  role="listitem"
                  className="catalog-list-item"
                  data-catalog="item"
                  aria-current={key === current ? "true" : undefined}
                  onClick={() => setPicked(key)}
                >
                  {exampleInfo(key, lang)?.title ?? key}
                </button>
              ))
            )}
          </div>
        </aside>

        <section className="catalog-preview" data-catalog="preview" aria-label={c.preview}>
          {current !== undefined && (
            <Preview
              key={current}
              sample={current}
              lang={lang}
              theme={theme}
              palette={palette}
              choice={choice}
              onChoice={(id) => setChosen(id === SAME ? null : { site: sitePalette, palette: id })}
              view={view}
              onView={setView}
              source={source}
              onSource={setSource}
              onExpand={() => setExpanded(true)}
            />
          )}
        </section>
      </div>

      {parts.length + inputs.length > 0 && (
        <section className="catalog-section catalog-uses" data-catalog="uses" aria-label={c.uses}>
          <header className="catalog-section-head">
            <h2 className="catalog-section-title">{c.uses}</h2>
            <p className="catalog-section-lead">{c.usesLead}</p>
          </header>
          <div className="catalog-part-grid">
            {parts.map((part) => (
              <PartCard key={part.id} part={part} lang={lang} name="uses-part" />
            ))}
            {inputs.map((block) => (
              <article className="catalog-part-card" key={block.name}>
                <h3>
                  <code>{block.name}</code>
                </h3>
                <p>
                  {Object.keys(block.fields).map((field) => (
                    <code key={field}>{field} </code>
                  ))}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {expanded && current !== undefined && (
        <Overlay sample={current} lang={lang} theme={theme} palette={palette} onClose={() => setExpanded(false)} />
      )}
    </div>
  );
}

interface PreviewProps {
  sample: ExampleKey;
  lang: Lang;
  theme: Theme;
  /** 図に当てる色味 */
  palette: string;
  /** 色味の切替の値。「サイトと同じ」か色味の名前 */
  choice: string;
  onChoice: (id: string) => void;
  view: View;
  onView: (next: View) => void;
  source: Source;
  onSource: (next: Source) => void;
  onExpand: () => void;
}

/** 右の見本。見本ごとに置き直し、段と倍率を見本の間で持ち越さない */
function Preview({ sample, lang, theme, palette, choice, onChoice, view, onView, source, onSource, onExpand }: PreviewProps): ReactElement {
  const t = TEXT[lang];
  const c = CATALOG_TEXT[lang];
  const text = sampleText(sample, lang);
  const info = exampleInfo(sample, lang);
  const title = info?.title ?? sample;
  // 言葉を替えると見本の記法も替わるので、記法が替わった時だけ読み直して描き直す
  const ready = useReadings(text).status === "ready";
  const diagram = useMemo(() => (ready ? diagramOf(text) : null), [text, ready]);
  const host = useRef<HTMLDivElement>(null);
  const [factor, setFactor] = useState(1);
  const [copied, setCopied] = useState(false);
  const phone = usePhone();
  const stage = useRef<HTMLDivElement>(null);
  const room = useRoom();
  const fullHeight = diagram?.try?.shape === "scenes";
  // 決めた高さの枠に収まらなかった図の扱いと、決めた時の図と画面の高さ (#3250)。
  // 図か画面の高さが替わったら決めた高さの枠に戻し、測り直して決め直す
  const [tall, setTall] = useState<{
    diagram: Diagram | null;
    room: number;
    shape: "grow" | "follow";
  } | null>(null);
  const shape = fullHeight
    ? "grow"
    : tall !== null && tall.diagram === diagram && tall.room === room
      ? tall.shape
      : null;
  const fit = useFittedFigure(host, diagram, {
    palette,
    theme,
    lang,
    onStep: () => undefined,
    fitHeight: shape === "follow",
    grow: fullHeight,
  });

  // 決めた高さの枠で測った倍率の図が枠に収まらない時、伸ばした枠が上の帯を除いた画面に収まるなら
  // 枠を図の高さまで伸ばし、収まらないなら決めた高さの枠で寄って追う図にする。
  // 伸ばした枠では高さが図で決まり、寄って追う図では倍率が無いので、決めるのは決めた高さの枠で測った時の 1 度だけにする
  useEffect(() => {
    const el = stage.current;
    const frame = el?.querySelector<HTMLElement>(".dg-frame");
    if (shape !== null || !fit || fit.diagram !== diagram || !el || !frame || frame.offsetHeight === 0) return;
    if (fit.frame <= frame.offsetHeight) return;
    // 上の罫の高さは見せ方で変わらない
    const needed = fit.frame + el.offsetHeight - frame.offsetHeight;
    // 横に送る図 (配管の図、#3398) は寄って追う図に替わらないので、画面より高くても枠を伸ばす
    setTall({ diagram, room, shape: needed <= room || fit.pan ? "grow" : "follow" });
  }, [fit, shape, diagram, room]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const scale = fit ? zoomed(fit.scale, factor) : null;
  // 倍率の釦は図を見ている間だけ押せる。コードの見出しでは図が隠れていて、押しても変わって見えない
  const zoomable = fit !== null && view === "figure";
  const level = scale === null || !zoomable ? "—" : `${Math.round(scale * 100)}%`;
  const zoomBy = (by: number): void => {
    if (!fit) return;
    // 範囲の端で押しても戻りが遅れないよう、範囲に収めた倍率から係数を出し直す
    setFactor(zoomed(fit.scale, factor * by) / fit.scale);
  };
  const body = source === "notation" ? text : source === "json" && diagram ? JSON.stringify(diagram, null, 2) : source === "html" && diagram ? diagramToHtml(diagram, { page: true, lang }) : "";
  const painted: Span[][] = source === "notation" ? paintNotation(body, NOTATION_WORDS) : source === "json" ? paintJson(body) : paintHtml(body);
  const copy = (): void => {
    void navigator.clipboard?.writeText(body).then(
      () => setCopied(true),
      () => undefined,
    );
  };
  const editorHref = `${PATHS.editor}${toHash(text)}`;
  const openHtml = (): void => {
    if (diagram === null) return;
    const page = window.open("", "_blank");
    if (page === null) return;
    const script = new URL(`${import.meta.env.BASE_URL}standalone/dragon.js`, location.origin).href;
    const blob = URL.createObjectURL(new Blob([`<!doctype html><html lang="${lang}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>dragon</title></head><body>${diagramToHtml(diagram)}<script src="${script}"></script></body></html>`], { type: "text/html" }));
    page.location.replace(blob);
    window.setTimeout(() => URL.revokeObjectURL(blob), 30_000);
  };
  /** 今描いている図の SVG か、判定の表の書き出す絵の形 (#3891)。帯の書き出す窓と画像のコピーが撮る */
  const figure = (film = false): ExportFigure | null =>
    exportFigureIn(
      host.current,
      () =>
        diagram ? renderDiagram(diagram, { picture: true, palette, theme, lang }).svg : undefined,
      film,
    );

  // 帯の頭は図を組み込んだ先と同じ物を package に作らせ、印と題を描かせる。ボタンと 2 行目の中身は下で差し込む (#3713)
  const barHost = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<FigureHeader | null>(null);
  useLayoutEffect(() => {
    const el = barHost.current;
    if (!el) return;
    const header = createFigureHeader(document, { title, mark: { href: PATHS.home, label: c.mark }, label: c.toolbar });
    el.append(header.element);
    setBar(header);
    return () => {
      header.element.remove();
      setBar(null);
    };
  }, [title, c.mark, c.toolbar]);

  return (
    <article className="catalog-preview-card">
      <div className="catalog-bar" data-catalog="bar" ref={barHost} />
      {bar &&
        createPortal(
          <>
            <button type="button" data-action="code" aria-pressed={view === "code"} onClick={() => onView(view === "code" ? "figure" : "code")}>
              <span className="pg-icon" data-icon="code" aria-hidden="true" />
              {c.code}
            </button>
            <a data-action="editor" href={editorHref} onClick={(e) => follow(e)}>
              <span className="pg-icon" data-icon="open" aria-hidden="true" />
              {c.editor}
            </a>
            <button type="button" data-action="html" data-catalog="open-html" onClick={openHtml}>
              <span className="pg-icon" data-icon="html" aria-hidden="true" />
              {c.openHtml}
            </button>
            <CopyMenu lang={lang} text={text} editorHref={editorHref} figure={figure} />
            <ExportMenu
              t={t.stage}
              lang={lang}
              figure={figure}
              diagram={() => diagram ?? null}
              timeline={() =>
                diagram ? renderDiagram(diagram, { palette, theme, lang }).timeline : undefined
              }
              source={() => text}
              palette={palette}
              theme={theme}
              name={sample}
              barLabel={c.export}
            />
            <button type="button" data-action="expand" aria-label={c.expandLabel(title)} title={c.expandLabel(title)} onClick={onExpand}>
              <span className="pg-icon" data-icon="expand" aria-hidden="true" />
            </button>
          </>,
          bar.actions,
        )}
      {bar &&
        createPortal(
          <>
            <label className="catalog-option">
              <span className="catalog-option-label">{t.palette}</span>
              <span className="catalog-select-field">
                <select className="catalog-select" data-catalog="palette" value={choice} onChange={(e) => onChoice(e.target.value)}>
                  <option value={SAME}>{c.sameAsSite}</option>
                  {SITE_PALETTES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {t.paletteNames[p.id] ?? p.name}
                    </option>
                  ))}
                </select>
              </span>
            </label>
            <div className="catalog-zoom" role="group" aria-label={t.stage.zoom} hidden={!zoomable}>
              <ZoomButton
                name="zoom-out"
                icon="zoom-out"
                label={t.stage.zoomOut}
                disabled={!zoomable || scale === ZOOM_RANGE[0]}
                onClick={() => zoomBy(1 / ZOOM_STEP)}
              />
              {phone ? (
                <button
                  type="button"
                  className="catalog-zoom-btn catalog-zoom-fit"
                  data-catalog="zoom-level"
                  aria-label={`${t.stage.fit} (${level})`}
                  title={t.stage.fit}
                  disabled={!zoomable}
                  onClick={() => setFactor(1)}
                >
                  {level}
                </button>
              ) : (
                <span className="catalog-zoom-value" data-catalog="zoom-level">
                  {level}
                </span>
              )}
              <ZoomButton
                name="zoom-in"
                icon="zoom-in"
                label={t.stage.zoomIn}
                disabled={!zoomable || scale === ZOOM_RANGE[1]}
                onClick={() => zoomBy(ZOOM_STEP)}
              />
              {!phone && (
                <ZoomButton
                  name="fit"
                  icon="fit"
                  label={t.stage.fit}
                  disabled={!zoomable}
                  onClick={() => setFactor(1)}
                />
              )}
            </div>
          </>,
          bar.settings,
        )}

      <div
        ref={stage}
        className="catalog-preview-stage pg-figure"
        data-catalog="stage"
        data-kind={diagram?.kind}
        data-tall={shape ?? undefined}
        hidden={view !== "figure"}
        style={fit && scale !== null ? ({ "--fig-w": `${fit.width * scale}px`, "--frame-h": `${fit.frame}px` } as CSSProperties) : undefined}
      >
        <KindState kind={diagram?.kind} lang={lang} />
        <div className="pg-player" ref={host} />
      </div>
      {view === "figure" && info?.about && (
        <div className="catalog-preview-note">
          <p className="catalog-step-note" data-catalog="about">
            {info.about}
          </p>
        </div>
      )}

      <div className="catalog-source" data-catalog="source" role="region" hidden={view !== "code"} aria-label={c.source}>
        <div className="catalog-source-bar">
          <div className="catalog-source-tabs" role="group">
            {(["notation", "json", "html"] as const).map((s) => (
              <button
                key={s}
                type="button"
                className="catalog-source-tab"
                data-catalog={`source-${s}`}
                aria-pressed={source === s}
                onClick={() => onSource(s)}
              >
                {s === "notation" ? t.notation : s === "json" ? "JSON" : "HTML"}
              </button>
            ))}
          </div>
          <button type="button" className="catalog-source-copy" data-catalog="copy" onClick={copy}>
            <span className="catalog-copy-icon" aria-hidden="true" />
            <span aria-live="polite">{copied ? c.copied : c.copy}</span>
          </button>
        </div>
        <pre className="catalog-source-code" data-catalog="source-code">
          <code>
            {painted.map((spans, i) => (
              <Fragment key={i}>
                {i > 0 && "\n"}
                {spans.map((span, j) =>
                  span.role ? (
                    <span key={j} data-syn={span.role}>
                      {span.text}
                    </span>
                  ) : (
                    <Fragment key={j}>{span.text}</Fragment>
                  ),
                )}
              </Fragment>
            ))}
          </code>
        </pre>
      </div>
    </article>
  );
}

interface CopyMenuProps {
  lang: Lang;
  /** 見本の記法 */
  text: string;
  /** 見本の記法を入れたエディタの経路 */
  editorHref: string;
  /** 今描いている図の SVG か、HTML で描く図の根の要素。画像のコピーが撮る */
  figure: () => ExportFigure | null;
}

/**
 * 帯のコピーのボタンと窓 (#3713)。図を組み込んだ先の帯と同じく、記法と画像とエディタの URL を選んでクリップボードに写す。
 * 窓は札に切られないよう、ボタンの下の画面の位置に置く (`position: fixed`)。Esc か窓の外を押すと閉じる。
 * 画像は書き出す入口 (`@cardenelabs/dragon/capture`) で PNG にし、入口は押した時に初めて読む。写した結果はボタンの字で知らせる
 */
function CopyMenu({ lang, text, editorHref, figure }: CopyMenuProps): ReactElement {
  const c = CATALOG_TEXT[lang];
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  /** 窓を置く画面の位置。ボタンの下の端に右を揃える */
  const [spot, setSpot] = useState<CSSProperties>({});
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const hide = (): void => setOpen(false);
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      hide();
      button.current?.focus();
    };
    const onDown = (event: PointerEvent): void => {
      const target = event.target as Node | null;
      if (target && !menu.current?.contains(target) && !button.current?.contains(target)) hide();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    // 窓は画面の位置に置くので、画面の大きさが替わったら閉じる
    window.addEventListener("resize", hide);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", hide);
    };
  }, [open]);

  useEffect(() => {
    if (note === null) return;
    const timer = window.setTimeout(() => setNote(null), 1600);
    return () => window.clearTimeout(timer);
  }, [note]);

  const toggle = (): void => {
    if (!open) {
      const box = button.current?.getBoundingClientRect();
      if (box) setSpot({ top: box.bottom + 4, right: Math.max(8, window.innerWidth - box.right) });
    }
    setOpen(!open);
  };

  const copy = async (kind: "source" | "image" | "url"): Promise<void> => {
    setOpen(false);
    try {
      if (kind === "image") {
        const svg = figure();
        if (!svg) throw new Error("no figure");
        const capture = await import("@cardenelabs/dragon/capture");
        await navigator.clipboard.write([new ClipboardItem({ "image/png": await capture.capturePng(svg, { lang }) })]);
      } else {
        await navigator.clipboard.writeText(kind === "source" ? text : new URL(editorHref, location.href).href);
      }
      setNote(c.barCopied);
    } catch {
      setNote(c.copyFailed);
    }
  };

  return (
    <div data-action="copy">
      <button type="button" ref={button} aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
        <span className="pg-icon" data-icon="copy" aria-hidden="true" />
        <span aria-live="polite">{note ?? c.barCopy}</span>
      </button>
      {open && (
        <div className="pg-export-menu catalog-copy-menu" role="menu" aria-label={c.barCopy} data-menu="copy" ref={menu} style={spot}>
          {(["source", "image", "url"] as const).map((kind) => (
            <button key={kind} type="button" role="menuitem" className="pg-export-item" data-copy={kind} onClick={() => void copy(kind)}>
              {kind === "source" ? c.copySource : kind === "image" ? c.copyImage : c.copyUrl}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface ZoomButtonProps {
  name: string;
  icon: string;
  label: string;
  disabled: boolean;
  onClick: () => void;
}

/** 倍率の釦。字の代わりに線の絵を出し、名前は読み上げと押す前の説明に出す */
function ZoomButton({ name, icon, label, disabled, onClick }: ZoomButtonProps): ReactElement {
  return (
    <button type="button" className="catalog-zoom-btn" data-catalog={name} aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      <span className="pg-icon" data-icon={icon} aria-hidden="true" />
    </button>
  );
}

interface OverlayProps {
  sample: ExampleKey;
  lang: Lang;
  theme: Theme;
  palette: string;
  onClose: () => void;
}

/**
 * 拡大の重ね窓。画面を覆い、同じ見本の図を枠に合わせて大きく描く。
 * 閉じる釦と Escape と、窓の外を押した時に閉じる。開いている間は頁を送らせず、閉じたら開いた釦へ戻る。
 */
function Overlay({ sample, lang, theme, palette, onClose }: OverlayProps): ReactElement {
  const text = sampleText(sample, lang);
  const info = exampleInfo(sample, lang);
  const ready = useReadings(text).status === "ready";
  const diagram = useMemo(() => (ready ? diagramOf(text) : null), [text, ready]);
  const host = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  // 札を画面いっぱいに取り、図は送らずに全体が見えるよう枠の幅と高さに収める。高さに収めると字が読めない図は寄って追う図になる (#3047)
  const fit = useFittedFigure(host, diagram, { palette, theme, lang, onStep: () => undefined, fitHeight: true });
  // 閉じる処理は描くたびに替わりうるので、待ち受けを置き直さずに最新の物を呼ぶ
  const closeWith = useRef(onClose);
  useEffect(() => {
    closeWith.current = onClose;
  });

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    close.current?.focus();
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") closeWith.current();
    };
    addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, []);

  return (
    <div
      className="catalog-overlay"
      data-catalog="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-overlay-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="catalog-overlay-card">
        <div className="catalog-overlay-head">
          <div>
            <h2 className="catalog-overlay-title" id="catalog-overlay-title" data-catalog="overlay-title">
              {info?.title ?? sample}
            </h2>
            {info?.about && <p className="catalog-overlay-desc">{info.about}</p>}
          </div>
          <button ref={close} type="button" className="catalog-overlay-close" data-catalog="overlay-close" aria-label={CATALOG_TEXT[lang].close} onClick={onClose}>
            ×
          </button>
        </div>
        <div
          className="catalog-overlay-stage pg-figure"
          data-kind={diagram?.kind}
          style={fit ? ({ "--fig-w": `${fit.width * fit.scale}px` } as CSSProperties) : undefined}
        >
          <KindState kind={diagram?.kind} lang={lang} />
          <div className="pg-player" ref={host} />
        </div>
      </div>
    </div>
  );
}
