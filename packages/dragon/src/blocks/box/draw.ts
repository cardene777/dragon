import { GRID_PLACEMENT } from "../../look/grid-placement";
import { PIPE_PAPER } from "../../look/pipe-paper";
import { paintColorOf } from "../../look/color-role";
import { boxLook, currentDesign, readerParts } from "../../look/design";
/**
 * 箱の描き方 (#3345)。
 *
 * 箱は地と縁の札に名前と下の小さな字を置き、絵柄を持つ箱は名前の上に絵柄を置く。
 * 動く段は縁に色を付け、外側に淡い光を足す。下の小さな字は起きたこと (`note` と `act`) に合わせて書き換わる。
 * 寄って追う時系列図では、窓の上端に名前と下の字の 2 段にした頭の箱を貼る (#3120)。
 * 配管の図の関係者は、丸の名札 (`avatar`) か Contract の箱 (`cabinet`) で描く (#3398)。
 * 配管の図の値の表 (`look/pipe.ts`) は後から読む塊にあるので、この 2 つは寸法と字の形を呼ぶ側から受け取り、表を読まない。
 */
import type { PipeParty } from "../../kinds/pipe/layout";
import type { PIPE_LOOK, PIPE_TYPE } from "../../look/pipe";
import { textWidth } from "../../layout/measure";
import { contentCenter, type Rect, type SceneBox } from "../../layout/scene";
import { LOOK, MOTION, type TextStyle, TYPE } from "../../look/values";
import { HANDWRITTEN_FONT_BOX } from "../../look/typography";
import { frameShape, partRadius } from "../../render/corner";
import { ALWAYS, type Ink, type Shown } from "../../render/ink";
import type { Motion } from "../../render/motion";
import {
  activeKf,
  type Ctx,
  esc,
  nodeAttr,
  r1,
  rangeKf,
  svgIdPart,
  write,
} from "../../render/parts";
import { revealObject, sceneInk } from "../../render/reveal";
import type { Span } from "../../timeline";
import { heldFrames } from "../carry/timing";
import { cs } from "../color/draw";
import { userBlockReader, userBoxOf } from "../../user-blocks";
import { drawsIcon, glyph } from "../icon/draw";

/** 箱の名前 (`name`) と下の字 (`sub`) の基準線の、箱の真ん中からの下がり */
export interface BoxTextY {
  name: number;
  sub: number;
}

/**
 * 図の箱の名前と下の字の基準線を、箱の真ん中からどれだけ下げるか (#3307)。
 * 名前の上の段 (アイコンか置き場の枠) を使う箱が 1 つでもある図は、その段の下に名前を置く高さで全ての箱の名前を揃える。
 * 1 つも無い図は名前を箱の真ん中に置く。置き場の枠はアイコンの無い箱にも同じ段に出るので、真ん中に寄せると名前が枠に重なる。
 * 下の字は名前から同じ間を空けて置き、名前を真ん中に上げた図で下の字だけが下の縁に残らないようにする (#3309)
 */
export const boxTextY = (boxes: readonly { icon?: string; slot?: Rect }[]): BoxTextY =>
  boxes.some((b) => drawsIcon(b.icon) || b.slot !== undefined)
    ? { name: boxLook().nameY, sub: boxLook().subY }
    : { name: boxLook().nameMid, sub: boxLook().subMid };

/** 箱の下の小さな字の移り変わり。`[時刻, 字, class]` の並びで、最初は元の字。 */
export type SubChange = [number, string, string];

/**
 * 箱の下の小さな字。基準線を `y` に置き、起きたことに合わせて書き換わる。
 * `x` は字の真ん中の x で、形を持つ箱は中身を並べる真ん中 (`content`) を渡す (#3520)
 */
