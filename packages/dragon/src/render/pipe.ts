/**
 * 配管の図 (#3389) を描く部品。見た目の元は Tracelyth の第6回の試作の「4 配管」(#3398) で、色と字は値の表から読む。
 *
 * 段ごとの絵 (`data-pipe-frame`) に、その段の部品を全て描き、段が替わる時に次の段の絵を重ねてから前の段の絵を消す。
 * 段ごとに変わらない部品 (地の点、槽の囲い、呼び出しの管の外の管、名札から槽へ下りる点線) は段の絵の下に 1 度だけ描く。
 * 段の中で変わる部品 (水位と数、値の札、イベントの札、流れた分、光る管と弁、計器、図の中の札) は、変えた出来事の時刻に替わる。
 * 前の段の値はその時刻まで同じ所に残し、部品の印 (`data-pipe-*`) は替わった後の部品だけが持つ。
 * その段で動かなかった槽と値の管と値の札と名札は薄く描き、計器と流れた分とイベントの札は薄くしない (#3418)。
 *
 * 呼び出しの管は値の管の下をくぐる (#3418)。全ての段の光る呼び出しの管を先に描き (`data-pipe-layer="calls"`)、くぐる所の印を重ね、
 * その後に段ごとの絵で値の管を描く。値の管の外の管がくぐる所の呼び出しの管を覆う。
 * 部品の形はブロックの描き方 (`blocks/<名前>/draw.ts`) が描き、この file は並べ方の置き場所と時刻を渡して組む。
 * 段ごとの絵は下から順に、値の管、流れた分、トークンの箱と弁、槽と水、変換器、値の札と書き込む管、呼び出しの管の弁、計器、名札と輪、
 * イベントの札、図の中の札 (流れた量、計器の式、入力と出力の印)、戻り値の札、畳んだ箱を重ねる。
 * 配管の図の見た目の規則は配管の図の SVG にだけ書き、ほかの図の SVG と頁が最初に読む script に入れない (列の図と同じ訳)。
 */
import { avatar, cabinet } from "../blocks/box/draw";
import { converter } from "../blocks/calc/draw";
import { kindCore } from "../blocks/call/draw";
import { gauge } from "../blocks/check/draw";
import { cs } from "../blocks/color/draw";
import { ring } from "../blocks/emit/draw";
import { foldBox } from "../blocks/fold/draw";
import {
  countShown,
  countSteps,
  defId,
  flow,
  FLOW_MOVE,
  frame,
  grid,
  ledgerOutline,
  level,
  pipeDefs,
  sizedText,
  STATE_COLOR,
  tank,
  tokenBox,
  valuePipe,
} from "../blocks/hold/draw";
import { callCase, FLOW_CSS, lineOf, litPipe } from "../blocks/return/draw";
import { linkLabel, linkLine, plate, wide, writePipe } from "../blocks/write/draw";
import {
  along,
  anchorLinks,
  clearTail,
  lengthOf,
  MESH_SIDE,
  moveParts,
  PIPE_PAD,
  type PipeCallLane,
  type PipeChip,
  type PipeEventChip,
  type PipeFlow,
  type PipeGauge,
  type PipeLane,
  type PipeLayout,
  type PipeLevel,
  type PipeParty,
  type PipePlate,
  type PipeState,
  type PipeText,
  segs,
  TICKET,
} from "../kinds/pipe/layout";
import { textWidth } from "../layout/measure";
import type { Point, Rect } from "../layout/scene";
import { PIPE_LOOK, PIPE_TYPE } from "../look/pipe";
import { type ColorKey, EASE, LOOK, MOTION, type TextStyle } from "../look/values";
import { valveRects } from "../pipe-valve";
import type { Timeline } from "../timeline";
import { frameShape, partRadius } from "./corner";
import { ALWAYS, type Shown } from "./ink";
import type { Frame } from "./motion";
import { type Ctx, cssFont as font, esc, r1, write } from "./parts";

const P = PIPE_LOOK;
const T = PIPE_TYPE;
const S = LOOK.stroke;
const M = MOTION.pipe;

/** 呼び出しの色、値の色、鉛筆の色 (暫定の印) を混ぜる式 */
const mix = (a: string, pct: number, b: string): string => `color-mix(in srgb,${a} ${pct}%,${b})`;

/**
 * 配管の図の部品の見た目。どの値も値の表から読む。配管の図の SVG にだけ書く。
 * 試作の色の役は、呼び出しを `--c-blue`、値を `--c-amber`、確かめるを `--c-violet`、確定を `--c-green`、取り消しを `--c-rose`、暫定の印を `--c-slate` に当てる
 */
const PIPE_CSS = [
  // 液の色。トークンごとに 3 つの色を順に使う
  `.dg-pp{--pp-tone0:var(--c-amber);--pp-tone1:${mix("var(--c-amber)", 48, "var(--ink2)")};--pp-tone2:${mix("var(--c-rose)", 70, "var(--c-amber)")}}`,
  `.dg-pp-gdot{fill:${mix("var(--line)", 60, "transparent")}}`,
  `.dg-pp-encl{fill:${mix("var(--surf)", 70, "transparent")};stroke:var(--c);stroke-width:2;stroke-opacity:.5}`,
  `.dg-pp-ctag rect{fill:var(--surf);stroke:var(--c);stroke-width:1.5}`,
  `.dg-pp-ctag text{${font(T.chip)};fill:var(--c)}`,
  `.dg-pp-housing{fill:${mix("var(--surf)", 55, "transparent")};stroke:var(--line);stroke-width:${S.hair + 0.5};stroke-dasharray:6 6}`,
  // 値の管と流れた分
  `.dg-pp-pcase{fill:none;stroke:var(--line);stroke-width:14;stroke-linejoin:round}`,
  // 値の管の空洞。流れる値と流れた跡は空洞の太さで描く (Tracelyth #168)
  `.dg-pp-pbore{fill:none;stroke:${mix("var(--line)", 22, "var(--surf)")};stroke-width:8;stroke-linejoin:round}`,
  // 網型で横の管が縦の管の上を通る所。縦の管を背景の色で切ってから横の管を描き直す
  ".dg-pp-gap{fill:none;stroke:var(--bg);stroke-width:22}",
  // 帳簿型のトークンごとの囲みと張り出し
  `.dg-pp-ledger{fill:${mix("var(--surf)", 70, "transparent")};stroke:var(--line);stroke-width:${S.edgeOn + 0.5};stroke-linejoin:round}`,
  // くぐる所。呼び出しの管を値の管の縁で切る
  `.dg-pp-under{stroke:var(--bg);stroke-width:${S.edgeOn + 1.5}}`,
  // 斜線と液
  `.dg-pp-hb{fill:${mix("var(--pp-t)", 26, "transparent")}}`,
  `.dg-pp-hl{stroke:var(--pp-t);stroke-width:${P.flow.width}}`,
  ".dg-pp-d0{stop-color:var(--bg);stop-opacity:0}",
  ".dg-pp-d1{stop-color:var(--bg);stop-opacity:.38}",
  ".dg-pp-a0{stop-color:var(--c-amber)}",
  ".dg-pp-a1{stop-color:var(--c-blue)}",
  // 槽
  `.dg-pp-glass{fill:${mix("var(--surf)", 80, "transparent")};stroke:var(--line);stroke-width:${S.edgeOn + 0.5}}`,
  ".dg-pp-glass-on{stroke:var(--c)}",
  ".dg-pp-deep{pointer-events:none}",
  ".dg-pp-liq{fill:var(--pp-t)}",
  `.dg-pp-ghost{fill:none;stroke:var(--t-slate);stroke-width:${S.edgeOn};stroke-dasharray:5 5}`,
  `.dg-pp-mark{stroke:var(--t-slate);stroke-width:${S.edgeOn};stroke-dasharray:3 5}`,
  ".dg-pp-mark-rolled{stroke:var(--c-rose)}",
  `.dg-pp-shine{fill:${mix("var(--ink)", 9, "transparent")}}`,
  `.dg-pp-tick{stroke:${mix("var(--ink)", 22, "transparent")};stroke-width:${S.hair + 0.5}}`,
  `.dg-pp-tok{${font(T.tankTitle)};letter-spacing:${P.tank.titleTrack}em;fill:var(--mute)}`,
  `.dg-pp-num{${font(T.amount)};fill:var(--ink)}`,
  `.dg-pp-was{${font(T.sub)};fill:var(--mute)}`,
  `.dg-pp-dlt{${font(T.delta)};fill:var(--ct)}`,
  ".dg-pp-strike{fill:var(--mute)}",
  `.dg-pp-tagw{${font(T.tag)};fill:var(--t-slate)}`,
  ".dg-pp-lv-final .dg-pp-num,.dg-pp-lv-final .dg-pp-tagw,.dg-pp-lv-rolled .dg-pp-num,.dg-pp-lv-rolled .dg-pp-tagw{fill:var(--ct)}",
  ".dg-pp-lv-provisional .dg-pp-dlt{fill:var(--ink2)}",
  // 呼び出しの管と弁
  `.dg-pp-ccase{fill:none;stroke:var(--line);stroke-width:16;stroke-linejoin:round}`,
  ".dg-pp-core{fill:none;stroke:var(--bg);stroke-linecap:round;stroke-linejoin:round}",
  `.dg-pp-vbody{fill:var(--surf);stroke:var(--line);stroke-width:${S.edgeOn};stroke-linejoin:round}`,
  `.dg-pp-reveal{fill:none;stroke:#fff;stroke-width:44;stroke-dasharray:1 1}`,
  `.dg-pp-cdone{fill:none;stroke:var(--c);stroke-width:12;opacity:.3;stroke-linejoin:round}`,
  `.dg-pp-tpast{fill:none;stroke:var(--pp-t);stroke-width:8;opacity:.32;stroke-linejoin:round}`,
  ".dg-pp-trace-rolled .dg-pp-tpast{stroke:var(--c-rose)}",
  `.dg-pp-coin rect{fill:var(--pp-t);stroke:var(--surf);stroke-width:2.5}`,
  `.dg-pp-coin text{${font(T.chip)};fill:var(--on-c)}`,
  ".dg-pp-vopen{fill:var(--c-blue);stroke:var(--c-blue)}",
  ".dg-pp-vval .dg-pp-vopen{fill:var(--c-amber);stroke:var(--c-amber)}",
  `.dg-pp-vstem{stroke:var(--line);stroke-width:${S.edgeOn + 1}}`,
  ".dg-pp-lever{fill:var(--mute)}",
  `.dg-pp-pivot{fill:var(--surf);stroke:var(--line);stroke-width:${S.edgeOn}}`,
  // トークンの箱と中の値
  `.dg-pp-act{fill:var(--surf);stroke:var(--line);stroke-width:${S.edgeOn}}`,
  `.dg-pp-tokbg{fill:var(--bg);stroke:none}`,
  `.dg-pp-tokv.dg-pp-on .dg-pp-act{stroke:var(--c-blue);stroke-width:${S.edgeOn + 1}}`,
  `.dg-pp-tstem{stroke:var(--line);stroke-width:${S.edgeOn + 2}}`,
  `.dg-pp-actn{${font(T.party)};fill:var(--ink)}`,
  // トークンの箱の見出しの下の字と残高の行 (Tracelyth #175)。行の頭の印は図の人の丸と同じ色、値が変わった行の札は状態の色を薄く塗る
  `.dg-pp-tsub,.dg-pp-tcap{${font(T.boxSub)};fill:var(--mute)}`,
  `.dg-pp-tname{${font(T.rowName)};fill:var(--ink2)}`,
  ".dg-pp-tbadge{fill:color-mix(in srgb,var(--c-blue) 13%,#fff);stroke:var(--c-blue);stroke-width:1.5}",
  `.dg-pp-tini{${font(T.badge)};fill:var(--c-blue)}`,
  `.dg-pp-tpill{fill:${mix("var(--c)", 24, "var(--bg)")}}`,
  ".dg-pp-tsep{stroke:var(--line);stroke-width:1}",
  `.dg-pp-tvw,.dg-pp-tva{${font(T.rowWas)};fill:var(--mute)}`,
  `.dg-pp-tval{${font(T.rowValue)};fill:var(--ink)}`,
  `.dg-pp-tval-on{${font(T.rowNow)};fill:var(--ct)}`,
  // 値の札と書き込む管
  `.dg-pp-pbox{fill:var(--surf);stroke:var(--line);stroke-width:${S.edgeOn + 0.5}}`,
  ".dg-pp-plate-provisional .dg-pp-pbox{stroke:var(--c);stroke-dasharray:5 4}",
  ".dg-pp-plate-final .dg-pp-pbox,.dg-pp-plate-rolled .dg-pp-pbox{stroke:var(--c)}",
  `.dg-pp-pv{${font(T.plateValue)};fill:var(--ink)}`,
  ".dg-pp-plate-final .dg-pp-pv,.dg-pp-plate-rolled .dg-pp-pv,.dg-pp-plate-final .dg-pp-tagw,.dg-pp-plate-rolled .dg-pp-tagw{fill:var(--ct)}",
  `.dg-pp-wr{fill:none;stroke:var(--c);stroke-width:${S.on};stroke-dasharray:4 3}`,
  // 2人をキーに持つ値の点線の矢印と札 (#107)
  `.dg-pp-rell{fill:none;stroke:var(--c);stroke-width:${S.on};stroke-dasharray:6 5;stroke-linejoin:round;opacity:.55}`,
  ".dg-pp-relh{fill:var(--c);opacity:.55}",
  ".dg-pp-rel-on .dg-pp-rell,.dg-pp-rel-on .dg-pp-relh{opacity:1}",
  `.dg-pp-relb{fill:var(--surf);stroke:var(--c);stroke-width:${S.on}}`,
  `.dg-pp-relt{${font(T.link)};fill:var(--ct)}`,
  // 使う側が持つ券 (Tracelyth #221)
  ".dg-pp-tkb{fill:color-mix(in srgb,var(--c) 10%,var(--surf));stroke:var(--c);stroke-width:1.5}",
  ".dg-pp-tkm{fill:var(--surf);stroke:var(--c);stroke-width:1.5}",
  `.dg-pp-tkmt{${font(T.badge)};fill:var(--ct)}`,
  `.dg-pp-tkt{${font(T.ticketTitle)};fill:var(--ct)}`,
  `.dg-pp-tkw{${font(T.ticketValue)};fill:var(--ct);opacity:.55}`,
  ".dg-pp-tks{stroke:var(--ct);stroke-width:1.3;opacity:.55}",
  `.dg-pp-tkn{${font(T.ticketNow)};fill:var(--ct)}`,
  ".dg-pp-tkl{fill:none;stroke:var(--c);stroke-width:1.5}",
  ".dg-pp-reld rect{fill:var(--c)}",
  `.dg-pp-reldt{${font(T.linkDelta)};fill:var(--on-c)}`,
  ".dg-pp-wh{fill:var(--c)}",
  // 計器
  `.dg-pp-face{fill:var(--surf);stroke:var(--c);stroke-width:${S.edgeOn + 0.5}}`,
  `.dg-pp-gfail .dg-pp-face{stroke-width:${S.edgeOn + 1.5}}`,
  `.dg-pp-gstem{stroke:var(--line);stroke-width:${S.edgeOn + 2}}`,
  `.dg-pp-zone{fill:none;stroke-width:${P.gauge.zone - 1};stroke-linecap:round}`,
  `.dg-pp-zbad{stroke:${mix("var(--c-rose)", 55, "transparent")}}`,
  `.dg-pp-zgood{stroke:${mix("var(--c-green)", 70, "transparent")}}`,
  ".dg-pp-needle,.dg-pp-hub{fill:var(--ink)}",
  ".dg-pp-lamp{fill:var(--c-green)}",
  ".dg-pp-gfail .dg-pp-lamp{fill:var(--c-rose)}",
  `.dg-pp-lampm{fill:none;stroke:var(--on-c);stroke-width:${S.edgeOn + 0.6};stroke-linecap:round;stroke-linejoin:round}`,
  // 変換器
  `.dg-pp-cstub{fill:none;stroke:var(--line);stroke-width:${P.bus.stub}}`,
  `.dg-pp-cface{fill:var(--surf);stroke:var(--line);stroke-width:${S.edgeOn + 0.5}}`,
  `.dg-pp-cswirl{fill:none;stroke:var(--mute);stroke-width:${S.edgeOn + 1};stroke-linecap:round}`,
  ".dg-pp-ctip{fill:var(--mute)}",
  `.dg-pp-cur .dg-pp-cface{stroke:var(--c);stroke-width:${S.edgeOn + 1.5}}`,
  ".dg-pp-cur .dg-pp-cswirl{stroke:var(--c)}",
  ".dg-pp-cur .dg-pp-ctip{fill:var(--c)}",
  // 名札
  `.dg-pp-halo{fill:none;stroke:var(--c-blue);stroke-width:${S.edgeOn + 0.5};opacity:0}`,
  ".dg-pp-who.dg-pp-on .dg-pp-halo{opacity:.7}",
  `.dg-pp-glyph{${font(T.initial)};fill:var(--on-c)}`,
  `.dg-pp-pname{${font(T.party)};fill:var(--ink)}`,
  `.dg-pp-tie{fill:none;stroke:var(--line);stroke-width:${S.edgeOn};stroke-dasharray:2 6;stroke-linecap:round}`,
  `.dg-pp-cabr{fill:var(--surf);stroke:var(--line);stroke-width:${S.edgeOn + 0.5}}`,
  `.dg-pp-cab.dg-pp-pool .dg-pp-cabr{stroke:${mix("var(--c-amber)", 60, "var(--line)")}}`,
  `.dg-pp-cab.dg-pp-on .dg-pp-cabr{stroke:var(--c-blue);stroke-width:${S.edgeOn + 1.5}}`,
  `.dg-pp-cabg{${font(T.mark)};fill:var(--ink2)}`,
  `.dg-pp-cgl{fill:none;stroke:var(--ink2);stroke-width:${S.glyph};stroke-linecap:round;stroke-linejoin:round}`,
  `.dg-pp-cabn{${font(T.party)};fill:var(--ink)}`,
  `.dg-pp-ring{fill:none;stroke:var(--c);stroke-width:${P.ring.width}}`,
  // イベントの札
  `.dg-pp-chip{fill:var(--surf);stroke:var(--c);stroke-width:${S.on}}`,
  ".dg-pp-chip-provisional{stroke-dasharray:3 2}",
  `.dg-pp-ct{${font(T.chip)};fill:var(--ct)}`,
  `.dg-pp-ca{${font(T.args)};fill:var(--mute)}`,
  ".dg-pp-x{fill:var(--mute)}",
  // 図の中の札。流れた量、計器の式、入力と出力の印、戻り値
  `.dg-pp-lab{fill:var(--surf);stroke:var(--c);stroke-width:${S.on}}`,
  ".dg-pp-lab-provisional .dg-pp-lab{stroke-dasharray:3 2}",
  `.dg-pp-labt{${font(T.chip)};fill:var(--ct)}`,
  `.dg-pp-io .dg-pp-labt{${font(T.io)}}`,
  ".dg-pp-io .dg-pp-lab{fill:var(--bg)}",
  // 畳んだ箱
  `.dg-pp-card{fill:var(--surf);stroke:var(--c);stroke-width:${S.arrow}}`,
  ".dg-pp-fold{stroke-dasharray:5 3;cursor:pointer}",
  `.dg-pp-ic{fill:none;stroke:var(--c);stroke-width:${S.glyph};stroke-linecap:round;stroke-linejoin:round}`,
  `.dg-pp-k1{${font(T.cardTitle)};fill:var(--mute)}`,
  `.dg-pp-k2{${font(T.cardValue)};fill:var(--ct)}`,
  `.dg-pp-k3{${font(T.fold)}}`,
  ".dg-pp-j{font-family:var(--sans)}",
].join("");

