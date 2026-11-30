/**
 * 状態の部品の描き方 (#3536)。
 *
 * 承認した描き直しの案の形で描く。状態の箱は種類ごとに塗り分け、lock する状態 (再試行できる関門を置いた状態) は斜線で塗り、
 * もう使えない状態と使える状態は箱の色を薄く敷く。箱の左上に状態の印と札を、その下に名前を左に揃えて書く。
 * 横に並べた形は lock する状態の上に帯を置き、lock しているチップの名前か、結果を待つ間 lock することを書く。
 * 縦に組んだ形は帯を置かず、今の状態が lock する状態の間は箱の札に lock しているチップの名前を書く。
 * 今の状態は箱の縁を濃くし、箱の右下の角に印を乗せる。状態が移ると、印は通った道を辿って移り先の箱へ動き、通った道は次の出来事まで部品の色で濃く残る。
 * 関門で断られた出来事では、断った状態の箱が揺れ、右上の角に × の印が次の出来事まで出る。
 * この file は試す図を描く部品 (`render/try.ts`) だけが読み、見本帳を開いた時に読む塊に入れない。
 */
import type { TryShiftPlaced } from "../../kinds/try/layout";
import type { Point, SceneBox } from "../../layout/scene";
import { TRY_LOOK } from "../../look/try";
import { EASE, LOOK, TYPE } from "../../look/values";
import type { Frame } from "../../render/motion";
import { arrowHead, esc, pathOf, r1, write } from "../../render/parts";
import { ALWAYS } from "../../render/ink";
import type { TryKit } from "../../render/try";
import { glyph } from "../icon/draw";
import { cs } from "../color/draw";

const T = TRY_LOOK;
const S = T.shift;
const SB = S.box;

const translate = (p: Point): string => `translate(${r1(p[0])}px,${r1(p[1])}px)`;

/** 状態の部品ごとの題と、道と帯と箱と今の状態の印 */
export function shiftParts(k: TryKit): void {
  for (const shift of k.layout.shifts ?? []) drawShift(k, shift);
}

