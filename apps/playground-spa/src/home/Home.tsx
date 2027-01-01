/**
 * 概要の頁 (#3032)。
 *
 * 呼びかけ、記法と図の実物、図の種類の6つの組、LLMに書かせる流れ、特長3つ、3つの手順、最後の呼びかけの順に縦に積む。
 * 実物の窓は、選んだ見本の記法を左に、その記法から描いた図を右に置く (`demos/`)。箱を押すと、その箱を書いた行を光らせる。
 * 図の種類の組は `kind-groups.ts` が持ち、組の絵は見本の1つ (`GROUP_FACES`) を描く。後から読む見本なので、画面へ近づいてから描く。
 */
import { type Diagram, NOTATION_WORDS, type Theme } from "@cardenelabs/dragon/light";
import { type ReactElement, useMemo, useState, useSyncExternalStore } from "react";

import { paintJson, paintNotation } from "../editor/highlight";
import { EXAMPLE_TEXTS, type ExampleKey, exampleText, TEMPLATE } from "../example-text";
import { GROUP_NAMES, KIND_GROUPS, type KindGroup } from "../kind-groups";
import { CodeBlock } from "../site/CodeBlock";
import { Painted } from "../site/Painted";
import { FigureFace } from "../site/FigureFace";
import { useLaterWhen } from "../site/later";
import { DeferredFigure } from "../site/DeferredFigure";
import { follow, PATHS, REPO } from "../site/routes";
import { SITE_PALETTE } from "../site/site-colors";
import { VERSION } from "../site/version";
import { type Lang, TEXT } from "../text";
import askedEn from "./demos/asked.en.json?raw";
import askedJa from "./demos/asked.json?raw";
import choiceJa from "./demos/choice.dragon?raw";
import choiceEn from "./demos/choice.en.dragon?raw";
import countJa from "./demos/count.dragon?raw";
import countEn from "./demos/count.en.dragon?raw";
import systemJa from "./demos/system.dragon?raw";
import systemEn from "./demos/system.en.dragon?raw";
import talkJa from "./demos/talk.dragon?raw";
import talkEn from "./demos/talk.en.dragon?raw";
import "./home.css";

/** 実物の窓の見本。並びは札の並び */
const DEMOS = [
  { name: "system", kind: "architecture", text: { ja: systemJa, en: systemEn } },
  { name: "talk", kind: "sequence", text: { ja: talkJa, en: talkEn } },
  { name: "choice", kind: "flow", text: { ja: choiceJa, en: choiceEn } },
  { name: "count", kind: "chart", text: { ja: countJa, en: countEn } },
] as const satisfies readonly { name: string; kind: Diagram["kind"]; text: Record<Lang, string> }[];

const ASKED: Record<Lang, string> = { ja: askedJa.trimEnd(), en: askedEn.trimEnd() };
const COMPACT = "(width < 640px)";
const isCompact = () => typeof matchMedia !== "undefined" && matchMedia(COMPACT).matches;
const watchCompact = (notify: () => void) => {
  if (typeof matchMedia === "undefined") return () => {};
  const media = matchMedia(COMPACT);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};
const useCompact = () => useSyncExternalStore(watchCompact, isCompact, () => false);

const MOBILE_DEMOS = {
  system: (text: string) =>
    text
      .replace("注文が倉庫へ届くまで", "注文の流れ")
      .replace("From order to warehouse", "Orders and shipping")
      .replace(/^box db .*\n/mu, "")
      .replace("row buyer, app, ware\nrow -, db, -", "row buyer\nrow app\nrow ware")
      .replace(/^ {2}app -> db:.*\n/mu, ""),
  talk: (text: string) =>
    text
      .replace("会員の記録 [", "会員記録 [")
      .replace("Front desk [", "Desk [")
      .replace("Member record [", "Records [")
      .replace("IDとパスワード\n", "認証\n")
      .replace("会員を探す\n", "照会\n")
      .replace("見つかった\n", "一致\n")
      .replace("ID and password\n", "check ID\n")
      .replace("find the member\n", "look up\n"),
  choice: (text: string) =>
    text
      .replace(/^flow (.*)$/mu, "flow $1 [shape: down]")
      .replace(/^(box .*?)\]$/gmu, "$1, size: 116x70]")
      .replace(/^choice (.*)$/gmu, "choice $1 [size: 132x72]")
      .replace("届いて14日以内？", "14日以内？")
      .replace("Worn outside?", "Worn out?")
      .replace("Return request", "Request")
      .replace("Within 14 days?", "Within 14d?")
      .replace(
        /^step/mu,
        "row ask, -\nrow day, -\nrow worn, no\nrow back, -\ngap across 36, down 48\n\nstep",
      ),
  count: (text: string) => text.replace("shape: column", "shape: bar"),
};

