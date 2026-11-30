/** 見本帳の部品の頁の、状態の部品の説明 (#3536)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "試す図だけの部品。状態を box の行で、移れる道を最初の step より前の <状態> -> <状態>: <出来事> の線で書き、shift <名札> [from: <状態>, into: <記録の列>] と書く。入力の帯の into に名札を書くと、送ったチップの 2 つ目の欄の値と同じ名前の道で今の状態から移る。状態に置いた check に合わないチップはその状態で止まり、移る道が無いチップは into の記録の列に断った記録を足す。",
  en: "Try diagrams only. Write the states with box lines, the paths with <state> -> <state>: <event> lines before the first step, and shift <id> [from: <state>, into: <log>]. Name it in the input strip's into, and a sent chip moves the current state along the path named by its second field. A chip that fails a check on the current state stops there, and a chip with no path adds a refused record to the into log.",
};
