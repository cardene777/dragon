/**
 * 生存線の描き方 (#3345)。
 *
 * 時系列図の箱の下から、点線の縦の線を最後の段の下まで伸ばす。置き場所は時系列図の並べ方 (`kinds/sequence/layout.ts`) が決める。
 */
import { r1 } from "../../render/parts";
import type { SceneLifeline } from "../../layout/scene";

export function lifeline(
  x: number,
  y1: number,
  y2: number,
  pen?: SceneLifeline["pen"],
  gaps: readonly [number, number][] = [],
): string {
  const style = pen
    ? ` style="stroke:${pen.ink};stroke-width:${pen.width};stroke-dasharray:none"`
    : "";
  let from = y1;
  const parts: [number, number][] = [];
  for (const [top, foot] of [...gaps].sort((a, b) => a[0] - b[0])) {
    if (top > from) parts.push([from, top]);
    from = Math.max(from, foot);
  }
  if (y2 > from) parts.push([from, y2]);
  return parts
    .map(
      ([a, b]) =>
        `<line class="dg-ll" x1="${r1(x)}" y1="${r1(a)}" x2="${r1(x)}" y2="${r1(b)}"${style}/>`,
    )
    .join("");
}
