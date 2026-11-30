/**
 * 木の部品の描き方 (#3536)。
 *
 * 承認した描き直しの案の形で描く。木の上に根を比べる行を置き、今の根の hash と最初の根の hash を並べ、同じなら部品の色の `=`、食い違えば止まった色の `≠` で結ぶ。
 * 木は木の図の部品で描く。子から親への点線の木の線 (`dg-tree-l`)、木の箱 (`treeBox`)、葉の下の名札の札 (`leafCard` と `leafTie`) を初めから出し、
 * 箱ごとの hash の頭の 8 字 (4 字ずつ空ける) と葉の中身の字を時点ごとに書き換える。葉を書き換えると、hash が最初と違う箱 (葉から根まで) の縁と地と字と、
 * その箱から親への線を壊れた色 (琥珀) で塗る。根が食い違う間、hash が変わらない枝は部品の色 (緑) の縁と線で示し、親への線の上に「変わらない」の札を付ける。
 * この file は試す図を描く部品 (`render/try.ts`) だけが読み、見本帳を開いた時に読む塊に入れない。
 */
import type { TryTreePlaced } from "../../kinds/try/layout";
import { hasWide } from "../../layout/measure";
import { TRY_LOOK } from "../../look/try";
import { LOOK, type TextStyle, TYPE } from "../../look/values";
import { frameShape, partRadius } from "../../render/corner";
import { ALWAYS } from "../../render/ink";
import { esc, pathOf, r1, sansOf, write } from "../../render/parts";
import type { TryKit } from "../../render/try";
import { cs } from "../color/draw";
import { leafCard, leafTie } from "../leaf/draw";
import { treeBox } from "../node/draw";

const T = TRY_LOOK;

/** 木の部品ごとの題と木の線と箱と札と、時点ごとの hash と中身と根の食い違い */
export function hashParts(k: TryKit): void {
  for (const tree of k.layout.trees ?? []) drawTree(k, tree);
}

/**
 * 時点ごとの字 `texts` の空でない間だけを書く字。初めから最後まで同じ字なら 1 つの字で、そうでなければ間ごとに薄れて入れ替わる。
 * 見えている間の字を重なりを数える記録に足す
 */
function shownText(k: TryKit, texts: string[], x: number, y: number, className: string, style: TextStyle, anchor?: "middle"): string {
  const { m } = k.ctx;
  const phases = k.phasesOf(texts).filter((p) => p.value !== "");
  for (const p of phases) k.record(p.value, style, [{ at: [0, 0], from: p.from, to: m.last }], x, y, anchor, [p.from, p.to]);
  const head = `<text class="${className}" x="${r1(x)}" y="${r1(y)}"${anchor ? ` text-anchor="${anchor}"` : ""}>`;
  const only = phases[0];
  if (phases.length === 1 && only && only.from === 0 && !Number.isFinite(only.to)) return `${head}${esc(only.value)}</text>`;
  return `${head}${phases.map((p) => `<tspan class="dg-a" x="${r1(x)}" style="${k.shownKf([[p.from, p.to]], "fill-opacity")}">${esc(p.value)}</tspan>`).join("")}</text>`;
}

/** 時点ごとの真偽 `flags` が真の間 */
function trueRanges(k: TryKit, flags: boolean[]): [number, number][] {
  return k.phasesOf(flags).flatMap((p) => (p.value ? [[p.from, p.to] as [number, number]] : []));
}

