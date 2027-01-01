/** 使い方の頁の「段」の節の、段の区切りと本文と命令と見せ方の段落 (#3345) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "steps",
  ja: [
    "ステップは`step <タイトル>`で始まり、図は1ステップずつ進みます。ステップの中の行は字下げして書きます。そのステップで起きることは、`say`の行に必ず書きます。2行以上に分ける時は、`say`だけの行の下に、さらに深く字下げして続けます。",
    "`code pay(1200)`のように`code`の行を書くと、そのステップで実行するコマンドを表示します。1つのステップに1行まで書けます。",
    "図の見せ方は、最初の行の`[view: fixed]`か`[view: follow]`で選びます。`fixed`は図の全体を表示し、`follow`は動いている所を拡大して追います。省くと、全体を収めた時の文字の大きさで自動的に決まります。",
  ],
  en: [
    "Steps are separated by `step <heading>` lines, and the diagram moves on one step at a time. Indent the lines inside a step, and every step needs a `say` line that tells what happens in it. To split the body over two or more lines, write `say` alone and continue on lines indented further below it.",
    "A `code` line, like the `code pay(1200)` line in the example, is the command for that step. A step can have at most one.",
    "Choose the view by adding `[view: fixed]` or `[view: follow]` at the end of the first line. `fixed` keeps the whole diagram still and moves only what is inside, and `follow` moves to where things are happening. Without it, the view is chosen by the text size when the whole diagram fits the frame.",
  ],
};
