/** 見本帳の部品の頁で、時間軸の部品の語を使う見本を探す関数 (#3536)。鍵は記法の語で、部品の頁はこの順に語を並べる */
import type { BlockUses } from "../../gallery";

export const uses = {
  "head:tick": (v) => v.tryParts("tick").length > 0,
  /** count と from と gain と no と into は tick の行に必ず書く */
  "attr:tick.count": (v) => v.tryParts("tick").length > 0,
  "attr:tick.unit": (v) => v.tryParts("tick").some((p) => p.type === "tick" && p.unit !== undefined),
  "attr:tick.from": (v) => v.tryParts("tick").length > 0,
  "attr:tick.gain": (v) => v.tryParts("tick").length > 0,
  "attr:tick.most": (v) => v.tryParts("tick").some((p) => p.type === "tick" && p.most !== undefined),
  "attr:tick.no": (v) => v.tryParts("tick").length > 0,
  "attr:tick.into": (v) => v.tryParts("tick").length > 0,
  /** 釦の `add` (#3536) は時間軸の量へ足す釦だけが書けるので、時間軸の部品が受け持つ */
  "attr:press.add": (v) => v.tryParts("press").some((p) => p.type === "press" && p.add !== undefined),
} satisfies BlockUses;
