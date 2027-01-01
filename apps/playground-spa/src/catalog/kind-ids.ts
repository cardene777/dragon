import type { Diagram } from "@cardenelabs/dragon/light";

import { TEXT } from "../text";

export type Kind = Diagram["kind"];
export const KINDS = Object.keys(TEXT.ja.shelf.kinds) as Kind[];

/** 経路の分類の名前が、カタログの分類か */
export const isKind = (name: string | undefined): name is Kind =>
  KINDS.some((kind) => kind === name);
