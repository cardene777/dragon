import { designOf, withDesign } from "./look/design";
/**
 * 頁に図を置いて動かす。
 *
 * 動きを嫌う設定 (`prefers-reduced-motion: reduce`) は描く前に読み、その人には一瞬も自動再生せず、
 * 段ごとの止め絵を釦で送る。各段の題と本文と出典は、読み上げの道具が段の順に読める番号付きの一覧として置き、
 * 図そのものは読み上げから隠して同じ中身を 2 度読ませない。
 * 見せ方は枠の幅で選び (`view.ts`)、寄って追う時は窓と全体図で描き直す。
 * 釦と段の一覧の読み上げの名前と全体図の札は、渡した言葉 (`options.lang`、書かなければ英語) で出す (#3001)。
 * 色は `options.palette` の名前の色味に `options.colors` の色の値を重ね、図と全体図と釦と段の帯を同じ色で塗る (#3198)。
 * 段が替わるたびに `options.onStep` で今の段を知らせ、頁の側が段の札や進み具合を出せるようにする (#3031)。
 * 置いた時に流さず決めた段で止めて置く (`options.pausedAt`) ことと、1 度だけ流して最後の段で止める (`options.playOnce`) ことを選べる。
 * 流す速さは倍率で、置く時に `options.speed` で、置いた後に `setSpeed` で渡す。速さを変えても今の位置から続ける (#3568)。
 * 止め絵を選んだ図 (`options.still`) は、最後の段で止まった時に全ての段の線の名前を出す (#3200)。
 * 止め絵だけを選び、止める段も 1 度だけ流す設定も渡さない図は、流さずに最後の段で止めて置く (#3831)。
 * 頁は `goTo` で段へ移って止め、`mark` で図の上に点線の四角を描く。頁の側では SVG を組まないので、編集画面が字の重なりを囲む時もこれを呼ぶ (#3178)。
 * 段の本文の帯は本文の最も長い段の高さに保ち、段を送っても図の大きさと位置を変えない (#3049)。
 * 帯の中身の幅が `LOOK.player.narrow` より狭い時は、段を送る釦を指で押せる大きさにして段の番号と上の段に並べ、
 * 題と本文をその下の段の全幅に置く (#3057、#3069)。
 * 試す図 (`try`) は書き手の最初の段だけを持つ原本 (今の原本) で描き、流さずに最初の段の止め絵で置く。図の下に段の説明の帯を、その下に入力の帯を置き (#3437)、
 * 読み手が送るか釦を押すかチップを書き換えるたびに、その出来事の段を今の原本の最後に足して描き直し、足した段を 1 度だけ流す。
 * 動きを嫌う設定では流さずに足した段の止め絵で止める。今の原本は `player.diagram` で読め、置き直すと最初の段に戻る (#3337)。
 * 入力の帯などの操作は試す図の描く部品と同じ塊が持ち、試す図を描けた後に登録簿 (`kinds/registry.ts`) から引いて置く。
 * 配管の図 (`pipe`) は帯に段の番号と題を出して段の説明の文を出さず、図の下に段の動きの矢印と畳んだ呼び出しの結果を置く (#3450)。
 * 要点 (`gist`) を書いた段は、矢印の後ろに要点の札を置く (#3464)。
 * 矢印と記録は配管の図の描く部品と同じ塊が持ち、配管の図を描けた後に登録簿から引いて置く。
 * 配管の図の枠 (`[data-dragon="zoom-frame"]`、図が枠より広い間は `[data-dragon="pan"]`) は図を 100% から 400% まで拡大でき、
 * 釦、縦に回すホイール (Tracelyth #191)、ダブルクリックで拡大し、拡大した図を引いて枠の中を縦横に送る。
 * `options.canvas` を渡した 600px 以上の枠は、枠を送らず図を窓の中で動かすキャンバス式の窓にする (Tracelyth #197)。
 * 100% の図は、枠の幅が `ZOOM.fit` より狭い時は枠の幅に収め、広い時は縮めずに置く。配管の図は枠の幅を渡して描く。
 * ただし狭い枠に収めると一番小さい字が `PIPE_FIRST.narrowPx` に届かない図は、字が届く幅で置いて横に送る (#3450)。
 */
import { drawGist } from "./blocks/gist/draw";
import { fitAsyncWires } from "./blocks/edge/async-dash";
import { type NoteCards, withNoteCards } from "./blocks/pop/cards-store";
import { DEFAULT_DETAIL, detailStyle, type MenuPlace } from "./blocks/pop/block";
import type { mountDetail } from "./blocks/pop/detail-menu";
import { fitReadablePane, readableWidth } from "./blocks/pop/detail-scroll";
import { detailMenu, loadDetailMenu } from "./blocks/pop/detail-store";
import { requestInfoLogos } from "./blocks/pop/info-logos";
import { KIND_FOLDERS } from "./kinds/index";
import { drawSources } from "./blocks/source/draw";
import { drawRooms, drawStepItem } from "./blocks/step/draw";
import type { Styles } from "./adopt-css";
import { FIGURE_TEXT } from "./figure-text";
import { drawStills, whenPrinting } from "./print-stills";
import type { Rect } from "./layout/scene";
import type { PipeLayout } from "./kinds/pipe/layout";
import type { TryLayout } from "./kinds/try/layout";
import type {} from "./pipe-player";
import type {} from "./try-player";
import {
  DETAIL_SCROLL,
  FONT_VARS,
  LOOK,
  PLAIN_TEXT,
  paletteVars,
  type TextStyle,
  TYPE,
  ZOOM,
} from "./look/values";
import { partRadius } from "./render/corner";
import { lookOf } from "./render/look-store";
import { drawLines } from "./render/pen-store";
import { rewindAnimations } from "./render/seek";
import {
  drawOverview,
  drawReaderPlayback,
  drawSvg,
  paletteOf,
  type RenderOptions,
  type Rendered,
  renderDiagram,
} from "./render/draw";
import { kindParts } from "./kinds/registry";
import { isParsed, markParsed } from "./parsed";
import { readDiagram } from "./diagram-read";
import { partsOf } from "./kinds/registry";
import type { Diagram, Step, ViewMode } from "./schema";
import type { Span, Timeline } from "./timeline";
import { chooseView } from "./view";
import { DEFAULT_LANG } from "./words";

/**
 * 印刷の形で、段の止め絵の高さの上限を頁の高さの半分から引く分 (#3975)。2段の間の余白 (`P.gap * 2`) と、
 * 頁の頭に来る節の題と答えの1文と図の見出しの帯がおよそ占める高さの和で、題と帯の下でも2段が1頁に収まる
 */
const STILL_ROOM = 96;

export interface PlayerOptions extends RenderOptions {
  onResize?: (height: number) => void;
  /** 段が替わるたびに今の段 (0 から) を受け取る。置いた時にも最初の段で 1 度呼ぶ。頁の側で段の札や進み具合を出す時に使う (#3031) */
  onStep?: (step: number) => void;
  /** 既定は再生ボタンなし。"single" で 1 つ、"full" で 4 つ。 */
  controls?: HTMLElement | "none" | "one" | "single" | "full";
  menu?: MenuPlace;
  /** 図を包む帯の中に再生の釦を置く時の要素 */
  controlsHost?: HTMLElement;
  /**
   * 図を、図の枠の中で見える高さに収める (#3047)。高さに収めると字が読めない図は寄って追う図にし、寄って追う窓と全体図をその高さに収める。
   * 枠の高さが決まっている置き場 (カタログの拡大の重ね窓) で使う。枠の高さが図に合わせて伸びる置き場で使うと、描くたびに低くなる
   */
  fitHeight?: boolean;
  /**
   * 寄って追う図の窓の下の全体図を、図の枠の中で見える高さに収まるまで縮める (#3554)。窓の高さは枠の幅で決めたまま変えず、全体図の下の表は枠の中で送って見せる。
   * `fitHeight` と違い、見せ方の選び方は変えない。枠の高さが決まっていて図を枠の中で送る置き場 (編集画面) で使う。
   * 枠の高さが図に合わせて伸びる置き場で使うと、描くたびに全体図が小さくなる
   */
  fitOverview?: boolean;
  /** 置いた時に流さず、段 `pausedAt` (0 から) の止め絵で止めて置く。段の数を超えた時は最後の段で止める。書かなければ置いた時から流す (#3200) */
  pausedAt?: number;
  /** 置いた時に流さず、段 1 の始まり (図を描き終えた時刻) で止めて置く。止め絵と違い、段 1 で変わる前の値を見せる。`pausedAt` より先に効く (Tracelyth #131) */
  pausedAtStart?: boolean;
  /** 流した時に最後の段の止め絵で止め、繰り返さない。最後の段で止まった図を流すと、最初の段から流し直す (#3200) */
  playOnce?: boolean;
  /**
   * 流す速さの倍率 (#3568)。2 なら時刻の表の半分の秒で段が進み、図の動きも同じ倍率で進む。書かなければ 1。
   * 0 より大きい有限の数を受け、それ以外は `RangeError` を投げる
   */
  speed?: number;
  /**
   * 600px より狭い枠に置いた配管の図の、始めの拡大の度合い (#3483)。`"readable"` を渡すと、図の中の一番小さい字が画面で
   * 10.5px 以上に見える度合いから始め、枠を寄せた図の高さまで伸ばして横に送る。段を進めると今の段の関係者の所へ送る。
   * 書かなければ図の全体を枠の幅に収めて始める。600px 以上の枠と、配管の図でない図には効かない
   */
  zoom?: "readable";
  /**
   * 600px 以上の枠に置いた配管の図で、原寸の幅が枠より広い時に、図の全体を枠の幅に収めて始める (Tracelyth #177)。
   * 「+」で原寸より大きく寄せ、「−」で全体の大きさまで戻す。書かなければ原寸で始め、原寸より縮めない。
   * 原寸が枠に収まる図と、600px より狭い枠には効かない
   */
  fitWide?: boolean;
  /**
   * `fitWide` と一緒に渡すと、600px 以上の枠では原寸が枠より狭い図も枠の幅に広げて始める (Tracelyth #194)。
   * 広げるのは原寸までにし (Tracelyth #221)、枠の幅に収めると人の名前の字が `FILL_NAME_PX` より小さくなる図は、名前がその大きさになる幅で描く (Tracelyth #230)。
   * 広げた大きさを 100% と書き、「+」で寄せ、「−」で始めの大きさより小さくする。書かなければ狭い図は原寸で始める
   */
  fitNarrow?: boolean;
  /**
   * 600px 以上の枠では、配管の図をキャンバス式の窓に置く (Tracelyth #197)。枠は送らず、図を窓の中で上下左右どこへでも
   * 引いて動かし、ホイールで指した所を中心に拡大と縮小する。段を選ぶと今の段の寄る所が窓に入るよう図を動かす。
   * 枠の高さは置いた頁が決める。600px より狭い枠と書かない時は今までどおり枠を送る
   */
  canvas?: boolean;
  /**
   * 「−」で小さくできる下限を、始めの大きさに対する割合で渡す (Tracelyth #179)。0 より大きく 1 より小さい数だけを読み、
   * それ以外と書かない時は始めの大きさより小さくしない。拡大と縮小のボタンは始めの大きさをまたぐ時に始めの大きさで 1 度止まる
   */
  minZoom?: number;
  /**
   * 始めの拡大の度合いを、始めの大きさに対する割合で渡す (Tracelyth #181)。置き直す前の図で選んでいた度合いを渡し返すと、
   * 描き直した図も同じ度合いで始まる。`minZoom` と 4 の間に収め、枠の幅が変わっても戻さない。書かなければ今と同じ度合いで始める
   */
  startZoom?: number;
  /** 「+」「−」と回し方と2度押しで拡大の度合いが変わるたびに、新しい度合い (始めの大きさに対する割合) を受け取る (Tracelyth #181) */
  onZoom?: (zoom: number) => void;
  /**
   * 見た目を入れる口 (#3695)。帯つきの図 (`mountFramedDiagram`) は帯の内側の影の根へ`adoptedStyleSheets`で入れ、
   * 図の SVG の`<style>`に`nonce`を付ける口を渡す。書かない時は今までどおり文書の頭へstyle要素で入れる
   */
  styles?: Styles;
}

export interface Player {
  dispatch?(event: import("./checkout/types").CheckoutEvent): void;
  getState?(): import("./checkout/types").CheckoutState;

