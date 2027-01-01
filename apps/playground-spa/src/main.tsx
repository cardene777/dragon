import type { Theme } from "@cardenelabs/dragon/light";
import {
  type ReactElement,
  StrictMode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createRoot } from "react-dom/client";

import { FONTS } from "@cardenelabs/dragon/site";
import { isKind } from "./catalog/kind-ids";
import { isPartId } from "./catalog/part-ids";
import { Home } from "./home/Home";
import { fontsSeen, loadFonts } from "./site/fonts";
import { laterChunk } from "./site/later";
import {
  LATER_CATALOG,
  LATER_DOCS,
  LATER_NOT_FOUND,
  LATER_RELEASE_NOTES,
  LaterPage,
} from "./site/pages";
import { redirectSharedLink, type Route, routeOf, usePath } from "./site/routes";
import { paintSite, storedPalette, storePalette } from "./site/site-colors";
import { SiteHeader } from "./site/SiteHeader";
import { deviceLang, type Lang, langChanger, openLang, TEXT } from "./text";
import "./site/site.css";
import "./playground.css";
import "./catalog/catalog.css";

/**
 * サイトの入口 (#3030)。
 *
 * 0.35.0 より前のサイトと同じ 7 画面を経路で出し分け、どの画面にも同じ上の帯を載せる。
 * 概要は `home/Home.tsx` (#3032)、カタログは `catalog/` (#3033)、使い方は `docs/Docs.tsx` (#3034)、
 * 更新履歴は `release-notes/ReleaseNotes.tsx`、見つからない頁は `not-found/NotFound.tsx` (#3035) が持つ。
 * 使い方とカタログと更新履歴と見つからない頁は、最初の表示に要らないので後から読む塊で描く (`site/pages.tsx`、#3280、#3832)。
 * カタログの部品の頁は `catalog/PartPage.tsx` (#3166) が持つ。知らない分類と部品の経路は見つからない頁にする。
 * 外の頁がiframeで開く埋め込みの頁 (`embed/embed-page.ts`、#3700) は、上の帯とサイトを描かずに図だけを置く。
 * 4つの置き方で同じ図を置いた組み込みの見本の頁 (`embed/EmbedSample.tsx`、#3701) は、使い方の頁と同じく後から読む塊で描く。
 * 言葉と明暗と色味はサイト全体で 1 つ持ち、帯の切替で替える。明暗は選ぶまで端末の設定に従う。
 * 英語の字は後から読む英語の塊が持つので、英語で開く頁は塊が届いてから描き、英語に替える時は塊が届くまで今の言葉で描く (#3646)。
 * 色味は選ぶまで紙と墨で、選んだ色味は次に開いた時にも残す (#3033)。
 * 頁の色は色味と明暗から `site/site-colors.ts` で引いて html に置き、図も同じ色味で描く。
 */
const DARK = "(prefers-color-scheme: dark)";

/** 組み込みの見本の頁。図を置くSDKの部品ごと後から読み、最初に読む script に入れない (#3701) */
const LATER_EMBEDDING = laterChunk(() => import("./embed/EmbedSample"));
const LATER_PLAYGROUND = laterChunk(async () => {
  const [editor] = await Promise.all([
    import("./Playground"),
    import("@cardenelabs/dragon/light").then(({ loadLine }) => loadLine("pen")),
  ]);
  return editor;
});

