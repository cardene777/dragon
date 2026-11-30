/**
 * 編集画面の棚の、時間軸の部品 (#3536)。
 * 棚の部品の一覧 (`apps/playground-spa/src/editor/shelf-items.ts` の `PART_IDS`) に時間軸の部品は無い
 */
import type { BlockShelf } from "../../gallery";

export const shelf = { none: "棚の部品の一覧に時間軸の部品は無く、試す図の時間軸の部品は tick の行で書く" } satisfies BlockShelf;