function drawShift(k: TryKit, shift: TryShiftPlaced): void {
  const { ctx, moments, windows, phasesOf, shownKf, phased, record, title, base, lit, node, top } = k;
  const { m } = ctx;
  base.push(`<g data-part="${esc(shift.id)}" style="${cs(T.color.part)}">${title(shift.title)}</g>`);

  // 移れる道は色を持たない線で引き、通った道だけを部品の色で濃く残す
  for (const p of shift.paths) {
    ctx.traces.push({ from: p.from, to: p.to, points: p.points, shown: ALWAYS });
    const sans = p.label?.family === "sans";
    const label = p.label
      ? write(ctx.ink, `dg-path-t${sans ? " dg-path-tj" : ""}`, p.label.x + LOOK.label.padX, p.label.y + p.label.h / 2 + LOOK.baseline.label, p.label.text, sans ? TYPE.labelJa : TYPE.label)
      : "";
    base.push(
      `<g data-path="${esc(`${p.from}->${p.to}`)}" style="${cs("slate")}"><path class="dg-sh-path" d="${pathOf(p.points, ctx.corner)}"/><path class="dg-sh-path" d="${arrowHead(p.points)}"/>${label}</g>`,
    );
  }
  const states = moments.map((mo) => mo.state.shifts?.[shift.id] ?? "");
  /** 出来事 `i` の始まりから次の出来事の始まりまで */
  const until = (i: number): [number, number] => [windows[i]?.a ?? 0, windows[i + 1]?.a ?? Number.POSITIVE_INFINITY];
  for (const p of shift.paths) {
    const ranges = moments.flatMap((mo, i) =>
      mo.moved?.shift === shift.id && mo.moved.from === p.from && mo.moved.to === p.to ? [until(i)] : [],
    );
    if (ranges.length === 0) continue;
    lit.push(
      `<g style="${cs(T.color.part)}" data-shift-trip="${esc(`${p.from}->${p.to}`)}"><g class="dg-a" style="${shownKf(ranges)}"><path class="dg-try-trip" d="${pathOf(p.points, ctx.corner)}"/><path class="dg-try-trip" d="${arrowHead(p.points)}"/></g></g>`,
    );
  }

  // 時点ごとの今の状態が替わる時刻で区切り、箱ごとに今の状態でいる間を出す
  const phases = phasesOf(states);
  const nowIn = (id: string): [number, number][] => phases.filter((ph) => ph.value === id).map((ph) => [ph.from, ph.to]);

  // lock の帯。今の状態でない間は点線の縁で、今の状態の間は塗りを濃くして実線の縁にする
  for (const band of shift.bands) {
    const box = shift.boxes.find((b) => b.id === band.id);
    if (!box) continue;
    const rect = (cls: string): string =>
      `<rect class="${cls}" x="${r1(band.x)}" y="${r1(band.y)}" width="${r1(band.w)}" height="${band.h}" rx="${S.band.radius}"/>`;
    const on = nowIn(band.id);
    const cx = band.x + band.w / 2;
    const cy = band.y + band.h / 2 + TYPE.tryBadge.size * 0.36;
    node.push(
      `<g data-lock-band="${esc(band.id)}" style="${cs(box.color)}">${rect("dg-sh-band")}<g class="dg-a" style="${shownKf(on)}">${rect("dg-sh-band dg-sh-on")}</g>${phased(band.texts, cx, cy, "dg-sh-bt", "middle")}</g>`,
    );
    for (const ph of phasesOf(band.texts)) record(ph.value, TYPE.tryBadge, [{ at: [0, 0], from: ph.from, to: m.last }], cx, cy, "middle", [ph.from, ph.to]);
  }

  // 箱。種類ごとの塗りと、今の状態の間の濃い縁と、左上の印と札と、名前
  for (const box of shift.boxes) node.push(stateBox(k, shift, box, nowIn(box.id)));

  // 今の状態の印。移った出来事では、出た箱の印の所から通った道を辿って移り先の箱の印の所へ動く
  const first = shift.marks[states[0] ?? ""];
  if (!first) return;
  const frames: Frame[] = [[0, { opacity: 1, transform: translate(first) }]];
  let at = first;
  moments.forEach((mo, i) => {
    if (mo.moved?.shift !== shift.id) return;
    const to = shift.marks[mo.moved.to];
    const way = shift.paths.find((p) => p.from === mo.moved?.from && p.to === mo.moved?.to);
    const w = windows[i];
    if (!to || !w) return;
    const walk: Point[] = [at, ...(way?.points ?? []), to];
    const legs = walk.slice(1).map((p, j) => Math.hypot(p[0] - (walk[j] as Point)[0], p[1] - (walk[j] as Point)[1]));
    const total = legs.reduce((sum, l) => sum + l, 0) || 1;
    const end = Math.max(w.b, w.a + S.slide);
    frames.push([w.a, { opacity: 1, transform: translate(at) }, EASE.inOut]);
    let walked = 0;
    walk.slice(1).forEach((p, j) => {
      walked += legs[j] ?? 0;
      frames.push([w.a + ((end - w.a) * walked) / total, { opacity: 1, transform: translate(p) }]);
    });
    at = to;
  });
  frames.push([m.last, { opacity: 1, transform: translate(at) }, EASE.inOut], [m.total, { opacity: 0, transform: translate(at) }]);
  top.push(
    `<g class="dg-a" data-shift-mark="${esc(shift.id)}" style="${m.kf(frames)}"><circle class="dg-sh-tk" cx="0" cy="0" r="${S.mark.r}"/><circle class="dg-sh-tki" cx="0" cy="0" r="${S.mark.r * 0.4}"/></g>`,
  );
}

