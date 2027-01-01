/**
 * 編集画面の左の棚 (#3031)。前の編集画面の脇の一覧の配置を、今の記法で戻す。
 *
 * 新規作成の釦、見本と部品と記法の 3 つの見出し、絞り込みの入力欄、一覧を持つ。
 * 見本は図の種類ごとに束ね、部品は押すと書く欄に行を足し、記法はいま開いている図の書き方を先に出す。
 * 部品の行は dragon記法で出し、部品が足す名前は頁の言葉で書く (`shelf-items.ts`)。
 * 幅が狭い時は引き出しに畳み、書く欄の上の釦で開く。
 * 部品の行は全ての種類の図を書き戻して作るので、全ての種類の塊が届いてから並べる (#3349)。届くまでは読み込み中を出す。
 * 部品の行の雛形 (`shelf-items.ts`) は最初に読む script に入れず (#3646)、雛形の塊も届いてから並べる。
 * 記法の行は使い方の頁の早見と同じ表 (`docs/guide-rows.ts`) から出し、最初に読む script に入れない (#3565)。
 */
import { type Diagram, NOTATION_WORDS } from "@cardenelabs/dragon/light";
import { type ReactElement, useMemo, useState } from "react";

import { LaterFailed } from "../catalog/LaterFailed";
import { EXAMPLE_TEXTS, type ExampleKey } from "../examples";
import { Painted } from "../site/Painted";
import { useAllKinds } from "../site/kinds";
import { type Later, laterChunk, useLater, useLaterWhen } from "../site/later";
import { type Lang, TEXT } from "../text";
import { paintNotation } from "./highlight";
import { KIND_ALIASES } from "./kind-aliases";
import { LATER_SHELF, sampleGroups } from "./shelf-first";
import type { PartId } from "./shelf-items";

type Tab = "samples" | "parts" | "notation";
const TABS: readonly Tab[] = ["samples", "parts", "notation"];

/** 記法の早見の塊 */
const LATER_GUIDE = laterChunk(() => import("../docs/guide-rows"));

type Status = Later<unknown>["status"];
/** 2 つの塊を待つ状態。どちらかが読めなければ失敗、両方が届けば届いた、ほかは読み込み中 */
const both = (a: Status, b: Status): Status =>
  a === "failed" || b === "failed"
    ? "failed"
    : a === "ready" && b === "ready"
      ? "ready"
      : "loading";

interface Props {
  /** 頁の言葉。見出しと説明と見本と、部品が足す名前と早見の穴はこの言葉で出す */
  lang: Lang;
  /** 部品を足す先の図 */
  base: Diagram | null;
  /** 開いている見本 */
  active: ExampleKey | null;
  /** 幅が狭い時に引き出しを開いているか */
  open: boolean;
  onClose: () => void;
  onNew: () => void;
  onSample: (key: ExampleKey) => void;
  onPart: (id: PartId) => void;
}

