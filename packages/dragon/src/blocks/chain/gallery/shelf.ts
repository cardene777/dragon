/**
 * 編集画面の棚の、チェーンの部品 (#3348)。
 * 棚の部品の一覧 (`apps/playground-spa/src/editor/shelf-items.ts` の `PART_IDS`) にチェーンの部品は無い
 */
import type { BlockShelf } from "../../gallery";

export const shelf = { none: "棚の部品の一覧にチェーンの部品は無く、試す図のチェーンは chain の行で書く" } satisfies BlockShelf;
