import { HAND_DRAWING, HAND_REVEAL } from "./hand-drawing";
import { HANDWRITTEN_FONT_VARS, LOOK, PALETTES, TYPE } from "./values";
import { ASYNC_WIRE, HANDWRITTEN_TYPE, READER_LOOK, withTypography } from "./typography";
import type { LineStyle } from "../render/pen-store";

export interface Design {
  name: string;
  line: LineStyle;
  palette?: string;
  fonts?: string;
  type?: typeof HANDWRITTEN_TYPE;
  box: { [K in keyof typeof LOOK.box]: number };
  pen: {
    [K in keyof typeof LOOK.pen]: K extends "waves"
      ? readonly (readonly [number, number])[]
      : number;
  };
  badges: boolean;
  description: boolean;
  gitLineStep: number;
  composition?: typeof HAND_DRAWING;
  operation?: typeof READER_LOOK.operation;
  reveal?: typeof HAND_REVEAL;
  surface?: {
    curve: { amplitude: number; full: number; double: number; small: number; radial: number };
    shortBox: { pad: number; gap: number; minimum: number };
    choice: { inset: number; height: number; width: number };
    corner: number;
    judgeInset: number;
    boxStroke: number;
    focusStroke: number;
    wire: number;
    tip: number;
    band: number;
    glyph: number;
    pipeLabelGap: number;
    hatch: number;
    quantityStroke: number;
    grid: number;
    gridStroke: number;
    arrow: number;
    arrowHalf: number;
  };
}

export const DESIGNS = {
  classic: {
    name: "従来",
    line: "ruler",
    box: LOOK.box,
    pen: LOOK.pen,
    badges: true,
    description: true,
    gitLineStep: LOOK.git.lineStep,
  },
  handwritten: {
    name: "手書き風",
    line: "pen",
    palette: "handwritten",
    fonts: HANDWRITTEN_FONT_VARS,
    type: HANDWRITTEN_TYPE,
    operation: READER_LOOK.operation,
    box: {
      ...LOOK.box,
      h: 82,
      padX: 16,
      icon: HANDWRITTEN_TYPE.icon / HANDWRITTEN_TYPE.unit,
      iconScale: HANDWRITTEN_TYPE.icon / HANDWRITTEN_TYPE.unit / 24,
      iconY: -18,
      radius: HAND_DRAWING.corner / HANDWRITTEN_TYPE.unit,
      nameY: 16,
      subY: 33,
    },
    pen: LOOK.pen,
    surface: {
      curve: {
        amplitude: 0.9 / HANDWRITTEN_TYPE.unit,
        full: 64 / HANDWRITTEN_TYPE.unit,
        double: 160 / HANDWRITTEN_TYPE.unit,
        small: 22 / HANDWRITTEN_TYPE.unit,
        radial: 0.015,
      },
      shortBox: { pad: 6, gap: HAND_DRAWING.iconBox.gap / HANDWRITTEN_TYPE.unit, minimum: 22 },
      choice: { inset: 0.12, height: 56, width: 176 },
      corner: HAND_DRAWING.corner,
      judgeInset: 16,
      boxStroke: 3,
      focusStroke: 4,
      wire: 3.75,
      tip: 3,
      band: 1.25,
      glyph: 3 / HANDWRITTEN_TYPE.unit,
      pipeLabelGap: 8,
      hatch: 1.5,
      quantityStroke: 1.75,
      grid: 16,
      gridStroke: 0.85,
      arrow: 11,
      arrowHalf: 6,
    },
    badges: false,
    description: false,
    gitLineStep: 17,
    composition: HAND_DRAWING,
    reveal: HAND_REVEAL,
  },
} satisfies Record<string, Design>;

export type DesignName = keyof typeof DESIGNS;
export const DEFAULT_DESIGN: DesignName = "handwritten";
export const designOf = (name: DesignName | undefined): Design => DESIGNS[name ?? DEFAULT_DESIGN];

let active: Design = DESIGNS.classic;
export const currentDesign = (): Design => active;
export const boxLook = () => active.box;
let reader = false;
export const readerParts = () => reader;

export function withReaderParts<T>(draw: () => T): T {
  const previous = active;
  const wasReader = reader;
  const { box, wire } = READER_LOOK.parts;
  const unit = READER_LOOK.type.unit;
  if (!active.surface) return draw();
  active = {
    ...active,
    box: {
      ...active.box,
      minW: box.minWidth / unit,
      h: box.height / unit,
      padX: box.padding / unit,
      icon: box.icon / unit,
      iconScale: box.icon / unit / 24,
    },
    surface: {
      ...active.surface,
      boxStroke: box.stroke,
      focusStroke: box.focus,
      wire: wire.stroke,
      tip: wire.stroke,
      glyph: box.glyph / unit,
      arrow: wire.head,
      arrowHalf: wire.half,
    },
  };
  reader = true;
  try {
    return withTypography(READER_LOOK.type, draw);
  } finally {
    active = previous;
    reader = wasReader;
  }
}

