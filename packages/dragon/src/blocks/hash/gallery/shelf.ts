/**
 * 編集画面の棚の、木の部品 (#3536)。
 * 棚の部品の一覧 (`apps/playground-spa/src/editor/shelf-items.ts` の `PART_IDS`) に木の部品は無い
 */
import type { BlockShelf } from "../../gallery";

export const shelf = { none: "棚の部品の一覧に木の部品は無く、試す図の木の部品は hash の行で書く" } satisfies BlockShelf;