function drawTree(k: TryKit, tree: TryTreePlaced): void {
  const { ctx, base, lit, node, title } = k;
  base.push(`<g data-part="${esc(tree.id)}" style="${cs(T.color.part)}">${title(tree.title)}</g>`);
  drawCompare(k, tree);

  // 子から親への木の線。hash が最初と違う子から親への線は違う間だけ壊れた色で、根が食い違う間に変わらない枝の線は部品の色で塗る
  for (const l of tree.links) {
    const d = pathOf(l.points, ctx.corner);
    base.push(`<path class="dg-tree-l" data-tree-link="${esc(l.from)}" d="${d}"/>`);
    ctx.traces.push({ from: l.from, to: l.to, points: l.points, shown: [[0, Number.POSITIVE_INFINITY]] });
    const on = trueRanges(k, tree.changed[l.from] ?? []);
    if (on.length > 0)
      lit.push(`<g style="${cs(T.color.broken)}"><path class="dg-tree-h dg-a" data-tree-changed="${esc(l.from)}" d="${d}" style="${k.shownKf(on)}"/></g>`);
    const same = trueRanges(k, tree.unchanged[l.from] ?? []);
    if (same.length > 0)
      lit.push(`<g style="${cs(T.color.part)}"><path class="dg-tr-same dg-a" data-tree-unchanged="${esc(l.from)}" d="${d}" style="${k.shownKf(same)}"/></g>`);
  }

  for (const n of tree.nodes) {
    // 葉の下の名札の札と、葉と札を結ぶ点線
    if (n.card) base.push(leafTie(n, n.card, 0, ctx), `<g data-tree-card="${esc(n.id)}">${leafCard(n.card, ctx)}</g>`);
    // 木の箱。hash が最初と違う間は縁を壊れた色で塗る
    const on = trueRanges(k, tree.changed[n.id] ?? []);
    const radius = n.root ? LOOK.tree.root.radius : LOOK.tree.radius;
    const edge = (cls: string): string =>
      frameShape(ctx.corner, ` class="${cls}"`, n, `<rect class="${cls}" x="${r1(n.x)}" y="${r1(n.y)}" width="${r1(n.w)}" height="${n.h}" rx="${radius}"/>`);
    const mark =
      on.length > 0
        ? `<g style="${cs(T.color.broken)}"><g class="dg-a" style="${k.shownKf(on)}">${edge("dg-tr-chf")}${edge("dg-halo")}${edge("dg-on")}</g></g>`
        : "";
    const same = trueRanges(k, tree.unchanged[n.id] ?? []);
    const keep = same.length > 0 ? `<g style="${cs(T.color.part)}"><g class="dg-a" data-tree-same-node="${esc(n.id)}" style="${k.shownKf(same)}">${edge("dg-on")}</g></g>` : "";
    node.push(`<g data-tree-node="${esc(n.id)}"${n.root ? ` data-tree-root="${esc(n.id)}"` : ""} style="${cs(n.color)}">${treeBox(n, undefined, 0, ctx)}${mark}${keep}</g>`);

    // hash の頭の 8 字。根は名札の下に左揃えで、ほかの箱は真ん中に書く。最初と違う間は壊れた色で書く
    const hashes = tree.hashes[n.id] ?? [];
    const flags = tree.changed[n.id] ?? [];
    const y = tree.hashAt[n.id] ?? n.cy;
    const hashOf = (texts: string[], cls: string): string =>
      n.root ? shownText(k, texts, n.x + LOOK.tree.root.textX, y, `dg-tree-rh${cls}`, TYPE.rootHash) : shownText(k, texts, n.cx, y, `dg-tree-hash${cls}`, TYPE.treeHash, "middle");
    node.push(
      hashOf(hashes.map((h, i) => (flags[i] ? "" : h)), ""),
      `<g style="${cs(T.color.broken)}">${hashOf(hashes.map((h, i) => (flags[i] ? h : "")), " dg-tr-hx")}</g>`,
    );

    // 根が食い違う間に変わらない枝の札。親への線の上に置き、札の地で線を隠す
    const pill = tree.pills[n.id];
    if (pill && same.length > 0) {
      const wide = hasWide(pill.text);
      node.push(
        `<g class="dg-a" data-tree-unchanged-tag="${esc(n.id)}" style="${cs(T.color.part)};${k.shownKf(same)}"><rect class="dg-tr-pl" x="${r1(pill.x)}" y="${r1(pill.y)}" width="${r1(pill.w)}" height="${pill.h}" rx="${r1(pill.h / 2)}"/>` +
          `<text class="dg-tr-pt" x="${r1(pill.x + pill.w / 2)}" y="${r1(pill.y + pill.h / 2 + TYPE.tryBadge.size * 0.36)}" text-anchor="middle">${esc(pill.text)}</text></g>`,
      );
      // 札の地が親への線を隠すので、札の字は札に入った字として記録し、線が横切っても重なりに数えない
      const inked = k.ctx.ink.length;
      for (const [a, b] of same)
        k.record(pill.text, wide ? sansOf(TYPE.tryBadge) : TYPE.tryBadge, [{ at: [0, 0], from: a, to: k.ctx.m.last }], pill.x + pill.w / 2, pill.y + pill.h / 2 + TYPE.tryBadge.size * 0.36, "middle", [a, b]);
      for (const ink of k.ctx.ink.slice(inked)) ink.boxed = true;
    }

    // 葉の中身。書き換えた後は壊れた色で書く
    const at = tree.values[n.id];
    if (!at) continue;
    const texts = tree.texts[n.id] ?? [];
    const changed = tree.changed[n.id] ?? [];
    const wide = texts.some(hasWide);
    const cls = wide ? "dg-try-cv dg-try-cvj" : "dg-try-cv";
    const style = wide ? sansOf(TYPE.tryChipValue) : TYPE.tryChipValue;
    node.push(
      `<g data-tree-value="${esc(n.id)}" style="${cs(T.color.part)}">${shownText(k, texts.map((t, i) => (changed[i] ? "" : t)), at.x, at.baseline, cls, style, "middle")}</g>`,
      `<g style="${cs(T.color.broken)}">${shownText(k, texts.map((t, i) => (changed[i] ? t : "")), at.x, at.baseline, cls, style, "middle")}</g>`,
    );
  }
}

