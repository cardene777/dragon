/**
 * サイトの経路 (#3030)。
 *
 * 0.35.0 より前のサイトと同じ経路の 7 画面に、カタログの部品の頁 (`/catalog/part/<部品>`、#3166) を足して出し分ける。
 * 外の頁がiframeで開く埋め込みの頁 (`/embed`、#3700) も同じ表で読む。埋め込みの頁は上の帯を持たず、帯の行き先にもならない。
 * 4つの置き方で同じ図を置いた組み込みの見本の頁 (`/embedding`、#3701) は上の帯を持ち、使い方の頁の組み込みの節から移る。
 * 帯の行き先は `history.pushState` で移り、頁を読み直さない。
 * build は画面の経路ごとの `.html` と `404.html` をこの頁の写しとして置く (`scripts/copy-404.mjs`)。
 * GitHub Pages は画面の経路にその `.html` を 200 で、表に無い path に `404.html` を 404 で返すので (#3157)、
 * どの経路で直に開いても同じ script が経路を読む。
 */
import { type MouseEvent, useSyncExternalStore } from "react";

import { editorHashKind } from "@cardenelabs/dragon/site";

export type Screen =
  | "home"
  | "catalog"
  | "category"
  | "part"
  | "editor"
  | "docs"
  | "release-notes"
  | "embed"
  | "embedding"
  | "not-found";

export interface Route {
  screen: Screen;
  /** カタログの分類の頁が出す分類の名前 */
  category?: string;
  /** カタログの部品の頁が出す部品の名札 */
  part?: string;
}

/** 頁の置き場。build では `/dragon/`、開発 server では `/` */
const BASE = import.meta.env.BASE_URL;

/** 帯の行き先になる画面と、その経路 */
export const PATHS = {
  home: BASE,
  catalog: `${BASE}catalog`,
  editor: `${BASE}editor`,
  docs: `${BASE}docs`,
  "release-notes": `${BASE}release-notes`,
} as const;

/** 外の頁がiframeで開く埋め込みの頁の経路。`#` の後ろに記法を詰めて開く (#3700) */
export const EMBED_PATH = `${BASE}embed`;

/** 4つの置き方で同じ図を置いた組み込みの見本の頁の経路 (#3701) */
export const EMBEDDING_PATH = `${BASE}embedding`;

/** 帯と概要の最後の呼びかけが外へ向ける行き先 */
export const REPO = "https://github.com/cardene777/dragon";

/** 1 段の経路で開く画面 */
const SINGLE: Readonly<Record<string, Screen>> = { catalog: "catalog", editor: "editor", docs: "docs", "release-notes": "release-notes", embed: "embed", embedding: "embedding" };

/** path を画面にする。末尾の `/` は読まず、表に無い path は見つからない頁にする */
export function routeOf(pathname: string): Route {
  if (`${pathname}/` === BASE) return { screen: "home" };
  if (!pathname.startsWith(BASE)) return { screen: "not-found" };
  const parts = pathname.slice(BASE.length).split("/").filter(Boolean);
  const [head, second, third] = parts;
  if (head === undefined) return { screen: "home" };
  if (head === "catalog" && second !== undefined && parts.length === 2) return { screen: "category", category: decodeURIComponent(second) };
  if (head === "catalog" && second === "part" && third !== undefined && parts.length === 3) return { screen: "part", part: decodeURIComponent(third) };
  const screen = SINGLE[head];
  return screen !== undefined && parts.length === 1 ? { screen } : { screen: "not-found" };
}

/**
 * 前に共有した URL (`/dragon/#n=...`) を編集画面へ寄せる。
 *
 * 0.35.1 までの見本帳は書く欄と図の 1 頁で、書いた記法を頁の置き場の `#` の後ろに入れて共有していた (#2995)。
 * 今は頁の置き場が概要なので、`#` の後ろに記法 (縮めた `#z=` も、#3697) がある時だけ編集画面の経路に書き換える。
 */
export function redirectSharedLink(): void {
  if (routeOf(location.pathname).screen === "home" && editorHashKind(location.hash) !== undefined) {
    history.replaceState(null, "", `${PATHS.editor}${location.search}${location.hash}`);
  }
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    removeEventListener("popstate", listener);
  };
}

/** 今の path。帯で移った時と、browser の戻る操作で替わる */
export function usePath(): string {
  return useSyncExternalStore(subscribe, () => location.pathname);
}

/**
 * 頁を読み直さずに `to` へ移り、頁の上へ戻す。
 *
 * `#` の後ろも運ぶ (#3033)。カタログの「編集画面で開く」は記法を `#` の後ろに載せ、編集画面は開いた時にそれを読む。
 * 今の画面と同じ path で `#` の後ろを持たない行き先は移らない。編集画面で帯の編集画面を押しても、書いた記法の共有の URL を消さない。
 */
export function navigate(to: string): void {
  const url = new URL(to, location.href);
  if (url.pathname !== location.pathname || (url.hash !== "" && url.hash !== location.hash)) {
    history.pushState(null, "", `${url.pathname}${url.hash}`);
    for (const listener of listeners) listener();
  }
  scrollTo(0, 0);
}

/**
 * 頁の中の行き先へ移る link の押し方。
 *
 * 新しいタブで開く押し方 (修飾キーと中の釦) は browser に任せ、それ以外は頁を読み直さずに移る。
 */
export function follow(event: MouseEvent<HTMLAnchorElement>, then?: () => void): void {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(event.currentTarget.href);
  then?.();
}

/** 今の `#` の後ろ。使い方の頁が、開く節を選ぶ時に読む */
export function useHash(): string {
  return useSyncExternalStore(subscribe, () => location.hash);
}