// Layout and drawing are synchronous. Nested scenes restore their caller's settings.
export function withDesign<T>(design: DesignName | undefined, draw: () => T): T {
  const previous = active;
  active = designOf(design);
  try {
    return withTypography(active.type, draw);
  } finally {
    active = previous;
  }
}

export function artworkCss(id: string, pattern: string, badges: boolean, strong = false): string {
  const s = active.surface;
  if (!s) return "";
  const scope = `.dg-${id}`;
  const unit = active.type?.unit ?? 1;
  const color = PALETTES.handwritten!.light;
  return [
    `${scope} text{font-kerning:var(--kerning,auto)!important}`,
    `${scope} [data-compact-panel]>.dg-bz{fill:var(--ink)}`,
    `${scope} [data-compact-panel]>.dg-band{fill:var(--sunk);fill-opacity:.34}`,
    `${scope} .dg-h-wire,${scope} .dg-h-tip{fill:none;stroke:var(--ink);stroke-width:${s.wire / unit};stroke-linecap:round;stroke-linejoin:round}`,
    `${scope} .dg-h-tip{stroke-width:${s.tip / unit}}`,
    `${scope} .dg-h-envelope{fill:var(--bg);stroke:var(--ink);stroke-width:${s.band / unit}}`,
    `${scope}:is([data-hand-reveal],[data-hand-playback]) .dg-a{animation-iteration-count:1}`,
    `${scope}[data-hand-reveal] .dg-ll{stroke-dasharray:none}`,
    `${scope}[data-hand-reveal] .dg-git-c{stroke:var(--ink);stroke-width:${s.boxStroke / unit}}`,
    ...(reader
      ? [
          `${scope}[data-settled-overview] [data-commit]>.dg-git-c{fill:var(--surf);stroke:var(--ct,var(--ink))}`,
          `${scope} [data-history-color]:not([data-history-color="slate"]) :is(.dg-h-wire,.dg-h-tip,.dg-git-l,.dg-git-cp){stroke:var(--ct)}`,
          `${scope} .dg-git-cp{stroke:var(--ink);stroke-width:${s.wire / unit};stroke-opacity:1;stroke-linecap:butt}`,
          `${scope} .dg-er-head.dg-er-neutral{fill:var(--face-blue)!important}`,
        ]
      : []),
    `${scope} .dg-git-lane{font:${TYPE.boxName.weight} ${TYPE.boxName.size}px var(--sans);fill:var(--ink)}`,
    ...(reader
      ? [
          `${scope} [data-link-color] :is(.dg-h-wire,.dg-h-tip){stroke:var(--c)}`,
          `${scope} [data-link-color] [data-fork]{fill:var(--c)}`,
          `${scope} .dg-tree-box:is([data-tone="fill"],[data-tone="line"]){stroke:var(--c)}`,
          `${scope} .dg-tree-box[data-tone="fill"]{fill:var(--face)}`,
          `${scope}:has(.dg-tree-box) .dg-sn.dg-sn.dg-sn{fill:var(--ink)}`,
          `${scope} [data-box-focus]>.dg-tree-box{stroke:var(--ink)}`,
          `${scope} .dg-tree-w{font:${TYPE.boxName.weight} ${TYPE.boxName.size}px var(--sans);fill:var(--ink)}`,
          `${scope} .dg-tree-name-w{font-size:${READER_LOOK.tree.type.name / unit}px}`,
          `${scope} .dg-tree-caption-w{font-size:${READER_LOOK.tree.type.caption / unit}px;fill:var(--ink2)}`,
          `${scope} .dg-tree-value-w{font-size:${READER_LOOK.tree.type.value / unit}px}`,
          `${scope} .dg-tree-note-w{font-size:${READER_LOOK.tree.type.note / unit}px;font-weight:${TYPE.boxSub.weight};fill:var(--ink2)}`,
          `${scope} [data-reader-table] .dg-er-t{font-size:${READER_LOOK.tables.type.title / unit}px}`,
          `${scope} [data-reader-table] .dg-er-f{font-size:${READER_LOOK.tables.type.field / unit}px}`,
          `${scope} [data-reader-table] .dg-er-v{font-size:${READER_LOOK.tables.type.value / unit}px}`,
          `${scope} .dg-git-lane{font-size:${READER_LOOK.git.type.lane / unit}px}`,
          `${scope} [data-detail-branch] .dg-bx{font-size:${READER_LOOK.git.type.laneNote / unit}px;fill:var(--ink2)}`,
          `${scope} .dg-git-h{font-size:${READER_LOOK.git.type.hash / unit}px}`,
          `${scope} .dg-git-n{font-size:${READER_LOOK.git.type.note / unit}px;fill:var(--ink)}`,
        ]
      : []),
    `@media(prefers-reduced-motion:reduce){${scope}:is([data-hand-reveal],[data-hand-playback]) .dg-a{animation-delay:calc(var(--T) * -1);animation-play-state:paused}}`,
    `${scope}:not([data-settled-overview])[data-hand-reveal] [data-final-commit]>.dg-git-c{fill:var(--c-blue)}`,
    `${scope} .dg-band{fill:none;stroke:var(--group-line,${color["group-line"]});stroke-width:${s.band / unit}}`,
    `${scope} .dg-st{fill:var(--surf);stroke:var(--ink);stroke-width:${s.boxStroke / unit};filter:none}`,
    `${scope} .dg-box-paper{fill:var(--box-paper,var(--bg));stroke:none;pointer-events:none}`,
    `${scope} [data-role]>.dg-st~.dg-gl{stroke:var(--ct)}`,
    `${scope}[data-choice-columns] [data-role="slate"] .dg-gl{stroke:var(--ink)}`,
    `${scope}[data-choice-columns] :is([data-role="green"],[data-role="rose"],[data-role="amber"]) .dg-sn{fill:var(--ct)}`,
    `${scope}[data-hand-reveal] [data-role="slate"] .dg-gl{stroke:var(--ink)}`,
    `${scope}[data-choice-columns] [data-role="green"]>.dg-st{fill:var(--face-green);stroke:var(--c-green)}`,
    `${scope}[data-choice-columns] [data-role="blue"]>.dg-st{fill:var(--face-blue);stroke:var(--c-blue)}`,
    `${scope}[data-choice-columns] [data-role="amber"]>.dg-st{fill:var(--face-amber);stroke:var(--c-amber)}`,
    `${scope}[data-choice-columns] [data-role="violet"]>.dg-st{fill:var(--face-violet);stroke:var(--c-violet)}`,
    `${scope}[data-color-role="status"] [data-role="rose"]>.dg-st{fill:var(--face-rose);stroke:var(--c-rose)}`,
    `${scope} [data-box-focus]>:is(.dg-st,.dg-sqh-fr){fill:var(--face-blue);stroke:var(--ink);stroke-width:${s.focusStroke / unit}}`,
    strong
      ? `${scope} [data-box-strong]>.dg-st{stroke-width:${s.focusStroke / unit}}` +
        `${scope} :is(.dg-h-wire,.dg-h-tip,.dg-e,.dg-eh,.dg-e-on)[data-edge-weight="${active.composition!.architecture.grid.mainStroke}"]{stroke-width:${active.composition!.architecture.grid.mainStroke / unit}}`
      : "",
    `${scope}[data-color-role="status"] [data-box-focus][data-role="rose"]>.dg-st{fill:var(--face-rose);stroke:var(--c-rose);stroke-width:${s.focusStroke / unit}}`,
    `${scope} .dg-on{stroke-width:${s.boxStroke / unit};stroke:none}`,
    `${scope} .dg-st[data-shape="decision"]{fill:var(--face-amber,var(--sunk));stroke:var(--c-amber)}`,
    `${scope} [filter]{filter:none!important}`,
    `${scope} :is(.dg-halo,.dg-ic,.dg-flow,.dg-pp-halo,.dg-pp-grid,.dg-er-frame,.dg-pr-halo,.dg-pr-glow,.dg-fl-reach){display:none}`,
    `${scope} .dg-bg{display:inline}`,
    `${scope} [data-mind-idea] .dg-mind-ol{stroke:var(--ink);stroke-width:${s.boxStroke / unit}}`,
    `${scope} [data-mind-idea] .dg-mind-now{display:none}`,
    `${scope} .dg-mind-l1,${scope} .dg-mind-l2,${scope} .dg-cy-arc{stroke-width:${active.composition!.branchStroke / unit}}`,
    `${scope} [data-mind-idea]:has(.dg-mind-t0) .dg-mind-card{fill:var(--face-blue)}`,
    `${scope} [data-mind-idea]:has(.dg-mind-t0) .dg-mind-ol{stroke-width:${s.focusStroke / unit}}`,
    `${scope} .dg-er-body,${scope} .dg-er-head.dg-er-neutral{fill:var(--surf)}`,
    `${scope} .dg-er-sep{stroke-width:${active.composition!.er.rowStroke / unit}}`,
    `${scope} .dg-er-match{fill:var(--face-blue)}`,
    `${scope} .dg-h-value{fill:var(--ink);font-family:var(--sans);font-weight:700;font-size:${16 / unit}px}`,
    `${scope} .dg-er-border{fill:none;stroke:var(--ink);stroke-width:${s.boxStroke / unit}}`,
    `${scope} .dg-side{fill:none}`,
    `${scope} [data-state="removed"]>.dg-cd-card{stroke-opacity:.46}`,
    `${scope} [data-state="removed"]>:is(.dg-cd-cn,.dg-cd-am){opacity:.46}`,
    `${scope} .dg-cd-card{stroke:var(--ink);stroke-width:${s.boxStroke / unit}}`,
    `${scope} [data-dragon="card"][data-state="created"] .dg-cd-card{fill:var(--face-blue);stroke-width:${s.focusStroke / unit}}`,
    `${scope}[data-settled-overview] :is([data-matrix-glow],.dg-ln-lit,.dg-ly-lit,.dg-er-match){display:none}`,
    `${scope} .dg-mx-glow{fill:none;stroke:var(--ink);stroke-width:${s.focusStroke / unit}}`,
    `${scope} [data-pairs-line][data-state="lit"] .dg-pr-line{stroke-width:${s.wire / unit}}`,
    `${scope} .dg-pr-part{stroke:var(--ink);stroke-width:${s.boxStroke / unit}}`,
    `${scope} :is(.dg-pr-on,.dg-ly-lit,.dg-ly-now){display:none}`,
    `${scope} :is(.dg-mx-area,.dg-er-head,.dg-try-hrow,.dg-try-sent,.dg-pr-label,.dg-pr-band,.dg-sk-face,.dg-sk-bar,.dg-ch-bar,.dg-ch-fb,.dg-tm-tb,.dg-tm-tf,.dg-vn-lit):not(.dg-quantity-hatch,.dg-er-neutral){fill:var(--face,var(--sunk));fill-opacity:1}`,
    `${scope} .dg-ln-role{fill:var(--surf);stroke:var(--hair)}`,
    `${scope} .dg-ln-lit{fill:var(--face-blue);stroke:var(--ink);stroke-width:${s.boxStroke / unit}}`,
    `${scope} .dg-lb-band{fill:none}`,
    `${scope} .dg-lb-ghost{fill:var(--surf)}`,
    `${scope} :is(.dg-lb-heading,.dg-ly-heading){fill:var(--face,var(--sunk))}`,
    `${scope} :is(.dg-lb-card,.dg-ls-card,.dg-lb-fill,.dg-ls-fill,.dg-ls-fills,.dg-ly-card){fill:var(--surf);stroke:var(--ink);stroke-opacity:1;stroke-width:${s.band / unit}}`,
    `${scope} :is(.dg-lb-fill,.dg-ls-fill,.dg-ls-fills){stroke:none}`,
    `${scope} [data-card-refused] :is(.dg-lb-card,.dg-ls-card,.dg-lb-fill,.dg-ls-fill,.dg-ls-fills){fill:var(--face-rose)}`,
    `${scope} [data-card-returned] :is(.dg-lb-card,.dg-ls-card){stroke-width:${s.focusStroke / unit}}`,
    `${scope} .dg-try-log-active{fill:var(--face-blue);stroke:var(--ink);stroke-width:${s.focusStroke / unit}}`,
    `${scope} :is(.dg-pp-glass,.dg-pp-glass-on){stroke:var(--ink);stroke-width:${s.quantityStroke / unit}}`,
    `${scope} .dg-pp-liq:not(.dg-quantity-hatch){fill:var(--face-amber);stroke:var(--ink);stroke-width:${s.quantityStroke / unit}}`,
    `${scope} .dg-pp-liq{animation-play-state:var(--play,running);animation-delay:calc(var(--at,0) * -1s)}`,
    `${scope} :is(.dg-pp-deep,.dg-pp-shine){display:none}`,
    `${scope} .dg-vn-lit:not(.dg-quantity-hatch){fill-opacity:.3}`,
    `${scope} .dg-vn-n{font-size:${(active.type?.large ?? 15) / unit}px}`,
    `${scope} .dg-vn-c{fill:var(--face,var(--sunk));fill-opacity:.55;stroke:none}`,
    `${scope} .dg-vn-outline{fill:none;stroke:var(--ink);stroke-width:${s.boxStroke / unit}}`,
    `${scope} [data-venn-intersection]{fill:var(--ink)}`,
    `${scope} :is(.dg-sk-face,.dg-sk-bar,.dg-ch-fb,.dg-tm-outline):not(.dg-quantity-hatch){stroke:var(--ink);stroke-width:${s.quantityStroke / unit}}`,
    `${scope} :is(.dg-tm-tt,.dg-tm-to,.dg-sk-amt,.dg-sk-lead,.dg-ch-v){fill:var(--ink)}`,
    `${scope} .dg-ch-t{font-size:${(active.type?.title ?? 15) / unit}px}`,
    `${scope} .dg-ch-v{font-size:${(active.type?.value ?? 12) / unit}px}`,
    `${scope} .dg-path{stroke:var(--ct);stroke-opacity:1;stroke-width:${s.wire / unit}}`,
    `${scope} .dg-path-h{stroke:var(--ct);stroke-opacity:1;stroke-width:${s.tip / unit}}`,
    `${scope}[data-choice-columns] .dg-path{stroke:var(--ink);stroke-linecap:butt;stroke-dasharray:${ASYNC_WIRE.dash / unit} ${ASYNC_WIRE.gap / unit}}`,
    `${scope}[data-choice-columns] .dg-path-h{stroke:var(--ink)}`,
    `${scope}[data-choice-columns] :is([data-role="blue"],[data-role="violet"]) .dg-sn{fill:var(--ct)}`,
    `${scope} :is(.dg-cap,.dg-cap-past) text,${scope} :is(.dg-path-t,.dg-path-tj){font-size:${(active.type?.edge ?? 11) / unit}px}`,
    `${scope} :is(.dg-vp-bg,.dg-hd-bg){fill:url(#${pattern})}`,
    `${scope} .dg-gl{fill:none;stroke:var(--ink);stroke-linejoin:round;stroke-linecap:round}`,
    `${scope} :is(.dg-cap,.dg-cap-past) :is(rect,[data-dg=rect]){fill:url(#${pattern})!important;stroke:none}`,
    `${scope} :is(.dg-cd-lane,.dg-lb-band,.dg-ly-band,.dg-vn-frame,.dg-tm-fr,.dg-tm-ax,.dg-pp-encl,.dg-pp-housing){stroke:var(--group-line);stroke-width:${s.band / unit}}`,
    `${scope} :is(.dg-tree-l,.dg-tree-tr,.dg-tree-h,.dg-pp-pcase,.dg-pp-ccase){stroke-width:${(s.band * 2) / unit}}`,
    `${scope} .dg-pp-pbore{stroke-width:${s.band / unit}}`,
    `${scope} .dg-pp-core{stroke-width:${s.band / unit}}`,
    `${scope} .dg-tm-fr{stroke-dasharray:none}`,
    `${scope} .dg-ch-bar:not(.dg-quantity-hatch){stroke:var(--ink);stroke-width:${s.quantityStroke / unit}}`,
    `${scope} .dg-tm-tb{stroke:none}`,
    `${scope} .dg-tm-outline{fill:none}`,
    `${scope} :is(.dg-ch-bar,.dg-tm-tf){vector-effect:non-scaling-stroke}`,
    `${scope} .dg-e,${scope} .dg-e-on,${scope} .dg-e-past{stroke-width:${s.wire / unit}}`,
    `${scope} .dg-eh,${scope} .dg-eh-on,${scope} .dg-eh-past{stroke-width:${s.tip / unit}}`,
    `${scope} [data-edge-weight="quiet"]{stroke-width:${(s.band * 2) / unit}}`,
    `${scope} .dg-e:not([stroke-dasharray]){stroke-dasharray:none}`,
    `${scope} text{font-synthesis:none}`,
    `${scope}{--quantity-fill:url(#${pattern}-quantity)}`,
    `${scope} [data-quantity-base="fill"]{fill:var(--quantity-face,var(--face,var(--quantity-neutral,var(--sunk))))}`,
    `${scope} .dg-quantity-hatch{fill:var(--quantity-fill);stroke:none;pointer-events:none}`,
    `${scope} .dg-ch-arc[data-quantity-base="stroke"]{stroke:var(--face)}`,
    `${scope} .dg-quantity-hatch[data-quantity="stroke"]{fill:none;stroke:var(--quantity-fill)}`,
    badges ? "" : `${scope} .dg-bd{display:none}`,
  ].join("");
}
