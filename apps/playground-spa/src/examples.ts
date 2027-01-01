import { type Diagram, notationHeading } from "@cardenelabs/dragon/light";

import { type ExampleKey, exampleText } from "./example-text";
import type { Lang } from "./text";

export * from "./example-text";

export interface ExampleInfo {
  title: string;
  kind: Diagram["kind"];
  /** 何を示す見本か。file の最初の注釈の行 */
  about: string;
}

/**
 * 見本の題と図の種類と説明 (#3032)。
 *
 * 題と種類は記法を読んで取り、説明は file の最初の注釈の行 (`// `) から取る。頁の側に写して持たない。
 * 読めない見本と、まだ届いていない見本は `undefined`。
 */
export function exampleInfo(key: ExampleKey, lang: Lang): ExampleInfo | undefined {
  const text = exampleText(key, lang);
  if (text === undefined) return undefined;
  const heading = notationHeading(text);
  if (!heading) return undefined;
  const first = text.split("\n")[0] ?? "";
  return { ...heading, about: first.startsWith("//") ? first.replace(/^\/\/\s*/u, "") : "" };
}