/** 状態の箱 1 つ。断った出来事の時刻に揺れ、次の出来事まで右上に × を出す */
function stateBox(k: TryKit, shift: TryShiftPlaced, box: SceneBox, now: [number, number][]): string {
  const { ctx, windows, shownKf, phased, phasesOf, record } = k;
  const { m } = ctx;
  const kind = shift.kinds[box.id] ?? "use";
  const color = box.color;
  const radius = r1(Math.min(box.h / 2, 12));
  const frame = (cls: string, fill?: string): string =>
    `<rect class="${cls}" x="${r1(box.x)}" y="${r1(box.y)}" width="${r1(box.w)}" height="${r1(box.h)}" rx="${radius}"${fill ? ` style="fill:${fill}"` : ""}/>`;
  // lock する状態の斜線は箱ごとの模様で、箱の色を模様の中から引けるよう箱の組の中に置く
  const hatchId = `dg-hatch-${ctx.id}-${shift.boxes.indexOf(box)}`;
  const H = S.hatch;
  const hatch =
    kind === "lock"
      ? `<pattern id="${esc(hatchId)}" width="${H.size}" height="${H.size}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="dg-sh-hb" width="${H.size}" height="${H.size}"/><line class="dg-sh-hl" x1="0" y1="0" x2="0" y2="${H.size}"/></pattern>`
      : "";
  const fill = frame(`dg-sh-box dg-sh-${kind}`, kind === "lock" ? `url(#${hatchId})` : undefined);
  const lit = now.length > 0 ? `<g class="dg-a" style="${shownKf(now)}">${frame("dg-sh-box dg-sh-cur", "none")}</g>` : "";
  // 左上の印と札。札の字は時点ごとに替わる (縦に組んだ形で lock しているチップの名前を書く)
  const iconX = box.x + SB.padX + SB.iconW / 2;
  const iconY = box.y + SB.badgeY - TYPE.tryBadge.size * 0.36;
  const badgeX = box.x + SB.padX + SB.iconW + SB.iconGap;
  const badgeY = box.y + SB.badgeY;
  const texts = shift.badges[box.id] ?? [];
  const badge = texts.some((t) => t !== "") ? phased(texts, badgeX, badgeY, "dg-sh-bd") : "";
  for (const ph of phasesOf(texts)) record(ph.value, TYPE.tryBadge, [{ at: [0, 0], from: ph.from, to: m.last }], badgeX, badgeY, "start", [ph.from, ph.to]);
  const name = write(ctx.ink, "dg-sh-nm", box.x + SB.padX, box.y + SB.nameY, box.name, TYPE.tryStateName, ALWAYS);
  // 断った出来事ごとの揺れと × の印
  const hits = shift.refused.filter((r) => r.id === box.id).map((r) => r.moment);
  const still = "translateX(0)";
  const shake: Frame[] = [[0, { transform: still }]];
  for (const i of hits) {
    const a = windows[i]?.a ?? 0;
    shake.push([a, { transform: still }]);
    S.shake.x.forEach((x, j) => shake.push([a + (S.shake.at * (j + 1)) / (S.shake.x.length + 1), { transform: `translateX(${x}px)` }]));
    shake.push([a + S.shake.at, { transform: still }]);
  }
  shake.push([m.total, { transform: still }]);
  // × は箱の右上の角に載せ、札の字の長さによらず字に掛からない
  const cx = box.x + box.w;
  const cy = box.y;
  const crossRanges = hits.map((i): [number, number] => [windows[i]?.a ?? 0, Math.min(windows[i + 1]?.a ?? Number.POSITIVE_INFINITY, m.total)]);
  const cross =
    hits.length > 0
      ? `<g class="dg-a" data-refused="${esc(box.id)}" style="${shownKf(crossRanges)}"><g style="${cs(T.color.stop)}"><circle class="dg-sh-x" cx="${r1(cx)}" cy="${r1(cy)}" r="${S.cross.r}"/><text class="dg-sh-xt" x="${r1(cx)}" y="${r1(cy + TYPE.tryCross.size * 0.36)}" text-anchor="middle">×</text></g></g>`
      : "";
  const moving = hits.length > 0 ? ` class="dg-a" style="${m.kf(shake)}"` : "";
  return (
    `<g data-state="${esc(box.id)}" data-kind="${kind}" style="${cs(color)}"><g${moving}>${hatch}${fill}${lit}` +
    `${glyph(box.icon, iconX, iconY, SB.icon, "dg-sh-gl")}${badge}${name}${cross}</g></g>`
  );
}