  /** 今の段 (0 から) */
  readonly step: number;
  /** 動いているか */
  readonly playing: boolean;
  /**
   * 見る人が図を送るか拡大と縮小をした後で、段が進んでも枠を今の段の関係者の所へ送らない間か (Tracelyth #183)。
   * 段を選ぶか、流し始めるか、最初へ戻すと偽に戻り、また関係者の所へ送る
   */
  readonly held: boolean;
  /** 図の外で見る人が送った時 (図を入れた枠を回して縦に送った時など) に呼び、段が進んでも枠を関係者の所へ送らない間にする (Tracelyth #183) */
  hold(): void;
  next(): void;
  prev(): void;
  play(): void;
  pause(): void;
  /** 段 `step` (0 から) へ移って止める。段の数を超えた時は最後の段で止める (#3178) */
  goTo(step: number): void;
  /** 段 1 の始まり (図を描き終えた時刻) へ移って止める。`goTo(0)` は段 1 の止め絵 (変わった後の値) で止める (Tracelyth #131) */
  rewind(): void;
  /**
   * 流す速さの倍率を変える (#3568)。流していれば今の位置から新しい速さで続け、止めていれば止めたまま次に流す時の速さにする。
   * 0 より大きい有限の数を受け、それ以外は `RangeError` を投げて今の速さのまま続ける
   */
  setSpeed(speed: number): void;
  /** 図の上に点線の四角を描く。四角は図の座標で渡し、空を渡すと消す。図を置き直しても残る (#3178) */
  mark(rects: readonly Rect[]): void;
  /** 今の原本。試す図では読み手が足した段を含む写しを返し、ほかの種類の図では渡した原本を返す (#3337) */
  readonly diagram: unknown;
  destroy(): void;
}

/** 流す速さの倍率を確かめる。0 より大きい有限の数だけを受ける (#3568) */
export function checkSpeed(speed: number): number {
  if (typeof speed !== "number" || !Number.isFinite(speed) || speed <= 0) {
    throw new RangeError(`speed must be a finite number greater than 0, got ${String(speed)}`);
  }
  return speed;
}

const font = (t: TextStyle): string => `font:${t.weight} ${t.size}px var(--${t.family})`;
const px = (v: number): string => `${v}px`;

/** キャンバス式の窓 (Tracelyth #197)。`keep` は窓に残す図の端の幅 (px)、`ms` は段へ寄せる動きの長さ */
const CANVAS = { keep: 64, ms: 450 } as const;

function playerCss(): string {
  const P = LOOK.player;
  const C = LOOK.corner.cut;
  const N = LOOK.note;
  const hidden = px(P.hidden);
  return [
    // 再生の帯の題と本文も、置いた頁の字の間と大文字を受け継がない (#3787)
    `.dg-player{display:flex;flex-direction:column;gap:${px(P.gap)};color:var(--ink);${PLAIN_TEXT}}`,
    `.dg-player .dg-frame{border-radius:${px(P.radius)};overflow:hidden}`,
    // 止めて見せる図は元の幅 (`--dg-w`) より大きく描かず、枠より狭い時は真ん中に置く (#3934)。
    // 送れる枠とキャンバス式の窓の規則 (`max-width:none`) に勝たないよう、`:where` で重みを下げる
    `.dg-player .dg-frame>svg:where([data-view="fixed"]){max-width:var(--dg-w,100%);margin-inline:auto}`,
    "@media screen{.dg-player .dg-frame[data-detail-scroll]{overflow-x:auto;overscroll-behavior-x:contain}" +
      ".dg-player .dg-frame[data-detail-scroll]>svg{width:max(100%,var(--dt-readable-width));max-width:none;margin-inline:0}}",
    // 横に長い配管の図は縮めずに枠の中を横に送る。手でも送れるように枠の外を動かせる (#3398)。
    // 置いた頁が枠の高さを決めていて図の方が高い時も、縦に送って図の下まで見せる
    // 配管の図の拡大する枠も同じく送り、拡大した図を縦横に送る (#3418)
    `.dg-player .dg-frame:is([data-dragon="pan"],[data-dragon="zoom-frame"]){overflow-x:auto;overflow-y:auto;scrollbar-width:none;overscroll-behavior-x:contain}`,
    `.dg-player .dg-frame:is([data-dragon="pan"],[data-dragon="zoom-frame"])::-webkit-scrollbar{display:none}`,
    // 枠より狭い図は枠の真ん中に置く。枠より広い図は左の端から送る
    `.dg-player .dg-frame:is([data-dragon="pan"],[data-dragon="zoom-frame"])>svg{max-width:none;margin-inline:auto}`,
    // 送れる図は引いて動かせることを指の形で示し、引く間に字を選ばない
    `.dg-player .dg-frame:is([data-dragon="pan"],[data-zoomed]){cursor:grab;user-select:none}`,
    // キャンバス式の窓は枠を送らず、図を窓の中で上下左右どこへでも動かす。指で引いても枠を送らない (Tracelyth #197)
    `.dg-player .dg-frame[data-dragon="canvas"]{position:relative;overflow:hidden;cursor:grab;user-select:none;touch-action:none}`,
    `.dg-player .dg-frame[data-dragon="canvas"]>svg{max-width:none;margin:0;transform-origin:0 0}`,
    `.dg-player .dg-frame[data-drag]{cursor:grabbing}`,
    `.dg-ov{position:relative;height:${px(P.overview)};margin-top:${px(P.overviewGap - P.gap)};border-radius:${px(P.overview / 2)};background:var(--hair)}`,
    `.dg-ov-t{position:absolute;top:0;bottom:0;border-radius:${px(P.overview / 2)};background:var(--mute)}`,
    // 角を落とす色味の再生の枠は、図の枠と同じく右上と左下を落として切り抜き、釦の角を丸めない (#3344)
    `.dg-player[data-corner="cut"] .dg-frame{border-radius:0;clip-path:polygon(0 0,calc(100% - ${px(C)}) 0,100% ${px(C)},100% 100%,${px(C)} 100%,0 calc(100% - ${px(C)}))}`,
    `.dg-player[data-corner="cut"] .dg-btn,.dg-play[data-corner="cut"] .dg-btn{border-radius:0}`,
    // 帯は段の大きな題と、その下の小さな説明文を持つ。外の置き場を渡さない時は操作と段の番号も図の下に置く (#4114)
    `.dg-bar{container:dg-bar/inline-size}`,
    `.dg-lay{display:flex;flex-direction:column;gap:${px(P.gap)}}`,
    ".dg-say[hidden]{display:none}",
    `.dg-say{display:flex;align-items:baseline;gap:${px(P.captionGap)};min-width:0}`,
    // 段の数は、置いた頁が`--dragon-step-no:none`を書くと出さない (説明の頁、#4024)。値は影の根の中へ受け継がれる
    `.dg-no{display:var(--dragon-step-no,block);${font(TYPE.stepNo)};font-size:${px(TYPE.stepNo.size)};color:var(--mute);flex:none}`,
    `.dg-txt{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;flex:1}`,
    `.dg-txt>*{grid-area:1/1}`,
    `.dg-room{visibility:hidden}`,
    `.dg-tt{${font(TYPE.stepTitle)};font-size:${px(TYPE.stepTitle.size)};line-height:${P.titleLine};margin:0}`,
    `.dg-tb{${font(TYPE.stepBody)};font-size:${px(TYPE.stepBody.size)};line-height:${P.bodyLine};color:var(--ink2);margin:0;white-space:pre-line}`,
    `.dg-ctl{display:flex;align-items:center;gap:${px(P.gap)};min-width:0}`,
    `.dg-play{display:flex;align-items:center;gap:${px(P.segmentGap)};min-width:0;flex:none;color:var(--ink);${PLAIN_TEXT}}`,
    ".dg-play-label{display:inline-grid}.dg-play-label>span{grid-area:1/1}.dg-play-label>[aria-hidden=true]{visibility:hidden}",
    ".dg-say[data-overview]{visibility:hidden}",
    ".dg-player[data-single-control] .dg-lay:not([data-controls-outside]){display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center}",
    ".dg-player[data-single-control] .dg-lay:not([data-controls-outside])>.dg-ctl{display:flex;order:0;grid-column:2;grid-row:1;justify-self:end}",
    ".dg-player[data-single-control] .dg-say{grid-column:1;grid-row:1}",

    // 釦は絵柄 (と再生の釦の名前) を縦横の真ん中に置く。字の並ぶ基準の線に置くと、絵柄が釦の真ん中より下に寄る (#3752)
    // 帯の無い図の釦は頁の中に直に在り、置いた頁の`button`の指定 (影、大文字、最小の高さ、余白など) を受ける。
    // 頭の`all:unset`で頁と既定の見た目の全てを外してから dragon の値を置く。重みは型の名前だけの頁の指定より強い (#3799)
    `.dg-btn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:${px(P.iconGap)};min-width:${px(P.button)};height:${px(P.button)};padding:0;border-radius:${px(P.radius)};border:${px(LOOK.stroke.hair)} solid var(--line);background:var(--surf);color:var(--ink);${font(TYPE.button)};cursor:pointer;white-space:nowrap}`,
    `.dg-btn[data-dragon="toggle"]{padding:0 ${px(P.button / 2)};background:var(--c-blue);border-color:var(--c-blue);color:var(--on-c)}`,
    `.dg-btn:focus-visible{outline:${px(P.focus)} solid var(--c-blue);outline-offset:${px(P.focus)}}`,
    `.dg-player .dg-frame:is([data-dragon="pan"],[data-dragon="zoom-frame"]):focus-visible{outline:${px(P.focus)} solid var(--c-blue);outline-offset:${px(P.focus)}}`,
    iconCss(),
    `.dg-sr{position:absolute;width:${hidden};height:${hidden};margin:-${hidden};padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}`,
    // 積む帯は操作の段を図のすぐ下に置き、段を送る釦を携帯の最初の画面に収める (#3061)。
    // その下の番号の右に題、その下に説明文を帯の全幅で置く。説明文を番号の右の欄に入れると行が増えて帯が高くなり、
    // 重ね窓の図の枠が低くなる (#3059)。題と説明文を包む箱を外して写しも同じ升に重ねるので、題の升は最も高い題、
    // 説明文の升は最も長い説明文の高さになる (#3049)。題を小さくし、題と説明文から操作の段までを詰めて、図の枠の高さを残す。
    // 番号と題の間は番号の`margin-inline-end`だけで空け、元の`.dg-say`の`gap`が残す列の間を0にする。列の間が残ると間が倍になって
    // 題の欄が細り、段の数を隠した頁では空の番号の列の後に間が残って題が説明文より右から始まる (#4035)
    `@container dg-bar (width < ${px(P.wide)}){.dg-ctl{order:-1}.dg-tt{font-size:${px(TYPE.stepTitleStacked.size)}}` +
      `.dg-say{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:0;align-items:baseline}` +
      `.dg-txt,.dg-txt>*{display:contents}.dg-no{grid-area:1/1;margin-inline-end:${px(P.captionGap)}}.dg-tt{grid-area:1/2}.dg-tb{grid-area:2/1/3/3}}`,
    // 狭い帯 (携帯の幅) では、段を送る釦を指で押せる大きさにする (#3057、#3069)。題と説明文の字を小さくし、帯を低く保つ (#3061)
    `@container dg-bar (width < ${px(P.narrow)}){.dg-btn{min-width:${px(P.touch)};height:${px(P.touch)}}` +
      `.dg-tt{font-size:${px(TYPE.stepTitleNarrow.size)}}.dg-tb{font-size:${px(TYPE.stepBodyNarrow.size)};line-height:${P.bodyLineNarrow}}}`,
    // 広い帯は題と説明文の右に釦を置き、文が何行でも釦を文の塊の縦の真ん中に揃える (#3752)
    `@container dg-bar (width >= ${px(P.wide)}){.dg-lay{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:${px(P.captionGap)}}.dg-lay[data-controls-outside]{grid-template-columns:minmax(0,1fr);column-gap:0}.dg-ctl{display:contents}.dg-say{align-self:center}.dg-play{justify-self:start;align-self:center}}`,
    // 指で触る時は、広い帯でも段を送る釦を指で押せる大きさにする (#3076)。並びは変えない
    `@media (pointer: coarse){.dg-btn{min-width:${px(P.touch)};height:${px(P.touch)}}}`,
    // 配管の図の帯は段の番号と題を出し、段の説明の文は出さない (#3450)。段の動きは図の下の矢印が見せ、説明の文は読み上げの一覧が読む。
    // 説明の文の写しも隠し、帯の高さを最も長い題で決める
    ".dg-player[data-pipe] .dg-tb{display:none}",
    // 拡大の釦と度合いの札。積む帯では操作の段の右の端に置き、釦と並ばない幅では次の行へ送る。
    // 広い帯でも段を送る釦の右に置き、帯を 1 段に保つ
    `.dg-zm{display:flex;align-items:center;gap:${px(P.segmentGap)};flex:none;margin-left:auto}`,
    `.dg-zl{${font(TYPE.stepNo)};min-width:${px(P.button * 1.5)};text-align:center;color:var(--mute)}`,
    `.dg-zm .dg-btn:disabled{opacity:${ZOOM.dim};cursor:default}`,
    ".dg-player[data-pipe] .dg-ctl{flex-wrap:wrap}",
    `@container dg-bar (width >= ${px(P.wide)}){.dg-player[data-pipe] .dg-lay{grid-template-columns:minmax(0,1fr) auto auto}.dg-player[data-pipe] .dg-lay[data-controls-outside]{grid-template-columns:minmax(0,1fr) auto;column-gap:${px(P.captionGap)}}.dg-zm{grid-area:1/3;align-self:center}.dg-lay[data-controls-outside] .dg-zm{grid-area:1/2}}`,
    `.dg-spot{fill:none;stroke:var(--t-amber);stroke-width:${px(LOOK.stroke.mark)};stroke-dasharray:${LOOK.mark.dash} ${LOOK.mark.gap};pointer-events:none}`,
    // 箱の説明の札 (#3877)。札は図の枠の中の層に置き、箱の下が枠の外へはみ出しても切らない。層は押す動きを図へ通し、札だけが受ける
    ".dg-player[data-notes] .dg-frame{position:relative;overflow:visible}",
    ".dg-notes{position:absolute;inset:0;pointer-events:none}",
    `.dg-nc{display:none;position:absolute;z-index:2;box-sizing:border-box;width:${px(N.card)};max-width:100%;padding:${px(N.padY)} ${px(N.padX)};border:${px(LOOK.stroke.hair)} solid var(--line);border-radius:${px(N.radius)};background:var(--surf);color:var(--ink);box-shadow:0 ${px(N.shadowY)} ${px(N.shadow)} color-mix(in srgb,var(--sh) ${N.shadowMix}%,transparent);pointer-events:auto;text-align:start;overflow:hidden}`,
    ".dg-nc[data-open]{display:block}",
    ".dg-nc>p{margin:0;overflow-wrap:anywhere}",
    `.dg-nc>.dg-nc-n{${font(TYPE.noteName)};color:var(--mute);margin:0 ${px(N.close)} ${px(N.nameGap)} 0}`,
    `.dg-nc>.dg-nc-t{${font(TYPE.noteBody)};line-height:${N.bodyLine};white-space:pre-line}`,
    `.dg-nc>.dg-nc-e{${font(TYPE.noteExample)};line-height:${N.bodyLine};margin:${px(N.exampleGap)} -${px(N.padX)} -${px(N.padY)};padding:${px(N.exampleGap)} ${px(N.padX)};background:var(--sunk);color:var(--ink2)}`,
    // 札を閉じるボタンも頁の`button`の指定を受けないよう、頭で全てを外す (#3799)
    `.dg-nc-x{all:unset;box-sizing:border-box;position:absolute;top:${px(N.padY / 2)};right:${px(N.padY / 2)};width:${px(N.close)};height:${px(N.close)};padding:0;border:0;border-radius:${px(N.close / 2)};background:none;color:var(--mute);cursor:pointer;display:grid;place-items:center}`,
    `.dg-nc-x:hover{color:var(--ink);background:var(--sunk)}.dg-nc-x:focus-visible{outline:${px(P.focus)} solid var(--c-blue)}`,
    `.dg-nc-x svg{width:${px(N.icon)};height:${px(N.icon)};fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}`,
    // 印刷の形で並べる段ごとの止め絵 (#3956)。画面では隠す
    ".dg-print{display:none}",
    // 印刷の形 (#3956)。紙で押せない帯と全体の位置の線を出さず、止め絵を作った図は動く図の代わりに全ての段の止め絵を段の順に並べ、
    // 各絵の下に段の番号と題と say の文を置く。止め絵は枠の幅に収め、枠の高さと送りを外す。
    // 箱の札は全て開き、図に重ねず止め絵の後ろに箱の名前と並べる。閉じるのアイコンと影は描かない
    "@media print{" +
      ".dg-player .dg-bar,.dg-player .dg-ov{display:none}" +
      ".dg-player .dg-frame[data-stills]{height:auto!important;overflow:visible}" +
      '.dg-player .dg-frame[data-stills]>svg[data-dragon="figure"]{display:none}' +
      // 止め絵は塊として縦に積み、最初の止め絵の前で頁を分けない指定が図の枠まで届くようにする (#3975)
      ".dg-player .dg-print{display:block}" +
      // 段の止め絵は段の題と文と合わせて頁の高さの半分に収め、1頁に2段まで並べる。収まらない絵は縦横の比を保って縮め、
      // 送った後に頁の半分を超える空白を残さない。2段の間の余白と、頁の頭に来る節の題と図の見出しの帯の分 (`STILL_ROOM`) を引き、
      // 題と帯の下でも2段が1頁に収まるようにする。
      // 帯の頭だけが頁の下に残らないよう、最初の止め絵の前では頁を分けない (#3975)
      `.dg-still{margin:0;break-inside:avoid;display:flex;flex-direction:column;max-height:calc(50vh - ${px(STILL_ROOM)})}` +
      `.dg-still+.dg-still{margin-top:${px(P.gap * 2)}}` +
      ".dg-still:first-child{break-before:avoid}" +
      ".dg-still>svg{display:block;flex:0 1 auto;min-height:0;max-width:min(100%,var(--dg-w,100%));height:auto;margin-inline:auto;transform:none!important}" +
      `.dg-still-c{flex:none;display:flex;align-items:baseline;gap:${px(P.captionGap)};margin-top:${px(P.gap)}}` +
      // 止め絵の段の数も、再生の帯の段の数と同じく置いた頁の`--dragon-step-no:none`で出さない (説明の頁を印刷した形、#4054)
      `.dg-still-no{display:var(--dragon-step-no,block);${font(TYPE.stepNo)};color:var(--mute);flex:none}` +
      `.dg-still-t{${font(TYPE.stepTitleNarrow)};line-height:${P.titleLine};margin:0}` +
      `.dg-still-b{${font(TYPE.stepBody)};line-height:${P.bodyLine};color:var(--ink2);margin:0;white-space:pre-line}` +
      `.dg-player[data-notes] .dg-notes{position:static;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,${px(N.card)}),1fr));gap:${px(N.gap)};margin-top:${px(N.gap)}}` +
      ".dg-player[data-notes] .dg-nc{display:block;position:static;width:auto;max-width:none;box-shadow:none;break-inside:avoid}" +
      ".dg-player[data-notes] .dg-nc-x{display:none}" +
      "}",
  ].join("");
}

