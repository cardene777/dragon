/**
 * 頁で選べる見本と、新規作成の雛形。記法の file を字のまま読み込む (#2995、#3031、#3032)。
 *
 * 見本の正は `packages/dragon/examples` の file で、英語版は同じ名前に `.en` を付けた file。
 * 時系列図の見本は、入門と OAuth の間に、よく描く形 (往復、やり直し、支払い、署名) を易しい順に並べる (#3167)。
 * 従来の22種類は見本を4枚以上持つ。増えた種類は、合格した種類ごとの枚数を保つ。
 *
 * 編集画面の最初の見本 (`FIRST_SCREEN_EXAMPLES`) の日本語の記法だけを最初に読み、待たずに出す。
 * 英語の記法は英語の画面の字と同じ英語の塊 (`english.ts`) に入れ、頁は英語の塊が届いてから英語で描く (#3646)。
 * ほかの見本は `examples-later.ts` の 1 つの塊にし、最初の画面を描いた後に記法だけを裏で読む (#3246)。見本が使う読み方は、見本を並べる所が待つ時に読む (#3505)。
 * 届く前の見本の記法は `undefined` で、届いたかは `LATER_EXAMPLES` の状態で分かる。
 */
import paymentJa from "../../../packages/dragon/examples/payment.dragon?raw";

import { laterChunk, whenReady } from "./site/later";
import { LATER_ENGLISH, type Lang } from "./text";

export const EXAMPLE_KEYS = [
  "purchase-shoes",
  "purchase-standard",
  "purchase-quantity",
  "purchase-retry",
  "login-all-paths",
  "shop",
  "sales-column",
  "sales-bar",
  "member-line",
  "device-donut",
  "buy-funnel",
  "profit-waterfall",
  "pay-dots",
  "return-sankey",
  "page-layers",
  "net-layers",
  "ask-match",
  "drink-match",
  "fee-nest",
  "secret-nest",
  "buy-net",
  "return-steps",
  "coffee-steps",
  "cart-compare",
  "rent-compare",
  "ship-table",
  "token-table",
  "launch-plan",
  "chain-plan",
  "price-sum",
  "bill-sum",
  "stock-scale",
  "sleep-scale",
  "busy-heat",
  "month-stat",
  "site-stat",
  "code-parts",
  "ip-parts",
  "payment",
  "intro",
  "api",
  "retry",
  "wallet",
  "oauth",
  "ccip",
  "bridge",
  "video",
  "order",
  "tx-status",
  "subscription",
  "support-ticket",
  "rebase",
  "merge",
  "hotfix",
  "squash",
  "finality",
  "withdraw",
  "release-plan",
  "shop-opening",
  "merkle",
  "tournament",
  "sitemap",
  "org-chart",
  "hd-wallet",
  "auction",
  "clinic",
  "kanban",
  "release-flow",
  "contract-audit",
  "rollup-batch",
  "l2-finality",
  "web-request",
  "video-publish",
  "tx-block",
  "canton-network",
  "canton-checks",
  "checkout-lanes",
  "stock-reserve",
  "multisig",
  "reply-ways",
  "swap",
  "swap-revert",
  "swap-two-hops",
  "swap-retry",
  "vault-proxy",
  "aggregator",
  "os-share",
  "tickets",
  "gas-fee",
  "staking-rewards",
  "shop-funnel",
  "wallet-onboarding",
  "bakery-sales",
  "login-check",
  "approve-deposit",
  "return-check",
  "eth-slot",
  "sprint",
  "pdca",
  "restake",
  "focus-clock",
  "farm-year",
  "budget-app",
  "trip-plan",
  "dao-proposal",
  "wallet-ux",
  "order-total",
  "library-loan",
  "nft-sale",
  "token-transfer",
  "task-priority",
  "risk-matrix",
  "feature-scores",
  "token-listing",
  "chain-choice",
  "wallet-usage",
  "l2-chains",
  "hobbies",
  "skills",
  "token-allocation",
  "fee-split",
  "salary",
  "revenue",
  "day-hours",
  "phone-storage",
  "device-dots",
  "wallet-dots",
  "photo-delivery",
  "transfer-check",
  "signup-check",
  "refund-check",
  "airdrop-check",
  "note-transfer",
  "book-club",
  "cafe-points",
  "nft-escrow",
  "utxo-set",
  "warehouse-lots",
  "daml-acs",
  "coupon-double",
  "utxo-chain",
  "utxo-daml",
  "sql-nosql",
  "rest-graphql",
  "git-svn",
] as const;
export type ExampleKey = (typeof EXAMPLE_KEYS)[number];

