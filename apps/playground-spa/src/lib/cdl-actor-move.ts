import { updateActorPosition, updateActorNodePosition } from "./canvas-pivot-interaction";

/**
 * cdl actor の drag / resize を「lane + 配下 node 一括」 で DSL に書き出す helper (CAR-2156)。
 *
 * ## なぜ一括で書く必要があるか
 *
 * cdl の actor は見た目上ひとつの縦列だが、 内部では lane 1 個 + node 複数 (header / spacer / footer /
 * sequence step 等) で構成される。 lane と node は座標の決まり方が独立していて、
 *
 *   - lane = `posX` / `posY` があればそれを使う (`layout/lanes.ts`)
 *   - node = `posX` / `posY` があればそれを使い、 無ければ `cx = lane.x + lane.width / 2` で再計算 (`layout/nodes.ts`)
 *
 * となっている。 そのため lane にだけ座標を書くと、 lane は動くが node は元の stack 位置に留まり、
 * 「header だけ動いて footer が残る」 分裂が起きる (CAR-2139 Phase 4 で実測、 revert に至った症状)。
 *
 * 逆に言えば cdl 側は既に「座標を書けばその通りに置く」 挙動になっているので、
 * editor が lane と配下 node の両方に座標を書けば分裂しない。 本 helper がその書き出しを担う。
 *
 * ## 座標系
 *
 * 引数の座標は全て SVG world 単位。 呼び出し側 (CdlEditor) が client px から変換して渡す。
 */

/** 1 node の現在位置とサイズ (world 単位)。 drag 開始時に SVG から測って渡す。 */
export type ActorNodeSnapshot = {
  /** DSL の `nodes: { <key>: {...} }` に使う key (例 `header` / `footer` / `s1`) */
  key: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
};

/** actor 全体の現在位置とサイズ (world 単位)。 */
export type ActorSnapshot = {
  name: string;
  laneX: number;
  laneY: number;
  laneW: number;
  laneH: number;
  nodes: ActorNodeSnapshot[];
};

/**
 * actor を dx / dy だけ平行移動した DSL を返す。
 *
 * lane と全 node に同じ delta を足すため、 相対配置は保たれたまま全体が動く。
 */
export function moveActorInDsl(src: string, snapshot: ActorSnapshot, dx: number, dy: number): string {
  // lane には座標だけ書き、 サイズ (posW / posH) は書かない。
  // posH を固定すると lifeline lane の高さ再計算 (`recomputeContainedLanes`) が止まり、
  // footer が lane 底に追従して header と縦方向にずれる (実測 = header dy 46 に対し footer dy 8)。
  // 移動では lane のサイズを変える必要がないので、 高さは cdl の自動計算に委ねる。
  let out = updateActorPosition(src, snapshot.name, snapshot.laneX + dx, snapshot.laneY + dy);
  for (const node of snapshot.nodes) {
    out = updateActorNodePosition(
      out,
      snapshot.name,
      node.key,
      node.cx + dx,
      node.cy + dy,
      node.w,
      node.h,
    );
  }
  return out;
}

/**
 * actor を scaleX / scaleY 倍にリサイズした DSL を返す。
 *
 * anchor (拡大の固定点、 world 座標) からの相対距離とサイズを比例配分する。
 * lane 内での node の相対配置比率が保たれるため、 拡大しても構成が崩れない。
 */
export function resizeActorInDsl(
  src: string,
  snapshot: ActorSnapshot,
  scaleX: number,
  scaleY: number,
  anchorX: number,
  anchorY: number,
): string {
  const scaleAround = (v: number, anchor: number, scale: number): number => anchor + (v - anchor) * scale;
  let out = updateActorPosition(
    src,
    snapshot.name,
    scaleAround(snapshot.laneX, anchorX, scaleX),
    scaleAround(snapshot.laneY, anchorY, scaleY),
    snapshot.laneW * scaleX,
    snapshot.laneH * scaleY,
  );
  for (const node of snapshot.nodes) {
    out = updateActorNodePosition(
      out,
      snapshot.name,
      node.key,
      scaleAround(node.cx, anchorX, scaleX),
      scaleAround(node.cy, anchorY, scaleY),
      node.w * scaleX,
      node.h * scaleY,
    );
  }
  return out;
}

/**
 * SVG から actor の lane と配下 node を実測して snapshot を作る。
 *
 * node key は `data-cdl-node` attribute の値から actor 名部分を除いた残り (例 `client-header` → `header`)。
 * cdl の node id 命名は `{actorSlug}-{key}` または `{actorSlug}__{key}` (parts merge) の 2 形式。
 */
export function buildActorSnapshotFromSvg(
  svg: SVGSVGElement,
  actorName: string,
  actorSlug: string,
  clientToWorld: (clientX: number, clientY: number) => { x: number; y: number },
): ActorSnapshot | null {
  const laneEl = svg.querySelector(`[data-cdl-lane="${actorSlug}"], [data-cdl-lane="${actorName}"]`);
  if (!laneEl) return null;
  const laneRect = (laneEl as SVGGraphicsElement).getBoundingClientRect();
  const laneTL = clientToWorld(laneRect.left, laneRect.top);
  const laneBR = clientToWorld(laneRect.right, laneRect.bottom);

  const nodes: ActorNodeSnapshot[] = [];
  svg.querySelectorAll("[data-cdl-node]").forEach((el) => {
    const id = el.getAttribute("data-cdl-node") ?? "";
    const key = extractNodeKey(id, actorName, actorSlug);
    if (key === null) return;
    const r = (el as SVGGraphicsElement).getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const tl = clientToWorld(r.left, r.top);
    const br = clientToWorld(r.right, r.bottom);
    nodes.push({
      key,
      cx: (tl.x + br.x) / 2,
      cy: (tl.y + br.y) / 2,
      w: br.x - tl.x,
      h: br.y - tl.y,
    });
  });

  return {
    name: actorName,
    laneX: laneTL.x,
    laneY: laneTL.y,
    laneW: laneBR.x - laneTL.x,
    laneH: laneBR.y - laneTL.y,
    nodes,
  };
}

/**
 * node id から actor 配下の key 部分を取り出す。 該当 actor の node でなければ null。
 *
 * 対応形式:
 *   - `{slug}-{key}`  例 `client-header` → `header`
 *   - `{slug}__{key}` 例 `achievement1__ring` → `ring` (parts merge)
 *   - `s{N}-{slug}`   例 `s1-client` → `s1` (sequence step box)
 */
export function extractNodeKey(nodeId: string, actorName: string, actorSlug: string): string | null {
  for (const base of [actorSlug, actorName]) {
    if (!base) continue;
    if (nodeId.startsWith(`${base}__`)) return nodeId.slice(base.length + 2);
    if (nodeId.startsWith(`${base}-`)) return nodeId.slice(base.length + 1);
    const stepMatch = nodeId.match(/^(s\d+)-(.+)$/);
    if (stepMatch && stepMatch[2] === base) return stepMatch[1]!;
  }
  return null;
}
