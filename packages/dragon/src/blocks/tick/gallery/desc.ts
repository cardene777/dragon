/** 見本帳の部品の頁の、時間軸の部品の説明 (#3536)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "試す図だけの部品。tick <名札> [count: <目盛りの数>, from: <最初の量>, gain: <1 目盛りで溜まる量>, no: <エラーの名前>, into: <記録の列>] と書く。from を書かない釦の into に名札を書くと、押すたびに take 目盛りだけ時刻が進み、量が溜まる。入力の帯の into に名札を書くと、送ったチップの 2 つ目の欄の値を費用として量から引き、量が足りないチップは into の記録の列に断った記録を足す。",
  en: "Try diagrams only. Write tick <id> [count: <ticks>, from: <first amount>, gain: <amount per tick>, no: <error name>, into: <log>]. Name it in the into of a button without from, and each press moves time forward by take ticks and adds to the amount. Name it in the input strip's into, and the second field of a sent chip is taken from the amount as its cost; a chip that costs more than the amount adds a refused record to the into log.",
};
