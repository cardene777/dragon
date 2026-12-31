export const HAN = /[\p{Script=Han}々〆]/u;
const KATAKANA = /[\p{Script=Katakana}ー]/u;
const HIRAGANA = /\p{Script=Hiragana}/u;
const ALPHANUMERIC = /[A-Za-z0-9Ａ-Ｚａ-ｚ０-９]/u;
const CLOSING = /[、。，．）」』！？!?,.)]/u;
const OPENING = /[（「『(]/u;
const STOP = /[。、，．！？・]/u;

/** The handwritten layout uses the same word boundaries on all hosts. */
export function wordBoundary(left: string, right: string): boolean {
  if (CLOSING.test(right) || OPENING.test(left)) return false;
  return (
    /\s/u.test(left) ||
    STOP.test(left) ||
    (HIRAGANA.test(left) &&
      (HAN.test(right) || KATAKANA.test(right) || ALPHANUMERIC.test(right))) ||
    (HAN.test(left) && KATAKANA.test(right)) ||
    (KATAKANA.test(left) && HAN.test(right))
  );
}
