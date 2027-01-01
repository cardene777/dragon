import { DETAIL_SCROLL, LOOK } from "./values";

export const DETAIL_MENU = {
  width: 340,
  figure: 1100,
  frameBorder: 1,
  margin: 24,
  sideGap: 16,
  belowGap: 14,
  trackMin: 130,
  sectionBasis: 250,
  smallIcon: 48,
  smallGlyph: 34,
  ...DETAIL_SCROLL,
  padding: 18,
  gap: 11,
  shift: 12,
  placeMinimum: { right: 1000, inside: 700, below: 0 },
  logoTile: 26,
  boxStroke: 2.8,
  dim: 40,
  resultMs: 200,
  resultScale: 0.86,
  resultGap: 3,
} as const;

export const DETAIL_GLOW = {
  stepMs: 220,
  hit: 14,
  line: 3.4,
  pen: 12.8,
  tip: 3.1,
  tipScale: 1.35,
  tipInset: 1.25,
  tipAt: 0.98,
  minMs: 340,
  maxMs: 640,
  msPerUnit: 1.3,
  gapMs: 60,
  easing: "cubic-bezier(.45,0,.55,1)",
  light: { line: "#2f7a4f", pen: "#b9e6a4", number: "#2f6148", text: "#ffffff" },
  dark: { line: "#9dddab", pen: "#365642", number: "#3d6c53" },
} as const;

/** 箱と一緒に光る線の縁取り。4方へずらした影で、光る線と同じ太さの帯に見せる */
const HALO = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
  .map(([x, y]) => {
    const off = (DETAIL_GLOW.pen - DETAIL_GLOW.line) / 4;
    return `drop-shadow(${x! * off}px ${y! * off}px 0 var(--dt-glow-pen))`;
  })
  .join(" ");
const WIRE_TARGET = `[data-dt-wire-target]{fill:none!important;stroke:transparent!important;stroke-width:${DETAIL_GLOW.hit}px!important;vector-effect:non-scaling-stroke;pointer-events:stroke}`;

const BADGES = `
[data-dt-result]{pointer-events:none}
.dg-detail-info{overflow-wrap:anywhere}
.dg-detail-info-chip{padding:5px 8px;border-radius:5px;background:var(--dt-wash)}
[data-dt-badge] rect{fill:var(--dt-paper,var(--receipt-paper,var(--surf)));stroke:var(--dt-line,var(--receipt-outline,var(--line)));stroke-width:1.25}
[data-dt-badge][data-stamped] rect{fill:var(--dt-stamp,var(--receipt-stamp,var(--c-blue)))}
[data-dt-badge] text{fill:var(--dt-key,var(--receipt-key,var(--ink2)));font:16px var(--sans)}
[data-dt-badge][data-stamped] text{fill:var(--dt-on-stamp,var(--receipt-stamp-text,var(--on-c)))}
[data-dt-badge] path{stroke:var(--dt-key,var(--receipt-key,var(--ink2)));stroke-width:1.5;fill:none}
`;

