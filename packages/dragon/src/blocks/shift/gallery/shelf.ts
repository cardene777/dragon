/**
 * 編集画面の棚の、状態の部品 (#3536)。
 * 棚の部品の一覧 (`apps/playground-spa/src/editor/shelf-items.ts` の `PART_IDS`) に状態の部品は無い
 */
import type { BlockShelf } from "../../gallery";

export const shelf = { none: "棚の部品の一覧に状態の部品は無く、試す図の状態の部品は shift の行で書く" } satisfies BlockShelf;
