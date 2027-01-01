/** 使い方の頁の「配管の図」の節の、ETHの送金の段落 (#3389) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "pipe",
  ja: [
    "呼び出しの行に`[value: <量> ETH]`を付けると、ETHを一緒に送ります。呼び出した側の残高が減り、呼び出された側の残高が増えます。呼び出しが失敗すると、元に戻ります。",
  ],
  en: [
    "`[value: <amount> ETH]` sends ETH along with the call. It moves from the caller's ETH tank to the callee's ETH tank, and returns if the call is reverted.",
  ],
};