/** 図の中の札の色の役。流れた量は印の色、計器の式は確かめる色か落ちた色、入力と出力の印は暫定の印の色、戻り値は呼び出しの色 */
const chipColor = (c: PipeChip): ColorKey =>
  c.kind === "amount" ? STATE_COLOR[c.state ?? "none"] : c.kind === "formula" ? (c.ok === false ? "rose" : "violet") : c.kind === "io" ? "slate" : "blue";

/** 図の中の札。角の丸みは並べ方が決め (#3418)、字は並べ方が決めた大きさで書く */
function chipPart(c: PipeChip, ctx: Ctx, shown: Shown[], attrs: string): string {
  return (
    `<g${attrs} class="dg-pp-labg dg-pp-${c.kind}${c.state ? ` dg-pp-lab-${c.state}` : ""}" style="${cs(chipColor(c))}">` +
    `<rect class="dg-pp-lab" x="${r1(c.x)}" y="${r1(c.y)}" width="${r1(c.w)}" height="${r1(c.h)}" rx="${partRadius(ctx.corner, c.rx)}"/>` +
    `${sizedText(ctx, `dg-pp-labt${wide(c.text)}`, c.label, c.kind === "io" ? T.io : T.chip, shown)}</g>`
  );
}

/** 計器が描く形。針の盤と、通ったかの印と、値の管から上る軸 */
const gaugeRects = (g: PipeGauge) => [
  { x: g.x, y: g.y, w: g.w, h: g.h },
  { x: g.lamp.x - g.lamp.r, y: g.lamp.y - g.lamp.r, w: g.lamp.r * 2, h: g.lamp.r * 2 },
  ...(g.stem ? [{ x: g.cx - 2, y: Math.min(g.stem.y1, g.stem.y2), w: 4, h: Math.abs(g.stem.y2 - g.stem.y1) }] : []),
];

/**
 * 段ごとに変わらない部品 (名札、呼び出しの管、弁) を、崩れの確かめのために `pieces` へ記録する (#3523)。
 * 呼び出しの管と弁の段は、その管が呼び出しを初めて運ぶ段にする
 */
function recordPieces(layout: PipeLayout, pieces: NonNullable<Ctx["pieces"]>): void {
  const names = new Map(layout.parties.map((p) => [p.id, p.name]));
  const nameOf = (id: string): string => names.get(id) ?? id;
  for (const p of layout.parties) {
    const corner = p.shape === "round" ? p.w / 2 : p.shape === "token" ? P.token.radius : P.cabinet.radius;
    pieces.push({ kind: "box", name: p.name, rect: { x: p.x, y: p.y, w: p.w, h: p.h }, corner, shown: ALWAYS });
  }
  for (const main of layout.mains)
    for (const br of main.branches) {
      const steps = layout.lanes.filter((x) => x.from === main.from && x.to === br.to).map((x) => x.step + 1);
      const step = steps.length > 0 ? Math.min(...steps) : 1;
      const from = nameOf(main.from);
      const to = nameOf(br.to);
      pieces.push({ kind: "pipe", from, to, step, points: br.points, half: P.call.case / 2, shown: ALWAYS });
      const [body, ...lever] = valveRects(br.valve.x, br.valve.y, br.valve.vertical, br.valve.under);
      if (body) pieces.push({ kind: "valve", from, to, step, body, lever, shown: ALWAYS });
    }
  for (const bus of layout.buses) {
    const v = bus.valve;
    if (!v) continue;
    const [body, ...lever] = valveRects(v.x, v.y, false, false);
    if (body) pieces.push({ kind: "valve", from: nameOf(v.party), body, lever, shown: ALWAYS });
  }
}

/** 槽の縁の色。確定した槽は確定の縁、取り消した槽は取り消しの縁 */
const edgeOf = (lv: PipeLevel | undefined): "final" | "rolled" | "" => (lv?.state === "final" ? "final" : lv?.state === "rolled" ? "rolled" : "");

/** 固定した形の図の置き方 (Tracelyth #165) */
type PipeFixed = NonNullable<PipeLayout["fixed"]>;
/** 2人をキーに持つ値の線と札 (#107) */
type PipeLink = NonNullable<PipeLayout["links"]>[number];
/** 今の呼び出しの関数と引数を出す札 */
type CallCard = NonNullable<PipeLayout["callCards"]>[number];
/** 札入れの中のログの札 */
type LogCard = NonNullable<PipeLayout["logCards"]>[number];
/** 移す額の札がトークンの箱で受け渡される1回 */
type Gulp = NonNullable<PipeLayout["gulps"]>[number];
/** 引数の名前と値の行 */
type ArgRow = { name: string; value: string };
/** 時刻の区間 (秒) */
type Span = [number, number];
/** 呼び出しが開いた時刻と戻った時刻 */
type OpenClose = { open: number; close: number };
/** 札入れに入れる札の種類 */
type CardKind = "formula" | "amount" | "event";
/** 札入れに入れる札。`key` は動かす札、`t` は札が出る時刻 */
interface CardItem extends Rect {
  key: PipeChip | PipeEventChip;
  kind: CardKind;
  party?: string;
  token?: string;
  t: number;
}
/** 箱ごとの札入れの大きさ。`count` と `hk` は種類ごとの行の数と札の高さ */
interface CardPlan {
  count: Record<CardKind, number>;
  widest: number;
  h: number;
  hk: Record<CardKind, number>;
  seen: Map<string, number>;
}
/** 札入れ。`t` から `until` まで出る */
interface Wallet extends Rect {
  t: number;
  until?: number;
}
/** 段ごとの札入れと、札入れへ動かした札のずらす量 */
interface Stack {
  map: Map<PipeChip | PipeEventChip, { dx: number; dy: number }>;
  cards: Wallet[];
}
/** 呼び出しの札の大きさと描き方 */
interface CallTag {
  w: number;
  h: number;
  title: string;
  rows: ArgRow[];
  draw: (x: number, y: number) => string;
}
/** 呼び出しの札を置く呼び出し。`wins` は札が出ている時刻の区間 */
interface CallItem {
  c: PipeCallLane;
  lane: PipeLane;
  tag: CallTag;
  wins: Span[];
}
/** 呼び出しの札が避ける物。`call` は呼び出しの管の番号 */
type Obst = Rect & { call?: number };
/** 字の並びの記録の値を書き替える物 */
type Rec = Record<string | number, unknown>;