/**
 * 段を送る釦と拡大の釦の絵柄 (#3752)。`svg`の要素を使わず、`.dg-btn-ic`の枠の前後の飾り (`::before`、`::after`) に縁と塗りと回転で描く。
 * 図を置いた頁が`svg`の全てに大きさを当てても、絵柄は膨らまない (#3499)。形は 18px の枠に描いた座標を、枠の大きさに比べて伸ばす。
 * 前へと次へは段送りの印 (#4074) で、字の色で塗った三角の先に縦の棒を立て、三角と棒を合わせた形の真ん中を枠の真ん中に置く。
 * 細い線だけの V 字は向きの印に使わない (#4060、`docs/design/base/GRAMMAR.md` の置き方)。三角だけにすると再生の釦の三角と同じ形になるので棒を添える。
 * やり直しは上の縁を抜いた輪を左に 45 度回して 9 時から 12 時を空け、12 時の切れ目に左向きの三角を付ける
 */
function iconCss(): string {
  const P = LOOK.player;
  const u = (v: number): string => px((v * P.icon) / 18);
  const line = px(P.iconLine);
  const at = (name: string, part = "before"): string => `.dg-btn-ic[data-icon="${name}"]::${part}`;
  const skip = (name: string, back: boolean): string => {
    const [near, far] = back ? ["right", "left"] : ["left", "right"];
    const tip = back ? "polygon(100% 0,0 50%,100% 100%)" : "polygon(0 0,100% 50%,0 100%)";
    return (
      `${at(name)}{${near}:${u(4)};top:${u(3.5)};width:${u(8)};height:${u(11)};background:currentColor;clip-path:${tip}}` +
      `${at(name, "after")}{${far}:${u(4)};top:${u(3.5)};width:${u(2.5)};height:${u(11)};border-radius:${u(0.8)};background:currentColor}`
    );
  };
  const bar = `background:currentColor;width:${u(10)};height:${line}`;
  return [
    `.dg-btn-ic{position:relative;flex:none;width:${px(P.icon)};height:${px(P.icon)}}`,
    `.dg-btn-ic::before,.dg-btn-ic::after{content:"";position:absolute;box-sizing:border-box}`,
    skip("prev", true),
    skip("next", false),
    `${at("restart")}{left:${u(3)};top:${u(4)};width:${u(12)};height:${u(12)};border:${line} solid;border-top-color:transparent;border-radius:50%;transform:rotate(-45deg)}`,
    `${at("restart", "after")}{left:${u(5)};top:${px((0.5 * P.icon) / 18 + P.iconLine / 2)};border-style:solid;border-width:${u(3.5)} ${u(4.5)} ${u(3.5)} 0;border-color:transparent currentColor transparent transparent}`,
    `${at("pause")},${at("pause", "after")}{top:${u(3)};width:${u(3.5)};height:${u(12)};border-radius:${u(1)};background:currentColor}`,
    `${at("pause")}{left:${u(4)}}${at("pause", "after")}{right:${u(4)}}`,
    `${at("play")}{left:${u(4.5)};top:${u(3)};width:${u(10)};height:${u(12)};background:currentColor;clip-path:polygon(0 0,100% 50%,0 100%)}`,
    `${at("zoom-out")},${at("zoom-in")}{left:${u(4)};top:calc(50% - ${px(P.iconLine / 2)});${bar}}`,
    `${at("zoom-in", "after")}{left:calc(50% - ${px(P.iconLine / 2)});top:${u(4)};${bar};width:${line};height:${u(10)}}`,
  ].join("");
}

/** 試す図の原本か */
function isTrySource(input: unknown): input is Diagram {
  if (typeof input !== "object" || input === null) return false;
  const source = input as { kind?: unknown; steps?: unknown };
  return source.kind === "try" && Array.isArray(source.steps);
}

/** 配管の図の原本か。描く前に読み、枠の幅を渡して描く (#3418) */
function isPipeSource(input: unknown): boolean {
  return (
    typeof input === "object" && input !== null && (input as { kind?: unknown }).kind === "pipe"
  );
}

/**
 * 記法から読んだ図 (`from`) を写した図 (`copy`) に、記法から読んだ印を引き継ぐ (#3416)。
 * 写した図は印を持たないので、引き継がないと軽い入口は原本の形の検査を求めて止まる。原本の JSON を写した図には付けない
 */
function keepParsed<T extends object>(from: unknown, copy: T): T {
  return isParsed(from) ? markParsed(copy) : copy;
}

/** 書き手の最初の段だけを持つ今の原本。渡した原本は書き換えない */
function startSession(input: Diagram): Diagram {
  const copy = JSON.parse(JSON.stringify(input)) as Diagram;
  return keepParsed(input, { ...copy, steps: copy.steps.slice(0, 1) });
}

/** 再生の部品の見た目を入れる。口`styles`を渡された時は口で図を置いた所の根 (帯の内側) へ入れ、無い時は文書の頭へ入れる (#3695) */
function ensureCss(doc: Document, styles?: Styles): void {
  if (styles) return styles.adopt("dragon-player-css", playerCss());
  if (doc.getElementById("dragon-player-css")) return;
  const style = doc.createElement("style");
  style.id = "dragon-player-css";
  style.textContent = playerCss();
  doc.head.appendChild(style);
}

/** 図の上に四角を描く時の SVG の名前空間 */
const SVG_NS = "http://www.w3.org/2000/svg";

const pad = (n: number): string => String(n).padStart(2, "0");
/** 段の番号の札 (`01/12`)。`step` は 0 から数える。 */
export function fillPlayback(
  playback: HTMLElement,
  single: boolean,
  restart: HTMLButtonElement,
  prev: HTMLButtonElement,
  toggle: HTMLButtonElement,
  next: HTMLButtonElement,
): void {
  if (single) playback.append(toggle);
  else playback.append(restart, prev, toggle, next);
}

export function paintPlayback(
  button: HTMLButtonElement,
  words: (typeof FIGURE_TEXT)[keyof typeof FIGURE_TEXT],
  playing: boolean,
  between: boolean,
  single: boolean,
  iconOf: (name: string) => HTMLElement,
): void {
  const label = playing ? words.pause : single && between ? words.resume : words.play;
  const doc = button.ownerDocument;
  button.setAttribute("aria-label", label);
  const icon = iconOf(playing ? "pause" : "play");
  if (!single) {
    button.replaceChildren(icon, doc.createTextNode(label));
    return;
  }
  const labels = doc.createElement("span");
  labels.className = "dg-play-label";
  for (const word of [words.play, words.pause, words.resume]) {
    const text = doc.createElement("span");
    if (label !== word) text.setAttribute("aria-hidden", "true");
    text.textContent = word;
    labels.append(text);
  }
  button.replaceChildren(icon, labels);
}

