/**
 * 編集画面の棚の、量の目盛りの部品 (#3880)。
 * 目盛りは箱と段の値の 2 か所に書く宣言で、棚の部品の一覧 (`apps/playground-spa/src/editor/shelf-items.ts` の `PART_IDS`) に目盛りの部品は無い
 */
import type { BlockShelf } from "../../gallery";

export const shelf = { none: "目盛りは宣言の行と段の set の行の 2 か所に書き、棚の部品の一覧に目盛りの部品は無い" } satisfies BlockShelf;
