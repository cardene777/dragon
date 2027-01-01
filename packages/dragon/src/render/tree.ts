import { READER_LOOK } from "../look/typography";
/**
 * 木の図 (#3233) を描く部品。見た目の元は step 2 で本人が選んだ「根を上」の試作 (`.context/propose/merkle-look/`)。
 *
 * 木の箱は書いた段で、親から子への木の線を引き終えた時に弾んで出る。木の線は親を書いた段で引き、最後まで残す。
 * 値を持つ葉の下の名札の札は、葉より前の最初の段から出しておき、葉が出た時に葉と札を点線で結ぶ。
 * 木の線を走る運ぶ物は着いた所で消え、通った木の線を運ぶ物の色で最後まで残す (`data-tree-trail`)。
 * 木の線を運ぶ物が初めて通った段から後は、それまでに運ぶ物を送るか受けた木の箱だけを濃く出し、ほかの木の箱と札と木の線を薄く出す。
 * 線の両端になった木の箱は、その段の間だけ縁に色を付ける。
 * 木の箱が現れる時刻 (`appear`) を返し、木の線を走らない線の点線はその時刻から出す (#3240)。
 */
import { cs } from "../blocks/color/draw";
import { leafCard, leafTie } from "../blocks/leaf/draw";
import { treeBox, treeLink } from "../blocks/node/draw";
import { readerTreeBox, readerTreeWires } from "../blocks/node/reader-draw";
import type { TreeLayout } from "../kinds/tree/layout";
import { EASE, LOOK, MOTION } from "../look/values";
import type { DiagramModel } from "../schema";
import type { EdgeTime, Timeline } from "../timeline";
import type { Frame } from "./motion";
import { ALWAYS } from "./ink";
import { activeKf, arrowHead, type Ctx, esc, pathOf } from "./parts";
import { partInk, partReveal } from "./reveal";

