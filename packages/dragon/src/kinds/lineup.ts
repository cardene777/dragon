import { readerParts } from "../look/design";
import { drawnLayout } from "../blocks/box/picture";
/**
 * 列の図の描く部品の組 (#3248、#3656)。並べ方は図の種類の置き場 (`kinds/lineup/layout.ts`、#3348)、列とチップと封と札と見た目の規則は `render/lineup.ts` が持つ (#3239)。
 * 見た目の規則は列の図の SVG にだけ書き、ほかの図の SVG と最初に読む script に入れない (#3351)
 */
import { drawGauges, gaugeCss } from "../blocks/gauge/draw";
import { drawLineup } from "../render/lineup";
import { renderScenes } from "../blocks/scene/draw";
import { mountScenes } from "../scene-player";
import { layoutLineup, type LineupLayout } from "./lineup/layout";
import { readerLayers } from "../layout/lineup/reader-layers";
import { readerBoard } from "../layout/lineup/reader-layout";
import type { KindParts } from "./kind-parts";

export const parts: KindParts<LineupLayout> = {
  // 箱を横に並べると箱の名前が読めない幅では縦に組む (#3351)
  readerStillLayout: true,
  layout: (diagram, lang, options) => {
    const layout = layoutLineup(diagram, {
      lang,
      ...(options.width === undefined ? {} : { width: options.width }),
      ...(options.description === undefined ? {} : { description: options.description }),
    });
    const reading =
      options.figure && readerParts() && !layout.gauges?.length && !diagram.scenes
        ? layout.shape === "board" || layout.shape === "stations"
          ? readerBoard(diagram, layout, lang)
          : readerLayers(diagram, layout, lang)
        : undefined;
    return reading
      ? {
          ...layout,
          width: reading.width,
          height: reading.height,
          artworkTop: reading.artworkTop,
          ...(reading.wireLegend ? { wireLegend: reading.wireLegend } : {}),
          ...("links" in reading ? { links: reading.links } : {}),
          reading,
        }
      : layout;
  },
  draw: (layout, diagram, ctx, _subs, follow) => {
    if (layout.reading) return drawnLayout(layout.reading, diagram, ctx);
    const lineup = drawLineup(layout, diagram, ctx.t, ctx);
    // 寄って追う窓は見出しの文 (図の題、段の題、説明) を描かない。図の幅で組んだ文は窓で切れ、段の題と説明は部品の帯が出すため (#3365)
    // 量の目盛り (#3880) は列の図の部品の後に描き、目盛りを持たない図の SVG と動きの名前を変えない
    const gauges = drawGauges(layout.gauges, diagram, ctx);
    return {
      base: `${follow ? "" : lineup.heading}${lineup.lanes}`,
      node: lineup.chips,
      ...(gauges ? { top: gauges } : {}),
      css: `${lineup.css}${gaugeCss(layout.gauges)}`,
      ...(ctx.paper &&
      !ctx.settled &&
      !ctx.pagePlayback &&
      !follow &&
      (layout.headlines.length > 1 || ctx.showDescription)
        ? { stepTitleInside: true }
        : {}),
      attrs: ` data-lineup-arrangement="${layout.arrangement}"`,
    };
  },
  // その段で変わる列を見る (#3239)
  focus: (layout, diagram, step) => {
    const changed = new Set((diagram.steps[step]?.events ?? []).flatMap((e) => ("box" in e ? [e.box] : [])));
    return layout.lanes.filter((lane) => changed.has(lane.id));
  },
  // 寄って追う窓は、描かない見出しの文 (図の題と、段ごとの題と説明) の下の端から見せ始める (#3365)
  top: (layout) => Math.max(...[layout.heading, ...layout.headlines.flatMap((h) => (h.say ? [h.title, h.say] : [h.title]))].map((t) => t.y + t.h)),
  ownBoxes: true,
  // 場面 (#3878)。札の居場所が段で移るので、場面ごとにその場面の段の後ろへほかの場面の段を足して並べ、帯の位置を全ての場面でそろえる
  scenes: { render: (model, options, lang) => renderScenes(model, options, lang, true), mount: mountScenes },
};

// 登録簿の型にこの種類の行を足す。登録簿はこの file を読まない (#3763)
declare module "./registry" {
  interface LaterKinds {
    lineup: typeof import("./lineup");
  }
}
