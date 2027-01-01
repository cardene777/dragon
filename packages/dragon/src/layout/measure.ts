/**
 * 字の幅を、同梱した字の送り幅の表で測る。描かずに測るので、頁の無い所 (node) でも同じ値になる。
 */
import { advance, EM, type Family, HANDWRITTEN_ADVANCE, SANS_ADVANCE } from "../look/fonts";
import { CAPTION_CJK_ADVANCE } from "../look/caption-font";
import { currentDesign } from "../look/design";
import type { TextStyle } from "../look/values";
import type { Rect } from "./scene";

/** 和文 (CJK) の字を含むか。等幅の字は和文を持たないので、含む字は Noto Sans JP で描く。 */
export const hasWide = (text: string): boolean => [...text].some((ch) => (ch.codePointAt(0) ?? 0) >= 0x2e80);

/** 等幅を望む字でも、和文を含めば和文の字で描く。 */
export function familyFor(text: string, preferred: Family): Family {
  return preferred === "mono" && hasWide(text) ? "sans" : preferred;
}

/** 1 行の字の幅。 */
export function textWidth(text: string, style: TextStyle): number {
  const family = familyFor(text, style.family);
  const handwritten = currentDesign().fonts !== undefined;
  let sum = 0;
  // 等幅の字で描く … は、描いた後に点だけを普通の字の ... にする (monoDots) ので、普通の字の ... の幅で測る (Tracelyth #234, #236)
  for (const ch of text)
    sum +=
      style.family === "mono" && ch === "…"
        ? 3 * ((handwritten ? HANDWRITTEN_ADVANCE : SANS_ADVANCE)["."] as number)
        : handwritten
          ? (HANDWRITTEN_ADVANCE[ch] ?? advance(ch, "sans"))
          : advance(ch, family);
  return (sum * style.size) / EM;
}

/** 手書きの字の、仮名まで正確な幅。描く側は字詰め (`font-kerning`) を切る */
export function exactWidth(text: string, size: number): number {
  let sum = 0;
  for (const ch of text)
    sum += CAPTION_CJK_ADVANCE[ch] ?? HANDWRITTEN_ADVANCE[ch] ?? advance(ch, "sans");
  return (sum * size) / EM;
}

/**
 * 1 行の字が占める四角 (#3175)。`x` は `anchor` が `start` なら左端、`middle` なら真ん中で、`y` は基準線。
 * 高さは行の外枠ではなく字の形の高さ (基準線から上に字の大きさの 8 割、下に 2 割) を取る。上下に並べた 2 行 (箱の名前と下の字) を重なりに数えないため
 */
export function textBox(text: string, x: number, y: number, style: TextStyle, anchor: "start" | "middle" | "end" = "start"): Rect {
  const w = textWidth(text, style);
  return { x: anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x, y: y - style.size * 0.8, w, h: style.size };
}