export function drawTree(
  layout: TreeLayout,
  diagram: DiagramModel,
  timeline: Timeline,
  ctx: Ctx,
): { links: string; trails: string; nodes: string; appear: Map<string, number> } {
  const { m } = ctx;
  const T = LOOK.tree;
  const timeOf = (step: number, event: number): EdgeTime | undefined =>
    timeline.edges.find((t) => t.step === step && t.event === event);

  // 木の箱ごとの、線の両端になる段と、運ぶ物を初めて送るか受けた段
  const active = new Map<string, Set<number>>();
  const touched = new Map<string, number>();
  diagram.steps.forEach((step, s) => {
    for (const e of step.events) {
      if (e.type !== "edge") continue;
      for (const id of [e.from, e.to]) {
        active.set(id, (active.get(id) ?? new Set()).add(s));
        if (e.carry.kind !== "none" && !touched.has(id)) touched.set(id, s);
      }
    }
  });
  const carries = (step: number, event: number): boolean => {
    const e = diagram.steps[step]?.events[event];
    return e?.type === "edge" && e.carry.kind !== "none";
  };
  const fadeStep = layout.runs
    .filter((run) => carries(run.step, run.event))
    .reduce<number | undefined>(
      (s, run) => (s === undefined ? run.step : Math.min(s, run.step)),
      undefined,
    );
  const fadeAt = fadeStep === undefined ? undefined : timeline.steps[fadeStep]?.start;

  /** 木の箱 `id` の薄くなる動き。薄くしない箱は `undefined` */
  const fadeOf = (id: string): string | undefined => {
    if (ctx.paper || fadeStep === undefined || fadeAt === undefined) return undefined;
    const t = touched.get(id);
    if (t !== undefined && t <= fadeStep) return undefined;
    const back = t === undefined ? undefined : timeline.steps[t]?.start;
    const frames: Frame[] = [
      [0, { opacity: 1 }],
      [fadeAt, { opacity: 1 }, EASE.inOut],
      [fadeAt + MOTION.fade, { opacity: T.faint }],
    ];
    if (back !== undefined)
      frames.push([back, { opacity: T.faint }, EASE.inOut], [back + MOTION.fade, { opacity: 1 }]);
    frames.push(
      [m.last, { opacity: back === undefined ? T.faint : 1 }, EASE.inOut],
      [m.total, { opacity: 1 }],
    );
    return m.kf(frames);
  };
  const faded = (id: string, markup: string, attrs = ""): string => {
    const fade = fadeOf(id);
    return fade
      ? `<g class="dg-a"${attrs} style="${fade}">${markup}</g>`
      : attrs === ""
        ? markup
        : `<g${attrs}>${markup}</g>`;
  };

  const drawnAt = new Map(layout.nodes.map((n) => [n.id, timeOf(n.step, n.event)?.drawn ?? 0]));
  const main =
    layout.nodes.find((n) => n.main)?.id ?? ctx.primaryBox ?? layout.nodes.find((n) => n.root)?.id;

  // 木の線と、葉と札を結ぶ点線。木の線は組んだ親のブロックが、点線は葉のブロックが描く (#3348)
  const highlighted =
    (ctx.settled || ctx.pagePlayback) && layout.trails
      ? new Set(
          layout.runs.flatMap((run) =>
            layout.trails!.has(`${run.step}:${run.event}`) ? [run.link] : [],
          ),
        )
      : undefined;
  const links = layout.links
    .filter((link) => ctx.pagePlayback || !highlighted?.has(link.from))
    .map((l) => {
      const time = timeOf(l.step, l.event);
      if (!time) return "";
      const markup = faded(l.from, treeLink(l, time, ctx));
      if (!ctx.pagePlayback || !highlighted?.has(l.from)) return markup;
      const run = layout.runs.find((candidate) => candidate.link === l.from);
      const change = run && timeOf(run.step, run.event)?.drawn;
      return change === undefined
        ? markup
        : `<g class="dg-a" style="${m.kf([
            [0, { opacity: 1 }, "step-end"],
            [change, { opacity: 0 }],
          ])}">${markup}</g>`;
    })
    .join("");
  const ties = layout.nodes
    .flatMap((n) =>
      n.card
        ? [
            faded(
              n.id,
              leafTie(n, n.card, drawnAt.get(n.id) ?? 0, ctx),
              ctx.paper ? ` data-detail-attachment="${esc(n.id)}"` : "",
            ),
          ]
        : [],
    )
    .join("");

  // 木の線を運ぶ物が通った跡。運ぶ物が走るのに合わせて引き、最後まで残す。同じ木の線は最初に通った段の跡だけを描く
  const traced = new Set<string>();
  const trails = layout.runs
    .flatMap((run) => {
      const e = layout.edges.find((x) => x.step === run.step && x.event === run.event);
      if (!e || traced.has(run.link)) return [];
      const carried = timeline.carriers.find((c) => c.step === run.step && c.event === run.event);
      const time = timeOf(run.step, run.event);
      const a = carried?.depart ?? time?.start;
      const b = carried?.arrive ?? time?.drawn;
      if (a === undefined || b === undefined) return [];
      traced.add(run.link);
      if (ctx.paper) {
        if ((ctx.settled || ctx.pagePlayback) && layout.trails) {
          if (!layout.trails.has(`${run.step}:${run.event}`)) return [];
          const width = READER_LOOK.treeTrail.stroke / READER_LOOK.type.unit;
          const path = pathOf(e.points, ctx.corner);
          const attrs = ` data-tree-trail="${esc(run.link)}" data-detail-wire="${esc(e.from)}>${esc(e.to)}"`;
          const paint = `stroke:var(--c-blue);stroke-width:${width};stroke-dasharray:none`;
          const stroke = `<path class="dg-tree-l"${attrs} d="${path}" style="${paint}"/>`;
          return [
            ctx.pagePlayback
              ? `<g class="dg-a" style="${m.kf([
                  [0, { opacity: 0 }, "step-end"],
                  [time?.drawn ?? b, { opacity: 1 }],
                ])}">${stroke}</g>`
              : stroke,
          ];
        }
        const end = timeline.steps[run.step + 1]?.start;
        return [
          `<g style="${cs(e.color)}"><path class="dg-tree-h dg-a" data-reveal="tip" d="${arrowHead(e.points)}" style="${partInk(ctx, b, end)}"/></g>`,
        ];
      }
      const kf = m.kf([
        [0, { opacity: 0, "stroke-dashoffset": 1 }],
        [a, { opacity: 0, "stroke-dashoffset": 1 }, EASE.inOut],
        [a + 0.05, { opacity: 1 }],
        [b, { "stroke-dashoffset": 0 }],
        [m.last, { opacity: 1, "stroke-dashoffset": 0 }, EASE.inOut],
        [m.total, { opacity: 0, "stroke-dashoffset": 0 }],
      ]);
      const d = pathOf(e.points, ctx.corner);
      return [
        `<g style="${cs(e.color)}"><path class="dg-tree-tr dg-a" data-tree-trail="${esc(run.link)}" pathLength="1" d="${d}" style="${kf}"/><path class="dg-tree-h dg-a" d="${arrowHead(e.points)}" style="${m.vis(b)}"/></g>`,
      ];
    })
    .join("");

  // 葉の下の名札の札。最初の段から出しておく。札は葉のブロックが描く (#3348)
  const cards = layout.nodes
    .flatMap((n) =>
      n.card
        ? [
            faded(
              n.id,
              leafCard(n.card, ctx),
              ` data-tree-card="${esc(n.id)}"${ctx.paper ? ` data-detail-attachment="${esc(n.id)}"` : ""}`,
            ),
          ]
        : [],
    )
    .join("");

  // 木の箱。親から子への線を引き終えた時に弾んで出る。箱は組んだ親のブロックが描く (#3348)
  const nodes = layout.nodes
    .map((n) => {
      const at = drawnAt.get(n.id) ?? 0;
      const on = [...(active.get(n.id) ?? [])].sort((x, y) => x - y);
      if (ctx.paper) {
        const done = timeline.steps.find((step) => step.start > at)?.start;
        const box = partReveal(
          ctx,
          "tree-node",
          n.reader
            ? ((box) => (n.id === main ? `<g data-box-focus="">${box}</g>` : box))(
                readerTreeBox(n)(ctx),
              )
            : treeBox(
                n,
                undefined,
                at,
                ctx,
                n.id === main || ((ctx.settled || ctx.pagePlayback) && n.reached === true),
              ),
          at,
          done,
        );
        return `<g data-tree-node="${esc(n.id)}"${n.root ? ` data-tree-root="${esc(n.id)}"` : ""} style="${cs(n.color)}">${box}</g>`;
      }
      const act = on.length > 0 ? activeKf(ctx, on) : undefined;
      const inner = faded(n.id, treeBox(n, act, at, ctx), ` data-tree-node="${esc(n.id)}"${n.root ? ` data-tree-root="${esc(n.id)}"` : ""}`);
      return `<g class="dg-popc dg-a" style="${cs(n.color)};${m.pop(at)}">${inner}</g>`;
    })
    .join("");

  // 止まった図では、線を分かれ目で切った切れごとに描く。重なる所を1度だけ描き、押した線の通る所だけを光らせる
  if (layout.art && ctx.settled) {
    for (const { from, to, points } of layout.links)
      ctx.traces.push({ from, to, points, shown: ALWAYS });
    return { links: readerTreeWires(layout.art, ctx), trails: "", nodes, appear: drawnAt };
  }
  return { links: links + ties, trails, nodes: cards + nodes, appear: drawnAt };
}