export function playbackKeys(
  prev: () => void,
  next: () => void,
  restart: () => void,
): (event: KeyboardEvent) => void {
  return (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const target = event.composedPath()[0] as Element;
    if (target.closest?.("input,textarea,select,[contenteditable],.dg-detail-panel")) return;
    const action =
      event.key === "ArrowLeft"
        ? prev
        : event.key === "ArrowRight"
          ? next
          : event.key === "Home"
            ? restart
            : undefined;
    if (!action) return;
    event.preventDefault();
    action();
  };
}

export const stepNo = (step: number, count: number): string => `${pad(step + 1)}/${pad(count)}`;

/**
 * 再生を始める時刻とステップ (Tracelyth #99)。止めた絵 (`stills`、そのステップを描き終えた時刻) から再生する時は、そのステップの始まりから動かす。
 * 途中で止めた所からは続きから動かす。1回だけ再生する図 (`once`) は、最後のステップを描き終えた後に再生するとステップ1の始まりから動かす。
 * `fromStill` に偽を渡すと、止めた絵からも続きから動かす。再生の部品は配管の図と配管の見た目の時系列図の外でこれを渡し、ほかの図の流し直し方を変えない (#3720)
 */
export function resumeFrom(at: number, step: number, timeline: Pick<Timeline, "steps" | "stills">, once: boolean, fromStill = true): { step: number; at: number } {
  const lastStill = timeline.stills[timeline.steps.length - 1] ?? 0;
  if (once && at >= lastStill) return { step: 0, at: 0 };
  const still = timeline.stills[step];
  if (fromStill && still !== undefined && Math.abs(at - still) < 1e-9) return { step, at: timeline.steps[step]?.start ?? at };
  return { step, at };
}

const isSvgFigure = (element: Element | null): element is SVGSVGElement =>
  element?.namespaceURI === "http://www.w3.org/2000/svg" && element.localName === "svg";