export function subLines(
  box: SceneBox,
  m: Motion,
  changes: SubChange[],
  y: number,
  ink?: Ink[],
  x: number = box.cx,
  ctx?: Ctx,
): string {
  const seq: SubChange[] = [[0, box.sub ?? "", "dg-ss"], ...changes];
  const size = ctx?.boxNoteSize;
  const sized = (style: TextStyle): TextStyle => (size ? { ...style, size } : style);
  const css = `${box.solidNote ? "fill:var(--ink);" : ""}${size ? `font-size:${size}px` : ""}`;
  const shade = (text: string) => (css ? text.replace("<text ", `<text style="${css}" `) : text);
  return seq
    .map(([t, text, cls], k) => {
      const next = seq[k + 1]?.[0];
      if (ctx?.paper && changes.length) {
        if (!text) return "";
        const shown: Shown[] = [[t, next ?? ctx.m.finish]];
        const type = sized(cls === "dg-ss" ? TYPE.boxSub : TYPE.boxSubStrong);
        return `<g class="dg-a" style="${sceneInk(ctx, shown)}">${shade(write(ink, cls, x, y, text, type, shown, "middle"))}</g>`;
      }
      const anim =
        k === 0
          ? next === undefined
            ? ""
            : m.until(next - MOTION.untilFade)
          : next === undefined
            ? m.rise(t)
            : m.rise(t, next - MOTION.untilFade);
      if (text === "") return "";
      const shown: Shown[] = [
        [k === 0 ? 0 : t, next === undefined ? Number.POSITIVE_INFINITY : next - MOTION.untilFade],
      ];
      const style = sized(cls === "dg-ss" ? TYPE.boxSub : TYPE.boxSubStrong);
      const drawn = write(ink, cls, x, y, text, style, shown, "middle");
      return `<g${anim ? ` class="dg-a" style="${anim}"` : ""}>${shade(drawn)}</g>`;
    })
    .join("");
}

/** 箱の地と縁。上端 `y` から高さ `h`。動く段 (`act` の間) は縁に色を付け、外側に淡い光を足す。 */
function cardShape(box: SceneBox, ctx: Ctx, y: number, h: number, cls: string, extra = ""): string {
  // 足した箱のブロックの形は、定義を読む処理と一緒に後から読む形の処理が描く (#3520)。読む前は今の箱の形で描く。
  // 手順の図の判断のひし形と本筋に無い箱の点線の縁は、手順の図の部品が渡す縁の描き方が描く (#3561)
  // 今回は通らない箱は、どの種類の図でも縁を点線にする
  const dash = box.off && cls === "dg-st" ? ` stroke-dasharray="${LOOK.flow.dash}"` : "";
  return (
    userBlockReader()?.shapes.draw(box.id, cls, extra, { x: box.x, y, w: box.w, h }) ??
    ctx.frame?.(box, cls, extra, { x: box.x, y, w: box.w, h }, ctx.corner) ??
    frameShape(
      ctx.corner,
      ` class="${cls}"${dash}${extra}`,
      { x: box.x, y, w: box.w, h },
      `<rect class="${cls}" x="${r1(box.x)}" y="${r1(y)}" width="${r1(box.w)}" height="${h}" rx="${boxLook().radius}"${dash}${extra}/>`,
    )
  );
}

function cardFrame(box: SceneBox, ctx: Ctx, act: string | undefined, y: number, h: number): string {
  const rect = (cls: string, extra?: string) => cardShape(box, ctx, y, h, cls, extra);
  const core = rect("dg-st", ` ${ctx.sh}`);
  if (ctx.paper) {
    const appearance = ctx.boxAppearance?.get(box.id);
    if (!appearance) return core;
    const role = box.color;
    const pigment = role === "slate" ? "var(--ink)" : `var(--c-${role})`;
    const fill =
      appearance.fill === "all"
        ? `fill:var(--face-${role},var(--sunk));`
        : appearance.fill === "none"
          ? "fill:var(--surf);"
          : "";
    const border = appearance.border?.color;
    const rim =
      border === "slate" ? "var(--ink)" : border ? `var(--c-${paintColorOf(border)})` : pigment;
    const outline = appearance.border || appearance.color ? `stroke:${rim};` : "";
    const dash = appearance.border?.dashed
      ? `stroke-dasharray:${LOOK.box.borderDash}px ${LOOK.box.borderGap}px;`
      : "";
    const drawn =
      fill || outline || dash ? rect("dg-st", ` ${ctx.sh} style="${fill}${outline}${dash}"`) : core;
    if (appearance.fill === "none" || !appearance.pattern || appearance.pattern === "none")
      return drawn;
    const id = `box-pattern-${ctx.id}-${svgIdPart(box.id)}`;
    const pattern = PIPE_PAPER.pattern;
    const step = pattern.step / (currentDesign().type?.unit ?? 1);
    const art =
      appearance.pattern === "dots"
        ? `<circle cx="${step / 2}" cy="${step / 2}" r="${pattern.dot}" fill="${pigment}" fill-opacity="${pattern.dotOpacity}"/>`
        : `<path d="M${step / 2} -1V${step + 1}" stroke="${pigment}" stroke-width="${pattern.stripe}" stroke-opacity="${pattern.stripeOpacity}"/>`;
    return (
      drawn +
      `<defs><pattern id="${id}" width="${step}" height="${step}" patternTransform="rotate(${pattern.angle})" patternUnits="userSpaceOnUse">${art}</pattern></defs>` +
      rect("dg-box-pattern", ` pointer-events="none" style="fill:url(#${id});stroke:none"`)
    );
  }
  return `${act ? `<g class="dg-a" style="${act}">${rect("dg-halo")}</g>` : ""}${core}${act ? `<g class="dg-a" style="${act}">${rect("dg-on")}</g>` : ""}`;
}

