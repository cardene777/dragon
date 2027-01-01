/** 見本帳の部品の頁の、輪の説明 (#3623)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "繰り返す手順を、丸い輪や時計の形に並べます。最後の手順の次は、最初の手順に戻ります。",
  en: "Cycle diagrams only. The steps declared with box lines sit on a ring clockwise from the top in the order written, and neighbours are joined by arc arrows. A line in a step goes only to the next step on the ring, and its [tag: <text>] chip runs along that arc. A ring takes 2 to 8 steps. With [shape: clock] on the first line, the steps sit on a clock dial as arcs as long as their [time: <length>], and the chip rides the tip of the hand. [shape: clock, turn: left] turns the dial counterclockwise.",
};