export function mountDiagram(
  host: HTMLElement,
  diagram: unknown,
  options: PlayerOptions = {},
): Player {
  // 流す速さは何も置く前に確かめ、断る時に頁へ作りかけの部品を残さない
  let speed = options.speed === undefined ? 1 : checkSpeed(options.speed);
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  // 描く前に読む。描いた後に読むと、動きを嫌う人にも一瞬だけ流れてしまう
  const reduce = Boolean(win?.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  // 試す図は書き手の最初の段だけを持つ今の原本で描き、読み手が押すたびに段を足す (#3337)
  let session = isTrySource(diagram) ? startSession(diagram) : undefined;
  /** 描く原本。試す図では今の原本 */
  let source: unknown = session ?? diagram;
  /** 配管の図で、読み手が押して開いた `[fold]` の呼び出しの番号 (#3389)。描き直す時に渡す */
  let open: number[] = [...(options.open ?? [])];
  /** 置く所の中身の幅。枠を置く前に配管の図を描く幅にする。測れない時は 0 */
  const hostWidth = (): number => {
    const style = win?.getComputedStyle(host);
    const padding = style ? (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0) : 0;
    return Math.max(0, (host.clientWidth || 0) - padding);
  };
  /** 配管の図を描いた時の枠の幅 (#3418)。0 は幅を渡さずに描いた図 */
  let drawnWidth = 0;
  /**
   * 配管の図を枠の幅 `w` で描く設定。開いた `[fold]` の呼び出しと、測れた時は枠の幅を渡す。並べ方は狭い枠で字を大きくする (#3418)。
   * 読める大きさで始める図は寄せて読むので、狭い枠でも広い枠と同じ並べ方で描き、大きくした字をさらに寄せない (#3483)
   */
  const pipeOptions = (w: number): RenderOptions => {
    drawnWidth = w;
    return { ...options, open, ...(w > 0 && !(options.zoom && w < ZOOM.fit) ? { width: w } : {}) };
  };
  // 描けない図は頁に何も置く前に断る
  const showPlayback = options.controls !== undefined && options.controls !== "none";
  const pagePlayback = () =>
    showPlayback && !options.still ? drawReaderPlayback(source, options) : undefined;
  let page = pagePlayback();
  let rendered =
    page?.playback ??
    renderDiagram(source, isPipeSource(source) ? pipeOptions(hostWidth()) : options);
  const kind = KIND_FOLDERS[rendered.diagram.kind];
  if (session && rendered.layout.presentation && isTrySource(diagram)) {
    session = diagram;
    source = session;
    rendered = renderDiagram(source, options);
  }
  const design = designOf(options.design);
  const detailSpec = detailStyle(kind.detail, design.surface !== undefined);
  const detailKind =
    options.still || (kind.operationPresentation && !rendered.layout.presentation)
      ? undefined
      : (detailSpec ??
        (rendered.fitContents && (rendered.diagram.about?.length || !options.controls)
          ? DEFAULT_DETAIL
          : undefined));
  const externalControls =
    options.controlsHost ?? (typeof options.controls === "object" ? options.controls : undefined);
  const singleControl = options.controls !== "full";
  const initialOverview =
    (singleControl || Boolean(detailKind)) &&
    options.pausedAt === undefined &&
    !options.pausedAtStart &&
    !options.playOnce;
  const detailTheme =
    options.theme ?? (win?.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  if (
    detailKind &&
    detailTheme === "dark" &&
    (!options.palette || options.palette === "handwritten") &&
    rendered.palette === "handwritten"
  ) {
    options = { ...options, palette: "hand-dark-charcoal", theme: detailTheme };
    page = pagePlayback();
    rendered = page?.playback ?? renderDiagram(source, options);
  }
  /** 見た目を入れる口。帯つきの図は帯の内側の根へ入れる口を渡し、文書の頭へ入れると見た目が届かない (#3695)。入力を持つ種類は設定から読む */
  const { styles } = options;
  const inputKind = partsOf(rendered.diagram.kind)?.mountInput;
  if (inputKind) {
    const current = readDiagram(diagram);
    if (!current.ok) throw new Error(current.errors.map((e) => e.message).join("\n"));
    return inputKind(host, current.diagram, options);
  }
  const lang = options.lang ?? DEFAULT_LANG;
  const words = FIGURE_TEXT[lang];
  const palette = paletteOf({ ...options, palette: rendered.palette }, rendered.theme);
  const numbered = options.stepNumbers ?? design.badges;
  let { timeline } = rendered;
  let steps = rendered.diagram.steps;
  let count = steps.length;
  /** 配管の図か。描き直しても種類は変わらない */
  const isPipe = rendered.diagram.kind === "pipe" && !rendered.layout.presentation;
  /** 止めた絵から流す時に段の始まりから動かす図 (Tracelyth #99)。配管の図と、配管の部品で描く時系列図 (#3720) だけで、ほかの図は続きから動かす */
  const fromStill = isPipe || lookOf(rendered.diagram) !== undefined;

  ensureCss(doc, styles);
  // 場面を書いた図 (#3878) は、場面を書ける種類の部品の組が場面の枠を並べて置く。帯と釦の見た目はこの部品の規則が描く
  const scenes = rendered.scenes ? partsOf(rendered.diagram.kind, lang)?.scenes : undefined;
  if (scenes) return scenes.mount(host, rendered, diagram, options);
  // 場面を選ぶ見た目の選べる図 (#3873) は、選べる図の部品の組が場面の欄と図と答えを置き、再生の帯を置かない
  if (rendered.diagram.try?.shape === "scenes") return kindParts("try", lang).mountTryScenes(host, rendered, diagram, options, palette, lang);
  const root = doc.createElement("div");
  root.className = "dg-player";
  root.dataset.dragon = "player";
  if (session) root.dataset.theme = rendered.theme;
  root.setAttribute(
    "style",
    `${design.fonts ?? FONT_VARS};${paletteVars(palette, rendered.theme)}`,
  );
  if (palette.corner === "cut") root.dataset.corner = "cut";
  if (session) root.dataset.try = "";
  if (rendered.layout.presentation) root.dataset.operationReader = "";
  if (page) root.dataset.readerReplay = "";
  if (isPipe) root.dataset.pipe = "";

  const frame = doc.createElement("div");
  frame.className = "dg-frame";
  frame.dataset.dragonDetailPlay = "";
  /** 図の枠の中身の幅。枠を測れない時は置く所の中身の幅。どちらも測れない時は 0 */
  const measuredWidth = (): number => frame.clientWidth || hostWidth();
  /** 釦の絵柄の要素 (#3752)。形は見た目の`.dg-btn-ic[data-icon]`が描き、読み上げは釦の名前が読む */
  const iconOf = (name: string): HTMLElement => {
    const i = doc.createElement("i");
    i.className = "dg-btn-ic";
    i.dataset.icon = name;
    i.setAttribute("aria-hidden", "true");
    return i;
  };
  const button = (name: string, label: string, icon: string): HTMLButtonElement => {
    const b = doc.createElement("button");
    b.type = "button";
    b.className = "dg-btn";
    b.dataset.dragon = name;
    b.setAttribute("aria-label", label);
    b.append(iconOf(icon));
    return b;
  };
  const restartButton = button("restart", words.restart, "restart");
  const prevButton = button("prev", words.prev, "prev");
  const toggleButton = button("toggle", words.pause, "pause");
  const nextButton = button("next", words.next, "next");
  const playback = doc.createElement("div");
  playback.className = "dg-play";
  playback.dataset.dragon = "playback";
  playback.setAttribute(
    "style",
    `${design.fonts ?? FONT_VARS};${paletteVars(palette, rendered.theme)}${numbered ? "" : ";--dragon-step-no:none"}`,
  );
  if (palette.corner === "cut") playback.dataset.corner = "cut";
  // 置いた頁の言葉と違っても、釦の名前を名前の言葉の声で読ませる
  playback.setAttribute("lang", lang);
  if (singleControl && showPlayback) root.dataset.singleControl = "";
  if (showPlayback)
    fillPlayback(playback, singleControl, restartButton, prevButton, toggleButton, nextButton);

  // 見える語り。読み上げには下の一覧を読ませるので、こちらは読み上げから隠す
  const say = doc.createElement("div");
  say.className = "dg-say";
  say.setAttribute("aria-hidden", "true");
  const no = doc.createElement("div");
  no.className = "dg-no";
  no.dataset.dragon = "step-no";
  const text = doc.createElement("div");
  text.className = "dg-txt";
  const title = doc.createElement("p");
  title.className = "dg-tt";
  title.dataset.dragon = "step-title";
  const body = doc.createElement("p");
  body.className = "dg-tb";
  body.dataset.dragon = "step-body";
  const live = doc.createElement("div");
  live.append(title, body);
  text.append(live);
  // 全部の段の題と本文の写しを今の段と同じ升に重ね、段を送っても図の枠が伸び縮みしない (#3049)
  drawRooms(doc, text, steps);
  if (externalControls) playback.append(no);
  else say.append(no);
  say.append(text);
  // 見える語りの 1 つずつも読み上げから隠す
  for (const shown of [no, title, body]) shown.setAttribute("aria-hidden", "true");
  // 配管の図の拡大と縮小の釦と、今の拡大の度合いの札 (#3418)
  // 絵柄は図の外に `svg` を置かない CSS の形で描き (#3752)、読み上げの名前を指した時の札にも出す (#3761)
  const zoomOutButton = button("zoom-out", words.zoomOut, "zoom-out");
  zoomOutButton.title = words.zoomOut;
  const zoomInButton = button("zoom-in", words.zoomIn, "zoom-in");
  zoomInButton.title = words.zoomIn;
  const zoomLevel = doc.createElement("span");
  zoomLevel.className = "dg-zl";
  zoomLevel.dataset.dragon = "zoom-level";
  const zoomTools = doc.createElement("div");
  zoomTools.className = "dg-zm";
  zoomTools.setAttribute("lang", lang);
  zoomTools.append(zoomOutButton, zoomLevel, zoomInButton);
  const row = doc.createElement("div");
  row.className = "dg-ctl";
  row.append(
    ...(!showPlayback || externalControls ? [] : [playback]),
    ...(isPipe ? [zoomTools] : []),
  );
  // 帯の幅で並べ方を替えるため、帯 (幅を測る入れ物) の中に並べる箱を 1 つ置く
  const lay = doc.createElement("div");
  lay.className = "dg-lay";
  lay.append(say, ...(row.childElementCount > 0 ? [row] : []));
  if (externalControls) lay.dataset.controlsOutside = "";
  const bar = doc.createElement("div");
  bar.className = "dg-bar";
  bar.append(lay);
  // 横に送る図の下の細い線。全体のどこを見ているかを示し、図が枠に収まる時は置かない (#3398)
  const overview = doc.createElement("div");
  overview.className = "dg-ov";
  overview.dataset.dragon = "overview";
  overview.setAttribute("aria-hidden", "true");
  const thumb = doc.createElement("i");
  thumb.className = "dg-ov-t";
  thumb.dataset.dragon = "overview-thumb";
  overview.append(thumb);

  // 読み上げの道具が段の順に読む一覧。見た目からは外すが、読み上げからは隠さない。
  // 段の出典は本文の後ろに、名前を URL への link にして書いた順に並べる (#3199)。配管の図の段の要点は出典の後ろに名札を添えて置く (#3464)
  const list = doc.createElement("ol");
  list.className = "dg-sr";
  list.dataset.dragon = "steps";
  list.setAttribute("aria-label", words.steps(rendered.diagram.title));
  const fillList = (): void => {
    list.replaceChildren();
    for (const step of steps) {
      const item = drawStepItem(doc, step);
      drawSources(doc, item, step.sources);
      drawGist(doc, item, step.gist, words.gist);
      list.append(item);
    }
  };
  fillList();

  // 試す図は、図の枠、段の説明の帯、入力の帯の順に置く。段の説明は押した後に図で何が変わったかを書くため、
  // 入力の帯を挟まずに図のすぐ下へ置く (#3437)。足した段は `add` が今の原本に足して描き直す。
  // 試す図を描けたので、試す図の塊は届いている
  const controls = session
    ? kindParts("try", lang).mountTryControls(
        doc,
        styles,
        rendered.diagram,
        rendered.layout as TryLayout,
        lang,
        (added) => add(added),
        (next, from) => set(next, from),
      )
    : undefined;
  // 配管の図の段の矢印と呼び出しの結果は帯の下に置き、段を送る釦を図のすぐ下に保つ (#3418、#3450)。配管の図を描けたので、配管の図の塊は届いている
  const calls =
    isPipe && !rendered.layout.presentation
      ? kindParts("pipe", lang).mountPipeCalls(doc, styles, lang)
      : undefined;
  if (showPlayback) externalControls?.append(playback);
  root.append(
    frame,
    bar,
    ...(controls ? [controls.tools] : []),
    ...(calls ? [calls.element] : []),
    list,
  );
  host.append(root);

  const frameWidth = (): number => frame.clientWidth || host.clientWidth || rendered.layout.width;
  /**
   * 列の図は枠の幅で箱の並べ方を変える (#3351)。横に並べると一番小さい字が読めない幅では縦に組んだ図を描き直す。
   * 試す図も同じ幅で縦に組み、縦に組んだ形は枠の幅で描くので、幅が変わった時も描き直す (#3366)。
   * 配管の図は描いた時と枠の幅が変わった時に、測った枠の幅で描き直す (#3418)。
   * 物の出入りの図と部品の対応の図は、狭い並べ方に替わる幅と、狭い並べ方のまま枠の幅が変わった時に描き直す (#4178)。
   * 描き直した時だけ真を返す。段と時刻の表は原本だけで決まるので、描き直しても変わらない
   */
  const arrange = (w: number): boolean => {
    if (page) return false;
    const kind = rendered.diagram.kind;
    if (kind === "pipe") {
      const measured = measuredWidth();
      if (measured === 0 || measured === drawnWidth) return false;
      rendered = renderDiagram(source, pipeOptions(measured));
      return true;
    }
    const stacks = kind === "stock" || kind === "pairs";
    if (kind !== "lineup" && kind !== "try" && !stacks) return false;
    const next = renderDiagram(source, { ...options, open, width: w });
    const before = rendered.layout as { arrangement?: string; width: number; narrow?: boolean };
    const after = next.layout as { arrangement?: string; width: number; narrow?: boolean };
    const same = stacks
      ? before.narrow === after.narrow && (!after.narrow || before.width === after.width)
      : before.arrangement === after.arrangement && (kind !== "try" || before.width === after.width);
    if (same) return false;
    rendered = next;
    controls?.update(next.layout as TryLayout);
    return true;
  };
  arrange(frameWidth());
  /** 図の枠の中で見える高さ (上下の余白を除く)。測れない時は `undefined` */
  const innerHeight = (): number | undefined => {
    if (!win) return undefined;
    const style = win.getComputedStyle(frame);
    const inner =
      frame.clientHeight -
      (Number.parseFloat(style.paddingTop) || 0) -
      (Number.parseFloat(style.paddingBottom) || 0);
    return inner > 0 ? inner : undefined;
  };
  /** 高さに収めると頼まれた時だけ、図の枠の中で見える高さ。測れない時は `undefined` で、幅だけで決める */
  const frameHeight = (): number | undefined => (options.fitHeight ? innerHeight() : undefined);
  /** 全体図を収めると頼まれた時だけ、全体図を収める見える高さ (#3554)。高さに収める時は窓と全体図を一緒に収めるので測らない */
  const overviewHeight = (): number | undefined =>
    options.fitOverview && !options.fitHeight ? innerHeight() : undefined;
  /**
   * 見せ方を選ぶ。配管の図は寄って追わず、図を縮めずに置き、枠より広い時は枠の中を横に送る (#3398)。
   * 書き出した絵だけは全体を 1 枚に縮めて写す。寄って追わない種類は、書き出しと同じく `chooseView` の決まりから読む (#3852)
   */
  const viewOf = (w: number, h: number | undefined): ViewMode => chooseView(rendered, w, h).mode;
  let mode = viewOf(frameWidth(), frameHeight());
  let width = frameWidth();
  let height = frameHeight();
  let visible = overviewHeight();
  /** 枠に置いた図。HTML で描く種類 (判定の表、#3879) は、描いた HTML の表の根 */
  let svg: SVGSVGElement | HTMLElement | null = null;
  /** HTML で描く種類の、段ごとに今の段を図に書く部品。SVG で描く種類は持たない */
  const htmlKind = partsOf(rendered.diagram.kind)?.html;
  // 止めて置く段を渡された図は、動きを嫌う人と同じく止め絵で置く。試す図は読み手が押すまで流さない。
  // 止め絵は段を描き終えた後の絵なので、段 1 で変わる前の値を見せる時は段 1 の始まりで止めて置く。
  // 段 1 の始まりは図を描き終えた時刻 (MOTION.intro) で、時刻 0 では図をまだ描いていない (Tracelyth #131)
  const startOf = (): number => timeline.steps[0]?.start ?? 0;
  const atStart = options.pausedAtStart === true;
  // 止め絵だけを選んだ図は、README のとおり流さずに最後の段で止めて置く。1 度だけ流す図と試す図は流す (#3831)
  const pausedAt =
    options.pausedAt ??
    (initialOverview && (!session || rendered.layout.presentation) ? count - 1 : undefined) ??
    (options.still === true && options.playOnce !== true && !session ? count - 1 : undefined);
  let step = atStart || pausedAt === undefined ? 0 : Math.min(count - 1, Math.max(0, pausedAt));
  let playing = !reduce && !atStart && pausedAt === undefined && !session;
  let detail: ReturnType<typeof mountDetail> | undefined;
  let at = playing ? 0 : atStart ? startOf() : (timeline.stills[step] ?? 0);
  /** 1 度だけ流すか。試す図は足した段を流した後に最初の段へ戻らない */
  const once =
    singleControl ||
    options.playOnce === true ||
    timeline.reveal !== undefined ||
    timeline.handPlayback === true ||
    session !== undefined;
  /** 1 度だけ流す図が止まる時刻 (最後の段の止め絵) */
  let lastStill = timeline.stills[count - 1] ?? 0;
  let born = Date.now();
  /** 置き直してから経った、時刻の表の秒。流す速さの倍率を掛ける (#3568) */
  const elapsed = (): number => ((Date.now() - born) / 1000) * speed;
  let marked: readonly Rect[] = [];

  /** 置いた図の段ごとの組 (`data-dg-only` に段の番号を持つ要素)。図を置いた時に 1 度だけ集め、段を送るたびに図の中を全てたどらない (#3912) */
  let only: Element[] = [];
  /** 印刷の形で並べる段ごとの止め絵の束 (#3956) と、作る時を待つ見張りを外す処理 */
  let stills: HTMLElement | undefined;
  let stopStills: (() => void) | undefined;
  /** 今の図を写して段ごとの止め絵の束を作り、図のすぐ後ろ (札の層の前) に置く。HTML で描く表は止め絵を持たない */
  const makeStills = (): void => {
    if (stills || gone || !svg || htmlKind) return;
    const times = steps.map((_, i) => (timeline.stills[i] ?? timeline.steps[i]?.start ?? 0) / speed);
    stills = drawStills(doc, svg as SVGSVGElement, steps, times, (i) => stepNo(i, count));
    frame.insertBefore(stills, svg.nextSibling);
    frame.dataset.stills = "";
  };
  /** 印刷の後に止め絵を外し、画面の頁に図の写しを残さない */
  const dropStills = (): void => {
    stills?.remove();
    stills = undefined;
    delete frame.dataset.stills;
  };
  /** 図を替えた時は、前の図から作った止め絵を外し、印刷の時を見張り直す */
  const armStills = (): void => {
    dropStills();
    stopStills?.();
    stopStills = whenPrinting(win, makeStills, dropStills);
  };
  /**
   * 段ごとの組 (持ち主ごとのカードの図、#3846) の見え方。
   * 止めている間は今の段の組だけを見せてほかの組に `hidden` を付け、流している間は隠さずに図の動きに任せる
   */
  const showOnly = (): void => {
    for (const part of only) part.toggleAttribute("hidden", !playing && part.getAttribute("data-dg-only") !== String(step));
  };

  /**
   * 渡された四角を点線で囲む。寄って追う図では窓の中身と一緒に動く所に置き、止めて見せる図では図の上に置く。
   * 囲みは字の四角より `LOOK.mark.pad` だけ広げ、字の縁に線が掛からないようにする
   */
  const drawMarks = (): void => {
    // HTML で描く表は図の座標を持たないので、点線の四角を描かない
    if (!svg || htmlKind) return;
    for (const old of svg.querySelectorAll(".dg-spots")) old.remove();
    if (marked.length === 0) return;
    const M = LOOK.mark;
    const group = doc.createElementNS(SVG_NS, "g");
    group.setAttribute("class", "dg-spots");
    for (const r of marked) {
      const rect = doc.createElementNS(SVG_NS, "rect");
      rect.setAttribute("class", "dg-spot");
      rect.setAttribute("x", String(r.x - M.pad));
      rect.setAttribute("y", String(r.y - M.pad));
      rect.setAttribute("width", String(r.w + M.pad * 2));
      rect.setAttribute("height", String(r.h + M.pad * 2));
      rect.setAttribute("rx", String(partRadius(palette.corner, M.radius)));
      group.append(rect);
    }
    (svg.querySelector('g[clip-path^="url(#dg-vp-"] > g.dg-a') ?? svg).append(group);
  };

  /** 配管の図の拡大の度合い (#3418)。1 が拡大していない図 */
  let zoom = 1;
  // 見る人が図を送るか拡大と縮小をした後は、段が進んでも枠を関係者の所へ送らない。段を選ぶか、流し始めるか、最初へ戻すと送り直す (Tracelyth #183)
  let held = false;
  // キャンバス式の窓 (`canvas`) で、窓の左上から見た図の左上の位置の逆向き。図を左へ動かすと増える (Tracelyth #197)
  let viewX = 0;
  let viewY = 0;
  /** 段へ寄せる動きの、次の絵を頼んだ番号。動いていない時は 0 */
  let tween = 0;
  /**
   * 拡大していない配管の図の幅 (px) と、読める大きさで始める図 (`zoom: "readable"`) の拡大の度合い (#3418、#3450、#3483、#3721)。
   * 決め方は配管の図にしか要らないので配管の図の塊が持ち (`pipe-player.ts`)、配管の図を描けた後に登録簿から引く。最初に読む量に入れないため (#3721)。
   * 配管の図でない図は拡大しない
   */
  const baseWidth = (): number =>
    kindParts("pipe", lang).pipeBaseWidth(rendered.layout as PipeLayout, frameWidth(), options);
  const readableZoom = (): number =>
    isPipe
      ? kindParts("pipe", lang).pipeReadableZoom(
          rendered.layout as PipeLayout,
          frameWidth(),
          options,
        )
      : ZOOM.min;
  /** 「−」で小さくできる下限。`minZoom` を渡した時は始めの大きさより小さくできる (Tracelyth #179) */
  const lowest = typeof options.minZoom === "number" && options.minZoom > 0 && options.minZoom < ZOOM.min ? options.minZoom : ZOOM.min;
  /** 置き直す前の図で選んでいた拡大の度合い。`startZoom` を渡した時はその度合いで始め、枠の幅が変わっても戻さない (Tracelyth #181) */
  const kept = typeof options.startZoom === "number" && Number.isFinite(options.startZoom) && options.startZoom > 0;
  zoom = kept ? Math.min(ZOOM.max, Math.max(lowest, options.startZoom as number)) : readableZoom();
  /** 置いた図の幅 (px)。配管の図は拡大の度合いを掛ける */
  const shownWidth = (): number => (isPipe ? baseWidth() * zoom : rendered.layout.width);
  /** 図の座標を、置いた図の px にする倍率 */
  const scale = (): number => shownWidth() / rendered.layout.width;
  /** 横に送るか (#3398)。置いた配管の図が枠より広い時だけ、縮めずに枠の中を横に送る。拡大して枠より広くなった図も送る (#3418) */
  const pans = (): boolean => isPipe && shownWidth() > frameWidth() + 0.5;
  /** 置いた図の高さ (px) */
  const shownHeight = (): number => (shownWidth() * rendered.layout.height) / rendered.layout.width;
  // 600px 以上の枠では、`canvas` を渡した配管の図をキャンバス式の窓に置く。狭い枠は今までどおり枠を送る (Tracelyth #197)
  const canvasOn = (): boolean => options.canvas === true && isPipe && frameWidth() >= ZOOM.fit;
  /** 枠が今キャンバス式の窓か */
  const inCanvas = (): boolean => frame.dataset.dragon === "canvas";
  /** キャンバス式の窓の中の図を、今の位置へ動かす */
  const paint = (): void => {
    if (svg) svg.style.transform = `translate(${px(-viewX)},${px(-viewY)})`;
  };
  /** 段へ寄せる動きを止める */
  const stopTween = (): void => {
    if (tween) win?.cancelAnimationFrame?.(tween);
    tween = 0;
  };
  // 図を窓の外へ全部は出さない。図の端を縦横それぞれ 64px は窓に残す
  const keepIn = (left: number, top: number): [number, number] => {
    const vw = frame.clientWidth;
    const vh = frame.clientHeight;
    const keepX = Math.min(CANVAS.keep, shownWidth());
    const keepY = Math.min(CANVAS.keep, shownHeight());
    return [
      vw > 0 ? Math.min(shownWidth() - keepX, Math.max(keepX - vw, left)) : left,
      vh > 0 ? Math.min(shownHeight() - keepY, Math.max(keepY - vh, top)) : top,
    ];
  };
  /** キャンバス式の窓の中の図を、窓の左上から見て (`left`, `top`) の所が窓の左上に来るよう動かす。`smooth` なら滑らかに動かす */
  const moveView = (left: number, top: number, smooth: boolean): void => {
    stopTween();
    const [x, y] = keepIn(left, top);
    if (!smooth || typeof win?.requestAnimationFrame !== "function") {
      viewX = x;
      viewY = y;
      paint();
      return;
    }
    const fromX = viewX;
    const fromY = viewY;
    const begin = win.performance.now();
    const tick = (t: number): void => {
      const p = Math.min(1, Math.max(0, (t - begin) / CANVAS.ms));
      const eased = 1 - (1 - p) ** 3;
      viewX = fromX + (x - fromX) * eased;
      viewY = fromY + (y - fromY) * eased;
      paint();
      tween = p < 1 ? win.requestAnimationFrame(tick) : 0;
    };
    tween = win.requestAnimationFrame(tick);
  };
  /** 全体の線を、枠が図のどこを見ているかに合わせる */
  const follow = (): void => {
    if (inCanvas()) return;
    const total = shownWidth();
    thumb.style.left = `${(frame.scrollLeft / total) * 100}%`;
    thumb.style.width = `${(Math.min(frameWidth(), total) / total) * 100}%`;
  };
  /**
   * 一続きの範囲 `[x, x + size)` を、幅 `view` の窓に入れる送り位置。入らない時は真ん中を窓の真ん中に置き、`start` が真なら範囲の頭を窓の頭に置く。
   * `total` は送れる全体の長さ
   */
  const reach = (x: number, size: number, view: number, total: number, start = false): number => {
    const middle = x + size / 2 - view / 2;
    const fits = size <= view ? Math.min(Math.max(middle, x + size - view), x) : start ? x : middle;
    return Math.round(Math.min(Math.max(0, fits), Math.max(0, total - view)));
  };
  // 寄る所が窓に入っていれば動かさず、外れた分だけ動かす。窓より広い寄る所は始まりの端を窓の端に合わせる。真ん中へ寄せると、窓より少し広い図が両端の人を切って始まる (Tracelyth #230)
  const into = (x: number, size: number, view: number, total: number, at: number): number => {
    if (size > view) return reach(x, size, view, total, true);
    const from = Math.min(Math.max(0, at), Math.max(0, total - view));
    const left = x < from ? x : x + size > from + view ? x + size - view : from;
    return Math.round(Math.min(Math.max(0, left), Math.max(0, total - view)));
  };
  /**
   * 今の段に関わる関係者の所へ送る。関わる関係者が枠に収まる時は全員を枠に入れ、収まらない時は真ん中を枠の真ん中に置く。
   * 読める大きさで始めた狭い枠では、真ん中に置くとどの関係者の名前も枠に入らないので、左の端の関係者を枠の左に置く (#3483)。
   * 拡大して縦にも送る図は、縦も同じく送る (#3418)。流している時は滑らかに送り、動きを嫌う設定と止めて送る時は一度に送る
   */
  const panTo = (): void => {
    // キャンバス式の窓は、今の段の寄る所が窓に入るよう図を動かす。窓より狭い図は横の真ん中に、窓より低い図は縦の真ん中に置く (Tracelyth #205)
    if (inCanvas()) {
      if (held) return;
      const k = scale();
      const focus = (rendered.layout as { focus?: (Rect & { step: number })[] }).focus?.find((f) => f.step === step);
      const vw = frame.clientWidth;
      const vh = frame.clientHeight;
      const tw = shownWidth();
      const th = shownHeight();
      const left = tw <= vw ? (tw - vw) / 2 : focus ? into(focus.x * k, focus.w * k, vw, tw, viewX) : Math.min(Math.max(0, viewX), tw - vw);
      const top = th <= vh ? (th - vh) / 2 : focus ? into(focus.y * k, focus.h * k, vh, th, viewY) : Math.min(Math.max(0, viewY), th - vh);
      moveView(left, top, playing && !reduce);
      return;
    }
    if (frame.dataset.dragon !== "pan") return;
    if (held) {
      follow();
      return;
    }
    const k = scale();
    const focus = (rendered.layout as { focus?: (Rect & { step: number })[] }).focus?.find((f) => f.step === step);
    if (focus) {
      const left = reach(focus.x * k, focus.w * k, frameWidth(), shownWidth(), readableZoom() > ZOOM.min);
      const tall = zoom > ZOOM.min && frame.clientHeight > 0;
      const top = tall ? reach(focus.y * k, focus.h * k, frame.clientHeight, frame.scrollHeight) : frame.scrollTop;
      if (playing && !reduce && typeof frame.scrollTo === "function") frame.scrollTo({ left, top, behavior: "smooth" });
      else {
        frame.scrollLeft = left;
        frame.scrollTop = top;
      }
    }
    follow();
  };
  /** 拡大の度合いの札と、拡大と縮小の釦を押せるかを今の度合いに合わせる */
  const showZoom = (): void => {
    zoomLevel.textContent = `${Math.round(zoom * 100)}%`;
    zoomOutButton.disabled = zoom <= lowest;
    zoomInButton.disabled = zoom >= ZOOM.max;
  };
  /**
   * 置いた図を、枠の幅に合わせて横に送る形か縮めて収める形にする。
   * 配管の図は拡大の度合いを掛けた幅で置き、図が枠より広い間は横に送る枠 (`pan`)、収まる間は拡大する枠 (`zoom-frame`) と名乗る (#3418)。
   * 拡大した図は枠の高さを拡大していない図の高さに保ち、枠の中を縦にも送る。置いた頁が枠の高さを決める時は頁の高さに任せる。
   * 読める大きさで始める図は、枠を読める大きさの度合いの図の高さまで伸ばし、その度合いまでは縦に送らない (#3483)
   */
  const settle = (): void => {
    if (!svg) return;
    const canvas = canvasOn();
    if (isPipe && !canvas) {
      frame.setAttribute("tabindex", "0");
      frame.setAttribute("role", "region");
      frame.setAttribute("aria-label", words.scrollFrame(rendered.diagram.title));
    } else {
      frame.removeAttribute("tabindex");
      frame.removeAttribute("role");
      frame.removeAttribute("aria-label");
    }
    if (isPipe) {
      const wide = pans();
      frame.dataset.dragon = canvas ? "canvas" : wide ? "pan" : "zoom-frame";
      svg.style.width = px(shownWidth());
      const tall = baseWidth() * Math.min(zoom, readableZoom());
      // キャンバス式の窓の高さは置いた頁が決める
      if (zoom > ZOOM.min && !options.fitHeight && !canvas) frame.style.height = px((tall * rendered.layout.height) / rendered.layout.width);
      else frame.style.removeProperty("height");
      if (zoom > ZOOM.min) frame.dataset.zoomed = "";
      else delete frame.dataset.zoomed;
      if (!wide || canvas) overview.remove();
      else if (!overview.isConnected) frame.after(overview);
      // キャンバス式の窓をやめた枠は、動かした図を元の位置へ戻す
      if (canvas) paint();
      else if (svg.style.transform) {
        stopTween();
        viewX = 0;
        viewY = 0;
        svg.style.removeProperty("transform");
      }
      showZoom();
      return;
    }
    delete frame.dataset.dragon;
    svg.style.removeProperty("width");
    if (
      !detail &&
      isSvgFigure(svg) &&
      rendered.fitContents &&
      design.type &&
      options.compactPaper === undefined
    ) {
      const narrow = frame.clientWidth > 0 && frame.clientWidth < DETAIL_SCROLL.narrow;
      const readable = narrow ? readableWidth(svg, design.type.name) : 0;
      fitReadablePane(frame, readable, narrow && readable > frame.clientWidth);
    }
    if (!htmlKind) fitAsyncWires(svg);
    overview.remove();
  };
  /**
   * 配管の図を度合い `target` に拡大する (#3418)。度合いは `ZOOM.min` から `ZOOM.max` に収める。
   * `at` (画面の座標) を渡すと、その点に在る図の所を同じ点に残し、渡さなければ枠の真ん中を残す
   */
  const zoomTo = (target: number, at?: { x: number; y: number }): void => {
    if (!isPipe || !svg) return;
    const next = Math.min(ZOOM.max, Math.max(lowest, target));
    const ratio = next / zoom;
    if (ratio === 1) return;
    held = true;
    const box = frame.getBoundingClientRect();
    // キャンバス式の窓は、指した所の下の図の点を動かさずに拡大と縮小する (Tracelyth #197)
    if (inCanvas()) {
      const cx = at ? at.x - box.left - frame.clientLeft : frame.clientWidth / 2;
      const cy = at ? at.y - box.top - frame.clientTop : frame.clientHeight / 2;
      const px = viewX + cx;
      const py = viewY + cy;
      stopTween();
      zoom = next;
      settle();
      moveView(px * ratio - cx, py * ratio - cy, false);
      options.onZoom?.(zoom);
      return;
    }
    const ax = at ? at.x - box.left : frame.clientWidth / 2;
    const ay = at ? at.y - box.top : frame.clientHeight / 2;
    // 枠より狭い図は真ん中に置くので、図の左の端と枠の左の端の間を除いて図の中の点を求める
    const inset = (): number => Math.max(0, (frame.clientWidth - shownWidth()) / 2);
    const x = frame.scrollLeft + ax - inset();
    const y = frame.scrollTop + ay;
    zoom = next;
    settle();
    frame.scrollLeft = Math.max(0, inset() + x * ratio - ax);
    frame.scrollTop = Math.max(0, y * ratio - ay);
    follow();
    // 置いた側へ新しい拡大の度合いを知らせる。置き直す時に `startZoom` で渡し返せる (Tracelyth #181)
    options.onZoom?.(zoom);
  };

  /**
   * 動きの変数を付けた図を置き、動きの時計を最初から数え直す。
   * `markup` を渡した時は描き直した新しい図に替え、渡さない時は今の図をそのまま使う。
   * 段を送るたびに図を写して置き直すと、大きな図では写す手間が段の送りの大半を占める (#3445)
   */
  const place = (markup?: string): void => {
    let next: SVGSVGElement | HTMLElement | null;
    if (markup !== undefined) {
      const holder = doc.createElement("div");
      holder.innerHTML = styles ? styles.markup(markup) : markup;
      // HTML で描く種類 (判定の表、#3879) は、描いた HTML の根を図として置く。中の絵柄の svg を図と取り違えない
      next = htmlKind ? (holder.firstElementChild as HTMLElement | null) : holder.querySelector("svg");
    } else {
      next = svg;
    }
    if (!next) return;
    // 図を替えた時だけ、図の中を全てたどる読み上げの属性と点線の四角を付け直す。同じ図ではどちらも変わらない (#3445)
    const fresh = next !== svg;
    if (fresh) {
      // 箱の飛び先 (#3199) の link を持つ図を隠すと、Tab で押せる link が読み上げから消える。
      // その図は名前を残した group として読ませ、link の無い図は段の一覧に読ませて図を隠す (#3329)
      // 札で見せる図 (#3877) の印の付いた箱も押せる物なので、同じく group として読ませ、箱を Tab で選んで開けるようにする。
      // 描き直すと箱の位置が替わるので、開いた札は閉じる
      notes?.close();
      // 止めて見せる図の元の幅を、図の幅の上限として渡す (#3934)。HTML の表は幅を持たない
      if (isSvgFigure(next)) next.style.setProperty("--dg-w", `${next.getAttribute("width")}px`);
      for (const box of next.querySelectorAll("[data-note]")) {
        box.setAttribute("tabindex", "0");
        // 判定の表の押せる見出しのセル (#3890) は、表の見出しとして読ませたまま、押すと札が開くことだけを伝える
        if (box.tagName === "TH") {
          box.setAttribute("aria-haspopup", "dialog");
          continue;
        }
        const name = rendered.layout.noteCards?.find((note) => note.box === box.getAttribute("data-note"))?.name ?? "";
        box.setAttribute("role", "button");
        box.setAttribute("aria-label", words.openNote(name));
      }
      // HTML の表は読み上げの道具が行と列で読めるので、隠さない (#3879)
      if (htmlKind) {
        next.removeAttribute("aria-hidden");
      } else if (next.querySelector("a[href],[data-note]")) {
        next.removeAttribute("aria-hidden");
        next.setAttribute("role", "group");
      } else {
        next.setAttribute("aria-hidden", "true");
        next.removeAttribute("role");
        next.removeAttribute("aria-label");
      }
    }
    // 図の動きは実の秒で回るので、1 周の秒 (`--T`) と動きの位置 (`--at`) を流す速さで割って渡す (#3568)
    next.style.setProperty("--T", `${timeline.total / speed}s`);
    next.style.setProperty("--at", String(at / speed));
    next.style.setProperty("--play", playing ? "running" : "paused");
    next.dataset.motion = playing ? "play" : "still";
    if (svg && fresh) svg.replaceWith(next);
    else if (!svg) frame.append(next);
    svg = next;
    if (fresh && !htmlKind)
      detail?.attachPlayback(next as SVGSVGElement, rendered.layout, timeline);
    if (fresh) only = [...next.querySelectorAll("[data-dg-only]")];
    if (fresh) armStills();
    rewindAnimations(next);
    born = Date.now();
    if (fresh) drawMarks();
    // HTML で描く表は、置き直した表にも今の段までの列を照らす
    if (htmlKind) htmlKind.show(next, step);
    else {
      controls?.fit(frame, next as SVGSVGElement);
      controls?.mark(next as SVGSVGElement, step);
    }
    showOnly();
    settle();
    panTo();
  };
  /** 寄って追う図は枠の幅で描き直す。手描きの線を選んだ時は、止めて見せる図 (`rendered.svg`) と同じく描き替える (#3643) */
  const following = (): string =>
    withDesign(options.design, () => {
      const svg = drawSvg(rendered.diagram, rendered.layout, timeline, palette, rendered.theme, {
        width,
        ...(height === undefined ? {} : { height }),
        ...(visible === undefined ? {} : { visible }),
        lang,
      });
      return drawLines(svg, options.line, lang);
    });
  const markup = (): string => (mode === "follow" ? following() : rendered.svg);

  const now = (): number => (playing ? (at + elapsed()) % timeline.total : at);
  const stepAt = (t: number): number => {
    let found = 0;
    timeline.steps.forEach((span: Span, i) => {
      if (span.start <= t) found = i;
    });
    return found;
  };
  const show = (): void => {
    if (gone) return;
    const current = steps[step];
    const overviewShowing = !playing && at >= lastStill;
    if (singleControl) {
      say.toggleAttribute("data-overview", overviewShowing);
      if (externalControls) no.style.visibility = overviewShowing ? "hidden" : "";
    }
    no.textContent = stepNo(step, count);
    const inline = Boolean(design.surface && svg?.hasAttribute("data-step-title-inside"));
    const outside = options.titleOutside && current?.title === rendered.diagram.title;
    if (design.surface) {
      title.hidden = (inline && !singleControl) || Boolean(outside);
      body.hidden = inline || !(options.description ?? design.description);
      say.hidden = title.hidden && body.hidden;
    } else
      say.hidden = !(options.description ?? (design.description || Boolean(current?.body?.trim())));
    if (singleControl && current?.title && !outside) say.hidden = false;
    title.textContent = current?.title ?? "";
    body.textContent = current?.body ?? "";
    if (showPlayback)
      paintPlayback(toggleButton, words, playing, !overviewShowing, singleControl, iconOf);
    if (!showPlayback && overviewShowing) say.hidden = true;
    panTo();
    if (svg && htmlKind) htmlKind.show(svg, step);
    else if (svg) controls?.mark(svg as SVGSVGElement, step);
    showOnly();
    calls?.show(rendered.diagram, step);
    // 段が替わると箱の位置と中身が替わるので、開いた札を閉じる (#3877)
    notes?.stepped(step);
    options.onStep?.(step);
  };
  const restart = (t: number, play: boolean): void => {
    if (gone) return;
    if (detail) {
      detail.close();
      frame.hidden = !play && t >= lastStill;
      detail.show(frame.hidden);
    }
    at = t;
    playing = play;
    place();
    show();
  };
  const go = (target: number): void => {
    if (gone) return;
    held = false;
    step = Math.min(count - 1, Math.max(0, target));
    const span = timeline.steps[step] as Span;
    restart(playing ? span.start : (timeline.stills[step] ?? span.start), playing);
  };

  /**
   * 流し始める。1 度だけ流す図が最後の段の止め絵まで来ていれば、最初の段から流し直す。
   * 配管の図と配管の見た目の時系列図は、止め絵からはその段の始まりから流す (Tracelyth #99)
   */
  const resume = (): void => {
    if (gone) return;
    if ((detail || singleControl || initialOverview) && at >= lastStill) {
      if (!reduce) {
        step = 0;
        restart(0, true);
      }
      return;
    }
    ({ step, at } = resumeFrom(at, step, timeline, once, fromStill));
    held = false;
    restart(at, true);
  };

  /**
   * 試す図の今の原本の最後に段 `added` を足して描き直し、足した段へ移る。
   * 動きを嫌う設定では足した段の止め絵で止め、そうでなければ足した段を流して、その段の止め絵で止める。
   * 描けない原本になる時は段を足さずに訳を出し、偽を返す
   */
  const add = (added: Step): boolean =>
    session ? set([...session.steps, added], session.steps.length) : false;

  /**
   * 試す図の今の原本の段を `nextSteps` に差し替えて描き直す (舞台、#3593)。`from` を渡した時はその段へ移って流し、最後の段の止め絵で止める。
   * 渡さない時と動きを嫌う設定では最後の段の止め絵で止める。描けない原本になる時は段を替えずに訳を出し、偽を返す
   */
  const set = (nextSteps: Step[], from?: number): boolean => {
    if (!session || !controls) return false;
    const next = keepParsed(session, { ...session, steps: nextSteps });
    let drawn: Rendered;
    try {
      // 足した後も今の枠の幅で並べる。狭い枠で縦に組んだ形のまま描き直す (#3366)
      drawn = renderDiagram(next, { ...options, width: frameWidth() });
    } catch (error) {
      controls.refuse(error instanceof Error ? error.message : String(error));
      return false;
    }
    session = next;
    source = next;
    rendered = drawn;
    timeline = drawn.timeline;
    steps = drawn.diagram.steps;
    count = steps.length;
    lastStill = timeline.stills[count - 1] ?? 0;
    for (const room of text.querySelectorAll(".dg-room")) room.remove();
    drawRooms(doc, text, steps);
    fillList();
    width = frameWidth();
    height = frameHeight();
    visible = overviewHeight();
    mode = viewOf(width, height);
    controls.update(drawn.layout as TryLayout);
    controls.arrange(mode, width);
    const begin = from === undefined ? count - 1 : Math.min(count - 1, Math.max(0, from));
    playing = !reduce && from !== undefined;
    step = playing ? begin : count - 1;
    const span = timeline.steps[step] as Span;
    at = playing ? span.start : (timeline.stills[step] ?? span.start);
    place(markup());
    show();
    if (drawn.layout.presentation) installDetail();
    return true;
  };

  /**
   * 配管の図の畳んだ箱を押した時に、その `[fold]` の呼び出し `call` の内側の段を開いて描き直す (#3389)。
   * 段が増えるので段の一覧と語りを作り直し、開いた最初の内側の段の止め絵で止める
   */
  const unfold = (call: number): void => {
    if (!Number.isInteger(call) || open.includes(call)) return;
    const folded = (rendered.diagram.pipe?.folds ?? []).find((f) => f.call === call);
    open = [...open, call];
    rendered = renderDiagram(source, pipeOptions(measuredWidth()));
    timeline = rendered.timeline;
    steps = rendered.diagram.steps;
    count = steps.length;
    lastStill = timeline.stills[count - 1] ?? 0;
    for (const room of text.querySelectorAll(".dg-room")) room.remove();
    drawRooms(doc, text, steps);
    fillList();
    width = frameWidth();
    height = frameHeight();
    visible = overviewHeight();
    mode = viewOf(width, height);
    step = Math.min(count - 1, folded?.step ?? step);
    playing = false;
    at = timeline.stills[step] ?? 0;
    place(markup());
    show();
  };

  /**
   * 札で見せる図 (#3877) の箱の札。札の層は図の後ろに置き、頁が `svg` を探すと図を見つけるようにする。
   * 札の層を作る処理を持たない軽い入口では、後から読み終わった時に置く。置く前に外した図には置かない
   */
  let notes: NoteCards | undefined;
  let gone = false;
  controls?.arrange(mode, width);
  place(markup());
  show();
  const installDetail = () => {
    const mount = detailMenu();
    if (
      mount &&
      detailKind &&
      typeof doc.createElementNS("http://www.w3.org/2000/svg", "svg").getBBox === "function"
    ) {
      detail?.destroy();
      const picture =
        page?.overview ??
        drawOverview(source, {
          ...options,
          theme: rendered.theme,
          palette: rendered.palette,
        });
      detail = mount(root, picture, detailKind, kind.imageNumbering, lang, styles, options.menu, {
        followJudgeCase: (cell) => followScene(cell),
        ...(rendered.fitContents && design.type && options.compactPaper === undefined
          ? { scroll: { viewport: frame, nameSize: design.type.name } }
          : {}),
        open: () => {
          const t = now();
          if (playing) step = stepAt(t);
          restart(t, false);
          frame.hidden = true;
          detail?.show(true);
        },
        close: () => {
          frame.hidden = !playing && at >= lastStill;
          detail?.show(frame.hidden);
        },
      });
      if (isSvgFigure(svg)) detail.attachPlayback(svg, rendered.layout, timeline);
      if (controls && rendered.layout.presentation) detail.footer(controls.tools);
      if (rendered.fitContents) root.dataset.detailFit = "";
      frame.hidden = !playing && at >= lastStill;
      detail.show(frame.hidden);
    }
  };
  const lazyDetail =
    detailKind &&
    !detailMenu() &&
    typeof doc.createElementNS("http://www.w3.org/2000/svg", "svg").getBBox === "function";
  let cancelDetailIdle: (() => void) | undefined;
  let firstClick: MouseEvent | undefined;
  let firstTarget: Element | undefined;
  let loadingDetail = false;
  const openWhenReady = () => {
    if (gone || detail || loadingDetail) return;
    loadingDetail = true;
    void loadDetailMenu().then(
      () => {
        loadingDetail = false;
        if (gone) return;
        root.removeEventListener("click", firstDetailClick, true);
        installDetail();
        delete root.dataset.detailPending;
        const event = firstClick;
        const target = firstTarget;
        firstClick = undefined;
        firstTarget = undefined;
        if (event && target) detail?.openAt(event.clientX, event.clientY, target);
      },
      () => {
        loadingDetail = false;
        delete root.dataset.detailPending;
        firstClick = undefined;
        firstTarget = undefined;
      },
    );
  };
  function firstDetailClick(event: MouseEvent): void {
    if (
      !(event.target instanceof Element) ||
      !event.target.closest("svg") ||
      event.target.closest("a[href]")
    )
      return;
    firstClick = event;
    firstTarget = event.target;
    event.preventDefault();
    event.stopImmediatePropagation();
    openWhenReady();
  }
  if (lazyDetail && win) {
    root.dataset.detailPending = "";
    root.addEventListener("click", firstDetailClick, true);
    if (typeof win.requestIdleCallback === "function") {
      const idle = win.requestIdleCallback(openWhenReady);
      cancelDetailIdle = () => win.cancelIdleCallback(idle);
    } else {
      const idle = win.setTimeout(openWhenReady);
      cancelDetailIdle = () => win.clearTimeout(idle);
    }
  } else installDetail();
  const info = rendered.diagram.info ?? [];
  let cancelLogoIdle: (() => void) | undefined;
  if (win && info.length && typeof win.requestAnimationFrame === "function") {
    const frame = win.requestAnimationFrame(() => {
      const load = () => {
        if (gone) return;
        void requestInfoLogos(doc, info)?.then(
          () => {
            if (!gone) detail?.refreshLogos();
          },
          () => {},
        );
      };
      if (typeof win.requestIdleCallback === "function") {
        const idle = win.requestIdleCallback(load);
        cancelLogoIdle = () => win.cancelIdleCallback(idle);
      } else {
        const idle = win.setTimeout(load, 0);
        cancelLogoIdle = () => win.clearTimeout(idle);
      }
    });
    cancelLogoIdle = () => win.cancelAnimationFrame(frame);
  }
  if ((rendered.layout.noteCards ?? []).length > 0)
    withNoteCards((made) => {
      if (gone) return;
      notes = made(doc, frame, row, rendered.layout, words);
      if (!notes) return;
      // 札の層は段ごとの止め絵の後ろに置き、印刷の形で札を全ての止め絵の下に並べる (#3956)
      frame.insertBefore(notes.layer, (stills ?? svg)?.nextSibling ?? null);
      root.dataset.notes = "";
    });
  if (controls) frame.append(controls.layer);

  const timer = win?.setInterval(() => {
    if (!playing) return;
    // 1 度だけ流す図は、1 周の中の時刻に直す前の経った時間で最後の段の止め絵まで来たかを見る
    if ((once || detail) && at + elapsed() >= lastStill) {
      step = count - 1;
      restart(lastStill, false);
      return;
    }
    const s = stepAt(now());
    if (s !== step) {
      step = s;
      show();
    }
  }, LOOK.player.clock * 1000);
  const onPrev = (): void => go(step - 1);
  const onNext = (): void => go(step + 1);
  const onToggle = (): void => {
    if (!playing) return resume();
    const t = now();
    step = stepAt(t);
    restart(t, false);
  };
  /** 段 1 へ戻す。流す時は時刻 0 から流し、止める時は時刻 `still` で止める */
  const toStart = (play: boolean, still: number): void => {
    if (gone) return;
    held = false;
    step = 0;
    restart(play ? 0 : still, play);
  };
  /**
   * 最初の段へ戻る。流していれば最初の段から流し直し、止めていれば段 1 の止め絵で止める (#3398)。
   * 配管の図と配管の見た目の時系列図は、止めていれば段 1 の始まりへ戻す。段 1 の止め絵へ戻すと、段 1 で変わった後の値が出る (Tracelyth #131)
   */
  const onRestart = (): void => toStart(playing, fromStill ? startOf() : (timeline.stills[0] ?? 0));
  // 手で横に送った時も、全体の線を見ている所に付ける
  const onPan = (): void => follow();
  // 段の番号を押すとその段へ移る。試す図のブロックの中のチップを押すと、書き換える欄を出す
  /**
   * 判定の表の例の行 `row` が名指す場面を追う (#3892)。押した行に印を付けてほかの行の印を外し、場面の名前を図の外へ知らせる。
   * 知らせ (`dragon-scene`) は影の根を越えて頁まで上り、説明の頁が同じ問いの節の場面の図へ渡す
   */
  const followScene = (row: Element): void => {
    const caseIndex = row.getAttribute("data-case");
    for (const other of row.closest('[data-dragon="judge"]')?.querySelectorAll("[data-follow]") ??
      []) {
      if (caseIndex !== null && other.getAttribute("data-case") === caseIndex) {
        other.setAttribute("aria-current", "true");
      } else other.removeAttribute("aria-current");
    }
    row.setAttribute("aria-current", "true");
    const Custom = win?.CustomEvent ?? CustomEvent;
    row.dispatchEvent(new Custom("dragon-scene", { bubbles: true, composed: true, detail: { scene: row.getAttribute("data-follow") ?? "" } }));
  };
  /** 場面を追う例の行を Enter か空白で押す (#3892) */
  const onFollowKey = (event: KeyboardEvent): void => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const row = (event.target as Element | null)?.closest?.("[data-follow]");
    if (!row || row !== event.target) return;
    event.preventDefault();
    followScene(row);
  };
  const onFigure = (event: Event): void => {
    const chip = controls ? (event.target as Element | null)?.closest?.("[data-chip]") : null;
    if (chip) {
      controls?.pick(chip.getAttribute("data-chip") ?? "", step);
      return;
    }
    // 札で見せる図 (#3877)。閉じるのアイコンで閉じ、札の中を押しても段を移らず、印の付いた箱を押すとその箱の札を開く
    if (notes) {
      const target = event.target as Element | null;
      if (target?.closest?.('[data-dragon="note-close"]')) {
        notes.close();
        return;
      }
      if (target?.closest?.('[data-dragon="note-card"]')) return;
      const noted = target?.closest?.("[data-note]");
      if (noted) {
        notes.open(noted.getAttribute("data-note") ?? "", noted, step);
        return;
      }
    }
    // 判定の表の場面を追う例の行 (#3892)。名前のセルより右を押した時だけ追い、名前のセルは札を開く
    const followed = (event.target as Element | null)?.closest?.("[data-follow]");
    if (followed && !(event.target as Element).closest?.('[data-dragon="judge-case"]')) {
      followScene(followed);
      return;
    }
    const fold = (event.target as Element | null)?.closest?.("[data-pipe-fold]");
    if (fold) {
      unfold(Number(fold.getAttribute("data-pipe-fold")));
      return;
    }
    const target = (event.target as Element | null)?.closest?.("[data-step]");
    const s = target ? Number(target.getAttribute("data-step")) : Number.NaN;
    if (Number.isInteger(s)) go(s);
  };
  // 見る人が送った後は、段が進んでも枠を関係者の所へ送らない (Tracelyth #183)。図の外で送った時に置いた側が呼ぶ `hold` も同じ処理を使う
  const hold = (): void => {
    if (gone) return;
    held = true;
  };
  const onPlaybackKey = playbackKeys(onPrev, onNext, onRestart);
  if (showPlayback) root.addEventListener("keydown", onPlaybackKey);
  if (showPlayback && externalControls) playback.addEventListener("keydown", onPlaybackKey);
  if (showPlayback && singleControl) root.tabIndex = 0;
  prevButton.addEventListener("click", onPrev);
  nextButton.addEventListener("click", onNext);
  toggleButton.addEventListener("click", onToggle);
  restartButton.addEventListener("click", onRestart);
  frame.addEventListener("click", onFigure);
  frame.addEventListener("scroll", onPan);
  // 札で見せる図 (#3877) は、Tab で選んだ印の付いた箱を Enter か空白で開き、Escape で閉じる
  const onNoteKey = (event: KeyboardEvent): void => {
    if (!notes) return;
    if (event.key === "Escape") {
      notes.close();
      return;
    }
    if (event.key !== "Enter" && event.key !== " ") return;
    const noted = (event.target as Element | null)?.closest?.("[data-note]");
    if (!noted) return;
    event.preventDefault();
    notes.open(noted.getAttribute("data-note") ?? "", noted, step);
  };
  frame.addEventListener("keydown", onNoteKey);
  frame.addEventListener("keydown", onFollowKey);
  // 配管の図の拡大と縮小と引いて送る動き (#3418) は、配管の図の塊の受け手が受ける。最初に読む量に入れないため (#3720)。
  // キャンバス式の窓 (Tracelyth #197) の中の図の位置は再生の部品が持ち、受け手には窓か否かと、位置を読む口と動かす口を渡す
  const zoomCalls = {
    zoom: () => zoom,
    zoomTo,
    hold,
    follow,
    canvas: { on: inCanvas, view: (): [number, number] => [viewX, viewY], move: moveView, stop: stopTween },
  };
  const unbindZoom = isPipe ? kindParts("pipe", lang).bindPipeZoom(frame, zoomInButton, zoomOutButton, zoomCalls) : undefined;

  // 枠の大きさが変わったら見せ方を選び直す。寄って追う窓は幅 (高さに収める時は高さも、全体図を収める時は見える高さも) で決まるので、変われば描き直す
  const Observer = (win as (Window & { ResizeObserver?: typeof ResizeObserver }) | null)
    ?.ResizeObserver;
  // 隠した枠 (`display: none`) の中では CSS の動きが止まり、見せ直すと動きが最初から数え直す。
  // 枠の幅が 0 から戻った時は今の時刻から置き直し、図の動きを再生の時計に揃える (#3755)
  let laidOut = frame.clientWidth > 0;
  const observer = Observer
    ? new Observer(() => {
        if (detail?.opened && frame.hidden) return;
        const reshown = frame.clientWidth > 0 && !laidOut;
        laidOut = frame.clientWidth > 0;
        const w = frameWidth();
        const h = frameHeight();
        const v = overviewHeight();
        const rearranged = arrange(w);
        // 読める大きさで始める図は、枠の幅が変わって描き直した時に度合いを求め直す。600px 以上へ広がると拡大を外す。
        // 高さだけが変わった時は求め直さず、読み手が拡大した所を残す (#3483)。`startZoom` で始めた度合いも戻さない (Tracelyth #181)
        if (rearranged && options.zoom && !kept) zoom = readableZoom();
        const chosen = viewOf(w, h);
        controls?.arrange(chosen, w);
        if (!rearranged && chosen === mode && (mode === "fixed" || (w === width && h === height && v === visible))) {
          if (reshown) restart(now(), playing);
          else if (svg && !htmlKind) controls?.fit(frame, svg as SVGSVGElement);
          // 枠の幅が変わらない時は送り位置を残す。読み手が引いて動かした所と拡大した所を、高さの変わりで戻さない
          settle();
          follow();
          // キャンバス式の窓の大きさが変わった時は、見る人が動かしていなければ今の段の寄る所へ置き直す (Tracelyth #197)
          if (inCanvas() && !held) panTo();
          return;
        }
        const t = now();
        mode = chosen;
        width = w;
        height = h;
        visible = v;
        at = t;
        place(markup());
      })
    : undefined;
  observer?.observe(frame);

  return {
    get step() {
      return step;
    },
    get playing() {
      return playing;
    },
    get held() {
      return held;
    },
    hold,
    next: onNext,
    prev: onPrev,
    play: () => {
      if (!playing) resume();
    },
    pause: () => {
      if (playing) onToggle();
    },
    goTo: (target: number) => {
      playing = false;
      go(target);
    },
    rewind: () => toStart(false, startOf()),
    setSpeed: (next: number) => {
      const t = now();
      speed = checkSpeed(next);
      restart(t, playing);
    },
    mark: (rects: readonly Rect[]) => {
      if (gone) return;
      marked = rects;
      drawMarks();
    },
    get diagram() {
      // 読み手が足した段を含む今の原本は写しを返し、頁の側が書き換えても再生の部品の原本を変えない
      return session ? (JSON.parse(JSON.stringify(session)) as unknown) : diagram;
    },
    destroy: () => {
      if (gone) return;
      gone = true;
      if (timer !== undefined) win?.clearInterval(timer);
      stopTween();
      observer?.disconnect();
      controls?.destroy();
      root.removeEventListener("keydown", onPlaybackKey);
      if (externalControls) playback.removeEventListener("keydown", onPlaybackKey);
      prevButton.removeEventListener("click", onPrev);
      nextButton.removeEventListener("click", onNext);
      toggleButton.removeEventListener("click", onToggle);
      restartButton.removeEventListener("click", onRestart);
      frame.removeEventListener("click", onFigure);
      frame.removeEventListener("scroll", onPan);
      frame.removeEventListener("keydown", onFollowKey);
      frame.removeEventListener("keydown", onNoteKey);
      stopStills?.();
      notes?.destroy();
      cancelDetailIdle?.();
      cancelLogoIdle?.();
      root.removeEventListener("click", firstDetailClick, true);
      detail?.destroy();
      unbindZoom?.();
      playback.remove();
      root.remove();
    },
  };
}