/**
 * 箱。動く段は縁に色を付け、外側に淡い光を足す。下の小さな字は起きたことに合わせて書き換わる。
 * `lit` を渡すと、動く段ではなくその間だけ光らせる (状態遷移図の、運ぶ物が乗っている状態)。
 */
export function card(
  box: SceneBox,
  ctx: Ctx,
  on: number[],
  changes: SubChange[],
  lit?: Span[],
  focused = false,
  centerDescription = false,
): string {
  const B = boxLook();
  const mode = currentDesign().surface?.shortBox;
  const inked = ctx.ink.length;
  const [cx, ty] = contentCenter(box);
  const hasIcon = drawsIcon(box.icon);
  const hasSub = Boolean(box.sub) || changes.some(([, text]) => text !== "");
  const textHeight = TYPE.boxName.size + (hasSub ? TYPE.boxSub.size : 0);
  const textGap = hasSub ? B.subY - B.nameY - TYPE.boxSub.size : 0;
  const compact = readerParts();
  const stack =
    mode &&
    hasIcon &&
    (compact || box.h >= B.icon + textHeight + textGap + mode.gap + mode.pad * 2);
  const inline = mode && hasIcon && !stack;
  const icon = inline
    ? Math.min(
        B.icon,
        Math.max(mode.minimum, box.h - 2 * mode.pad),
        Math.max(
          0,
          box.w -
            2 * mode.pad -
            mode.gap -
            Math.max(textWidth(box.name, TYPE.boxName), textWidth(box.sub ?? "", TYPE.boxSub)),
        ),
      )
    : B.icon;
  const lead = inline ? icon + mode.gap : 0;
  const tx = cx + lead / 2;
  const rowGap = compact && mode ? mode.gap / 2 : (mode?.gap ?? 0);
  const top = ty - (textHeight + (compact ? rowGap : textGap) + (stack ? B.icon + rowGap : 0)) / 2;
  const centerNote =
    (centerDescription || (mode && !box.slot && !box.shape && !box.lines)) && hasSub;
  const { ascent, descent } = HANDWRITTEN_FONT_BOX;
  const stackLook =
    stack && box.centeredStack ? currentDesign().composition?.architecture.grid : undefined;
  const nameSize = ctx.boxNameSize ?? TYPE.boxName.size;
  const noteSize = ctx.boxNoteSize ?? TYPE.boxSub.size;
  const composition = currentDesign().composition?.architecture.grid;
  const unit = currentDesign().type?.unit ?? 1;
  const alignedText =
    box.centeredStack && !hasIcon && composition
      ? (compact
          ? (GRID_PLACEMENT.text.noteY - GRID_PLACEMENT.text.nameY) / unit
          : composition.noteAt - composition.nameAt) +
        ((ascent - descent) * (noteSize - nameSize)) / 2
      : undefined;
  const noteLead =
    alignedText ??
    B.subY -
      B.nameY +
      (nameSize - TYPE.boxName.size) * descent +
      (noteSize - TYPE.boxSub.size) * ascent;
  const centreText = stackLook && compact ? GRID_PLACEMENT.text : undefined;
  const nameY = centreText
    ? box.y + centreText.nameY / unit + ((ascent - descent) * TYPE.boxName.size) / 2
    : stackLook
      ? ty + stackLook.nameAt + ((ascent - descent) * TYPE.boxName.size) / 2
      : mode && hasIcon
        ? top + (stack ? B.icon + rowGap : 0) + TYPE.boxName.size * 0.82
        : centerNote
          ? ty + (nameSize * ascent - noteLead - noteSize * descent) / 2
          : ty + (ctx.t.reveal && box.shape ? TYPE.boxName.size * 0.33 : ctx.boxText.name);
  const subY = centreText
    ? box.y + centreText.noteY / unit + ((ascent - descent) * TYPE.boxSub.size) / 2
    : stackLook
      ? ty + stackLook.noteAt + ((ascent - descent) * TYPE.boxSub.size) / 2
      : mode && hasIcon
        ? nameY + (compact ? TYPE.boxSub.size + rowGap : B.subY - B.nameY)
        : centerNote
          ? nameY + noteLead
          : ty + ctx.boxText.sub;
  const iy = centreText
    ? box.y + centreText.iconY / unit
    : stackLook
      ? ty + stackLook.iconAt
      : stack
        ? top + B.icon / 2
        : inline
          ? ty
          : ty + B.iconY;
  const subs = subLines(box, ctx.m, changes, subY, ctx.ink, tx, ctx);
  const act = lit
    ? lit.length > 0
      ? rangeKf(
          ctx.m,
          lit.map((s) => [s.start, s.end]),
        )
      : undefined
    : on.length > 0
      ? activeKf(ctx, on)
      : undefined;
  // 置き場を持つ箱は絵柄を左へ寄せ、右に置き場の場所を空ける (#3176)。
  // 点線の枠は運ぶ物が座っている間だけ見せ、空の間は消す。最後の段に空の四角が残ると作りかけに見えるため (#3518)。
  // 枠の幅はその間に座る物に沿わせ、幅の違う物が出入りする箱は幅ごとの枠を持つ (#3723)。物が座らない箱は今までどおり見えない枠を 1 つ置く
  const ix = inline
    ? cx -
      (Math.max(textWidth(box.name, TYPE.boxName), textWidth(box.sub ?? "", TYPE.boxSub)) +
        mode.gap) /
        2
    : (box.iconX ?? (mode ? cx : tx));
  const slotRect = box.slot;
  const held = slotRect ? heldFrames(slotRect, ctx.seats, LOOK.slot.pad) : [];
  const slot = slotRect
    ? (held.length > 0 ? held : [{ x: slotRect.x, w: slotRect.w, shown: [] }])
        .map(
          (f) =>
            `<g class="dg-a" style="${rangeKf(ctx.m, f.shown)}"><rect class="dg-slot" x="${r1(f.x)}" y="${r1(slotRect.y)}" width="${r1(f.w)}" height="${r1(slotRect.h)}" rx="${partRadius(ctx.corner, LOOK.slot.radius)}"/></g>`,
        )
        .join("")
    : "";
  let mark = "";
  if (hasIcon && icon > 0) {
    const rect = { x: ix - icon / 2, y: iy - icon / 2, w: icon, h: icon };
    ctx.ink.push({
      text: `${box.name} のアイコン`,
      rect,
      shown: ALWAYS,
      boxed: true,
      part: { kind: "icon", box: box.name },
    });
    mark = `<rect class="dg-ic" x="${r1(rect.x)}" y="${r1(rect.y)}" width="${icon}" height="${icon}" rx="${partRadius(ctx.corner, B.iconRadius)}"/>${glyph(box.icon, ix, iy, icon === B.icon ? B.iconScale : (B.iconScale * icon) / B.icon)}`;
  }
  // 手順の図は、本筋に無い箱の名前と問いを折った判断の行を手順の図の部品が書く (#3561)
  const centered = Boolean(
    ctx.paper && !hasIcon && !hasSub && !box.slot && !box.shape && !box.lines,
  );
  const base = centered ? ty : nameY;
  const name =
    ctx.boxName?.(box, ctx.ink, tx, base, centered) ??
    write(
      ctx.ink,
      "dg-sn",
      tx,
      base,
      box.name,
      TYPE.boxName,
      ALWAYS,
      "middle",
      centered ? "central" : undefined,
    );
  // 足した箱のブロックの箱は、その定義の色の役で描く (#3399)
  const role = (ctx.paper ? undefined : userBoxOf(box.id)?.color) ?? box.color;
  const hand =
    ctx.paper && role
      ? ` data-role="${role}" style="${cs(role)};--role-fill:var(--face-${role},var(--surf))"`
      : ` style="${cs(role)}"`;
  const markup =
    `<g${nodeAttr(box.id)}${hand}${ctx.paper && focused ? ' data-box-focus=""' : ""}${ctx.paper && box.strong ? ' data-box-strong=""' : ""}>${cardFrame(box, ctx, act, box.y, box.h)}` +
    `${slot}${mark}${name}${subs}</g>`;
  // 箱の中に書いた字 (名前、下の字、絵柄) に箱の名札を付け、崩れの確かめが箱の形の外へはみ出す字を探せるようにする (#3484)
  for (const ink of ctx.ink.slice(inked)) ink.box = box.id;
  const backing = ctx.paper ? cardShape(box, ctx, box.y, box.h, "dg-box-paper") : undefined;
  return revealObject(ctx, markup, [box.id], [box.cx, box.cy], false, backing);
}