function mobileAsked(text: string): string {
  const { kind, title, boxes, steps } = JSON.parse(text) as {
    title: string;
    boxes: { id: string; name: string }[];
    kind: Diagram["kind"];
    steps: unknown[];
  };
  const displayedTitle = title
    .replace("写真を上げてから見られるまで", "写真を公開する")
    .replace("From upload to viewing", "Sharing a photo");
  const rows = [["phone"], ["store"], ["small"], ["page"]];
  const boxesJson = boxes.map((box) => `    ${JSON.stringify(box)}`).join(",\n");
  return [
    "{",
    `  "kind": ${JSON.stringify(kind)},`,
    `  "title": ${JSON.stringify(displayedTitle)},`,
    '  "boxes": [',
    boxesJson,
    "  ],",
    `  "rows": ${JSON.stringify(rows)},`,
    `  "steps": ${JSON.stringify(steps, (key, value: unknown) => (key === "side" ? undefined : value))}`,
    "}",
  ].join("\n");
}

/** 図の種類の組の絵にする見本 */
const GROUP_FACES: Record<KindGroup, ExampleKey> = {
  build: "shop",
  order: "login-all-paths",
  link: "library-loan",
  number: "sales-column",
  compare: "ship-table",
  part: "fee-nest",
};

/** 特長の線の絵 (`home/icons/<名前>.svg`)。並びは `TEXT` の特長と同じ */
const FEATURE_ICONS = ["write", "press", "share"] as const;

/** 名札 `id` を書いた行の番号 (0 から) */
const linesOf = (lines: readonly string[], id: string | undefined): ReadonlySet<number> =>
  new Set(
    id === undefined
      ? []
      : lines.flatMap((line, i) => (i > 0 && line.split(/[\s:,[\]]+/u).includes(id) ? [i] : [])),
  );

/** 概要の見本に使う言葉と明暗 */
interface Look {
  lang: Lang;
  theme: Theme;
}

function Demo({ lang, theme, onReady }: Look & { onReady: () => void }): ReactElement {
  const t = TEXT[lang];
  const { pick, hint } = t.site.home.demo;
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string>();
  const compact = useCompact();
  const demo = DEMOS[at] ?? DEMOS[0];
  const text = (compact ? MOBILE_DEMOS[demo.name](demo.text[lang]) : demo.text[lang]).trimEnd();
  const lines = useMemo(() => text.split("\n"), [text]);
  const painted = useMemo(() => paintNotation(text, NOTATION_WORDS), [text]);
  const current = useMemo(() => linesOf(lines, picked), [lines, picked]);
  return (
    <section className="home-demo" data-home="demo">
      <div className="home-canvas">
        <div className="home-canvas-bar">
          <div className="home-tabs" role="tablist" aria-label={pick}>
            {DEMOS.map(({ name, kind }, i) => (
              <button
                key={name}
                type="button"
                role="tab"
                className="home-tab"
                data-home={`demo-tab-${name}`}
                aria-selected={i === at}
                onClick={() => {
                  setAt(i);
                  setPicked(undefined);
                }}
              >
                {t.shelf.kinds[kind]}
              </button>
            ))}
          </div>
          <span className="home-hint">{hint}</span>
        </div>
        <div className="home-canvas-body">
          <div className="home-code" data-home="demo-code">
            {painted.map((spans, i) => (
              // 行は番号で並びが決まり、入れ替わらない
              <div
                key={i}
                className="home-code-line"
                data-line={i + 1}
                data-current={current.has(i)}
              >
                <span className="home-ln" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="home-code-text" data-home="code-text">
                  <Painted lines={[spans]} />
                </span>
              </div>
            ))}
          </div>
          <DeferredFigure
            key={demo.name}
            className="home-canvas-stage"
            notation={text}
            compact={compact}
            lang={lang}
            theme={theme}
            palette={SITE_PALETTE}
            onPick={setPicked}
            onReady={onReady}
            still
          />
        </div>
      </div>
    </section>
  );
}

