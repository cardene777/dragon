/**
 * 見せ方を字の大きさで選ぶ。
 *
 * 全体を枠の幅へ収めた時の図の中の一番小さい字が 10.5px 以上なら、全体を止めて中だけ動かす (`fixed`)。
 * 枠が元の幅より広くても図は元の幅で描くので、字の大きさは元の字の大きさを超えない (#3934)。
 * 下回るなら、動く所へ寄って追い、隅の全体図で今どこかを示す (`follow`)。
 * 枠の高さを渡すと、全体を枠の幅と高さの両方へ収めた時の字で選ぶ (#3047)。高さの決まった置き場で、縦に長い図を縮めすぎないため。
 * 書き手が原本の `view` で決めた時は、字の大きさに関わらずそれに従う。
 * 寄って追う形にしない種類 (`FIXED_KINDS`) の図は、書き手が寄ると決めても止める (#3852)。
 * 場面を持つ図も、場面ごとの図を枠ごと並べて見せるので止める (#4018)。
 * 手書き風は全体を収め、静止画と再生の倍率を揃える。
 * 場面を選ぶ見た目の選べる図 (`[shape: scenes]`、#3873) も、選んだ場面のやり取りだけを描いて寄って追わないので止める (#4083)。
 * 再生の部品と書き出しと全体図の検査は、どれもこの決まりを読む。
 */
import { READABLE_PX, SMALLEST_TEXT_SIZE, TYPE } from "./look/values";
import type { Rendered } from "./render/draw";
import type { ViewMode } from "./schema";

/**
 * 寄って追う形にしない図の種類。配管の図は図を縮めずに置き、枠より広い時は枠の中を横に送る (#3398)。
 * 寄って追うと窓の端で箱の名前と残高が切れ、全体図に描く部品も持たないので、書き出しも止めた形で書く (#3852)。
 * 判定の表 (#3879) は HTML の表を縮めずに置き、枠より広い時は表の枠の中を横に送るので、寄って追う窓を持たない
 */
const FIXED_KINDS: readonly string[] = ["pipe", "judge"];

/**
 * 場面を選ぶ見た目の選べる図 (`[shape: scenes]`、#3873) か。並べ方が場面の図 (`scenes`) を持つ。
 * 再生の部品は選んだ場面のやり取りだけを書いた順に描き、狭い幅は札を縦に積む形に替えるので、寄って追う窓も全体図の部品も持たない (#4083)
 */
const picksScenes = (layout: Rendered["layout"]): boolean => layout.kind === "try" && "scenes" in layout && layout.scenes !== undefined;

/**
 * 枠の幅に依らず全体を止めて見せる図か。書き手が原本で止めると決めた図と、寄って追う形にしない種類の図と、場面を持つ図と、場面を選ぶ見た目の選べる図。
 * 場面を持つ図は、再生の部品が場面ごとの図を枠ごと並べて寄って追わないので、書き出しも場面ごとの図を並べた止めた形で書く (#4018)
 */
export type ViewSource = Pick<Rendered, "layout" | "view" | "scenes" | "fitContents">;

export function staysFixed(rendered: ViewSource): boolean {
  return (
    rendered.fitContents === true ||
    rendered.view === "fixed" ||
    FIXED_KINDS.includes(rendered.layout.kind) ||
    (rendered.scenes?.length ?? 0) > 0 ||
    picksScenes(rendered.layout)
  );
}

export function chooseView(
  rendered: ViewSource,
  frameWidth: number,
  frameHeight?: number,
): { mode: ViewMode; textPx: number } {
  // 止めて見せる図は元の幅より大きく描かないので、倍率は 1 で止める (#3934)
  const byWidth = Math.min(1, Math.max(0, frameWidth) / rendered.layout.width);
  const scale = frameHeight === undefined ? byWidth : Math.min(byWidth, Math.max(0, frameHeight) / rendered.layout.height);
  const textPx = scale * TYPE.boxName.size;
  const leastTextPx = scale * SMALLEST_TEXT_SIZE;
  if (staysFixed(rendered)) return { mode: "fixed", textPx };
  if (rendered.view) return { mode: rendered.view, textPx };
  return { mode: leastTextPx >= READABLE_PX ? "fixed" : "follow", textPx };
}
