/** 見本帳の部品の頁の、釦の説明 (#3337、#3348、#3453、#3531、#4052)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "シミュレーション図のボタンです。押すと、待ち行列から決まった数のカードを取り出し、チェーンや記録へまとめます。複数の待ち行列から、それぞれ決めた数だけ取り出すこともできます。例えば、press 承認 [from: \"甲, 乙\", into: 記録, take: \"1, 2\"] は、甲から1枚、乙から2枚を取り出して1つの記録にまとめます。",
  en: "Try diagrams only. Write press <id> [from: <queue>, into: <chain>, take: <count>] before the first step and a button appears. Pressing it moves the top take chips of the queue into a new block of the chain. With from: \"<queue>, <queue>\" naming two or more queues, it gathers the top take chips of each, in the written order, into one, and cannot be pressed while any of them holds fewer than take. With take: \"<count>, <count>\" listing a count for each queue in the order of from, it takes that count from each. For example, press Approve [from: \"ViewA, ViewB\", into: Votes, take: \"1, 2\"] gathers the top item of ViewA and the top 2 items of ViewB into one record. With at it sits on that part, and without it in the input strip. press <id> in a step presses it as the author's example.",
};