function Kinds({ lang, theme, ready }: Look & { ready: boolean }): ReactElement {
  const t = TEXT[lang];
  const home = t.site.home.kinds;
  // 組の絵は後から読む見本なので、届いてから記法を引く
  useLaterWhen(ready, EXAMPLE_TEXTS);
  const count = GROUP_NAMES.reduce((sum, group) => sum + KIND_GROUPS[group].length, 0);
  return (
    <section className="home-kinds" data-home="kinds">
      <div className="home-head">
        <span className="home-head-eyebrow">{home.eyebrow}</span>
        <h2>{home.title}</h2>
        <p>{home.lead(count)}</p>
      </div>
      <div className="home-group-grid">
        {GROUP_NAMES.map((group) => (
          <article key={group} className="home-group" data-home="group">
            <FigureFace
              text={exampleText(GROUP_FACES[group], lang)}
              lang={lang}
              theme={theme}
              palette={SITE_PALETTE}
            />
            <div className="home-group-body">
              <h3>{t.kindGroups[group].name}</h3>
              <p>{t.kindGroups[group].about}</p>
              <ul className="home-group-kinds">
                {KIND_GROUPS[group].map((kind) => (
                  <li key={kind}>
                    <a href={`${PATHS.catalog}/${kind}`} onClick={(e) => follow(e)}>
                      {t.shelf.kinds[kind]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
      <a
        className="home-link"
        href={PATHS.catalog}
        data-home="kinds-more"
        onClick={(e) => follow(e)}
      >
        {home.more}
      </a>
    </section>
  );
}

function Llm({ lang, theme, ready }: Look & { ready: boolean }): ReactElement {
  const home = TEXT[lang].site.home.llm;
  const compact = useCompact();
  const text = compact ? mobileAsked(ASKED[lang]) : ASKED[lang];
  return (
    <section className="home-llm" data-home="llm">
      <div className="home-head">
        <span className="home-head-eyebrow">{home.eyebrow}</span>
        <h2>{home.title}</h2>
        <p>{home.lead}</p>
      </div>
      <div className="home-llm-ask">
        <h3>{home.ask}</h3>
        <p className="home-request">{home.request}</p>
      </div>
      <div className="home-llm-pair">
        <div className="home-llm-answer">
          <h3>{home.answer}</h3>
          <CodeBlock lang={lang} language="json" text={text} lines={paintJson(text)} pre={{ "data-home": "llm-json" }} />
        </div>
        <div className="home-llm-figure">
          <h3>{home.figure}</h3>
          {ready ? (
            <DeferredFigure
              className="home-llm-stage"
              notation={text}
              compact
              lang={lang}
              theme={theme}
              palette={SITE_PALETTE}
              json
              still
            />
          ) : (
            <div className="home-llm-stage" />
          )}
        </div>
      </div>
      <div className="home-llm-tune">
        <h3>{home.tune}</h3>
        <dl className="home-words">
          {home.words.map(([word, text]) => (
            <div key={word} data-home="word">
              <dt>
                <code>{word}</code>
              </dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Home({ lang, theme, onReady }: Look & { onReady?: () => void }): ReactElement {
  const t = TEXT[lang].site;
  const home = t.home;
  const [before, em, after] = home.title;
  const look = { lang, theme };
  const [ready, setReady] = useState(false);
  return (
    <div className="home">
      <section className="home-hero" data-home="hero">
        <div className="home-eyebrow">
          <span className="home-chip" data-home="version">
            {VERSION}
          </span>
          <span className="home-chip">{home.chip(Object.values(KIND_GROUPS).flat().length)}</span>
        </div>
        <h1>
          {before}
          <em>{em}</em>
          {after}
        </h1>
        <p className="home-lead">{home.lead}</p>
        <div className="home-cta">
          <a className="home-btn-primary" href={PATHS.editor} onClick={(e) => follow(e)}>
            {t.openEditor}
          </a>
          <a className="home-btn-secondary" href={PATHS.docs} onClick={(e) => follow(e)}>
            {home.readDocs}
          </a>
        </div>
      </section>

      <Demo
        {...look}
        onReady={() => {
          setReady(true);
          onReady?.();
        }}
      />
      <Kinds {...look} ready={ready} />
      <Llm {...look} ready={ready} />

      <section className="home-features" data-home="features">
        <div className="home-head">
          <span className="home-head-eyebrow">{home.features.eyebrow}</span>
          <h2>{home.features.title}</h2>
        </div>
        <div className="home-grid">
          {home.features.items.map((item, i) => (
            <div key={item.title} className="home-feature" data-home="feature">
              <span className="home-feature-icon" data-home="feature-icon" data-icon={FEATURE_ICONS[i]} aria-hidden="true" />
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="home-steps" data-home="steps">
        <div className="home-head">
          <span className="home-head-eyebrow">{home.steps.eyebrow}</span>
          <h2>{home.steps.title}</h2>
        </div>
        <div className="home-grid">
          {home.steps.items.map((item, i) => (
            <div key={item.title} className="home-step" data-home="step">
              <div className="home-step-no" data-home="step-no">
                {i + 1}
              </div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              {i === 1 && (
                <CodeBlock
                  lang={lang}
                  language="notation"
                  text={TEMPLATE[lang]}
                  lines={paintNotation(TEMPLATE[lang], NOTATION_WORDS)}
                  className="home-step-code"
                  pre={{ "data-home": "step-code" }}
                />
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="home-closing" data-home="closing">
        <h2>{home.closing.title}</h2>
        <p>{home.closing.lead}</p>
        <div className="home-cta">
          <a className="home-btn-primary" href={PATHS.editor} onClick={(e) => follow(e)}>
            {t.openEditor}
          </a>
          <a className="home-btn-secondary" href={REPO} target="_blank" rel="noopener noreferrer">
            GitHub ↗
          </a>
        </div>
      </section>
    </div>
  );
}