/**
 * 寄って追う時系列図の窓の上端に貼る頭の箱 (#3120)。図の頭の箱と同じ横の位置と縁で、アイコンを外して名前と下の字の 2 段にする。
 * 携帯の幅では窓が低く、図の頭の箱のままでは窓の高さの 3 割を頭の列が取るため。
 */
export function headCard(box: SceneBox, ctx: Ctx, on: number[], changes: SubChange[]): string {
  const { pad, h, nameY, subY } = LOOK.follow.head;
  const subs = subLines(box, ctx.m, changes, pad + subY, undefined, box.cx, ctx);
  const act = on.length > 0 ? activeKf(ctx, on) : undefined;
  return `<g${nodeAttr(box.id)} style="${cs(box.color)}">${cardFrame(box, ctx, act, pad, h)}<text class="dg-sn" x="${r1(box.cx)}" y="${r1(pad + nameY)}" text-anchor="middle">${esc(box.name)}</text>${subs}</g>`;
}

/** 配管の図の名札を描く時に呼ぶ側が渡す、配管の図の値の表 (#3398) */
export interface PipeLook {
  P: typeof PIPE_LOOK;
  T: typeof PIPE_TYPE;
}

/**
 * 配管の図の丸の名札 (#3398)。送り手と、呼ばれない口座を描く。値の色から呼び出しの色へ移る丸に頭文字を書き、丸の下に名前を書く。
 * その段の出来事に出る者 (`on`) は外に光の輪を出す。`attrs` は部品の印。
 * 名前は他の図の箱の名前と同じ `dg-sn` も持つ。置いた頁は図の名前をこの印で読み、図を縮める下限の字の大きさもこの字で測る
 */