export const DETAIL_MENU_CSS = `
.dg-detail *{font-kerning:var(--kerning,auto)!important}
.dg-detail{position:relative;container-type:inline-size;display:flow-root;font-family:var(--sans);color:var(--ink);
 width:100%;max-width:${DETAIL_MENU.figure}px;margin-inline:auto;
 --dt-paper:var(--receipt-paper,var(--surf));--dt-line:var(--receipt-outline,var(--line));
 --dt-key:var(--receipt-key,var(--ink2));--dt-rule:var(--receipt-rule,var(--hair));
 --dt-stamp:var(--receipt-stamp,var(--c-blue));--dt-on-stamp:var(--receipt-stamp-text,var(--on-c));
 --dt-wash:var(--face-blue,color-mix(in srgb,var(--c-blue) 14%,var(--surf)));
 --dt-glow-number:${DETAIL_GLOW.light.number};--dt-glow-number-text:${DETAIL_GLOW.light.text}}
.dg-detail[data-theme=dark]{--dt-glow-number:${DETAIL_GLOW.dark.number}}
.dg-detail[hidden],.dg-player [data-dragon-detail-play][hidden],.dg-detail-panel[hidden]{display:none!important}
[data-dragon-detail-play] [data-dt-hit]{cursor:pointer}
[data-dt-live-stamps] [data-receipt-marker]{display:none}
${WIRE_TARGET}
${BADGES}
.dg-detail-view{overflow:hidden;position:relative;border-radius:12px;border:${DETAIL_MENU.frameBorder}px solid var(--dt-line);background:var(--bg)}
.dg-player[data-detail-fit] [data-dragon-detail-play]{border-radius:12px;border:1px solid var(--receipt-outline,var(--line));background:var(--bg);box-sizing:border-box;width:100%;max-width:${DETAIL_MENU.figure}px;margin-inline:auto}
.dg-player[data-detail-fit] [data-dragon-detail-play]>svg{display:block;width:100%;height:auto}
@media screen{.dg-detail-view[data-detail-scroll]{overflow-x:auto;overscroll-behavior-x:contain}}
.dg-player[data-detail-fit] .dg-bar{box-sizing:border-box;width:100%;max-width:${DETAIL_MENU.figure}px;margin-inline:auto;padding-inline:0}
.dg-player[data-detail-fit] .dg-ctl{justify-content:flex-end}
@container dg-bar (width >= ${LOOK.player.wide}px){
 .dg-player[data-detail-fit] .dg-lay:not([data-controls-outside])>.dg-ctl>.dg-play{grid-column:2;justify-self:end}
}
.dg-detail-panel,.dg-detail-panel *{box-sizing:border-box}
.dg-detail-panel{position:absolute;z-index:4;inset:0 0 auto auto;width:min(100%,${DETAIL_MENU.width}px);padding:${DETAIL_MENU.padding}px;
 border:1px solid var(--dt-line);border-radius:10px;background:var(--dt-paper);font-size:16px;line-height:1.45;color:var(--ink)}
.dg-detail-panel[data-side=left]{inset:0 auto auto 0}
.dg-detail-panel button{font:inherit;color:inherit;cursor:pointer}
.dg-detail-panel button:focus-visible{outline:2px solid var(--dt-line);outline-offset:2px}
.dg-detail-close{background:none;border:none;position:absolute;inset:8px 9px auto auto;width:28px;height:28px;display:grid;place-items:center}
.dg-detail-close svg{width:18px;height:18px;stroke:currentColor;stroke-width:1.7;fill:none}
.dg-detail-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:-6px -7px 13px 0;background:var(--dt-paper)}
.dg-detail-bar .dg-detail-close{position:static;flex:none;margin-left:auto}
.dg-detail-places{display:inline-flex;border:1.4px solid var(--dt-line);border-radius:9px;overflow:hidden;background:var(--surf)}
.dg-detail-places button{display:flex;align-items:center;gap:5px;padding:4px 9px 4px 7px;border:0;background:none;font-size:14px;line-height:1.4;white-space:nowrap}
.dg-detail-places button:not([hidden])~button{border-left:1.4px solid var(--dt-line)}
.dg-detail-places button:focus-visible{outline-offset:-3px}
.dg-detail-places button[aria-pressed=true]{background:var(--dt-wash)}
.dg-detail-places button[hidden],.dg-detail-panel[data-one-place] .dg-detail-places{display:none}
.dg-detail-places svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.6px}
.dg-detail-places svg .on{fill:currentColor;stroke:none}
.dg-detail-panel[data-one-place] .dg-detail-bar{margin:0}
.dg-detail-panel[data-one-place] .dg-detail-close{position:absolute}
.dg-detail-info-chip[data-logo]{display:inline-flex;align-items:center;gap:7px;padding:4px 10px 4px 4px}
.dg-detail-info-chip[data-logo]>:is(img,[data-logo-pending]){width:${DETAIL_MENU.logoTile}px;height:${DETAIL_MENU.logoTile}px;padding:3px;border-radius:4px;background:#fffefa;object-fit:contain;flex:none}
.dg-detail-info-chip>[data-logo-pending]{visibility:hidden}
.dg-detail-head{display:flex;align-items:center;gap:14px;margin:0 23px 16px 0}
.dg-detail-head h2{margin:0;font-size:27px;font-weight:400;line-height:1.24;overflow-wrap:anywhere;word-break:auto-phrase;text-wrap:pretty}
.dg-detail-icon{width:60px;height:60px;border:1px solid var(--dt-line);border-radius:14px;background:var(--dt-wash);display:grid;place-items:center;flex:none}
.dg-detail-icon svg{width:42px;height:42px;overflow:visible}
.dg-detail-section{margin-top:18px}
.dg-detail-label{height:auto;min-height:29.5px;font-size:15px;line-height:1.3;font-weight:400;letter-spacing:normal;
 margin:0 -${DETAIL_MENU.padding}px 11px;padding:5px ${DETAIL_MENU.padding}px;border-left:5px solid var(--dt-stamp);
 background:color-mix(in srgb,var(--dt-line) 24%,var(--dt-paper));color:var(--ink)}
.dg-detail-lead{font-size:17px;line-height:1.5;margin:0;word-break:auto-phrase;text-wrap:pretty}
.dg-detail-lead+.dg-detail-lead{margin-top:3px}
.dg-detail-peers{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.dg-detail-chip{display:flex;align-items:center;gap:7px;min-width:0;max-width:100%;border:1.4px solid var(--dt-line);
 border-radius:9px;padding:5px 10px 5px 8px;background:var(--surf);font-size:16px;line-height:1.3;text-align:left}
.dg-detail-chip svg{width:20px;height:20px;flex:none;overflow:visible}
.dg-detail-chip:hover{background:var(--dt-wash)}
.dg-detail-track{list-style:none;margin:0;padding:0}
.dg-detail-track li{display:grid;grid-template-columns:28px minmax(0,1fr);gap:11px;position:relative;padding:0 0 12px;color:var(--ink2)}
.dg-detail-track li:last-child{padding-bottom:0}
.dg-detail-track li:not(:last-child)::before{content:"";position:absolute;left:13px;top:28px;bottom:0;width:2px;background:var(--dt-line);opacity:.45}
.dg-detail-num{width:28px;height:28px;border-radius:50%;border:1.4px solid var(--dt-line);display:grid;place-items:center;
 color:var(--dt-key);font-size:16px;line-height:1;background:var(--dt-paper);position:relative;z-index:1}
.dg-detail-track li[data-here]{color:var(--ink);background:var(--dt-wash);border-radius:12px;margin:0 -9px 12px;padding:9px 9px 10px}
.dg-detail-track li[data-here]:last-child{margin-bottom:0}
.dg-detail-track li[data-here]:not(:last-child)::before{left:22px;top:37px;bottom:-12px}
.dg-detail-line [data-track-status]{white-space:nowrap;min-width:0}
.dg-detail-line[data-stacked-status]{display:grid;justify-items:start}
.dg-detail-line[data-stacked-status] [data-track-status]{white-space:normal;border-radius:6px;margin-left:0;max-width:100%;overflow-wrap:anywhere}
.dg-detail-track li[data-here] .dg-detail-status{background:var(--dt-stamp);color:var(--dt-on-stamp);border-color:var(--dt-stamp)}
.dg-detail-track li[data-here] .dg-detail-num,.dg-detail-track[data-event-track] .dg-detail-num{background:var(--dt-glow-number);color:var(--dt-glow-number-text);border-color:var(--dt-glow-number)}
.dg-detail-value-rows{display:grid;grid-template-columns:fit-content(55%) minmax(0,1fr);gap:6px 14px;align-items:baseline}
.dg-detail-value-rows>span{min-width:0;overflow-wrap:anywhere}
.dg-detail-item{padding:9px 0;border-bottom:1px solid var(--dt-rule)}
.dg-detail-item:first-child{padding-top:0}
.dg-detail-item:last-child{padding-bottom:0;border-bottom:0}
.dg-detail-item>button{display:grid;grid-template-columns:20px minmax(0,1fr) auto;gap:9px;align-items:center;width:100%;padding:0;border:0;
 background:none;color:var(--ink);font-size:17px;line-height:1.5;text-align:start}
.dg-detail-item svg{width:20px;height:20px;overflow:visible}
.dg-detail-item span{min-width:0;overflow-wrap:anywhere}
.dg-detail-item-value{padding:1px 9px;border-radius:5px}
.dg-detail-item>div{margin-inline-start:29px;color:var(--dt-key)}
.dg-detail-item .dg-detail-lead{font-size:16px}
.dg-detail-relation{display:grid;grid-template-columns:max-content minmax(0,1fr);justify-items:start;align-items:center;gap:8px;margin-bottom:6px}
.dg-detail-relation .dg-detail-status{margin:0;max-width:100%}
.dg-detail-relation:has(>button:only-child){grid-template-columns:minmax(0,1fr)}
.dg-detail-relation .dg-detail-amount{white-space:nowrap;max-width:none}
.dg-detail-line{display:flex;justify-content:space-between;align-items:center;gap:4px 8px}
.dg-detail-track[data-arrival-track]:not([data-horizontal]) .dg-detail-line{min-height:28px}
.dg-detail-track[data-event-track] .dg-detail-line{min-height:28px}
.dg-detail-line b{font-weight:400;font-size:17px;line-height:1.35}
.dg-detail-status{margin-left:auto;border:1.4px solid var(--dt-rule);border-radius:99px;padding:2px 10px;font-size:15px;
 line-height:1.35;background:var(--dt-paper);overflow-wrap:anywhere;max-width:61%;flex:none}
.dg-detail-track p{margin:3px 0 0;font-size:16px;line-height:1.45;word-break:auto-phrase;text-wrap:pretty}
.dg-detail-fields{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
.dg-detail-pair{display:inline-flex;border:1px solid var(--dt-line);border-radius:5px;overflow:hidden;min-width:0;max-width:100%;font-size:14px}
.dg-detail-pair span{padding:2px 5px;overflow-wrap:anywhere}
.dg-detail-pair span:first-child{white-space:nowrap;background:color-mix(in srgb,var(--dt-line) 24%,var(--dt-paper));flex:none}
.dg-detail-code{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.5 var(--mono);background:var(--sunk);padding:8px;border-radius:6px}
.dg-detail[data-place=right]:has(.dg-detail-panel:not([hidden])){
 display:grid;grid-template-columns:minmax(0,1fr) min(${DETAIL_MENU.width}px,50%);align-items:start;
 gap:${DETAIL_MENU.sideGap}px;width:var(--dt-row-width);max-width:none;margin-inline:calc((100% - var(--dt-row-width))/2)}
.dg-detail[data-place=right] .dg-detail-panel{position:relative;inset:auto;width:100%;margin:0}
.dg-detail[data-place=right]:has(.dg-try):has(.dg-detail-panel:not([hidden])){grid-template-rows:auto 1fr;row-gap:${DETAIL_MENU.belowGap}px}
.dg-detail[data-place=right]:has(.dg-detail-panel:not([hidden]))>.dg-try{grid-column:1;margin-top:0!important}
.dg-detail[data-place=right]:has(.dg-try) .dg-detail-panel{grid-column:2;grid-row:1/span 2}
.dg-detail[data-place=below] .dg-detail-panel{position:relative;inset:auto;width:100%;margin-top:${DETAIL_MENU.belowGap}px}
.dg-detail[data-place=below][data-columns] .dg-detail-panel:not([hidden]){display:flex;flex-wrap:wrap;align-items:stretch;padding:${DETAIL_MENU.padding}px 0 0;overflow:hidden}
.dg-detail[data-place=below][data-columns] .dg-detail-bar{flex:0 0 100%;margin:-6px 0 12px;padding:0 11px 0 ${DETAIL_MENU.padding}px}
.dg-detail[data-place=below][data-columns] .dg-detail-head{flex:0 0 100%;margin:0 0 ${DETAIL_MENU.belowGap}px;padding:0 calc(${DETAIL_MENU.padding}px + 32px) 0 ${DETAIL_MENU.padding}px}
.dg-detail[data-place=below][data-columns] .dg-detail-icon{width:${DETAIL_MENU.smallIcon}px;height:${DETAIL_MENU.smallIcon}px;border-radius:12px}
.dg-detail[data-place=below][data-columns] .dg-detail-icon svg{width:${DETAIL_MENU.smallGlyph}px;height:${DETAIL_MENU.smallGlyph}px}
.dg-detail[data-place=below][data-columns] .dg-detail-section{flex:1 1 ${DETAIL_MENU.sectionBasis}px;margin:0;padding:0 ${DETAIL_MENU.padding}px 16px}
.dg-detail[data-place=below][data-columns] .dg-detail-section:first-of-type{flex-grow:1.5}
.dg-detail[data-place=below][data-columns] .dg-detail-section:has(.dg-detail-track),.dg-detail[data-place=below][data-columns] .dg-detail-panel>.dg-detail-peers{flex:0 0 100%;padding:0 ${DETAIL_MENU.padding}px ${DETAIL_MENU.padding}px}
.dg-detail-track[data-horizontal]{display:flex;align-items:stretch}
.dg-detail-track[data-horizontal] li,.dg-detail-track[data-horizontal] li[data-here]{flex:1 1 0;min-width:0;display:block;margin:0;padding:10px 10px 12px}
.dg-detail-track[data-horizontal] .dg-detail-num{margin-bottom:8px}
.dg-detail-track[data-horizontal] li:not(:last-child)::before,.dg-detail-track[data-horizontal] li[data-here]:not(:last-child)::before{left:38px;right:-10px;top:23px;bottom:auto;width:auto;height:2px;z-index:1}
.dg-detail-track[data-horizontal] li[data-here]+li[data-here]{border-start-start-radius:0;border-end-start-radius:0}
.dg-detail-track[data-horizontal] li[data-here]:has(+li[data-here]){border-start-end-radius:0;border-end-end-radius:0}
.dg-detail-track[data-horizontal] .dg-detail-line,.dg-detail-track[data-horizontal] .dg-detail-line b{display:block}
.dg-detail-track[data-horizontal] .dg-detail-status{display:inline-block;margin:5px 0 2px;max-width:100%}
.dg-detail[data-place=inside] .dg-detail-panel{inset:${DETAIL_MENU.shift}px ${DETAIL_MENU.shift}px auto auto;max-height:var(--dt-inside-height);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.dg-detail[data-place=inside] .dg-detail-panel[data-side=left]{inset:${DETAIL_MENU.shift}px auto auto ${DETAIL_MENU.shift}px}
.dg-detail[data-place=inside] .dg-detail-bar{position:sticky;top:-${DETAIL_MENU.padding}px;z-index:3;margin:-${DETAIL_MENU.padding}px -${DETAIL_MENU.padding}px 5px;padding:12px 11px 8px ${DETAIL_MENU.padding}px}
@media print{.dg-detail-bar{display:none!important}}
@media print{.dg-player .dg-detail{display:none!important}.dg-player [data-dragon-detail-play][hidden]{display:block!important}}
`;