/** 根を比べる行。今の根の hash と最初の根の hash を札と並べ、間の丸に、同じ間は `=` を、食い違う間は `≠` を出す */
function drawCompare(k: TryKit, tree: TryTreePlaced): void {
  const { ctx, base, node } = k;
  const c = tree.compare;
  const box = (r: { x: number; y: number; w: number; h: number }): string =>
    `<rect class="dg-tr-cb" x="${r1(r.x)}" y="${r1(r.y)}" width="${r1(r.w)}" height="${r1(r.h)}" rx="${partRadius(ctx.corner, T.chip.radius * 2)}"/>`;
  const caption = (text: string, r: { x: number }): string =>
    write(ctx.ink, hasWide(text) ? "dg-tr-cc dg-tr-ccj" : "dg-tr-cc", r.x + T.tree.compare.padX, c.captionY, text, hasWide(text) ? sansOf(TYPE.tryCaption) : TYPE.tryCaption, ALWAYS);
  base.push(`<g data-tree-compare="${esc(tree.id)}">${box(c.now)}${box(c.first)}${caption(c.nowText, c.now)}${caption(c.firstText, c.first)}</g>`);
  const x = c.now.x + T.tree.compare.padX;
  node.push(
    `<g data-tree-same="${esc(tree.id)}">${shownText(k, tree.roots.map((r, i) => (tree.match[i] ? r : "")), x, c.hashY, "dg-tr-ch", TYPE.tryCompare)}</g>`,
    `<g data-tree-other="${esc(tree.id)}" style="${cs(T.color.broken)}">${shownText(k, tree.roots.map((r, i) => (tree.match[i] ? "" : r)), x, c.hashY, "dg-tr-ch dg-tr-chx", TYPE.tryCompare)}</g>`,
    shownText(k, tree.roots.map(() => tree.firstRoot), c.first.x + T.tree.compare.padX, c.hashY, "dg-tr-ch", TYPE.tryCompare),
  );
  const { cx, cy, r } = c.eq;
  for (const [match, sign, color] of [
    [true, "=", T.color.part],
    [false, "≠", T.color.stop],
  ] as const) {
    const on = trueRanges(k, tree.match.map((m) => m === match));
    if (on.length === 0) continue;
    node.push(
      `<g class="dg-a" data-tree-eq="${match ? "same" : "other"}" style="${cs(color)};${k.shownKf(on)}"><circle class="dg-tr-eq" cx="${r1(cx)}" cy="${r1(cy)}" r="${r}"/>` +
        `<text class="dg-tr-et" x="${r1(cx)}" y="${r1(cy + TYPE.tryLink.size * 0.36)}" text-anchor="middle">${sign}</text></g>`,
    );
  }
}