function subscribeDevice(listener: () => void): () => void {
  const media = matchMedia(DARK);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

const deviceTheme = (): Theme => (matchMedia(DARK).matches ? "dark" : "light");

/** 経路の画面。カタログに無い分類と部品は見つからない頁にする */
function screenRoute(path: string): Route {
  const route = routeOf(path);
  if (route.screen === "category" && !isKind(route.category)) return { screen: "not-found" };
  if (route.screen === "part" && !isPartId(route.part)) return { screen: "not-found" };
  return route;
}

/** 頁の題に出す画面の名前。概要は名前を付けず、分類の頁は図の種類の名前に、部品の頁は部品の名前にする */
function screenName(route: Route, lang: Lang): string | null {
  const t = TEXT[lang];
  // 埋め込みの頁はサイトを描かない (`openSite`) ので、題の名前も持たない
  if (route.screen === "home" || route.screen === "embed") return null;
  if (route.screen === "category") return isKind(route.category) ? t.shelf.kinds[route.category] : null;
  if (route.screen === "part") return isPartId(route.part) ? t.site.catalog.parts[route.part].name : null;
  return t.site.screens[route.screen].title;
}

function Site({ firstLang }: { firstLang: Lang }): ReactElement {
  const path = usePath();
  const route = screenRoute(path);
  // 部品の表は後から読むカタログの塊に在るので、最初の画面は名札だけを確かめ、部品は塊が届いてから引く (#3868)
  const partId = isPartId(route.part) ? route.part : undefined;
  const category = isKind(route.category) ? route.category : undefined;
  const [lang, setLang] = useState<Lang>(firstLang);
  const [choice, setChoice] = useState<Theme | null>(null);
  const [palette, setPalette] = useState(storedPalette);
  const device = useSyncExternalStore(subscribeDevice, deviceTheme);
  const theme = choice ?? device;
  /** 編集画面が言葉を替える前に済ませる処理 (見本を英語版に替えるなど)。編集画面が置く */
  const beforeLang = useRef<((next: Lang) => void) | null>(null);
  const onBeforeLang = useCallback((handler: ((next: Lang) => void) | null) => {
    beforeLang.current = handler;
  }, []);

  // 描く前に置き、最初の 1 回だけ違う色で描かれるのを避ける
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.style.setProperty("--sans", `"${FONTS.sans}"`);
    root.style.setProperty("--mono", `"${FONTS.mono}"`);
  }, [lang]);

  useLayoutEffect(() => {
    paintSite(palette, theme);
  }, [palette, theme]);

  // 初めて開く端末は最初の画面を描いた後に字の CSS を読む (#3292)
  useEffect(() => {
    if (route.screen !== "home") void loadFonts();
  }, [route.screen]);

  const name = screenName(route, lang);
  useLayoutEffect(() => {
    document.title = name === null ? TEXT[lang].title : `${name} — dragon`;
  }, [lang, name]);

  // 替える先の字が届いてから替える。届くまでに別の言葉を選んだら、遅れて届いた方では替えない。
  // 替える口は待っている頼みを覚えるので、最初に押した時に 1 つだけ作って使い続ける
  const shown = useRef(lang);
  useLayoutEffect(() => {
    shown.current = lang;
  }, [lang]);
  const changer = useRef<((next: Lang) => void) | null>(null);
  const changeLang = (next: Lang): void => {
    changer.current ??= langChanger((asked) => {
      if (asked === shown.current) return;
      beforeLang.current?.(asked);
      shown.current = asked;
      setLang(asked);
    });
    changer.current(next);
  };

  const changePalette = (next: string): void => {
    setPalette(next);
    storePalette(next);
  };

  return (
    <div className="site">
      <SiteHeader
        path={path}
        route={route}
        lang={lang}
        theme={theme}
        palette={palette}
        onLang={changeLang}
        onTheme={() => setChoice(theme === "dark" ? "light" : "dark")}
        onPalette={changePalette}
      />
      <main className="site-main" data-site-screen={route.screen}>
        {route.screen === "home" ? (
          <Home lang={lang} theme={theme} palette={palette} onReady={() => void loadFonts()} />
        ) : route.screen === "editor" ? (
          <LaterPage chunk={LATER_PLAYGROUND} lang={lang}>
            {({ Playground }) => (
              <Playground lang={lang} theme={theme} palette={palette} onBeforeLang={onBeforeLang} />
            )}
          </LaterPage>
        ) : route.screen === "catalog" ? (
          <LaterPage chunk={LATER_CATALOG} lang={lang}>
            {({ CatalogIndex }) => <CatalogIndex lang={lang} theme={theme} palette={palette} />}
          </LaterPage>
        ) : route.screen === "category" && category ? (
          <LaterPage chunk={LATER_CATALOG} lang={lang}>
            {/* 分類を移ると検索と選んだ見本を持ち越さないよう、分類ごとに置き直す */}
            {({ CategoryPage }) => (
              <CategoryPage
                key={category}
                kind={category}
                lang={lang}
                theme={theme}
                palette={palette}
              />
            )}
          </LaterPage>
        ) : route.screen === "part" && partId !== undefined ? (
          <LaterPage chunk={LATER_CATALOG} lang={lang}>
            {/* 部品を移ると段を持ち越さないよう、部品ごとに置き直す */}
            {({ PartPage, partOf }) => (
              <PartPage
                key={partId}
                part={partOf(partId)}
                lang={lang}
                theme={theme}
                palette={palette}
              />
            )}
          </LaterPage>
        ) : route.screen === "docs" ? (
          <LaterPage chunk={LATER_DOCS} lang={lang}>
            {({ Docs }) => <Docs lang={lang} theme={theme} palette={palette} />}
          </LaterPage>
        ) : route.screen === "embedding" ? (
          <LaterPage chunk={LATER_EMBEDDING} lang={lang}>
            {({ EmbedSample }) => <EmbedSample lang={lang} />}
          </LaterPage>
        ) : route.screen === "release-notes" ? (
          <LaterPage chunk={LATER_RELEASE_NOTES} lang={lang}>
            {({ ReleaseNotes }) => <ReleaseNotes lang={lang} />}
          </LaterPage>
        ) : (
          <LaterPage chunk={LATER_NOT_FOUND} lang={lang}>
            {({ NotFound }) => <NotFound lang={lang} path={path} />}
          </LaterPage>
        )}
      </main>
    </div>
  );
}

/**
 * 字と言葉の塊を待ってから頁を描く。
 * 後から読む塊 (英語の塊など) はこの script から部品を読み込むので、この script の評価が終わるまで動かない。
 * 最上位で待つとこの script の評価が終わらず、塊とこの script が互いを待って頁を描かないため、待つ処理は関数の中に置く
 */
async function openSite(): Promise<void> {
  // 外の頁がiframeで開く埋め込みの頁は、上の帯とサイトを描かずに図だけを置く。頁の処理は後から読む塊に置き、最初に読む script に入れない (#3700)
  if (routeOf(location.pathname).screen === "embed") {
    void loadFonts();
    const { openEmbed } = await import("./embed/embed-page");
    await openEmbed(document.getElementById("root")!);
    return;
  }
  // 2 度目からは字の CSS を読み終えてから描く。字の file が cache に在れば端末の字を挟まない (#3292)
  if (fontsSeen()) await loadFonts();
  // 英語で開く頁は英語の塊が届いてから描き、日本語の字を挟まない (#3646)
  const firstLang = await openLang(deviceLang(navigator.languages.length > 0 ? navigator.languages : [navigator.language]));

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Site firstLang={firstLang} />
    </StrictMode>,
  );
}

redirectSharedLink();
// React が最初に描く前に色を置き、最初の 1 回だけ色の無い地が出るのを避ける
paintSite(storedPalette(), deviceTheme());
void openSite();