export const DETAIL_VIEW_CSS = `
[data-dt-card-lit] .dg-picture-faint.dg-picture-faint{fill:var(--picture-word,var(--ink))}
svg{width:100%;max-width:var(--dt-natural-width,100%);height:auto;display:block;margin-inline:auto;translate:var(--dt-shift,0px) 0}
@media screen{:host([data-detail-scroll])>svg{width:max(100%,var(--dt-readable-width));max-width:none;margin-inline:0}}
svg>text:not([class]){translate:calc(-1 * var(--dt-shift,0px)) 0}
[data-dt-hit]{cursor:pointer;outline:none}
[data-dt-hit] *{cursor:inherit!important}
${WIRE_TARGET}
:host(:not([data-dt-pointer])) [data-dt-hit]:focus-visible{outline:1px solid var(--dt-key);outline-offset:2px}
[data-dt-active]>:is(.dg-st,.dg-git-c),[data-dt-selected-art]>.dg-bd-lit,[data-dt-active-outline] [data-picture-box]{filter:none!important;stroke:var(--dt-key)!important;stroke-width:${DETAIL_MENU.boxStroke}!important;vector-effect:non-scaling-stroke}

svg{--dt-glow-line:var(--detail-glow-line,${DETAIL_GLOW.light.line});--dt-glow-pen:var(--detail-glow-pen,${DETAIL_GLOW.light.pen})}
:host([data-theme=dark]) svg{--dt-glow-line:var(--detail-glow-line,${DETAIL_GLOW.dark.line});--dt-glow-pen:var(--detail-glow-pen,${DETAIL_GLOW.dark.pen})}
[data-dt-glow]{fill:none;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
[data-dt-glow="pen"]{stroke:var(--dt-glow-pen);stroke-width:var(--dt-width,${DETAIL_GLOW.pen}px);stroke-linecap:butt}
[data-dt-glow-joint]{stroke-linecap:round}
[data-dt-glow="shaft"]{stroke:var(--dt-glow-line);stroke-width:var(--dt-width,${DETAIL_GLOW.line}px)}
[data-dt-glow="tip"]{stroke:var(--dt-glow-line);stroke-width:var(--dt-width,${DETAIL_GLOW.tip}px)}
[data-dt-glow-blocked]{stroke:var(--c-rose)!important}
[data-dt-glow="pen"][data-dt-glow-blocked]{stroke:color-mix(in srgb,var(--c-rose) 26%,var(--dt-paper,var(--bg)))!important}
[data-dt-glow-covered]{visibility:hidden!important}
[data-fork][data-dt-glow-number]{fill:var(--dt-glow-line)!important}
[data-dt-band-lit] [data-pigment-outline]{stroke:var(--dt-glow-line)!important}
[data-dt-trace]{visibility:visible;stroke:var(--dt-glow-line);stroke-width:${DETAIL_GLOW.tip};pointer-events:none}
[data-dt-selected-art] [data-detail-select-surface]{fill:var(--face-blue)}
[data-dt-selected-art][data-detail-select-wire] path:not(mask path){stroke:var(--dt-glow-line)!important;stroke-width:${DETAIL_GLOW.line}px;vector-effect:non-scaling-stroke}[data-dt-selected-art][data-detail-select-wire]{filter:${HALO}}
[data-dt-caption-lit]{fill:var(--ink)!important;fill-opacity:1!important}
:is([data-dt-glow-number],[data-dt-owned-number]) :is(circle,rect,path){fill:var(--dt-glow-number)!important;stroke:var(--dt-glow-number)!important}
:is([data-dt-glow-number],[data-dt-owned-number]) text{fill:var(--dt-glow-number-text)!important}
${BADGES}
`;