export function Shelf({ lang, base, active, open, onClose, onNew, onSample, onPart }: Props): ReactElement {
  const t = TEXT[lang].shelf;
  const [tab, setTab] = useState<Tab>("samples");
  const [query, setQuery] = useState("");

  // 後から読む見本が届いたら束ね直す。届くまでは最初に読む見本だけを並べ、読めなかった時は読み直す釦を出す (#3246)
  const later = useLater(EXAMPLE_TEXTS);
  const arrived = later.status === "ready";
  const groups = useMemo(() => sampleGroups(lang, arrived), [lang, arrived]);
  // 部品と記法の行は、全ての種類の塊と雛形の塊の両方を待つ
  const kinds = useAllKinds(tab === "parts").status;
  const templates = useLaterWhen(tab === "parts", LATER_SHELF);
  const rows = both(kinds, templates.status);
  const parts = useMemo(
    () =>
      base && kinds === "ready" && templates.status === "ready"
        ? templates.value.partEntries(base, lang)
        : [],
    [base, lang, kinds, templates],
  );
  // 部品の名前は雛形の塊が持つ (#4162)。部品の行は雛形が届いてから並べるので、名前も同じ時に揃う
  const names = useMemo(
    () => (templates.status === "ready" ? templates.value.partNames(lang) : undefined),
    [lang, templates],
  );
  const guide = useLaterWhen(tab === "notation", LATER_GUIDE);
  // 早見の行はカタログの見本からも選ぶので、見本が届いてから並べる
  const written = both(guide.status, later.status);
  const sections = useMemo(
    () =>
      guide.status === "ready" && written === "ready"
        ? guide.value.shelfSections(base?.kind, lang)
        : [],
    [guide, written, base?.kind, lang],
  );

  const q = query.trim().toLowerCase();
  const matches = (...texts: string[]): boolean => q === "" || texts.some((text) => text.toLowerCase().includes(q));

  const shownGroups = groups
    .map((g) =>
      matches(g.kind, t.kinds[g.kind], ...(KIND_ALIASES[g.kind] ?? []))
        ? g
        : { ...g, samples: g.samples.filter((s) => matches(s.title, s.key)) },
    )
    .filter((g) => g.samples.length > 0);
  const shownParts = parts.filter((p) => matches(names?.[p.id] ?? "", ...p.lines));
  const shownSections = sections
    .map((s) => ({ ...s, rows: s.rows.filter((r) => matches(r.code, r.text)) }))
    .filter((s) => s.rows.length > 0);
  // 待つ間と読めなかった時は、空の知らせの代わりに読み込み中か読み直す釦を出す
  const status = tab === "notation" ? written : rows;
  const waiting = tab !== "samples" && status !== "ready";
  const empty =
    !waiting &&
    { samples: shownGroups.length, parts: shownParts.length, notation: shownSections.length }[
      tab
    ] === 0;

  return (
    <aside
      className="pg-shelf"
      data-playground="shelf"
      data-open={open ? "on" : undefined}
      aria-label={t.label}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) onClose();
      }}
    >
      <button type="button" className="pg-new" data-playground="new-file" onClick={onNew}>
        <span className="pg-new-plus" aria-hidden="true">
          +
        </span>
        {t.newFile}
      </button>

      <div className="pg-shelf-tabs" role="tablist">
        {TABS.map((k) => (
          <button key={k} type="button" role="tab" data-playground={`shelf-tab-${k}`} aria-selected={tab === k} onClick={() => setTab(k)}>
            {t.tabs[k]}
          </button>
        ))}
      </div>

      <input
        className="pg-filter"
        data-playground="shelf-filter"
        type="search"
        placeholder={t.filter}
        aria-label={t.filterLabel}
        spellCheck={false}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="pg-shelf-list" role="tabpanel">
        {tab === "samples" && later.status === "failed" && <LaterFailed lang={lang} />}
        {tab === "samples" &&
          arrived &&
          shownGroups.map((g) => (
            <section key={g.kind} className="pg-group">
              <h3 className="pg-group-title">{t.kinds[g.kind]}</h3>
              {g.samples.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  className="pg-item"
                  data-playground={`sample-${s.key}`}
                  aria-current={active === s.key ? "true" : undefined}
                  title={s.title}
                  onClick={() => onSample(s.key)}
                >
                  {s.title}
                </button>
              ))}
            </section>
          ))}

        {tab === "parts" && (
          <>
            <p className="pg-shelf-hint">{t.partsHint}</p>
            {shownParts.map((p) => (
              <button key={p.id} type="button" className="pg-entry pg-entry-button" data-playground={`part-${p.id}`} onClick={() => onPart(p.id)}>
                <span className="pg-entry-name">{names?.[p.id]}</span>
                <code className="pg-entry-code"><Painted lines={paintNotation(p.lines.join("\n"), NOTATION_WORDS)} /></code>
              </button>
            ))}
          </>
        )}

        {tab === "notation" && (
          <>
            <p className="pg-shelf-hint">{t.notationHint}</p>
            {shownSections.map((s) => (
              <section key={s.id} className="pg-group" data-playground={`guide-${s.id}`}>
                <h3 className="pg-group-title">{s.title}</h3>
                {s.rows.map((r) => (
                  <div key={r.code} className="pg-entry" data-playground="guide-row">
                    <code className="pg-entry-code"><Painted lines={paintNotation(r.code, NOTATION_WORDS)} /></code>
                    <span className="pg-entry-note">{r.text.replaceAll("`", "")}</span>
                  </div>
                ))}
              </section>
            ))}
          </>
        )}

        {waiting &&
          (status === "failed" ? (
            <LaterFailed lang={lang} />
          ) : (
            <p className="pg-shelf-empty">{TEXT[lang].site.catalog.loading}</p>
          ))}
        {empty && <p className="pg-shelf-empty">{t.nothing}</p>}
      </div>
    </aside>
  );
}