export function drawPipe(layout: PipeLayout, timeline: Timeline, ctx: Ctx): { base: string; css: string } {
  const { m } = ctx;
  const f = MOTION.fade;
  const lastStep = timeline.steps.length - 1;
  const parties = new Map(layout.parties.map((p) => [p.id, p]));
  const pooled = new Set(layout.housings.map((h) => h.party));
  const look = { P, T };
  const timeOf = (s: number, event: number | undefined): number | undefined =>
    event === undefined ? undefined : timeline.events.find((t) => t.step === s && t.event === event)?.at;
  /** 取っ手の向きの keyframes。`moves` は時刻と、その時刻に弁が開くか */
  const rotation = (start: number, moves: [number, number][], prop: (v: number) => string, length: number): string => {
    const frames: Frame[] = [[0, { transform: prop(start) }]];
    let now = start;
    for (const [t, to] of moves) {
      frames.push([t, { transform: prop(now) }, EASE.inOut], [t + length, { transform: prop(to) }]);
      now = to;
    }
    frames.push([m.total, { transform: prop(now) }]);
    return m.kf(frames);
  };
  const deg = (v: number): string => `rotate(${r1(v)}deg)`;
  /** 段ごとの見える間 */
  const spanOf = (s: number): { a: number; b: number } => ({
    a: s === 0 ? 0 : (timeline.steps[s]?.start ?? 0),
    b: s === lastStep ? timeline.last : (timeline.steps[s]?.end ?? 0) + f,
  });
  const attrsOf = (s: number, attrs: Record<string, string | number>): string =>
    Object.entries({ ...attrs, step: s })
      .map(([k, v]) => ` data-pipe-${k}="${String(v).replace(/&/gu, "&amp;").replace(/"/gu, "&quot;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;")}"`)
      .join("");
  /** その段で動かなかった部品を薄く描く */
  const dimmed = (lit: boolean, markup: string): string => (lit ? markup : `<g opacity="${P.dim}" style="filter:grayscale(1)">${markup}</g>`);
  /** 流れた分が通る値の管の番号 */
  const pipeOfFlow = (fl: { token: string; from: string; to: string }): number =>
    layout.valuePipes.findIndex((p) => p.token === fl.token && ((p.from === fl.from && p.to === fl.to) || (p.from === fl.to && p.to === fl.from)));
  const LF = { tag: { ...T.chip, size: 11, weight: 700 }, k: { ...T.chip, size: 12, weight: 600 }, f: { ...T.chip, size: 13, weight: 700 }, n: { ...T.chip, size: 12, weight: 500 }, v: { ...T.chip, size: 12, weight: 700 } };
  const LOG_STATE: Record<PipeState, string> = { provisional: "暫定", final: "確定", rolled: "リバート", none: "" };
  // 引数は一番外の , で分ける。[ ] と ( ) と " " の中の , は値の一部として残す (配列の引数 `path: [usdc, weth]`)
  const splitArgs = (body: string): string[] => {
    const parts: string[] = [];
    let depth = 0;
    let quote = false;
    let start = 0;
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (c === '"' && body[i - 1] !== "\\") quote = !quote;
      else if (quote) continue;
      else if (c === "[" || c === "(") depth++;
      else if (c === "]" || c === ")") depth--;
      else if (c === "," && depth === 0) {
        parts.push(body.slice(start, i));
        start = i + 1;
      }
    }
    parts.push(body.slice(start));
    return parts.map((x) => x.trim());
  };
  // 参加者のidを名前にする。配列の値は要素ごとに名前にする
  const partyName = (v: string): string =>
    /^\[.*\]$/su.test(v) ? `[${splitArgs(v.slice(1, -1)).map(partyName).join(", ")}]` : (layout.parties.find((p) => p.id === v)?.name ?? v);
  const argRows = (body: string): ArgRow[] =>
    body.trim() === ""
      ? []
      : splitArgs(body).map((x) => {
          const k = x.indexOf(":");
          return k < 0 ? { name: "", value: partyName(x) } : { name: x.slice(0, k).trim(), value: partyName(x.slice(k + 1).trim()) };
        });
  const logArgsOf = (e: PipeEventChip): ArgRow[] =>
    argRows(e.args?.text ?? (layout.events.find((x) => x !== e && x.party === e.party && x.name === e.name && x.emitted === e.emitted && x.args) as (PipeEventChip & { args: PipeText }) | undefined)?.args.text ?? "");
  const logSize = (e: PipeEventChip): { w: number; h: number; rows: ArgRow[]; party: string } => {
    const rows = logArgsOf(e);
    const party = layout.parties.find((p) => p.id === e.party)?.name ?? e.party;
    const head = textWidth("ログ", LF.tag) + 14 + 8 + textWidth(`${party}.`, LF.k) + textWidth(e.name, LF.f) + 12 + textWidth(LOG_STATE[e.state] ?? "", LF.tag);
    const nameW = Math.max(0, ...rows.map((r) => textWidth(r.name, LF.n)));
    const valW = Math.max(0, ...rows.map((r) => textWidth(r.value, LF.v)));
    return { w: Math.max(head, nameW + 22 + valW) + 24, h: 32 + (rows.length > 0 ? rows.length * 21 + 8 : 0), rows, party };
  };
  const logCard = (e: PipeEventChip, ctx: Ctx, shown: Shown[], attrs: string): string => {
    const { w, h, rows, party } = logSize(e);
    const x = e.x;
    const y = e.y;
    const color = e.state === "none" ? "rose" : STATE_COLOR[e.state];
    const tagW = textWidth("ログ", LF.tag) + 14;
    const base = (yy: number, size: number): number => r1(yy + size * 0.36);
    return (
      `<g${attrs} class="dg-pp-log dg-pp-log-${e.state}" style="${cs(color)}"><rect class="box" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10"/>` +
      `<rect class="tag" x="${r1(x + 10)}" y="${r1(y + 7)}" width="${r1(tagW)}" height="18" rx="9"/><text class="tagt" x="${r1(x + 10 + tagW / 2)}" y="${base(y + 16, 11)}" text-anchor="middle">ログ</text>` +
      `<text x="${r1(x + 10 + tagW + 8)}" y="${base(y + 16, 13)}"><tspan class="k">${esc(party)}.</tspan><tspan class="f">${esc(e.name)}</tspan></text>` +
      `<text class="st" x="${r1(x + w - 12)}" y="${base(y + 16, 11)}" text-anchor="end">${esc(LOG_STATE[e.state] ?? "")}</text>` +
      (rows.length > 0 ? `<path class="hr" d="M ${r1(x + 1)} ${r1(y + 32)} H ${r1(x + w - 1)}"/>` : "") +
      rows
        .map((r, i) => {
          const yy = y + 32 + 4 + 21 * i + 10.5;
          return `<text x="${r1(x + 12)}" y="${base(yy, 12)}"><tspan class="n">${esc(r.name)}</tspan></text><text x="${r1(x + w - 12)}" y="${base(yy, 12)}" text-anchor="end"><tspan class="v">${esc(r.value)}</tspan></text>`;
        })
        .join("") +
      `</g>`
    );
  };
  // ログの札の大きさを、描く時の大きさ (引数を1つ1行で足した札) に揃える。並べる時の札は引数の行を数えない狭い幅なので、
  // そのままでは呼び出しの札と札を置き直す所が、描いた札より狭い札を避ける (Tracelyth #215)
  for (const e of layout.events ?? []) {
    const size = logSize(e);
    e.w = size.w;
    e.h = size.h;
  }
  const stacks = new Map<number, Stack>();
  // 札の置き場は図全体で決め、段が替わっても動かさない。種類ごとに行を持ち、その段に無い種類の行は空ける
  const boxes0 = layout.parties.filter((p) => p.shape === "token");
  const RANK: CardKind[] = ["formula", "amount", "event"];
  // トークンの箱。槽をトークンごとの行に並べる形 (Tracelyth #168) は箱にトークンを持たせ、ほかの形は箱へ入る値のパイプから引く
  const tokenHome = (token: string | undefined): PipeParty | undefined =>
    token === undefined ? undefined : (boxes0.find((b) => b.token === token) ?? boxes0.find((b) => layout.valuePipes.some((v) => v.to === b.id && v.token === token)));
  // 固定した形の図で箱を持たないトークン (ETH) の額の札は、札入れに入れず流れのパイプの下に置いたままにする
  const looseAmount = (c: PipeChip): boolean => layout.fixed !== undefined && c.kind === "amount" && tokenHome(c.token) === undefined;
  const itemsOf = (s: number): CardItem[] => [
    ...layout.chips
      .filter((c) => c.step === s && (c.kind === "formula" || c.kind === "amount") && !looseAmount(c))
      .map((c) => ({ key: c, kind: c.kind as CardKind, party: c.party, token: c.token, x: c.x, y: c.y, w: c.w, h: c.h, t: timeOf(s, c.event) ?? -1 })),
    ...layout.events
      .filter((e) => e.step === s)
      .map((e) => ({ key: e, kind: "event" as const, party: e.party, x: e.x, y: e.y, w: logSize(e).w, h: logSize(e).h, t: timeOf(s, e.event) ?? -1 })),
  ];
  const emitterOf = (it: CardItem): PipeParty | undefined =>
    it.kind === "event" ? layout.parties.find((p) => p.id === it.party && p.shape !== "round" && p.shape !== "token") : undefined;
  // 札は、札を出した箱か、額のトークンの箱の札入れに入れる。どちらも無い札は横の位置が一番近い箱の札入れに入れる
  const boxOf = (it: CardItem): PipeParty =>
    emitterOf(it) ??
    boxes0.find((b) => b.id === it.party) ??
    tokenHome(it.token) ??
    boxes0.reduce((best, bx) => (Math.abs(bx.x + bx.w / 2 - (it.x + it.w / 2)) < Math.abs(best.x + best.w / 2 - (it.x + it.w / 2)) ? bx : best), boxes0[0] as PipeParty);
  const plan2 = new Map<PipeParty, CardPlan>();
  if (boxes0.length > 0) timeline.steps.forEach((_, s) => {
      for (const it of itemsOf(s)) {
        const box = boxOf(it);
        const p = plan2.get(box) ?? { count: { formula: 0, amount: 0, event: 0 }, widest: 0, h: 0, hk: { formula: 0, amount: 0, event: 0 }, seen: new Map<string, number>() };
        const n = (p.seen.get(`${s}|${it.kind}`) ?? 0) + 1;
        p.seen.set(`${s}|${it.kind}`, n);
        p.count[it.kind] = Math.max(p.count[it.kind], n);
        p.widest = Math.max(p.widest, it.w);
        p.h = Math.max(p.h, it.h);
        p.hk[it.kind] = Math.max(p.hk[it.kind], it.h);
        plan2.set(box, p);
      }
    });
  // 固定した形の図で箱の上に計器が載る時に、札を計器の左右へ離す幅 (Tracelyth #165)
  // 槽をトークンごとの行に並べる形 (Tracelyth #168) は、札入れを箱の左の縁から出し、その右に呼び出しの札を出す。
  // 箱が図の左の端に寄っても札が図からはみ出さず、図の幅は札の分だけ右へ伸ばす。計器は札の外に吊るすので、札を計器の左右へ離さない
  const leftAligned = (): boolean => layout.fixed?.shape === "bus" || layout.fixed?.shape === "ledger" || layout.fixed?.shape === "mesh";
  const hasGauge = (box: PipeParty): boolean => (layout.gauges ?? []).some((g) => g.party === box.id);
  const gaugeRoom = (box: PipeParty): number =>
    layout.fixed !== undefined && !leftAligned() && hasGauge(box) ? (P.gauge.r * 2 + P.gauge.lampGap + P.gauge.lamp * 2) / 2 : 0;
  // 網型は箱の上に、母線型は箱の下に計器を吊るすので、計器を吊るす箱の札は計器の外から出す
  const gaugeSpan = (box: PipeParty): number =>
    leftAligned() && (layout.fixed as PipeFixed).shape !== "ledger" && hasGauge(box) ? P.gauge.stemGap + P.gauge.r * 2 + 12 : 0;
  const belowBox = (box: PipeParty): number => box.y + box.h + 18 + gaugeSpan(box);
  // 帳簿型の札は、人の列と呼び出しより上 (`ceiling`) に出す。2つ目からの行の箱の札は、その行の張り出しの上の帯 (`ceilings`) に出す (Tracelyth #171)
  const ceilingOf = (box: PipeParty): number => layout.fixed?.ceilings?.[box.id]?.y ?? layout.fixed?.ceiling?.y ?? box.y - gaugeSpan(box);
  // 網型の札は、トークンの箱の並びの左右に出す (Tracelyth #225)。箱との間は、図の縦と横の比が関数のモーダルの枠に近づくだけ空ける
  const MESH_CARD_GAP = MESH_SIDE.gap;
  // 網型で箱の横に吊るした計器の矩形。札入れと呼び出しの札はこれを避ける
  const meshGaugeRects = (): Rect[] =>
    (layout.gauges ?? []).filter((g) => g.side).map((g) => ({ x: g.cx - g.r, y: g.cy - g.r, w: g.r * 2 + P.gauge.lampGap + P.gauge.lamp * 2, h: g.r * 2 }));
  const boxesLeft = (): number => Math.min(...layout.parties.filter((p) => p.shape === "token").map((p) => p.x));
  const boxesRight = (): number => Math.max(...layout.parties.filter((p) => p.shape === "token").map((p) => p.x + p.w));
  const stackOf = (s: number): Stack => {
    if (stacks.has(s)) return stacks.get(s) as Stack;
    const map = new Map<PipeChip | PipeEventChip, { dx: number; dy: number }>();
    const cards: Wallet[] = [];
    const items = itemsOf(s);
    for (const [box, p] of plan2) {
      const mine = items.filter((it) => boxOf(it) === box).sort((u, v) => RANK.indexOf(u.kind) - RANK.indexOf(v.kind) || u.t - v.t);
      if (mine.length === 0) continue;
      const side = box.shape !== "token";
      const cx = box.x + box.w / 2;
      const gap = 8;
      const pad = 12;
      const tall = pad * 2 + RANK.reduce((sum, k) => sum + p.count[k] * (p.hk[k] + gap), 0) - gap;
      // 固定した形の図 (Tracelyth #165) は、札入れを箱の上の左半分に出す。右半分には呼び出しの札を出す。
      // 箱を下に集める形 (Tracelyth #166) は、札入れを箱の下の左半分に出す
      // 母線型 (Tracelyth #168) は、箱の下に左の縁から札入れを出し、その右に呼び出しの札を出す
      const fixedSide = layout.fixed !== undefined && !side;
      // 網型は札入れを箱の上に積まず、トークンの箱の並びの左に箱の上端から出し、重なる時は下へずらす。図の縦を札の分だけ伸ばさない (Tracelyth #225)
      const meshBox = fixedSide && (layout.fixed as PipeFixed).shape === "mesh";
      const above = fixedSide && !meshBox && (layout.fixed as PipeFixed).shape !== "bottom" && (layout.fixed as PipeFixed).cards !== "below";
      const top0 = meshBox ? box.y : above ? ceilingOf(box) - 18 - tall : side ? box.y : fixedSide ? belowBox(box) : box.y + box.h + 18;
      const left0 = meshBox
        ? boxesLeft() - MESH_CARD_GAP - p.widest - pad
        : fixedSide && leftAligned()
          ? box.x + pad
          : fixedSide
            ? cx - 8 - gaugeRoom(box) - p.widest - pad
            : side
              ? box.x + box.w + 18 + pad
              : cx - p.widest / 2;
      // 箱の下の札入れが、ほかの参加者と槽と入れ物に重なる時は、重ならない所まで横へずらす (Tracelyth #107)
      const holds2 = (o: Rect): boolean => o.x <= box.x && o.x + o.w >= box.x + box.w && o.y <= box.y && o.y + o.h >= box.y + box.h;
      // 箱の右に出す札入れも、隣の箱と槽と入れ物に重なる時は、重ならない所まで上か下へずらす (Tracelyth #215)
      // 固定した形の図では、呼び出しの線と2人を結ぶ線も札入れを避ける。線が札入れの下を通ると、線が札に被って見える (Tracelyth #221)
      // 網型は札入れを箱の並びの右から下へずらすことがあるので、値のパイプも避ける (Tracelyth #225)
      const wires: Rect[] =
        layout.fixed === undefined
          ? []
          : [...(layout.calls ?? []), ...(layout.links ?? []).filter((l) => !l.label?.ticket), ...(meshBox ? (layout.valuePipes ?? []) : [])]
              .flatMap((l) => (Array.isArray(l.points) && l.points.length > 1 ? segs(l.points) : []))
              .map(([a, b]) => ({ x: Math.min(a[0], b[0]) - 3, y: Math.min(a[1], b[1]) - 3, w: Math.abs(b[0] - a[0]) + 6, h: Math.abs(b[1] - a[1]) + 6 }));
      // 網型は箱ごとの札入れを箱の並びの同じ側に出すので、同じステップに先に置いた札入れと額の札も避ける (Tracelyth #225)
      const blockers: Rect[] = [...(layout.housings ?? []), ...(layout.tanks ?? []), ...layout.parties.filter((q) => q !== box), ...layout.parties.filter((q) => q !== box).flatMap((q) => (q.label ? [q.label] : [])), ...wires, ...(meshBox ? [...cards, ...(layout.chips ?? []).filter((c) => c.w > 0 && c.kind !== "return"), ...meshGaugeRects()] : [])].filter((o) => !holds2(o));
      const clearAt = (l: number, t0: number): boolean =>
        blockers.every((o) => l - pad + p.widest + pad * 2 <= o.x || l - pad >= o.x + o.w || t0 + tall <= o.y || t0 >= o.y + o.h);
      const clear = (l: number): boolean => clearAt(l, top);
      let left = left0;
      let top = top0;
      // 網型の札入れは、箱の上端の高さのまま図の左端までの間で空いた所を探し、無い時は箱の並びの右に出して下へずらす。
      // 図の全体を右へずらすと、ずらす量が札入れの幅で変わり、呼び方で箱と槽の置き場所が変わる。下へずらすと札入れが槽の下まで下がり、図の縦が伸びる (Tracelyth #225)
      if (meshBox) {
        let found = false;
        for (let d = 0; left0 - d - pad >= P.margin; d += 6) {
          if (clearAt(left0 - d, top0)) {
            left = left0 - d;
            found = true;
            break;
          }
        }
        // 箱の並びの右は、箱の下に出す箱の札の右端からも離す。札が箱より右へはみ出すと、高い札入れが箱の右に入らず槽の下まで下がる (Tracelyth #230)
        const boxIds = new Set(layout.parties.filter((q) => q.shape === "token").map((q) => q.id));
        const chipsRight = Math.max(boxesRight(), ...(layout.chips ?? []).filter((c) => c.w > 0 && c.kind !== "return" && (boxIds.has(c.party as string) || boxIds.has(c.token as string)) && c.y < box.y + box.h + 60).map((c) => c.x + c.w));
        const right0 = chipsRight + MESH_CARD_GAP + pad;
        for (let d = 0; d < 1200 && !found; d += 6) {
          if (clearAt(right0, top0 + d)) {
            left = right0;
            top = top0 + d;
            found = true;
          }
        }
      }
      const upright = side;
      for (let d = 0; d < 800 && !upright && !meshBox; d += 6) {
        if (clear(left0 - d)) {
          left = left0 - d;
          break;
        }
        if (clear(left0 + d)) {
          left = left0 + d;
          break;
        }
      }
      for (let d = 0; d < 1200 && upright; d += 6) {
        if (clearAt(left0, top0 + d)) {
          top = top0 + d;
          break;
        }
        if (!meshBox && top0 - d >= P.margin && clearAt(left0, top0 - d)) {
          top = top0 - d;
          break;
        }
      }
      const used: Record<CardKind, number> = { formula: 0, amount: 0, event: 0 };
      const rows: { bottom: number; t: number }[] = [];
      for (const it of mine) {
        const k0 = used[it.kind]++;
        const x = left;
        const y = top + pad + RANK.slice(0, RANK.indexOf(it.kind)).reduce((sum, k) => sum + p.count[k] * (p.hk[k] + gap), 0) + k0 * (p.hk[it.kind] + gap);
        map.set(it.key, { dx: x - it.x, dy: y - it.y });
        rows.push({ bottom: y + it.h, t: Math.max(spanOf(s).a, it.t) });
      }
      const times = [...new Set(rows.map((r) => r.t))].sort((u, v) => u - v);
      times.forEach((t, k) => {
        const bottom = Math.max(...rows.filter((r) => r.t <= t + 1e-6).map((r) => r.bottom));
        cards.push({ x: left - pad, y: top, w: p.widest + pad * 2, h: bottom + pad - top, t, until: times[k + 1] });
      });
    }
    const out = { map, cards };
    stacks.set(s, out);
    return out;
  };
  const TAGS: string[] = [];
  const GULPS: string[] = [];
  const LOGS = new Map<number, LogCard>();
  const HANDED: Gulp[] = [];
  {
    const sigOf = (label: string): { fn: string; args: ArgRow[] } => {
      const hit2 = /^([^()]+?)\s*\((.*)\)\s*$/u.exec(label);
      if (!hit2) return { fn: label.trim(), args: [] };
      return { fn: (hit2[1] as string).trim(), args: argRows(hit2[2] as string) };
    };
    const nameOf = partyName;
    const FONTS = { k: { ...T.chip, size: 13, weight: 600 }, f: { ...T.chip, size: 14, weight: 700 }, p: { ...T.chip, size: 13, weight: 500 }, n: { ...T.chip, size: 13, weight: 500 }, v: { ...T.chip, size: 13, weight: 700 } };
    type Run = [keyof typeof FONTS, string][];
    const W = (t: string, cls: keyof typeof FONTS): number => textWidth(t, FONTS[cls]);
    const tsp = (cls: string, t: string): string => `<tspan class="${cls}">${esc(t)}</tspan>`;
    const runW = (run: Run): number => run.reduce((sum, [cls, t]) => sum + W(t, cls), 0);
    const runOf = (run: Run): string => run.map(([cls, t]) => tsp(cls, t)).join("");
    const BASE = 13 * 0.36;
    const build = (c: PipeCallLane): CallTag => {
      const { fn, args } = sigOf(c.label as string);
      const who = nameOf(c.to);
      const vals = args;
      const pad = 14;
      const two = runW([["k", `${who}.`], ["f", fn]]) > 200;
      const headH = two ? 52 : 36;
      const rowH = 25;
      const head: Run = [["k", `${who}.`], ["f", fn]];
      const nameW = Math.max(0, ...vals.map((v) => W(v.name, "n")));
      const valW = Math.max(0, ...vals.map((v) => W(v.value, "v")));
      const w = Math.max(two ? Math.max(W(who, "k"), W(fn, "f")) : runW(head), nameW + 22 + valW) + pad * 2;
      const h = headH + (vals.length > 0 ? vals.length * rowH + 8 : 0);
      return { w, h, title: `${who}.${fn}`, rows: vals, draw: (x, y) =>
          `<g class="dg-pp-fn"><rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="12"/>${two ? `<text x="${r1(x + pad)}" y="${r1(y + 17 + BASE)}">${tsp("k", who)}</text><text x="${r1(x + pad)}" y="${r1(y + 36 + 14 * 0.36)}">${tsp("f", fn)}</text>` : `<text x="${r1(x + pad)}" y="${r1(y + headH / 2 + 14 * 0.36)}">${runOf(head)}</text>`}` +
          (vals.length > 0 ? `<path class="hr" d="M ${r1(x + 1)} ${r1(y + headH)} H ${r1(x + w - 1)}"/>` : "") +
          vals
            .map((v, i) => {
              const yy = y + headH + 4 + rowH * i + rowH / 2 + BASE;
              return `<text x="${r1(x + pad)}" y="${r1(yy)}">${tsp("n", v.name)}</text><text x="${r1(x + w - pad)}" y="${r1(yy)}" text-anchor="end">${tsp("v", v.value)}</text>`;
            })
            .join("") +
          `</g>` };
    };
    const obst: Obst[] = [];
    const movedKeys = new Set<PipeChip | PipeEventChip>();
    const cardsAll: Wallet[] = [];
    const rebuild = (): void => {
      obst.length = 0;
      movedKeys.clear();
      cardsAll.length = 0;
      stacks.clear();
      const keep = (x: number, y: number, w: number, h: number): void => {
        if ([x, y, w, h].every((v) => Number.isFinite(v))) obst.push({ x, y, w, h });
      };
      const seg = (pts: readonly Point[], half: number, call?: number): void =>
        pts.slice(1).forEach((q, i) => {
          const p = pts[i] as Point;
          keep(Math.min(p[0], q[0]) - half, Math.min(p[1], q[1]) - half, Math.abs(q[0] - p[0]) + half * 2, Math.abs(q[1] - p[1]) + half * 2);
          if (call !== undefined) (obst[obst.length - 1] as Obst).call = call;
        });
      for (const p of layout.parties) {
        keep(p.x, p.y, p.w, p.h);
        if (p.label) keep(p.label.x, p.label.y, p.label.w, p.label.h);
      }
      for (const r of [...(layout.housings ?? []), ...(layout.glasses ?? []), ...(layout.plates ?? []), ...(layout.gauges ?? []), ...(layout.folds ?? [])]) keep(r.x, r.y, r.w, r.h);
      timeline.steps.forEach((_, s) => {
        const st = stackOf(s);
        for (const k of st.map.keys()) movedKeys.add(k);
        for (const c of st.cards) {
          keep(c.x, c.y, c.w, c.h);
          cardsAll.push(c);
        }
      });
      for (const c of [...layout.chips, ...layout.events]) if (!movedKeys.has(c) && (c as PipeChip).kind !== "return") keep(c.x, c.y, c.w, c.h);
      for (const l of layout.lanes) seg(l.points, 13, l.call);
      // 移す額の札が通る道も避ける
      for (const fl of layout.flows ?? []) seg(fl.points, 24);
      for (const l of layout.mains ?? []) seg(l.points, 13);
      for (const l of [...(layout.valuePipes ?? []), ...(layout.stubs ?? [])]) seg(l.points, 15);
      for (const l of layout.writes ?? []) seg(l.points, 4);
      for (const t of layout.ties ?? []) keep(t.x - 4, Math.min(t.y1, t.y2), 8, Math.abs(t.y2 - t.y1));
      for (const bu of layout.buses ?? []) keep(Math.min(bu.x1, bu.x2), bu.y - 15, Math.abs(bu.x2 - bu.x1), 30);
      for (const tk of layout.tanks ?? []) keep(tk.x, tk.y, tk.w, tk.h);
      // 券で描く値は線を描かず、券の置き場は後で決めるので、呼び出しの札が避ける物に数えない (Tracelyth #221)
      for (const l of (layout.links ?? []).filter((x) => !x.label?.ticket)) {
        seg(l.points, 3);
        for (const r of l.delta ? [l.label, l.delta] : [l.label]) keep(r.x, r.y, r.w, r.h);
      }
    };
    rebuild();
    const GAP = 8;
    const hit = (r: Rect, more: readonly Obst[], own?: number): number =>
      [...obst, ...more].reduce((sum, o) => {
        if (own !== undefined && o.call === own) return sum;
        const ix = Math.min(r.x + r.w, o.x + o.w + GAP) - Math.max(r.x, o.x - GAP);
        const iy = Math.min(r.y + r.h, o.y + o.h + GAP) - Math.max(r.y, o.y - GAP);
        return ix > 0 && iy > 0 ? sum + ix * iy : sum;
      }, 0);
    const far = (r: Rect, [px, py]: Point): number => Math.hypot(px - Math.max(r.x, Math.min(px, r.x + r.w)), py - Math.max(r.y, Math.min(py, r.y + r.h)));
    // 呼び出しごとの時間。開いてから戻るまでのうち、子の呼び出しが開いていない間がその呼び出しの「今」
    const calls1 = [...layout.calls].filter((c) => c.label).sort((u, v) => u.index - v.index);
    const laneOf = (c: PipeCallLane): PipeLane | undefined =>
      layout.lanes.find((x) => x.call === c.index && x.step === c.step) ?? layout.lanes.find((x) => x.call === c.index);
    const TIMES = new Map(calls1.map((c): [number, OpenClose] => {
      const lane = laneOf(c);
      const open = (lane ? timeOf(lane.step, lane.opened) : undefined) ?? spanOf(c.step).a;
      const close = c.close ? (timeOf(c.close.step, c.close.event) ?? spanOf(c.close.step).b) : timeline.last;
      return [c.index, { open, close }];
    }));
    const kidsOf = (c: PipeCallLane): PipeCallLane[] =>
      calls1.filter((k) => (k.depth ?? 0) === (c.depth ?? 0) + 1 && (TIMES.get(k.index) as OpenClose).open >= (TIMES.get(c.index) as OpenClose).open && (TIMES.get(k.index) as OpenClose).open < (TIMES.get(c.index) as OpenClose).close);
    const minus = (win: Span, holes: Span[]): Span[] =>
      holes.reduce((acc, [h0, h1]) => acc.flatMap(([u, v]): Span[] => (h1 <= u || h0 >= v ? [[u, v]] : [...(h0 > u ? [[u, h0] as Span] : []), ...(h1 < v ? [[h1, v] as Span] : [])])), [win]);
    const NOW = new Map(calls1.map((c): [number, Span[]] => {
      const { open, close } = TIMES.get(c.index) as OpenClose;
      const holes = kidsOf(c).map((k): Span => [(TIMES.get(k.index) as OpenClose).open, (TIMES.get(k.index) as OpenClose).close]);
      const all = minus([open, close], holes).filter(([u, v]) => v - u > 0.05);
      // 子の呼び出しの後に戻った時間が短い時は、親の札を出し直さない
      return [c.index, all.filter(([u, v], i) => i === 0 || v - u >= 1.2)];
    }));
    const meets = (w1: readonly Span[], w2: readonly Span[]): boolean => w1.some(([u1, v1]) => w2.some(([u2, v2]) => u1 < v2 && u2 < v1));
    const items: CallItem[] = [];
    for (const c of calls1) {
      const lane = laneOf(c);
      if (!lane || lane.points.length < 2) continue;
      const { open, close } = TIMES.get(c.index) as OpenClose;
      const lead = (wins: Span[]): Span[] => wins.map(([u, v]): Span => [Math.abs(u - open) < 1e-6 ? u + MOTION.draw * 0.6 : u, v]);
      items.push({ c, lane, tag: build(c), wins: lead(NOW.get(c.index) as Span[]) });
    }
    // 札を空いた所へ置く時に、札から線までの間を箱がふさいでいるかを見る
    const cross = ([x1, y1]: Point, [x2, y2]: Point, o: Rect): boolean => {
      let t0 = 0;
      let t1 = 1;
      const dx = x2 - x1;
      const dy = y2 - y1;
      for (const [p, q] of [[-dx, x1 - o.x], [dx, o.x + o.w - x1], [-dy, y1 - o.y], [dy, o.y + o.h - y1]] as [number, number][]) {
        if (p === 0) {
          if (q < 0) return false;
          continue;
        }
        const t = q / p;
        if (p < 0) t0 = Math.max(t0, t);
        else t1 = Math.min(t1, t);
        if (t0 > t1) return false;
      }
      return true;
    };
    const RESERVED = new Map<CallItem, Rect>();
    const fitHeight = (): void => {
      const low = Math.max(0, ...cardsAll.map((c) => c.y + c.h + P.margin));
      if (low > layout.height) layout.height = low;
    };
    fitHeight();
    {
      const unite = (p: PipeParty): Rect => {
        if (!p.label || ![p.label.x, p.label.y, p.label.w, p.label.h].every((v) => Number.isFinite(v))) return p;
        const x0 = Math.min(p.x, p.label.x);
        const y0 = Math.min(p.y, p.label.y);
        return { x: x0, y: y0, w: Math.max(p.x + p.w, p.label.x + p.label.w) - x0, h: Math.max(p.y + p.h, p.label.y + p.label.h) - y0 };
      };
      // 札入れは箱の位置から作り直すため、箱の手前と後ろを広げる切れ目を探す時は札入れを外す (cards を false にする)
      const rigid = (cards = true): Rect[] =>
        [...layout.parties.map(unite), ...(layout.housings ?? []), ...(layout.tanks ?? []), ...(layout.plates ?? []), ...(layout.chips ?? []), ...(layout.events ?? []), ...(layout.folds ?? []), ...(layout.gauges ?? []), ...(layout.links ?? []).filter((l) => !l.label?.ticket).flatMap((l) => (l.delta ? [l.label, l.delta] : [l.label])), ...(cards ? cardsAll : [])].filter((r) => [r.x, r.y, r.w, r.h].every((v) => Number.isFinite(v)));
      const gapsOf = (axis: "x" | "y", cards = true): Span[] => {
        const ivs = rigid(cards)
          .map((r): Span => (axis === "y" ? [r.y, r.y + r.h] : [r.x, r.x + r.w]))
          .sort((u, v) => u[0] - v[0]);
        const out2: Span[] = [];
        let end = 0;
        for (const [u, v] of ivs) {
          if (u > end + 2) out2.push([end, u]);
          end = Math.max(end, v);
        }
        out2.push([end, axis === "y" ? layout.height : layout.width]);
        return out2;
      };
      // cut より先 (下か右) の物を d だけずらし、cut をまたぐ物は伸ばす。元へ戻す関数を返す
      const shift = (axis: "x" | "y", cut: number | ((y: number) => number), d: number, extra: readonly object[]): (() => void) => {
        const log: [Rec, string | number, unknown][] = [];
        const put = (o: Rec, k: string | number, v: number): void => {
          log.push([o, k, o[k]]);
          o[k] = v;
        };
        const seen = new WeakSet<object>();
        const POS = axis === "y" ? ["y", "y1", "y2", "cy", "base"] : ["x", "x1", "x2", "cx"];
        const SIZE = axis === "y" ? "h" : "w";
        const cutOf: (y: number) => number = typeof cut === "function" ? cut : () => cut as number;
        const yOf = (o: Rec): number =>
          typeof o.y === "number"
            ? o.y + (typeof o.h === "number" ? o.h / 2 : 0)
            : typeof o.y1 === "number"
              ? Math.min(o.y1, o.y2 as number)
              : typeof o.cy === "number"
                ? o.cy
                : typeof o.base === "number"
                  ? o.base
                  : 0;
        const walk = (o: unknown): void => {
          if (o === null || typeof o !== "object" || seen.has(o)) return;
          seen.add(o);
          if (Array.isArray(o)) {
            if (o.length === 2 && typeof o[0] === "number" && typeof o[1] === "number") {
              const i = axis === "y" ? 1 : 0;
              if (o[i] > cutOf(o[1])) put(o as unknown as Rec, i, o[i] + d);
              return;
            }
            for (const v of o) walk(v);
            return;
          }
          const c0 = cutOf(yOf(o as Rec));
          const lead = (o as Rec)[axis];
          const across = typeof lead === "number" && typeof (o as Rec)[SIZE] === "number" && lead < c0 && lead + ((o as Rec)[SIZE] as number) > c0;
          for (const [k, v] of Object.entries(o)) {
            if (typeof v === "number") {
              if (POS.includes(k) && v > c0) put(o as Rec, k, v + d);
              else if (k === SIZE && across) put(o as Rec, k, v + d);
            } else walk(v);
          }
        };
        for (const [k, v] of Object.entries(layout)) if (k !== "width" && k !== "height") walk(v);
        for (const e of extra) walk(e);
        const side = axis === "y" ? "height" : "width";
        put(layout as unknown as Rec, side, layout[side] + d);
        return () => {
          for (let i = log.length - 1; i >= 0; i--) {
            const [o, k, v] = log[i] as [Rec, string | number, unknown];
            o[k] = v;
          }
        };
      };
      if (layout.fixed !== undefined) {
        // 固定した形の図 (Tracelyth #165) は、呼び出しの札を箱の上の右半分に出し、同じ時に出る札は上へ積む。
        // 札入れと札が図の上端からはみ出す時は、図の全体を下げてから置き直す
        const tokenBoxes = layout.parties.filter((p) => p.shape === "token");
        const touches = (a: Rect, b: Rect): boolean => a.x < b.x + b.w + GAP && b.x < a.x + a.w + GAP && a.y < b.y + b.h + GAP && b.y < a.y + a.h + GAP;
        // 箱を下に集める形 (Tracelyth #166) は、トークンの箱への呼び出しの札を箱の下の右半分に出し、同じ時に出る札は下へ積む。
        // 札入れと札が図の下端からはみ出す時は、図の高さを伸ばす
        // 母線型 (Tracelyth #168) は箱の下の札入れの右に、帳簿型は人の列と呼び出しより上に出す
        const under = layout.fixed.shape === "bottom" || layout.fixed.cards === "below";
        const placeAbove = (): { it: CallItem; r: Rect }[] => {
          const res: { it: CallItem; r: Rect }[] = [];
          for (const it of items) {
            // 札は呼ばれた物の上に出す。列の中のコントラクトへの呼び出しは、そのコントラクトの上に出す
            const anchor = layout.parties.find((p) => p.id === it.c.to) ?? tokenBoxes[0];
            if (!anchor) continue;
            // 網型のトークンの箱への呼び出しの札は、箱の並びの右に箱の上端から出し、重なる時は下へ積む (Tracelyth #225)
            // 列の中のコントラクトへの呼び出しの札も、網型は箱の並びの右に出す。人の列の上に出すと、箱と人の間の帯に収まらず箱より上へ積まれる
            const beside = (layout.fixed as PipeFixed).shape === "mesh" && tokenBoxes.length > 0;
            const below = beside || (under && anchor.shape === "token");
            const alignedX = leftAligned() && anchor.shape === "token" ? anchor.x + (plan2.has(anchor) ? (plan2.get(anchor) as CardPlan).widest + 24 + 16 : 0) : undefined;
            const r = beside
              ? { x: boxesRight() + MESH_CARD_GAP, y: anchor.y, w: it.tag.w, h: it.tag.h }
              : { x: alignedX ?? colX(anchor), y: below ? belowBox(anchor) : (anchor.shape === "token" ? ceilingOf(anchor) : anchor.y) - 18 - it.tag.h, w: it.tag.w, h: it.tag.h };
            // 処理を借りる呼び出しの線の札と、コントラクトを囲む枠と、止まった戻りの札 (Tracelyth #207) にも寄せず、重なる時は外へ積む
            const restOf = (x: PipeChip): Rect => {
              const e = x.path?.[(x.path as Point[]).length - 1];
              return e ? { x: e[0] - x.w / 2, y: e[1] - x.h / 2, w: x.w, h: x.h } : x;
            };
            // 同じステップに出す札入れとログの札にも重ねない (Tracelyth #215)
            const shownWith = (t0: number, t1: number): boolean => meets(it.wins, [[t0, t1]]);
            const keepOff: Rect[] = [...(layout.callTags ?? []), ...(layout.enclosures ?? []), ...meshGaugeRects(), ...layout.chips.filter((x) => x.kind === "return" && x.w > 0).map(restOf), ...timeline.steps.flatMap((_, s) => (shownWith(spanOf(s).a, spanOf(s).b) ? stackOf(s).cards : [])), ...(layout.events ?? []).filter((e) => !timeline.steps.some((_, s) => stackOf(s).map.has(e)) && shownWith(spanOf(e.step).a, spanOf(e.step).b))];
            // 札は管の縁からも離す。管は16pxの太さで描くので、線の真ん中から8外を管の縁とする (Tracelyth #209)
            const lineBoxes: Rect[] = [...(layout.calls ?? []), ...(layout.valuePipes ?? []), ...(layout.links ?? []), ...(layout.writes ?? [])].flatMap((l) => (l.points ?? []).slice(1).map((q, k) => {
              const p = l.points[k] as Point;
              return { x: Math.min(p[0], q[0]) - 8, y: Math.min(p[1], q[1]) - 8, w: Math.abs(p[0] - q[0]) + 16, h: Math.abs(p[1] - q[1]) + 16 };
            }));
            for (let guard = 0; guard < 50; guard++) {
              const hit2 = res.find((o) => meets(o.it.wins, it.wins) && touches(o.r, r))?.r ?? keepOff.find((t) => touches(t, r)) ?? lineBoxes.find((t) => touches(t, r));
              if (!hit2) break;
              r.y = below ? hit2.y + hit2.h + GAP : hit2.y - GAP - r.h;
            }
            res.push({ it, r });
          }
          return res;
        };
        // 呼び出しの札は、箱の中心から右へ16pxの所に左端を揃えた列に置く (Tracelyth #209)
        const colX = (box: PipeParty): number =>
          (leftAligned() && box.shape === "token" ? box.x + (plan2.has(box) ? (plan2.get(box) as CardPlan).widest + 24 + 16 : 0) : undefined) ?? box.x + box.w / 2 + 16 + gaugeRoom(box);
        // ログの札は呼び出しの札を置いた後に、描く大きさで、出した箱の右下 (管より下) に置く。
        // 箱と枠と槽と線の札と止まったokの札と呼び出しの札と管とほかの札から8px離す。同じログは暫定から確定まで同じ所に置く
        const placeLogs = (cards: readonly Rect[]): Rect[] => {
          // 網の形のログの札は、箱の並びの右に箱の上端から出す置き方 (Tracelyth #225) のまま動かさない
          if ((layout.fixed as PipeFixed).shape === "mesh") return [];
          const restAt = (x: PipeChip): Rect => {
            const e = x.path?.[(x.path as Point[]).length - 1];
            return e ? { x: e[0] - x.w / 2, y: e[1] - x.h / 2, w: x.w, h: x.h } : x;
          };
          const solids: Rect[] = [...layout.parties, ...layout.parties.flatMap((p) => (p.label ? [p.label] : [])), ...(layout.tanks ?? []), ...layout.housings.filter((h) => !h.enclosed), ...(layout.enclosures ?? []), ...(layout.callTags ?? []), ...layout.chips.filter((x) => x.kind === "return" && x.w > 0).map(restAt), ...cards];
          const pipes: Rect[] = [...(layout.calls ?? []), ...(layout.valuePipes ?? []), ...(layout.links ?? []), ...(layout.writes ?? [])].flatMap((l) => (l.points ?? []).slice(1).map((q, k) => {
            const p = l.points[k] as Point;
            return { x: Math.min(p[0], q[0]) - 8, y: Math.min(p[1], q[1]) - 8, w: Math.abs(p[0] - q[0]) + 16, h: Math.abs(p[1] - q[1]) + 16 };
          }));
          const placed: Rect[] = [];
          const free = (r: Rect): boolean => r.y >= P.margin && r.x >= P.margin && ![...solids, ...placed, ...pipes].some((o) => touches(o, r));
          const near: Point[] = [];
          for (let dx = -240; dx <= 240; dx += 8) for (let dy = -240; dy <= 240; dy += 8) near.push([dx, dy]);
          near.sort((p, q) => Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1]));
          for (const id of [...new Set(layout.events.map((e) => e.id))]) {
            const evs = layout.events.filter((e) => e.id === id);
            const box = layout.parties.find((p) => p.id === (evs[0] as PipeEventChip).party);
            if (!box || (under && box.shape === "token")) continue;
            const w = Math.max(...evs.map((e) => logSize(e).w));
            const h = Math.max(...evs.map((e) => logSize(e).h));
            // ログの札は、出した箱 (枠が在れば枠) の右に8px離して、管より下の一番上の空いた所に置く。右が塞がる時は真下、次に左に置く
            const encl = (layout.enclosures ?? []).find((x) => x.party === box.id);
            const body = encl ?? box;
            const y0 = box.y + box.h / 2 + 16;
            const at = (x: number, y: number): Rect => ({ x, y, w, h });
            const inside = (t: Rect): boolean => t.x + t.w <= layout.width - P.margin;
            const scan = (x: number, keep2: (t: Rect) => boolean): Rect | undefined => {
              for (let dy = 0; dy <= 64; dy += 8) {
                const t = at(x, y0 + dy);
                if (free(t) && keep2(t)) return t;
              }
              return undefined;
            };
            const rightX = body.x + body.w + GAP;
            const leftX = body.x - GAP - w;
            // 横が塞がっている時は、箱 (枠) の真下に左端を揃えて置く
            const below = at(body.x, body.y + body.h + GAP);
            let r = scan(rightX, inside) ?? (free(below) ? below : undefined) ?? scan(leftX, () => true) ?? scan(rightX, () => true);
            if (!r) {
              const d = near.find(([dx, dy]) => free(at(rightX + dx, y0 + dy)));
              r = d ? at(rightX + d[0], y0 + d[1]) : at(rightX, y0);
            }
            for (const e of evs) {
              e.x = r.x;
              e.y = r.y;
            }
            placed.push({ ...r });
          }
          return placed;
        };
        let above = placeAbove();
        const highest = Math.min(...above.map((x) => x.r.y), ...timeline.steps.flatMap((_, s) => stackOf(s).cards.map((c) => c.y)));
        if (highest < P.margin) {
          shift("y", -1e9, P.margin - highest, []);
          rebuild();
          above = placeAbove();
        }
        // ログの札は図を下げる高さに数えない。ログの有る呼び出しと無い呼び出しで、箱の置き場所を変えないため (Tracelyth #209)
        const logRects = placeLogs([...above.map((x) => x.r), ...timeline.steps.flatMap((_, s) => stackOf(s).cards)]);
        const lowest = Math.max(...above.map((x) => x.r.y + x.r.h), ...timeline.steps.flatMap((_, s) => stackOf(s).cards.map((c) => c.y + c.h)), ...logRects.map((r) => r.y + r.h));
        for (const r of logRects) if (r.x + r.w + P.margin > layout.width) layout.width = r.x + r.w + P.margin;
        if (lowest + P.margin > layout.height) layout.height = lowest + P.margin;
        for (const x of above) {
          RESERVED.set(x.it, x.r);
          if (x.r.x + x.r.w + P.margin > layout.width) layout.width = x.r.x + x.r.w + P.margin;
        }
        for (const c of timeline.steps.flatMap((_, s) => stackOf(s).cards)) if (c.x + c.w + P.margin > layout.width) layout.width = c.x + c.w + P.margin;
      }
      for (const fl of layout.fixed !== undefined ? [] : (layout.flows ?? [])) {
        const pts = fl.points;
        if (pts.length < 2) continue;
        const box = layout.parties.find((p) => p.shape === "token" && pts.slice(1).some((q, i) => {
          const p0 = pts[i] as Point;
          return Math.abs(q[1] - p0[1]) < 1 && q[1] > p.y && q[1] < p.y + p.h && Math.min(p0[0], q[0]) < p.x && Math.max(p0[0], q[0]) > p.x + p.w;
        }));
        if (!box) continue;
        const chip = layout.chips.find((c) => c.step === fl.step && c.kind === "amount" && c.token === fl.token);
        const label = chip?.text ?? `${fl.amount} ${fl.token}`;
        const need = (textWidth(label, T.chip) + FLOW_MOVE.coinPad * 2) * FLOW_MOVE.scale + 48;
        for (const side of ["left", "right"]) {
          const xs = pts.map((p) => p[0]);
          const lo = side === "left" ? Math.min(...xs) : box.x + box.w;
          const hi = side === "left" ? box.x : Math.max(...xs);
          if (hi - lo >= need) continue;
          const gap = gapsOf("x", false).find(([g0, g1]) => g1 > lo && g0 < hi);
          if (gap) {
            shift("x", (Math.max(gap[0], lo) + Math.min(gap[1], hi)) / 2, need - (hi - lo), []);
            rebuild();
            continue;
          }
          // 図の全体を通る縦の切れ目が無い時は、段の間の高さで切れ目を折り、上の段と下の段で別の位置を切る
          const segsAll = [...layout.lanes, ...layout.calls, ...(layout.valuePipes ?? []), ...(layout.flows ?? []), ...(layout.writes ?? []), ...(layout.mains ?? []).flatMap((x) => x.branches ?? [])].flatMap((l) => (l.points ?? []).slice(1).map((q, i): [Point, Point] => [l.points[i] as Point, q]));
          const clearAt = (x: number, keep2: (r: Rect) => boolean): boolean => !rigid(false).some((r) => keep2(r) && r.x < x && r.x + r.w > x);
          for (const [y0, y1] of gapsOf("y", false)) {
            const jog = (y0 + y1) / 2;
            if (jog >= box.y) continue;
            const low = (r: Rect): boolean => r.y + r.h / 2 >= jog;
            let cl: number | undefined;
            for (let x = lo + 2; x < hi - 1 && cl === undefined; x += 2) if (clearAt(x, low)) cl = x;
            if (cl === undefined) continue;
            let ct: number | undefined;
            for (let dx = 0; dx < 400 && ct === undefined; dx += 2) for (const x of [cl + dx, cl - dx]) if (ct === undefined && clearAt(x, (r) => !low(r))) ct = x;
            if (ct === undefined) continue;
            const a = Math.min(cl, ct);
            const b = Math.max(cl, ct);
            const crossing =
              segsAll.some(([p, q]) => (p[1] - jog) * (q[1] - jog) < 0 && Math.max(p[0], q[0]) > a && Math.min(p[0], q[0]) < b) ||
              (layout.ties ?? []).some((t) => (t.y1 - jog) * (t.y2 - jog) < 0 && t.x > a && t.x < b);
            if (crossing) continue;
            shift("x", (y) => (y < jog ? ct : cl) as number, need - (hi - lo), []);
            rebuild();
            break;
          }
        }
      }
      const NEAR = 56;
      const fits = (it: CallItem, more: readonly Rect[]): { r: Rect; score: number; above: boolean } | undefined => {
        const pts = it.lane.points;
        const entry = pts[pts.length - 1] as Point;
        const along = pts.slice(1).flatMap((q, i) => {
          const p = pts[i] as Point;
          const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 12));
          return Array.from({ length: n + 1 }, (_, k): Point => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
        });
        const xs = pts.map((p) => p[0]);
        const ys = pts.map((p) => p[1]);
        let best: { r: Rect; score: number; above: boolean } | undefined;
        for (let x = Math.min(...xs) - it.tag.w - 60; x <= Math.max(...xs) + 60; x += 6) {
          for (let y = Math.min(...ys) - it.tag.h - 60; y <= Math.max(...ys) + 60; y += 6) {
            const r = { x, y, w: it.tag.w, h: it.tag.h };
            if (r.x < 8 || r.y < 8 || r.x + r.w > layout.width - 8 || r.y + r.h > layout.height - 8) continue;
            if (hit(r, more) > 0) continue;
            const near3 = Math.min(...along.map((p) => far(r, p)));
            if (near3 > NEAR) continue;
            let above = false;
            let flatD = Infinity;
            for (const [i, q] of pts.slice(1).entries()) {
              const p = pts[i] as Point;
              if (Math.abs(q[1] - p[1]) >= 1 || Math.abs(q[0] - p[0]) < 1) continue;
              const d2 = far(r, [Math.max(Math.min(p[0], q[0]), Math.min(r.x + r.w / 2, Math.max(p[0], q[0]))), p[1]]);
              if (d2 < flatD) {
                flatD = d2;
                above = r.y + r.h <= p[1] + 1;
              }
            }
            above = above && flatD <= near3 + 1;
            const score = near3 + far(r, entry) * 0.25 + (above ? 80 : 0);
            if (!best || score < best.score) best = { r, score, above };
          }
        }
        return best;
      };
      const kept: { it: CallItem; r: Rect }[] = [];
      for (const it of layout.fixed !== undefined ? [] : items) {
        const moreOf = (): Rect[] => kept.filter((x) => meets(x.it.wins, it.wins)).map((x) => x.r);
        let got = fits(it, moreOf());
        if (!got || got.above) {
          const pts = it.lane.points;
          const tries: { axis: "x" | "y"; cut: number; d: number }[] = [];
          for (const axis of ["y", "x"] as const) {
            const k = axis === "y" ? 1 : 0;
            const size = axis === "y" ? it.tag.h : it.tag.w;
            const lo = Math.min(...pts.map((p) => p[k])) - size - 60;
            const hi = Math.max(...pts.map((p) => p[k])) + size + 60;
            for (const [g0, g1] of gapsOf(axis)) {
              if (g1 < lo || g0 > hi) continue;
              tries.push({ axis, cut: (g0 + g1) / 2, d: Math.max(16, size + GAP * 2 + 12 - (g1 - g0)) });
            }
          }
          const costOf = (g: { score: number; above: boolean }, d: number): number => d + g.score + (g.above ? 300 : 0);
          let pick: { t: (typeof tries)[number]; cost: number } | undefined;
          for (const t of tries) {
            const undo = shift(t.axis, t.cut, t.d, kept.map((x) => x.r));
            rebuild();
            const g = fits(it, moreOf());
            if (g && (!pick || costOf(g, t.d) < pick.cost)) pick = { t, cost: costOf(g, t.d) };
            undo();
            rebuild();
          }
          if (pick && (!got || pick.cost < costOf(got, 0))) {
            shift(pick.t.axis, pick.t.cut, pick.t.d, kept.map((x) => x.r));
            rebuild();
            got = fits(it, moreOf());
          }
        }
        if (got) kept.push({ it, r: got.r });
      }
      for (const x of kept) RESERVED.set(x.it, x.r);
      fitHeight();
    }
    const placed: { it: CallItem; r: Rect }[] = [];
    for (const it of items) {
      const { tag, lane } = it;
      const pts = lane.points;
      const entry = pts[pts.length - 1] as Point;
      if (RESERVED.has(it)) {
        placed.push({ it, r: RESERVED.get(it) as Rect });
        continue;
      }
      const along = pts.slice(1).flatMap((q, i) => {
        const p = pts[i] as Point;
        const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 12));
        return Array.from({ length: n + 1 }, (_, k): Point => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
      });
      const more = placed.filter((x) => meets(x.it.wins, it.wins)).map((x) => x.r);
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      let best: { r: Rect; score: number } | undefined;
      for (let x = Math.min(...xs) - tag.w - 240; x <= Math.max(...xs) + 240; x += 8) {
        for (let y = Math.min(...ys) - tag.h - 200; y <= Math.max(...ys) + 200; y += 8) {
          const r = { x, y, w: tag.w, h: tag.h };
          if (r.x < 8 || r.y < 8 || r.x + r.w > layout.width - 8 || r.y + r.h > layout.height - 8) continue;
          const near3 = Math.min(...along.map((p) => far(r, p)));
          const nearest = along.reduce((bp, p) => (far(r, p) < far(r, bp) ? p : bp), along[0] as Point);
          const e0: Point = [Math.max(r.x, Math.min(nearest[0], r.x + r.w)), Math.max(r.y, Math.min(nearest[1], r.y + r.h))];
          const crosses = near3 > 28 && layout.parties.some((o) => cross(e0, nearest, { x: o.x + 2, y: o.y + 2, w: o.w - 4, h: o.h - 4 }));
          const score = hit(r, more) * 50 + near3 + far(r, entry) * 0.25 + (crosses ? 4e3 : 0);
          if (!best || score < best.score) best = { r, score };
        }
      }
      if (best) placed.push({ it, r: best.r });
    }
    layout.callCards = placed.map(({ it, r }) => ({ call: `${it.c.from}>${it.c.to}`, title: it.tag.title, rows: it.tag.rows, x: r.x, y: r.y, w: it.tag.w, h: it.tag.h, shown: it.wins }));
    layout.wallets = cardsAll.map(({ x, y, w, h }) => ({ x, y, w, h }));
    // 2人を結ぶ線は、札の置き場を空けるために箱を横へずらした後の箱の位置から引き直す。段の間で折ってずらすと線の端が別々に動くため (Tracelyth #107)。
    // 線の札は、置いた呼び出しの札と札入れにも重ねない (Tracelyth #111)
    // 固定した形の図 (Tracelyth #165) の線は、置き直した時に槽の下へ引いてある
    if (layout.fixed === undefined) anchorLinks(layout.links ?? [], (id) => parties.get(id), [...layout.callCards, ...layout.wallets], { x0: 0, x1: layout.width });
    // 札入れに入れた札は、線の傍でなく箱の下の札入れに描くと決めた札なので流れの名指しを持たない。崩れの確かめは線との離れを測らない
    for (const c of movedKeys) if (layout.chips.includes(c as PipeChip)) delete (c as PipeChip).flow;
    // 2人をキーに持つ値は、使う側 (2つ目のキーの人) が持つ券として、使う側の下か上の、線と部品に重ならない一番近い所に置き、
    // 使う側と短い線でつなぐ。同じ値の券はどのステップでも同じ所に置く (Tracelyth #221)
    {
      const M1 = P.margin;
      const keyOf2 = (l: PipeLink): string => `${l.owner}\0${l.name}`;
      const meet2 = (a: Rect, b: Rect): boolean => a.x - 6 < b.x + b.w && b.x - 6 < a.x + a.w && a.y - 6 < b.y + b.h && b.y - 6 < a.y + a.h;
      const solid: Rect[] = [...layout.parties, ...layout.parties.flatMap((p) => (p.label ? [p.label] : [])), ...(layout.housings ?? []), ...(layout.tanks ?? []), ...(layout.plates ?? []).filter((p) => !p.row), ...(layout.gauges ?? []), ...(layout.wallets ?? []), ...(layout.callCards ?? [])].filter((r) => r && [r.x, r.y, r.w, r.h].every((v) => Number.isFinite(v)));
      // 呼び出しの線と値のパイプは太い管で描くので、管の太さの半分を足して離す
      const lines: [Point, Point, number][] = [...[...(layout.calls ?? []), ...(layout.valuePipes ?? [])].flatMap((o) => (Array.isArray(o.points) && o.points.length > 1 ? segs(o.points).map(([a, b]): [Point, Point, number] => [a, b, PIPE_PAD]) : [])), ...(layout.ties ?? []).map((t): [Point, Point, number] => [[t.x, t.y1], [t.x, t.y2], 6])];
      const crosses = (r: Rect): boolean =>
        lines.some(([a, b, pad]) => Math.min(a[0], b[0]) - pad < r.x + r.w && r.x < Math.max(a[0], b[0]) + pad && Math.min(a[1], b[1]) - pad < r.y + r.h && r.y < Math.max(a[1], b[1]) + pad);
      const groups = new Map<string, PipeLink[]>();
      for (const l of layout.links ?? []) if (l.label?.ticket) groups.set(keyOf2(l), [...(groups.get(keyOf2(l)) ?? []), l]);
      const done: Rect[] = [];
      for (const list2 of groups.values()) {
        const p = parties.get((list2[0] as PipeLink).to);
        if (!p) continue;
        const w = Math.max(...list2.map((l) => l.label.w));
        const h = Math.max(...list2.map((l) => l.label.h));
        const foot = Math.max(p.y + p.h, p.label ? p.label.y + p.label.h : 0);
        const cx = p.x + p.w / 2;
        const spots: { x: number; y: number; d: number }[] = [];
        for (let dy = 0; dy <= 160; dy += 8) for (let dx = 0; dx <= 320; dx += 8) for (const sx of dx ? [-1, 1] : [1]) spots.push({ x: cx - w / 2 + sx * dx, y: foot + TICKET.gap + dy, d: dx + dy * 1.5 });
        for (let dy = 0; dy <= 120; dy += 8) for (let dx = 0; dx <= 320; dx += 8) for (const sx of dx ? [-1, 1] : [1]) spots.push({ x: cx - w / 2 + sx * dx, y: p.y - TICKET.gap - h - dy, d: dx + dy * 1.5 + 60 });
        spots.sort((a, b) => a.d - b.d);
        const block = [...solid, ...done];
        const clear = (r: Rect): boolean => r.x >= M1 && r.y >= M1 && r.x + r.w <= layout.width - M1 && !block.some((o) => meet2(r, o)) && !crosses(r);
        const at = spots.find((s) => clear({ x: s.x, y: s.y, w, h })) ?? (spots[0] as { x: number; y: number; d: number });
        const below = at.y > p.y;
        const left = Math.max(at.x, p.x);
        const right = Math.min(at.x + w, p.x + p.w);
        const tx = (left + right) / 2;
        for (const l of list2) {
          l.label.x = at.x;
          l.label.y = at.y;
          l.label.w = w;
          delete l.delta;
          if (right - left > 8) l.tie = below ? [tx, foot, tx, at.y] : [tx, at.y + h, tx, p.y];
          else delete l.tie;
        }
        done.push({ x: at.x, y: at.y, w, h });
        if (at.y + h + M1 > layout.height) layout.height = at.y + h + M1;
      }
    }
    // ログの札が、箱と人と槽と囲いと札入れと線の札と、同じ時に出る呼び出しの札と、同じステップのほかのログの札に重なる時は、
    // 重ならない一番近い所へ置き直す。図の中に空きが無い時は、図の下を伸ばして置く。札入れに入れた札は札入れの中に描くので動かさない (Tracelyth #215)
    {
      const M0 = P.margin;
      const PAD = 6;
      const meet = (a: Rect, b: Rect): boolean => a.x - PAD < b.x + b.w && b.x - PAD < a.x + a.w && a.y - PAD < b.y + b.h && b.y - PAD < a.y + a.h;
      const solid0: Rect[] = [...layout.parties, ...layout.parties.flatMap((p) => (p.label ? [p.label] : [])), ...(layout.housings ?? []), ...(layout.tanks ?? []), ...(layout.enclosures ?? []), ...(layout.plates ?? []).filter((p) => !p.row), ...(layout.gauges ?? []), ...(layout.folds ?? []), ...(layout.wallets ?? []), ...(layout.links ?? []).flatMap((l) => (l.delta ? [l.label, l.delta] : [l.label]))].filter((r) => r && [r.x, r.y, r.w, r.h].every((v) => Number.isFinite(v)));
      const cardsAt = (s: number): CallCard[] => (layout.callCards ?? []).filter((c) => meets(c.shown, [[spanOf(s).a, spanOf(s).b]]));
      // 横へ動かすより縦へ動かす方を少し嫌い、出した箱の生存線から離れすぎない所を先に試す
      const near: Point[] = [];
      for (let dx = -480; dx <= 480; dx += 8) for (let dy = -360; dy <= 360; dy += 8) near.push([dx, dy]);
      near.sort((u, v) => Math.hypot(u[0], u[1] * 1.2) - Math.hypot(v[0], v[1] * 1.2));
      const deep: Point[] = [];
      for (let dx = -480; dx <= 480; dx += 8) for (let dy = 0; dy <= 1200; dy += 8) deep.push([dx, dy]);
      deep.sort((u, v) => Math.hypot(u[0], u[1]) - Math.hypot(v[0], v[1]));
      // 呼び出しの札が、箱と人と槽と囲いと札入れと線の札と、同じ時に出るほかの呼び出しの札に重なる時は、
      // 全ての置き場が決まった後の位置で、重ならない一番近い所へ置き直す。図の中に空きが無い時は、図の下を伸ばして置く (Tracelyth #221)
      // 呼び出しの線と値のパイプと2人を結ぶ線にも札を重ねない。線が札の上を通ると、線が札の縁に被って見える (Tracelyth #221)
      // 呼び出しの線と値のパイプは太い管で描くので、管の太さの半分を足して離す
      const lineSegs: [Point, Point, number][] = [...[...(layout.calls ?? []), ...(layout.valuePipes ?? [])].flatMap((l) => (Array.isArray(l.points) && l.points.length > 1 ? segs(l.points).map(([a, b]): [Point, Point, number] => [a, b, PIPE_PAD]) : [])), ...(layout.links ?? []).flatMap((l) => (Array.isArray(l.points) && l.points.length > 1 ? segs(l.points).map(([a, b]): [Point, Point, number] => [a, b, 4]) : []))];
      const onLine = (r: Rect): boolean =>
        lineSegs.some(([a, b, pad]) => Math.min(a[0], b[0]) - pad < r.x + r.w && r.x < Math.max(a[0], b[0]) + pad && Math.min(a[1], b[1]) - pad < r.y + r.h && r.y < Math.max(a[1], b[1]) + pad);
      (layout.callCards ?? []).forEach((c, k) => {
        const block = [...solid0, ...(layout.callCards ?? []).filter((o, j) => j !== k && meets(o.shown, c.shown))];
        const at = ([dx, dy]: Point): Rect => ({ x: c.x + dx, y: c.y + dy, w: c.w, h: c.h });
        const clear = (r: Rect): boolean => r.x >= M0 && r.y >= M0 && r.x + r.w <= layout.width - M0 && !block.some((o) => meet(r, o)) && !onLine(r);
        if (clear(at([0, 0]))) return;
        const d =
          near.find((o) => {
            const r = at(o);
            return r.y + r.h <= layout.height - M0 && clear(r);
          }) ?? deep.find((o) => clear(at(o)));
        if (!d) return;
        c.x += d[0];
        c.y += d[1];
        (placed[k] as { it: CallItem; r: Rect }).r = { ...(placed[k] as { it: CallItem; r: Rect }).r, x: c.x, y: c.y };
        if (c.y + c.h + M0 > layout.height) layout.height = c.y + c.h + M0;
        timeline.steps.forEach((_, s2) => {
          if (!meets(c.shown, [[spanOf(s2).a, spanOf(s2).b]])) return;
          for (const f of layout.focus ?? []) {
            if (f.step !== s2) continue;
            const x2 = Math.max(f.x + f.w, c.x + c.w);
            const y2 = Math.max(f.y + f.h, c.y + c.h);
            f.x = Math.min(f.x, c.x);
            f.y = Math.min(f.y, c.y);
            f.w = x2 - f.x;
            f.h = y2 - f.y;
          }
        });
      });
      const placed0: (Rect & { step: number })[] = [];
      for (const e of layout.events ?? []) {
        if (movedKeys.has(e) || !(e.w > 0 && e.h > 0)) continue;
        const travel = (layout.chips ?? [])
          .filter((c) => c.kind === "return" && c.step === e.step && c.path && c.path.length > 1 && c.w > 0)
          .flatMap((c) => {
            const total = lengthOf(c.path as Point[]);
            return Array.from({ length: Math.ceil(total / 12) + 1 }, (_, k) => {
              const [x, y] = along(c.path as Point[], Math.min(total, k * 12));
              return { x: x - c.w / 2, y: y - c.h / 2, w: c.w, h: c.h };
            });
          });
        const block = [...solid0, ...cardsAt(e.step), ...placed0.filter((o) => o.step === e.step), ...travel];
        const at = ([dx, dy]: Point): Rect => ({ x: e.x + dx, y: e.y + dy, w: e.w, h: e.h });
        const clear = (r: Rect): boolean => r.x >= M0 && r.y >= M0 && r.x + r.w <= layout.width - M0 && !block.some((o) => meet(r, o)) && !onLine(r);
        const d =
          near.find((o) => {
            const r = at(o);
            return r.y + r.h <= layout.height - M0 && clear(r);
          }) ?? deep.find((o) => clear(at(o)));
        if (d && (d[0] !== 0 || d[1] !== 0)) {
          e.x += d[0];
          e.y += d[1];
          if (e.y + e.h + M0 > layout.height) layout.height = e.y + e.h + M0;
          // 寄って追う窓が、置き直した札をそのステップで外さないように広げる
          for (const f of layout.focus ?? []) {
            if (f.step !== e.step) continue;
            const x2 = Math.max(f.x + f.w, e.x + e.w);
            const y2 = Math.max(f.y + f.h, e.y + e.h);
            f.x = Math.min(f.x, e.x);
            f.y = Math.min(f.y, e.y);
            f.w = x2 - f.x;
            f.h = y2 - f.y;
          }
        }
        placed0.push({ step: e.step, x: e.x, y: e.y, w: e.w, h: e.h });
      }
    }
    // 呼び出しの札は、置き直しを終えた位置で描く
    for (const { it, r } of placed) {
      for (const [u, v] of it.wins) TAGS.push(`<g class="dg-a" style="${m.vis(u, v)}">${it.tag.draw(r.x, r.y)}</g>`);
    }
  }
  if (ctx.pieces) recordPieces(layout, ctx.pieces);

  // 段ごとに変わらない部品
  const out: string[] = [
    `<defs>${pipeDefs(ctx, layout.tanks)}</defs>`,
    grid(ctx, layout.width, layout.height),
    ...(layout.ledgers ?? []).map((l) => `<path class="dg-pp-ledger" data-pipe-ledger="${esc(l.token)}" d="${ledgerOutline(l)}"/>`),
    ...(layout.enclosures ?? []).map((e) => `<rect class="dg-pp-encl" data-pipe-enclosure="${esc(e.party)}" style="${cs("blue")}" x="${r1(e.x)}" y="${r1(e.y)}" width="${r1(e.w)}" height="${r1(e.h)}" rx="${partRadius(ctx.corner, 18)}"/>`),
    ...layout.housings
      .filter((h) => !h.enclosed)
      .map((h) => {
        const attrs = ` class="dg-pp-housing" data-pipe-housing="${h.party}"`;
        return frameShape(ctx.corner, attrs, h, `<rect${attrs} x="${r1(h.x)}" y="${r1(h.y)}" width="${r1(h.w)}" height="${r1(h.h)}" rx="${P.tank.radius + P.housing.pad / 2}"/>`);
      }),
    ...layout.mains.map(callCase),
    // 名前のすぐ下に入れ物が在る時の短い線は、切れ端に見えるので描かない (Tracelyth #221)
    ...layout.ties.filter((t) => t.y2 - t.y1 >= 24).map((t) => `<path class="dg-pp-tie" d="M ${r1(t.x)} ${r1(t.y1)} V ${r1(t.y2)}"/>`),
    ...(layout.callTags ?? []).map((t) => `<g class="dg-pp-ctag" data-pipe-calltag="${esc(t.from)}>${esc(t.to)}" style="${cs("blue")}"><rect x="${r1(t.x)}" y="${r1(t.y)}" width="${r1(t.w)}" height="${r1(t.h)}" rx="${partRadius(ctx.corner, 5)}"/><text x="${r1(t.x + t.w / 2)}" y="${r1(t.y + t.h / 2 + PIPE_TYPE.chip.size * 0.36)}" text-anchor="middle">${esc(t.text)}</text></g>`),
  ];

  // 光る呼び出しの管。全ての段の分を値の管より先に描き、値の管の下をくぐらせる
  timeline.steps.forEach((_, s) => {
    const { a, b } = spanOf(s);
    const on = (attrs: Record<string, string | number>): string => attrsOf(s, attrs);
    const parts: string[] = [];
    for (const lane of layout.lanes.filter((x) => x.step === s)) {
      const opened = timeOf(s, lane.opened);
      const shut = timeOf(s, lane.shut);
      const shownAt = m.vis(opened ?? a, shut ?? b);
      const draw =
        opened === undefined
          ? ""
          : m.kf([
              [0, { "stroke-dashoffset": 1 }],
              [opened, { "stroke-dashoffset": 1 }, EASE.out],
              [opened + MOTION.draw, { "stroke-dashoffset": 0 }],
              [m.total, { "stroke-dashoffset": 0 }],
            ]);
      parts.push(litPipe(lane, on({ branch: `${lane.from}>${lane.to}`, call: lane.call, pipe: "open" }), shownAt, false, draw, { m, t0: opened ?? a, tEnd: shut ?? b, pre: opened === undefined }));
    }
    // 一番外の呼び出しが戻って全てが確定した段は、送り手から出る管を確定の色で光らせる
    for (const c of layout.calls.filter((x) => x.depth === 0 && x.close?.how === "return" && x.close.step === s)) {
      const t = timeOf(s, c.close?.event) ?? a;
      parts.push(litPipe({ kind: c.kind, width: c.width, points: c.lit }, on({ branch: `${c.from}>${c.to}`, call: c.index, pipe: "done" }), m.vis(t, b), true));
    }
    // 内側の呼び出しは、戻った後もそのステップの間は管を落ち着いた色で残す。
    // 地の細い線だけになると、外側の呼び出しの管より細く平らに見えるため (Tracelyth #209)
    for (const c of layout.calls.filter((x) => x.depth > 0 && x.close?.how === "return" && x.close.step === s)) {
      const t = timeOf(s, c.close?.event) ?? a;
      const d = lineOf(c.lit ?? c.points);
      parts.push(`<g class="dg-a" style="${m.vis(t, b)}"><g${on({ branch: `${c.from}>${c.to}`, call: c.index, pipe: "back" })} class="dg-pp-cstream" style="${cs("blue")}"><path class="dg-pp-ctrack" d="${d}"/></g>${kindCore({ kind: c.kind, width: c.width }, d)}</g>`);
    }
    out.push(`<g class="dg-a" data-pipe-frame="${s}" data-pipe-layer="calls" style="${m.vis(a, b)}">${parts.join("")}</g>`);
  });
  // くぐる所。値の管の縁で呼び出しの管を切る
  const half = P.bus.case / 2 + 2;
  const cut = P.call.case / 2 + 2;
  for (const k of layout.crossings) {
    const d = k.vertical
      ? `M ${r1(k.x - cut)} ${r1(k.y - half)} H ${r1(k.x + cut)} M ${r1(k.x - cut)} ${r1(k.y + half)} H ${r1(k.x + cut)}`
      : `M ${r1(k.x - half)} ${r1(k.y - cut)} V ${r1(k.y + cut)} M ${r1(k.x + half)} ${r1(k.y - cut)} V ${r1(k.y + cut)}`;
    out.push(`<path class="dg-pp-under" data-pipe-crossing="${k.call}" data-pipe-token="${k.token}" data-pipe-under="${k.pipe}" d="${d}"/>`);
  }

  timeline.steps.forEach((span, s) => {
    const { a, b } = spanOf(s);
    const whole: Shown[] = [[a, b + f]];
    const since = (t: number | undefined): Shown[] => (t === undefined ? whole : [[t, b + f]]);
    const until = (t: number): Shown[] => [[a, t + f]];
    /** 時刻 `t` に出る部品。時刻を持たない部品は段の絵と一緒に出る */
    const appear = (t: number | undefined, markup: string): string => (t === undefined ? markup : `<g class="dg-a" style="${m.vis(t, b)}">${markup}</g>`);
    /** 段の始まりから時刻 `t` まで見える部品 */
    const vanish = (t: number, markup: string): string => `<g class="dg-a" style="${m.vis(a, t)}">${markup}</g>`;
    const on = (attrs: Record<string, string | number>): string => attrsOf(s, attrs);
    const pillOf = (party: string) => layout.pills.find((p) => p.step === s && p.party === party);
    const parts: string[] = [];
    const here = layout.flows.filter((x) => x.step === s);
    // 固定した形の図 (Tracelyth #165) は槽ごとにトークンの箱へパイプを引くので、送る人と受ける人の両方のパイプを濃くする
    // 2人の槽を結ぶパイプ (Tracelyth #168) は、その2人の間の流れで濃くする
    const usesPipe = (fl: PipeFlow, k: number): boolean => {
      const v = layout.valuePipes[k];
      if (layout.fixed === undefined || !v) return pipeOfFlow(fl) === k;
      if (parties.get(v.to)?.shape !== "token") return fl.token === v.token && ((fl.from === v.from && fl.to === v.to) || (fl.from === v.to && fl.to === v.from));
      return fl.token === v.token && (fl.from === v.holder || fl.to === v.holder);
    };
    const moved = (k: number): boolean => here.some((fl) => usesPipe(fl, k) && (fl.fresh || fl.event !== undefined));

    // 値の管。その段で流れた管と、流れた分の印が替わった管だけを濃く描く
    // 帳簿型の分配管と母線型の母線 (Tracelyth #168) は、枝より先に壁を、枝の後に空洞を描き、枝とのつなぎ目を開ける
    const trunks = [
      ...(layout.busLines ?? []).map((x) => ({ token: x.token, d: `M ${r1(x.x1)} ${r1(x.y)} H ${r1(x.x2)}`, len: x.x2 - x.x1 })),
      ...(layout.ledgers ?? []).map((l) => ({ token: l.token, d: `M ${r1(l.manifold.x1)} ${r1(l.manifold.y)} H ${r1(l.manifold.x2)}`, len: l.manifold.x2 - l.manifold.x1 })),
    ].filter((x) => x.len > 0.5);
    const trunkLit = (x: { token: string }): boolean => here.some((fl) => fl.token === x.token && (fl.fresh || fl.event !== undefined));
    for (const x of trunks) parts.push(dimmed(trunkLit(x), `<g data-pipe-trunk="${esc(x.token)}"><path class="dg-pp-pcase" d="${x.d}"/></g>`));
    layout.valuePipes.forEach((pipe, k) => parts.push(dimmed(moved(k), valuePipe(pipe.points, on({ value: pipe.token, pipe: k, ...(pipe.holder !== undefined ? { holder: pipe.holder } : {}) })))));
    for (const x of trunks) parts.push(dimmed(trunkLit(x), `<g data-pipe-trunk="${esc(x.token)}"><path class="dg-pp-pbore" d="${x.d}"/></g>`));
    for (const stub of layout.stubs) parts.push(dimmed(false, valuePipe(stub.points, on({ stub: stub.token }))));
    // 移す額の札がトークンの箱に入って出る図 (固定した形を持たない図) の、札を飲み込む箱
    const gulpOf = (path2: readonly Point[]): PipeParty | undefined =>
      layout.fixed !== undefined
        ? undefined
        : layout.parties.find((p) => p.shape === "token" && path2.slice(1).some((q, i) => {
            const p0 = path2[i] as Point;
            return Math.abs(q[1] - p0[1]) < 1 && q[1] > p.y && q[1] < p.y + p.h && Math.min(p0[0], q[0]) < p.x && Math.max(p0[0], q[0]) > p.x + p.w;
          }));
    // 移す額の札と流れの先は、同じ時刻に同じ角を通る (Tracelyth #168)。道の頭から進んだ割合と時刻の組を返す
    const planOf = (fl: PipeFlow, t0: number): [number, number][] => {
      const t1 = Math.min(t0 + FLOW_MOVE.travel + FLOW_MOVE.pause, b - 0.1);
      const pts = fl.points;
      const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - (pts[i] as Point)[0], p[1] - (pts[i] as Point)[1]));
      const total = lens.reduce((sum, d) => sum + d, 0) || 1;
      let walked = 0;
      return [[t0, 0], ...lens.map((d): [number, number] => {
        walked += d;
        return [t0 + (t1 - t0) * walked / total, walked / total];
      })];
    };
    // 値の管を流れた分。この段で流れた分は、出来事の時刻に斜線の液の塊が管を通り抜ける
    for (const fl of here) {
      const attrs = on({ flow: `${fl.from}>${fl.to}`, token: fl.token, state: fl.state });
      const t = timeOf(s, fl.event);
      const prev = layout.flows.find((x) => x.step === s - 1 && x.id === fl.id);
      if (t !== undefined && prev) parts.push(vanish(t, flow(prev, ctx, "")));
      const plan = fl.fresh && t !== undefined && fl.points.length > 1 && !gulpOf(fl.points) ? planOf(fl, t) : undefined;
      parts.push(appear(t, flow(fl, ctx, attrs, fl.fresh ? t : undefined, plan)));
    }
    // 網型の横の管が縦の管の上を通る所 (Tracelyth #168)。縦の管と、縦の管を流れる値を背景の色で切り、横の管を描き直す。
    // 横の管を値が流れる時は、流れの先が着いた時から描き直した所にも値を描く
    const BRIDGE = P.valve.r + 1;
    // 流れの道の頭から、横の線分の上の `x` の手前 `BRIDGE` の所までの割合。道がその横の線を通らない時は undefined
    const fracTo = (pts: readonly Point[], x: number, y0: number): number | undefined => {
      const lens = pts.slice(1).map((q, i) => Math.hypot(q[0] - (pts[i] as Point)[0], q[1] - (pts[i] as Point)[1]));
      const total = lens.reduce((sum, d) => sum + d, 0) || 1;
      let walked = 0;
      for (const [i, q] of pts.slice(1).entries()) {
        const p = pts[i] as Point;
        if (Math.abs(p[1] - y0) < 0.5 && Math.abs(q[1] - y0) < 0.5 && x > Math.min(p[0], q[0]) && x < Math.max(p[0], q[0])) return (walked + Math.max(0, Math.abs(x - p[0]) - BRIDGE)) / total;
        walked += lens[i] as number;
      }
      return undefined;
    };
    const timeAt = (plan: [number, number][], frac: number): number => {
      const i = Math.max(0, plan.findIndex(([, fr], j) => j === plan.length - 1 || (plan[j + 1] as [number, number])[1] >= frac));
      const [ta, fa] = plan[i] as [number, number];
      const [tb2, fb] = plan[Math.min(i + 1, plan.length - 1)] as [number, number];
      return fb > fa ? ta + (tb2 - ta) * (frac - fa) / (fb - fa) : ta;
    };
    for (const br of layout.bridges ?? []) {
      const over = layout.valuePipes[br.over];
      if (!over) continue;
      const d = `M ${r1(br.x - BRIDGE)} ${r1(br.y)} H ${r1(br.x + BRIDGE)}`;
      const liquid = here.flatMap((fl) => {
        const frac = fracTo(fl.points, br.x, br.y);
        if (frac === undefined) return [];
        const head = `<g class="dg-pp-trace dg-pp-trace-${fl.state}" style="--pp-t:var(--pp-tone${fl.tone});${cs(STATE_COLOR[fl.state])}">`;
        const t = timeOf(s, fl.event);
        if (!fl.fresh || t === undefined) return [`${head}<path class="dg-pp-tpast" d="${d}"/></g>`];
        return [appear(timeAt(planOf(fl, t), frac), `${head}<path class="dg-pp-mtrack" d="${d}"/></g>`)];
      });
      const holder: Record<string, string> = over.holder !== undefined ? { holder: over.holder } : {};
      parts.push(dimmed(moved(br.over), `<g${on({ ...holder, bridge: `${br.over}-${br.under}` })}><path class="dg-pp-gap" d="${d}"/><path class="dg-pp-pcase" d="${d}"/><path class="dg-pp-pbore" d="${d}"/>${liquid.join("")}</g>`));
    }
    // 帳簿型の枝の弁 (Tracelyth #168)。値がその枝を通る段は、流れが始まる時から弁を開いた色で描く。弁は移す額の札より前に描き、札を弁の上に通す
    for (const [k, v] of layout.valuePipes.entries()) {
      if (!v.valve) continue;
      const fl = here.find((x) => x.fresh && x.points.length > 1 && usesPipe(x, k));
      const t = fl ? (timeOf(s, fl.event) ?? a) : undefined;
      const V = P.valve;
      const { x, y } = v.valve;
      const body = `M ${r1(x - V.half)} ${r1(y - V.r)} L ${r1(x + V.half)} ${r1(y - V.r)} L ${r1(x)} ${r1(y)} Z M ${r1(x - V.half)} ${r1(y + V.r)} L ${r1(x + V.half)} ${r1(y + V.r)} L ${r1(x)} ${r1(y)} Z`;
      const open = t === undefined ? "" : `<path class="dg-pp-vbody dg-pp-vopen dg-a"${on({ valve: v.holder as string })} style="${m.vis(t, b)}" d="${body}"/>`;
      parts.push(dimmed(moved(k), `<g${on({ holder: v.holder as string })}><g class="dg-pp-vlv"${on({ valve: v.holder as string })}><path class="dg-pp-vbody" d="${body}"/>${open}</g></g>`));
    }
    // 移す額の札は、槽の下の差の文字と状態の文字に重ねない (Tracelyth #171)。札が文字の高さを通る間は札を消し、抜けてから出し直す。
    // 流れの先は消さないので、値がパイプを進むことは見えたままになる
    const COIN_CLEAR = 3;
    const COIN_STEP = 5e-3;
    const coinShown = (fl: PipeFlow, t0: number, t1: number, w: number, step: number): string => {
      const f = MOTION.fade;
      const tEnd = t1 + FLOW_MOVE.linger + f;
      const words2 = layout.levels.filter((l) => l.step === step).flatMap((l) => [l.delta, l.tag].filter((r) => r !== undefined));
      if (words2.length === 0) return m.vis(t0, t1 + FLOW_MOVE.linger);
      const pts = fl.points;
      const track: [number, Point][] = [[0, pts[0] as Point], ...planOf(fl, t0).map(([t], i): [number, Point] => [t, pts[i] as Point]), [m.total, pts[pts.length - 1] as Point]];
      const at = (t: number): Point => {
        const i = track.findIndex(([tb2]) => tb2 >= t);
        if (i <= 0) return (track[Math.max(0, i)] as [number, Point])[1];
        const [ta, pa] = track[i - 1] as [number, Point];
        const [tb2, pb] = track[i] as [number, Point];
        const k = tb2 > ta ? (t - ta) / (tb2 - ta) : 1;
        return [pa[0] + (pb[0] - pa[0]) * k, pa[1] + (pb[1] - pa[1]) * k];
      };
      const halfW = w * FLOW_MOVE.scale / 2 + COIN_CLEAR;
      const halfH = FLOW_MOVE.coinH * FLOW_MOVE.scale / 2 + COIN_CLEAR;
      const hits = (t: number): boolean => {
        const [cx, cy] = at(t);
        return words2.some((r) => cx + halfW > r.x && cx - halfW < r.x + r.w && cy + halfH > r.y && cy - halfH < r.y + r.h);
      };
      // 札が見えてよい間。文字に重なる間を抜き、短すぎて瞬くだけの間は捨てる
      const open2: Span[] = [];
      let from2: number | undefined;
      for (let t = t0; t <= tEnd + COIN_STEP / 2; t += COIN_STEP) {
        const tt = Math.min(t, tEnd);
        const clear = !hits(tt);
        if (clear && from2 === undefined) from2 = tt;
        if (!clear && from2 !== undefined) {
          open2.push([from2, tt - COIN_STEP]);
          from2 = undefined;
        }
      }
      if (from2 !== undefined) open2.push([from2, tEnd]);
      const spans = open2.filter(([x, y]) => y - x >= f);
      if (spans.length === 1 && (spans[0] as Span)[0] === t0 && (spans[0] as Span)[1] === tEnd) return m.vis(t0, t1 + FLOW_MOVE.linger);
      const points2: Frame[] = [[0, { opacity: 0 }], [m.total, { opacity: 0 }]];
      for (const [x, y] of spans) {
        const mid = (x + y) / 2;
        points2.push([x, { opacity: 0 }], [Math.min(x + f, mid), { opacity: 1 }], [Math.max(y - f, mid), { opacity: 1 }], [y, { opacity: 0 }]);
      }
      return m.kf(points2);
    };
    for (const fl of here.filter((x) => x.fresh && x.points.length > 1)) {
      const t0 = timeOf(s, fl.event) ?? a;
      const t1 = Math.min(t0 + FLOW_MOVE.travel + FLOW_MOVE.pause, b - 0.1);
      const chip = layout.chips.find((c) => c.step === s && c.kind === "amount" && c.token === fl.token);
      const label = fl.label ?? chip?.text ?? `${fl.amount} ${fl.token}`;
      const path2 = fl.points;
      const [sx, sy] = path2[0] as Point;
      // 札は流れの先と同じ時刻に角を通る (Tracelyth #168)
      const frames: Frame[] = [
        [0, { transform: "translate(0px,0px)" }],
        ...planOf(fl, t0).map(([t], i): Frame => [t, { transform: `translate(${r1((path2[i] as Point)[0] - sx)}px,${r1((path2[i] as Point)[1] - sy)}px)` }]),
      ];
      const [ex, ey] = path2[path2.length - 1] as Point;
      frames.push([m.total, { transform: `translate(${r1(ex - sx)}px,${r1(ey - sy)}px)` }]);
      const w = textWidth(label, T.chip) + FLOW_MOVE.coinPad * 2;
      const gulpBox = gulpOf(path2);
      let squeeze = "";
      if (gulpBox) {
        const dir = ex > sx ? 1 : -1;
        const half = w * FLOW_MOVE.scale / 2;
        const inX = dir > 0 ? gulpBox.x - half + 6 : gulpBox.x + gulpBox.w + half - 6;
        const outX = dir > 0 ? gulpBox.x + gulpBox.w + half - 6 : gulpBox.x - half + 6;
        const move = FLOW_MOVE.travel;
        const tIn = t0 + move / 2;
        const tOut = tIn + FLOW_MOVE.pause;
        const from0 = -dir * 12;
        const stop = ex - sx + dir * 14;
        frames.length = 0;
        frames.push([0, { transform: `translate(${r1(from0)}px,0px)` }], [t0, { transform: `translate(${r1(from0)}px,0px)` }, EASE.inOut], [tIn, { transform: `translate(${r1(inX - sx)}px,0px)` }], [tOut, { transform: `translate(${r1(outX - sx)}px,0px)` }, EASE.inOut], [Math.min(tOut + move / 2, m.total), { transform: `translate(${r1(stop)}px,${r1(ey - sy)}px)` }], [m.total, { transform: `translate(${r1(stop)}px,${r1(ey - sy)}px)` }]);
        const tEnd = Math.min(tOut + move / 2, m.total);
        squeeze = m.kf([[0, { transform: "scale(0.25)", opacity: 0 }], [t0, { transform: "scale(0.25)", opacity: 0 }], [t0 + 0.16, { transform: "scale(1)", opacity: 1 }], [tIn - 0.14, { transform: "scale(1)", opacity: 1 }], [tIn, { transform: "scale(0.25)", opacity: 0 }], [tOut, { transform: "scale(0.25)", opacity: 0 }], [tOut + 0.14, { transform: "scale(1)", opacity: 1 }], [tEnd - 0.16, { transform: "scale(1)", opacity: 1 }], [tEnd, { transform: "scale(0.25)", opacity: 0 }], [m.total, { transform: "scale(0.25)", opacity: 0 }]]);
        const ring = `<rect class="dg-pp-gulp" x="${r1(gulpBox.x - 8)}" y="${r1(gulpBox.y - 8)}" width="${r1(gulpBox.w + 16)}" height="${r1(gulpBox.h + 16)}" rx="16"/>`;
        HANDED.push({ step: s, token: fl.token, box: gulpBox.id, w: w * FLOW_MOVE.scale, from: [sx, sy], to: [ex, ey], hidden: [tIn, tOut] });
        GULPS.push(`<g class="dg-a" style="${m.kf([[0, { opacity: 0 }], [tIn - 0.1, { opacity: 0 }], [tIn + 0.05, { opacity: 1 }], [tOut, { opacity: 1 }], [tOut + 0.25, { opacity: 0 }], [m.total, { opacity: 0 }]])}">${ring}</g>`);
      }
      const h = FLOW_MOVE.coinH;
      const coin = `<g class="dg-pp-coin" style="--pp-t:var(--pp-tone${fl.tone})"><rect x="${r1(sx - w / 2)}" y="${r1(sy - h / 2)}" width="${r1(w)}" height="${h}" rx="${h / 2}"/><text x="${r1(sx)}" y="${r1(sy + T.chip.size * 0.36)}" text-anchor="middle">${esc(label)}</text></g>`;
      const inner = `<g transform="translate(${r1(sx)} ${r1(sy)}) scale(${FLOW_MOVE.scale}) translate(${r1(-sx)} ${r1(-sy)})">${coin}</g>`;
      const shown = gulpBox ? m.vis(t0, t1 + FLOW_MOVE.linger) : coinShown(fl, t0, t1, w, s);
      // 額の札は管を進ませず描かない (Tracelyth #221)。額は槽と箱の行の数え上げと、槽の下の差の文字が見せる
      void shown, inner, frames, squeeze;
    }
    // トークンの箱
    for (const p of layout.parties.filter((x) => x.shape === "token")) {
      const involved = pillOf(p.id)?.involved ?? false;
      // 帳簿型 (Tracelyth #168) の箱は囲みの張り出しが箱の形になるので、箱の枠を描かず名前だけを描く
      const bare = (layout.ledgers ?? []).some((l) => l.box === p.id);
      parts.push((bare ? "" : frame(ctx, "dg-pp-tokbg", p, P.token.radius)) + dimmed(involved, tokenBox(p, involved, undefined, ctx, whole, on({ party: p.id, role: p.role }), bare)));
    }
    // 槽と水。水と数は、変わった出来事の時刻に段の始まりの値から今の値へ替わる
    for (const g of layout.glasses.filter((x) => x.step === s)) {
      const lv = layout.levels.find((l) => l.step === s && l.party === g.party && l.token === g.token);
      let inside = "";
      if (lv) {
        const attrs = on({ level: lv.party, token: lv.token, state: lv.state });
        const inbound = here.some((fl) => fl.fresh && fl.points.length > 1 && fl.to === g.party && fl.token === g.token && fl.event === lv.event);
        const t = timeOf(s, lv.event) === undefined ? undefined : Math.min((timeOf(s, lv.event) as number) + (inbound ? FLOW_MOVE.travel + FLOW_MOVE.pause - 0.05 : 0), b - 0.1);
        const prev = s > 0 ? layout.levels.find((l) => l.step === s - 1 && l.party === g.party && l.token === g.token) : lv.before;
        const counts = t === undefined || !prev ? [] : countSteps(prev.text?.text, lv.text?.text);
        if (counts.length) {
          // 数を液面の群から出し、前の値を時刻 t で消し、途中の値を液面が動く間に順に出し、最後の値をステップの終わりまで残す (Tracelyth #221)
          const span = MOTION.pipe.level;
          const slice = span / (counts.length + 1);
          const num = (state: PipeState, markup: string, from: number, to: number, fadeOut: boolean): string =>
            `<g class="dg-pp-lv dg-pp-lv-${state}" style="${cs(STATE_COLOR[state])}"><g class="dg-a" style="${countShown(m, from, to, fadeOut)}">${markup}</g></g>`;
          const quiet = { ...ctx, ink: undefined } as unknown as Ctx;
          const nums = [num((prev as PipeLevel).state, sizedText(ctx, "dg-pp-num", (prev as PipeLevel).text, T.amount, until(t as number)), a, t as number, false)];
          counts.forEach((v, k) => nums.push(num(lv.state, (sizedText as (ctx: Ctx, cls: string, t: PipeText, style: TextStyle, shown?: Shown[]) => string)(quiet, "dg-pp-num", { ...lv.text, text: v }, T.amount), (t as number) + slice * k, (t as number) + slice * (k + 1), false)));
          nums.push(num(lv.state, sizedText(ctx, "dg-pp-num", lv.text, T.amount, since(t)), (t as number) + slice * counts.length, b, true));
          inside =
            vanish(t as number, level(prev as PipeLevel, g, ctx, until(t as number), "", undefined, true)) +
            appear(t, level(lv, g, ctx, since(t), attrs, lv.from ? t : undefined, true)) +
            nums.join("");
        } else
          inside =
            t === undefined || !prev
              ? level(lv, g, ctx, whole, attrs)
              : vanish(t, level(prev, g, ctx, until(t), "")) + appear(t, level(lv, g, ctx, since(t), attrs, lv.from ? t : undefined));
      }
      const lit = lv?.event !== undefined || layout.converters.some((c) => c.step === s && c.party === g.party && c.active);
      parts.push(dimmed(lit, tank(g, edgeOf(lv), inside, ctx, whole, on({ tank: g.party, token: g.token }))));
    }
    for (const c of layout.converters.filter((x) => x.step === s)) parts.push(dimmed(c.active, converter(c, on({ converter: c.party }))));
    // 値の札と書き込む管
    for (const w of layout.writes.filter((x) => x.step === s)) parts.push(appear(timeOf(s, w.event), writePipe(w, ctx, on({ write: w.to, name: w.name }))));
    for (const l of (layout.links ?? []).filter((x) => x.step === s)) {
      const attrs = on({ link: `${l.from}>${l.to}`, name: l.name, state: l.state });
      // 値が変わったステップは、差の札を持たない値 (真偽やアドレス) も線と札を濃く描く (Tracelyth #111)
      const t = l.changed ? timeOf(s, l.event) : undefined;
      const prev = s > 0 ? (layout.links as PipeLink[]).find((x) => x.step === s - 1 && x.owner === l.owner && x.name === l.name) : undefined;
      // 券で描く値は、2人を結ぶ線を描かない (Tracelyth #221)
      const line2 = l.label?.ticket ? "" : linkLine(l, l.changed);
      if (t === undefined || !prev) {
        parts.push(dimmed(l.changed, line2 + linkLabel(l, ctx, whole, attrs)));
        continue;
      }
      parts.push(line2 + vanish(t, linkLabel(prev, ctx, until(t), "")) + appear(t, linkLabel(l, ctx, since(t), attrs)));
    }
    for (const p of layout.plates.filter((x) => x.step === s)) {
      const attrs = on({ plate: p.party, name: p.name, state: p.state });
      const t = timeOf(s, p.event);
      let prev: PipePlate | undefined = s > 0 ? layout.plates.find((x) => x.step === s - 1 && x.party === p.party && x.name === p.name) : undefined;
      // 最初のステップの箱の行は前のステップを持たないので、打ち消し線を引く前の値から数える (Tracelyth #221)
      if (!prev && t !== undefined && p.boxed && p.was && countSteps(p.was.text, p.text?.text).length) {
        prev = { ...p, state: "none", was: undefined, strike: undefined, arrow: undefined, tag: undefined, text: { ...p.text, text: p.was.text } };
      }
      const lit = p.event !== undefined || p.boxed;
      if (t === undefined || !prev) {
        parts.push(dimmed(lit, plate(p, ctx, whole, attrs)));
        continue;
      }
      const counts = p.boxed ? countSteps(prev.text?.text, p.text?.text) : [];
      if (counts.length) {
        // トークンの箱の行の値も、前の値から次の値へ数えて見せる (Tracelyth #221)
        const slice = MOTION.pipe.level / (counts.length + 1);
        const cls = `dg-pp-tval dg-pp-tval-on${wide(p.text.text)}`;
        const row = (markup: string, from: number, to: number, fadeOut: boolean): string =>
          `<g class="dg-pp-tplate dg-pp-tplate-${p.state}" style="${cs(STATE_COLOR[p.state])}"><g class="dg-a" style="${countShown(m, from, to, fadeOut)}">${markup}</g></g>`;
        const was = prev.was !== undefined;
        const nums = [`<g class="dg-pp-tplate dg-pp-tplate-${prev.state}" style="${cs(STATE_COLOR[prev.state])}"><g class="dg-a" style="${countShown(m, a, t, false)}">${write(ctx.ink, `dg-pp-tval${was ? " dg-pp-tval-on" : ""}${wide(prev.text.text)}`, prev.text.x, prev.text.base, prev.text.text, was ? T.rowNow : T.rowValue, until(t))}</g></g>`];
        counts.forEach((v, k) => nums.push(row(write(undefined, cls, p.text.x, p.text.base, v, T.rowNow), t + slice * k, t + slice * (k + 1), false)));
        nums.push(row(write(ctx.ink, cls, p.text.x, p.text.base, p.text.text, T.rowNow, since(t)), t + slice * counts.length, b, true));
        parts.push(dimmed(lit, vanish(t, plate(prev, ctx, until(t), "", true)) + appear(t, plate(p, ctx, since(t), attrs, true)) + nums.join("")));
        continue;
      }
      parts.push(dimmed(lit, vanish(t, plate(prev, ctx, until(t), "")) + appear(t, plate(p, ctx, since(t), attrs))));
    }
    // 計器。確かめた段は、確かめた時刻に針が振れて通ったかの印が付く。計器は薄くしない
    for (const g of layout.gauges.filter((x) => x.step === s)) {
      ctx.pieces?.push({ kind: "gauge", box: parties.get(g.party)?.name ?? g.party, rects: gaugeRects(g), shown: whole });
      const attrs = on({ gauge: g.party, ok: String(g.ok) });
      const t = g.fresh ? timeOf(s, g.event) : undefined;
      if (t === undefined) {
        parts.push(gauge(g, ctx, whole, attrs));
        continue;
      }
      const over = g.angle + (g.ok ? 22 : -26);
      const swing = m.kf([
        [0, { transform: deg(g.from) }],
        [t, { transform: deg(g.from) }, EASE.inOut],
        [t + M.needle * 0.5, { transform: deg(over) }, EASE.inOut],
        [t + M.needle, { transform: deg(g.angle) }],
        [m.total, { transform: deg(g.angle) }],
      ]);
      const lit = `transform-origin:${r1(g.lamp.x)}px ${r1(g.lamp.y)}px;${m.pop(t + M.lamp, b)}`;
      parts.push(gauge(g, ctx, whole, attrs, swing, lit));
    }
    // 名札と輪
    for (const p of layout.parties.filter((x) => x.shape !== "token")) {
      const involved = pillOf(p.id)?.involved ?? false;
      const attrs = on({ party: p.id, role: p.role });
      parts.push(
        dimmed(
          involved,
          p.shape === "round"
            ? avatar(p, involved, ctx, whole, attrs, look, `url(#${defId(ctx, "av")})`)
            : cabinet(p, involved, pooled.has(p.id), ctx, whole, attrs, look),
        ),
      );
    }
    for (const r of layout.rings.filter((x) => x.step === s)) {
      const p = parties.get(r.party);
      const pill = pillOf(r.party);
      if (!p || !pill) continue;
      const radius = p.shape === "round" ? undefined : p.shape === "token" ? P.token.radius : P.cabinet.radius;
      const round = p.shape === "round" ? { ...pill, x: pill.x + pill.w / 2 - P.avatar.halo, y: pill.y + pill.h / 2 - P.avatar.halo, w: P.avatar.halo * 2, h: P.avatar.halo * 2 } : pill;
      parts.push(appear(timeOf(s, r.event), ring(round, on({ ring: r.party }), ctx, radius)));
    }
    const offs = stackOf(s);
    const offPrev: Stack = s > 0 ? stackOf(s - 1) : { map: new Map(), cards: [] };
    const shifted = (o: { dx: number; dy: number } | undefined, markup: string): string => (o ? `<g transform="translate(${r1(o.dx)} ${r1(o.dy)})">${markup}</g>` : markup);
    for (const card of offs.cards) {
      const rect = `<rect class="dg-pp-lcard" x="${r1(card.x)}" y="${r1(card.y)}" width="${r1(card.w)}" height="${r1(card.h)}" rx="10"/>`;
      parts.push(card.until === undefined ? appear(card.t, rect) : vanish(card.until, appear(card.t, rect)));
    }
    // イベントの札。出した者の箱の横に出る
    for (const e of layout.events.filter((x) => x.step === s)) {
      const attrs = on({ event: `${e.party}.${e.name}`, state: e.state });
      const t = timeOf(s, e.event);
      const prev = layout.events.find((x) => x.step === s - 1 && x.id === e.id);
      if (t !== undefined && prev) parts.push(vanish(t, shifted(offPrev.map.get(prev), logCard(prev, ctx, until(t), ""))));
      parts.push(appear(t, shifted(offs.map.get(e), logCard(e, ctx, since(t), attrs))));
      const o = offs.map.get(e);
      const size = logSize(e);
      const card3: LogCard = LOGS.get(e.id) ?? { party: e.party, title: `${size.party}.${e.name}`, states: [], rows: size.rows, x: e.x + (o?.dx ?? 0), y: e.y + (o?.dy ?? 0), w: size.w, h: size.h };
      const state = LOG_STATE[e.state];
      if (state && card3.states[card3.states.length - 1] !== state) card3.states.push(state);
      LOGS.set(e.id, card3);
    }
    // 図の中の札。流れた量と計器の式は変えた出来事の時刻に出す。済んだ段の流れた量は薄くする
    for (const c of layout.chips.filter((x) => x.step === s && x.kind !== "event" && x.kind !== "return")) {
      const t = timeOf(s, c.event);
      const o = offs.map.get(c);
      const drawnFrom = ctx.ink.length;
      parts.push(dimmed(c.kind !== "amount" || c.event !== undefined, appear(t, shifted(o, chipPart(c, ctx, since(t), on({ chip: c.kind, ...(c.token ? { token: c.token } : {}) }))))));
      // 札入れへ動かした札の字は、動かした先に描いた字として崩れの確かめに渡す (Tracelyth #168)
      if (o) for (const ink of ctx.ink.slice(drawnFrom)) ink.rect = { ...ink.rect, x: ink.rect.x + o.dx, y: ink.rect.y + o.dy };
    }
    // 戻り値の札。戻した時刻に呼ばれた側を出て、呼び出しの管を伝って呼んだ側へ戻る
    for (const c0 of layout.chips.filter((x) => x.step === s && x.kind === "return" && x.path && x.path.length > 1)) {
      // 描く時の位置の箱と槽と名前と、このステップのログの札と呼び出しの札にも重ならないよう、動く道をもう一度切り詰める (Tracelyth #221)
      const solidsNow: Rect[] = [
        ...layout.parties,
        ...layout.parties.flatMap((p) => (p.label ? [p.label] : [])),
        ...(layout.tanks ?? []),
        ...layout.events
          .filter((x) => x.step === s)
          .map((e) => {
            const o = offs.map.get(e);
            const size = logSize(e);
            return { x: e.x + (o?.dx ?? 0), y: e.y + (o?.dy ?? 0), w: size.w, h: size.h };
          }),
        ...(layout.callCards ?? []).filter((cc) => cc.shown.some(([u, v]) => u < b && a < v)),
        // 使う側が持つ券にも重ならない (Tracelyth #221)
        ...(layout.links ?? []).filter((l) => l.step === s && l.label?.ticket).map((l) => l.label),
      ].filter((r) => r && [r.x, r.y, r.w, r.h].every((v) => Number.isFinite(v)));
      const path2 = clearTail(c0.path as Point[], c0, solidsNow);
      if (!path2) continue;
      // 道の頭が動いた時は、札の枠と字を一緒に動かす。枠だけを動かすと、字の無い枠と枠の無い字に分かれる (Tracelyth #221)
      const c: PipeChip =
        path2 === c0.path
          ? c0
          : (() => {
              const moved3 = structuredClone({ ...c0, path: undefined });
              moveParts(moved3, (path2[0] as Point)[0] - ((c0.path as Point[])[0] as Point)[0], (path2[0] as Point)[1] - ((c0.path as Point[])[0] as Point)[1], new WeakSet());
              return { ...moved3, path: path2 };
            })();
      const t0 = timeOf(s, c.event) ?? a;
      const still = timeline.stills[s] ?? span.end;
      const t1 = Math.max(t0 + 0.2, Math.min(t0 + M.slug + M.level, still - 0.05));
      const [sx, sy] = path2[0] as Point;
      const total = path2.slice(1).reduce((sum, p, i) => sum + Math.abs(p[0] - (path2[i] as Point)[0]) + Math.abs(p[1] - (path2[i] as Point)[1]), 0) || 1;
      const frames: Frame[] = [
        [0, { transform: "translate(0,0)" }],
        [t0, { transform: "translate(0,0)" }],
      ];
      let walked = 0;
      path2.slice(1).forEach((p, i) => {
        const q = path2[i] as Point;
        walked += Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]);
        frames.push([t0 + ((t1 - t0) * walked) / total, { transform: `translate(${r1(p[0] - sx)}px,${r1(p[1] - sy)}px)` }]);
      });
      const [ex, ey] = path2[path2.length - 1] as Point;
      frames.push([m.total, { transform: `translate(${r1(ex - sx)}px,${r1(ey - sy)}px)` }]);
      // 札の字は止め絵で止まる所に記録する。描く所は動き出す所で、動きが止まる所まで運ぶ (#3523)
      const drawnFrom = ctx.ink.length;
      parts.push(
        `<g class="dg-a" style="${m.vis(t0, t1 + f)}"><g class="dg-a" data-pipe-return-chip="" data-pipe-step="${s}" data-pipe-x="${r1(sx)}" data-pipe-y="${r1(sy)}" style="${m.kf(frames)}">` +
          `${chipPart(c, ctx, [[t0, t1 + f]], "")}</g></g>`,
      );
      for (const ink of ctx.ink.slice(drawnFrom)) ink.rect = { ...ink.rect, x: ink.rect.x + ex - sx, y: ink.rect.y + ey - sy };
      ctx.pieces?.push({ kind: "chip", text: c.text, rect: { x: c.x + ex - sx, y: c.y + ey - sy, w: c.w, h: c.h }, shown: [[t1, t1 + f]] });
    }
    // 畳んだ箱
    for (const fold of layout.folds.filter((x) => x.step === s)) parts.push(foldBox(fold, ctx, whole, ` data-pipe-step="${s}"`));
    out.push(`<g class="dg-a" data-pipe-frame="${s}" style="${m.vis(a, b)}">${parts.join("")}</g>`);
  });
  out.push(...GULPS);
  out.push(...TAGS);
  layout.logCards = [...LOGS.values()];
  layout.gulps = HANDED;
  const body = fadeParts(out.join(""), layout.fixed?.faded ?? []);
  return { base: `<g class="dg-pp">${body}</g>`, css: PIPE_CSS + FLOW_CSS.join("") + (layout.fixed !== undefined ? FADED_CSS : "") };
}

// 固定した形の図で呼び出しに関わらない人の丸と槽とパイプを薄く描く (Tracelyth #165)
const FADED_CSS = ".dg-pp-faded{opacity:.45;filter:grayscale(1)}";
const unescapeAttr = (v: string): string => v.replace(/&quot;/gu, '"').replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&amp;/gu, "&");
function fadeParts(markup: string, faded: readonly string[]): string {
  if (faded.length === 0) return markup;
  const ids = new Set(faded);
  return markup.replace(/<g ([^>]*)>/gu, (tag, inner: string) => {
    const hit2 = /data-pipe-(?:party|tank|holder)="([^"]*)"/u.exec(inner);
    if (!hit2 || !ids.has(unescapeAttr(hit2[1] as string))) return tag;
    return /\bclass="/u.test(inner) ? tag.replace(/\bclass="/u, 'class="dg-pp-faded ') : `<g ${inner} class="dg-pp-faded">`;
  });
}