/** 最初に読む見本。編集画面が最初に開く */
export const FIRST_SCREEN_EXAMPLES = ["payment"] as const;
export type FirstScreenKey = (typeof FIRST_SCREEN_EXAMPLES)[number];
/** 後から読む見本 */
export type LaterExampleKey = Exclude<ExampleKey, FirstScreenKey>;

/** 頁を開いた時に出す見本 */
export const FIRST_EXAMPLE: FirstScreenKey = "payment";

/** 最初に読む見本の日本語の記法。英語の記法は英語の塊が持つ */
const FIRST_JA: Record<FirstScreenKey, string> = { payment: paymentJa };

/**
 * 後から読む見本の塊。見本の題と種類を引く所 (見本帳、棚、部品の頁) は届いた見本の記法を待たずに読むので、
 * 見本が使うブロックの読み方を読んでから届いたことにする (#3349)。描く部品は読まず、図を描く所が種類の塊を待つ。
 * 絵柄集 Tabler の絵柄を書く見本 (橋の見本) は、題と種類を読むにも表の塊 (gzip で約 225KB) が要るので、この塊を待つ所が表も読む (#3505)
 */
export const LATER_EXAMPLES = laterChunk(async () => {
  const [{ withReadings }, { loadReadings }] = await Promise.all([
    import("./examples-later"),
    import("@cardenelabs/dragon/light"),
    whenReady(EXAMPLE_TEXTS),
  ]);
  return withReadings(loadReadings);
});

/** 図を読む部品を待たずに、一覧に要る見本の字を読む。 */
export const EXAMPLE_TEXTS = laterChunk(
  async () => (await import("./examples-later")).LATER_EXAMPLES,
);

const isFirstScreen = (key: ExampleKey): key is FirstScreenKey =>
  (FIRST_SCREEN_EXAMPLES as readonly ExampleKey[]).includes(key);

/** 最初の画面の見本の英語の記法。英語の塊がまだ届いていないか読めなかった時は `undefined` */
function firstScreenEnglish(key: FirstScreenKey): string | undefined {
  const english = LATER_ENGLISH.state();
  return english.status === "ready" ? english.value.examples[key].trimEnd() : undefined;
}

/**
 * 最初の画面の見本の記法。英語は英語の塊が届いてから読め、届く前に読むと断る。
 * 頁は英語の塊が届いてから英語で描くので、英語の頁で呼ぶ時は届いている
 */
export function firstScreenText(key: FirstScreenKey, lang: Lang): string {
  if (lang === "ja") return FIRST_JA[key].trimEnd();
  const english = firstScreenEnglish(key);
  if (english === undefined)
    throw new Error("英語の見本がまだ届いていない。英語で描く前に whenText を待つ");
  return english;
}

/** 見本の記法。後から読む見本と最初の画面の見本の英語の記法がまだ届いていないか読めなかった時は `undefined` */
export function exampleText(key: ExampleKey, lang: Lang): string | undefined {
  if (isFirstScreen(key))
    return lang === "ja" ? firstScreenText(key, lang) : firstScreenEnglish(key);
  const later = EXAMPLE_TEXTS.state();
  return later.status === "ready" ? later.value[key][lang].trimEnd() : undefined;
}

/** 新規作成で書く欄に入れる雛形。箱 2 つと段 1 つの、そのまま描ける図 (#3031) */
export const TEMPLATE: Record<Lang, string> = {
  ja: [
    "sequence 新しい図",
    "",
    "box 画面",
    "box サーバー",
    "",
    "step 最初のステップ",
    "say このステップで起きることを書く。",
    "画面 -> サーバー: 呼び出す",
  ].join("\n"),
  en: [
    "sequence New diagram",
    "",
    "box a as A",
    "box b as B",
    "",
    "step First step",
    "  say Write what happens in this step.",
    "  a -> b: call",
  ].join("\n"),
};

/**
 * 新規作成で付ける書類名。見本でない図を開いた時と、名前を空にして書き出した時も使う。
 * 指で触るタブレットの英語の書類名の欄は 5 字までなので、untitled ではなく収まる new にする (#3089)
 */
export const NEW_FILE_NAME = "new.dragon";

/** 書く欄の中身がどれかの見本そのままなら、その見本と言葉。まだ届いていない見本とは比べない */
export function whichExample(text: string): { key: ExampleKey; lang: Lang } | undefined {
  for (const key of EXAMPLE_KEYS) {
    for (const lang of ["ja", "en"] as const) {
      if (exampleText(key, lang) === text.trimEnd()) return { key, lang };
    }
  }
  return undefined;
}