export function avatar(p: PipeParty, on: boolean, ctx: Ctx, shown: Shown[], attrs: string, look: PipeLook, _fill: string): string {
  const { P, T } = look;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  return (
    `<g${attrs} class="dg-pp-who${on ? " dg-pp-on" : ""}"><circle class="dg-pp-halo" cx="${r1(cx)}" cy="${r1(cy)}" r="${P.avatar.halo}"/>` +
    // 丸の色は描く部品の決まり (`.dg-pp-avu`) が持つ (Tracelyth #168)
    `<circle class="dg-pp-avu" cx="${r1(cx)}" cy="${r1(cy)}" r="${P.avatar.r}"/>` +
    `<text class="dg-pp-glyph" x="${r1(cx)}" y="${r1(cy + P.avatar.initialY)}" text-anchor="middle">${esc(([...p.name][0] ?? "").toUpperCase())}</text>` +
    `${write(ctx.ink, "dg-sn dg-pp-pname", p.label.x, p.label.base, p.label.text, T.party, shown)}</g>`
  );
}

/**
 * 配管の図の Contract の箱 (#3398)。左に頭文字 (形を書いた関係者はその形) を、右に名前を書く。
 * 一番上の行の箱は大きく、下の行の箱は小さく描く。2 つ以上の槽を持つ箱 (`pool`) は縁に値の色を混ぜる。その段の出来事に出る者 (`on`) は縁を呼び出しの色にする
 */
export function cabinet(p: PipeParty, on: boolean, pool: boolean, ctx: Ctx, shown: Shown[], attrs: string, look: PipeLook): string {
  const { P, T } = look;
  const C = P.cabinet;
  const cy = p.y + p.h / 2;
  const mx = p.x + C.mark;
  const mark = drawsIcon(p.icon)
    ? glyph(p.icon, mx, cy, C.icon, "dg-pp-cgl")
    : `<text class="dg-pp-cabg" x="${r1(mx)}" y="${r1(cy + T.mark.size * 0.35)}" text-anchor="middle">${esc(([...p.name][0] ?? "").toUpperCase())}</text>`;
  return (
    `<g${attrs} class="dg-pp-cab${on ? " dg-pp-on" : ""}${pool ? " dg-pp-pool" : ""}">` +
    frameShape(ctx.corner, ' class="dg-pp-cabr"', p, `<rect class="dg-pp-cabr" x="${r1(p.x)}" y="${r1(p.y)}" width="${r1(p.w)}" height="${r1(p.h)}" rx="${C.radius}"/>`) +
    `${mark}${write(ctx.ink, "dg-sn dg-pp-cabn", p.label.x, p.label.base, p.label.text, T.party, shown)}</g>`
  );
}
