import { READER_LOOK, typography } from "../../look/typography";
import { currentDesign } from "../../look/design";
/**
 * 枝分かれの図の置き場所 (#3164)。見た目の元は見本帳の試作 `docs/design/base/scenes/git.js`。
 *
 * 枝ごとに横長の帯を宣言した順に上から並べ、commit の丸を枝の帯の線に置く。commit は親より 1 列右に置き、
 * 同じ帯では積んだ順に右へ進める。一番上でない帯の commit は列の半分だけ右へずらし、上の帯の丸と縦に揃わないようにする。
 * hash と一言は丸の外に 2 行で置き、一番上の帯では丸の上に、ほかの帯では丸の下に置く (step 2 で本人が選んだ)。
 * 札 (枝の名前と HEAD) は丸の上に段を重ねて置き、一番上の帯では字のさらに上に置く。
 * 同じ commit から別々の枝へ分かれる線は、出口を横に離して別々の道を通す (#3547)。
 *
 * 札がどの commit を指すかは、段の中の出来事を順に辿って決める。
 * commit を積むと、積んだ枝の札と、その枝を指す HEAD が新しい commit へ進む。最初に積んだ枝を HEAD が指す。
 * 枝を切ると、その枝の札が切る commit に置かれ、HEAD がその枝へ移る。
 * 当て直し (`copy`) は枝の札を動かさず、枝から離れた HEAD だけが付いていく。親は枝から離れた HEAD の commit か、枝の札の commit。
 * merge commit (`merge`) は取り込む先の先端と取り込む枝の先端の 2 つを親に持ち、取り込む先の札だけが進む。
 * 札を動かす線 (`<札> -> <commit>`) は、枝の札ならその枝を、HEAD なら HEAD を枝から離して動かす。
 * 枝から離れた HEAD が指す commit へ枝の札が来ると、HEAD はその枝に戻る。HEAD の札は枝から離れた間だけ出す。
 * 札を動かす線は、動いた札の段から着いた札の段まで引く。着いた札が同じ段のうちに枝へ戻って消えるか先へ進む時は、
 * 段の終わりにその札が居る所 (枝に戻った HEAD は戻った枝の札) まで引き、端に何も無い所を残さない (#3648)。
 * 枝を消す (`delete`) と、その枝の札は図から消え、帯は残る (#3632)。
 * どの札からも辿れなくなった commit は、その段で点線の丸に変わる。
 *
 * 箱は commit の並びの右に縦に並べ、中身の帯は図の下に置く。
 * 宣言していない枝に積んだ原本の JSON は、その枝の帯を下に足して描く。辿れない名札を指す出来事は描かない。
 */
import { APART, type ColorKey, LOOK, type TextStyle, TYPE } from "../../look/values";
import type { DiagramModel, DiagramEvent } from "../../schema";
import { HEAD, type NotationLang } from "../../words";
import { readerGit } from "../../layout/git/reader-layout";
import { hasWide, textBox, textWidth } from "../../layout/measure";
import {
  along,
  badgeBlocked,
  badgeOnPath,
  badgeRect,
  besideSameSpot,
  cornerOf,
  frameLines,
  gapBetween,
  boxColors,
  boxWidth,
  type Layout,
  layoutStrip,
  onFrameLine,
  pathLength,
  placeLabel,
  type Point,
  labelWidth,
  type Rect,
  type SceneBadge,
  type SceneBox,
  type SceneLabel,
  type SceneRegion,
  shapedSize,
  stripBadge,
  stripNeed,
} from "../../layout/scene";

/** 枝の帯。`line` は commit の丸を並べる高さ */
export interface GitLane extends Rect {
  /** 手書き風の帯の、名前の区画の幅 */
  head?: number;
  note?: string;
  id: string;
  line: number;
  color: ColorKey;
  /** 丸の真ん中から 1 段目の札の真ん中まで。丸の上に字を置く帯は、字のさらに上に札を置く */
  tagBase: number;
}

/** 丸の外の札。枝の先 (`ref`) か、版の名前 (`tag`) */
export interface GitPill extends Rect {
  text: string;
  kind: "ref" | "tag";
  color: ColorKey;
}

export interface GitPlaced {
  /** 手書き風の、hash と一言と札を囲む四角 */
  card?: Rect;
  pills?: GitPill[];
  id: string;
  branch: string;
  color: ColorKey;
  cx: number;
  cy: number;
  r: number;
  /** commit を積んだ段と、段の中の出来事の番号 */
  step: number;
  event: number;
  /** 親の commit。merge commit は取り込む先の先端と取り込む枝の先端の 2 つ */
  parents: string[];
  last?: boolean;
  /** 当て直した元の commit */
  copy?: string;
  hash?: string;
  note?: string;
  /** hash と一言の字の四角と、上から並べた行と、行ごとの基準線の高さ */
  /** `at` は字の真ん中。省いた字は丸の真ん中に置く */
  text?: Rect & { lines: string[]; baselines: number[]; at?: number };
  /** どの札からも辿れなくなった段と、その段の中の出来事の番号 */
  orphan?: number;
  orphanEvent?: number;
}

/** 丸と丸を繋ぐ線。親から子 (`parent`)、当て直しの元から写し (`copy`)、枝を切る (`branch`、`to` は枝の名札) */
export interface GitLink {
  tip?: boolean;
  kind: "parent" | "copy" | "branch";
  from: string;
  to: string;
  step: number;
  event: number;
  points: Point[];
  color: ColorKey;
}

/** 段の終わりに札が留まる四角 */
export interface GitTag extends Rect {
  ref: string;
  step: number;
}

/** 札が段の終わりに指す commit。HEAD は `attached` に段の終わりに指す枝を持ち、枝から離れた段は `null` */
export interface GitRef {
  name: string;
  at: (string | null)[];
  attached?: (string | null)[];
}

/**
 * 札の動き。段の中の出来事で、札が `from` の四角から `to` の四角へ移る。
 * `from` が無い札はその出来事で現れ、`to` が無い札は消える。`line` は札を動かす線の出来事が引く線
 */
export interface GitMove {
  ref: string;
  step: number;
  event: number;
  from?: Rect;
  to?: Rect;
  /** 札が着く commit */
  target?: string;
  /** 札を動かす線に、枝の札と別の運ぶ物を書いたか。書いた時は運ぶ物が線を走り、枝の札は走らずに着いた所へ移る */
  carried?: boolean;
  line?: Point[];
  color: ColorKey;
}

export interface GitLayout extends Layout {
  kind: "git";
  lanes: GitLane[];
  commits: GitPlaced[];
  links: GitLink[];
  tags: GitTag[];
  refs: GitRef[];
  moves: GitMove[];
}


/** 札が留まる所。commit と、その commit の上の札の段 (0 から数える) */
interface Slot {
  commit: string;
  row: number;
}

export interface Made {
  id: string;
  branch: string;
  parents: string[];
  /** 取り込む枝の先端の親 */
  joined?: string;
  copy?: string;
  hash?: string;
  note?: string;
  tag?: string;
  step: number;
  event: number;
  orphan?: { step: number; event: number };
}

export interface Walked {
  branches: string[];
  made: Made[];
  links: Omit<GitLink, "points" | "color">[];
  moves: { ref: string; step: number; event: number; from?: Slot; to?: Slot; line: boolean }[];
  refs: GitRef[];
  tags: { ref: string; step: number; slot: Slot }[];
  /** commit ごとの、同時に留まる札の段の数の最大 */
  rows: Map<string, number>;
}

/** 段の中の出来事を順に辿り、commit と親と、札が指す commit と、札の動きを決める */
function walk(diagram: DiagramModel): Walked {
  const branches = (diagram.git?.branches ?? []).map((b) => b.id);
  const lane = (id: string): void => {
    if (!branches.includes(id)) branches.push(id);
  };
  for (const step of diagram.steps) for (const e of step.events) if (e.type === "commit" || e.type === "branch") lane(e.branch);
  const tips = new Map<string, string | null>(branches.map((b) => [b, null]));
  let headAt: string | null = null;
  let attached: string | null = null;
  const made: Made[] = [];
  const byId = new Map<string, Made>();
  const links: Walked["links"] = [];
  const moves: Walked["moves"] = [];
  const tags: Walked["tags"] = [];
  const rows = new Map<string, (string | null)[]>();
  const most = new Map<string, number>();
  const shown = new Map<string, Slot>();
  const names = [...branches, HEAD];
  const at = new Map<string, (string | null)[]>(names.map((n) => [n, []]));
  const heads: (string | null)[] = [];

  /** 札が今出ている commit。HEAD は枝から離れた間だけ出る */
  const visible = (ref: string): string | null =>
    ref === HEAD ? (attached === null ? headAt : null) : (tips.get(ref) ?? null);
  const freeRow = (commit: string): number => {
    const list = rows.get(commit) ?? [];
    const free = list.indexOf(null);
    return free < 0 ? list.length : free;
  };
  /** 出来事で札の指す先を変え、出ている札を動かす。離れる札を先に外し、来る札を宣言の順に空いた段へ置く */
  const settle = (step: number, event: number, change: () => void, lineFor?: string): void => {
    const before = new Map(names.map((n) => [n, visible(n)]));
    const headBefore = headAt;
    change();
    const changed = names.filter((n) => before.get(n) !== visible(n));
    const leaving = changed.map((ref) => {
      const slot = shown.get(ref);
      if (slot) {
        (rows.get(slot.commit) as (string | null)[])[slot.row] = null;
        shown.delete(ref);
      }
      return { ref, slot };
    });
    for (const { ref, slot } of leaving) {
      // 枝から離れる HEAD は、それまで指していた commit の空いた段から出る
      const from = slot ?? (ref === HEAD && headBefore !== null ? { commit: headBefore, row: freeRow(headBefore) } : undefined);
      const target = visible(ref);
      let to: Slot | undefined;
      if (target !== null) {
        to = { commit: target, row: freeRow(target) };
        const list = rows.get(target) ?? [];
        list[to.row] = ref;
        rows.set(target, list);
        most.set(target, Math.max(most.get(target) ?? 0, list.filter((r) => r !== null).length));
        shown.set(ref, to);
      }
      moves.push({ ref, step, event, ...(from ? { from } : {}), ...(to ? { to } : {}), line: ref === lineFor });
    }
  };
  /** どの札からも辿れなくなった commit に、その出来事を記す */
  const prune = (step: number, event: number): void => {
    const reach = new Set<string>();
    const stack = [...tips.values(), headAt].filter((c): c is string => c !== null);
    while (stack.length > 0) {
      const id = stack.pop() as string;
      if (reach.has(id)) continue;
      reach.add(id);
      stack.push(...(byId.get(id)?.parents ?? []));
    }
    for (const c of made)
      if (reach.has(c.id)) delete c.orphan;
      else c.orphan ??= { step, event };
  };

  diagram.steps.forEach((step, s) => {
    step.events.forEach((e, k) => {
      if (e.type === "commit") commit(e, s, k);
      else if (e.type === "branch") {
        if (!byId.has(e.from)) return;
        if (laneOf(e.from) !== e.branch) links.push({ kind: "branch", from: e.from, to: e.branch, step: s, event: k });
        settle(s, k, () => {
          tips.set(e.branch, e.from);
          attached = e.branch;
          headAt = e.from;
        });
      } else if (e.type === "delete") {
        // 枝を消すと、その枝の札は図から消える。帯は残す (#3632)
        if (!tips.has(e.branch)) return;
        settle(s, k, () => {
          tips.set(e.branch, null);
        });
      } else if (e.type === "edge") {
        const ref = e.from;
        if ((ref !== HEAD && !tips.has(ref)) || !byId.has(e.to)) return;
        settle(
          s,
          k,
          () => {
            if (ref === HEAD) {
              attached = null;
              headAt = e.to;
              return;
            }
            tips.set(ref, e.to);
            if (attached === ref) headAt = e.to;
            else if (attached === null && headAt === e.to) attached = ref;
          },
          ref,
        );
      } else return;
      prune(s, k);
    });
    for (const n of names) at.get(n)?.push(n === HEAD ? headAt : (tips.get(n) ?? null));
    heads.push(attached);
    for (const n of names) {
      const slot = shown.get(n);
      if (slot) tags.push({ ref: n, step: s, slot });
    }
  });

  function laneOf(id: string): string | undefined {
    return byId.get(id)?.branch;
  }

  function commit(e: Extract<DiagramEvent, { type: "commit" }>, s: number, k: number): void {
    if (byId.has(e.id)) return;
    const copy = e.copy !== undefined && byId.has(e.copy) ? e.copy : undefined;
    const base = copy !== undefined && attached === null && headAt !== null ? headAt : (tips.get(e.branch) ?? null);
    const joined = e.merge !== undefined && e.merge !== e.branch ? (tips.get(e.merge) ?? undefined) : undefined;
    const parents = [...new Set([base, joined].filter((c): c is string => c !== null && c !== undefined))];
    const c: Made = {
      id: e.id,
      branch: e.branch,
      parents,
      ...(joined !== undefined && joined !== base ? { joined } : {}),
      ...(copy !== undefined ? { copy } : {}),
      ...(e.hash !== undefined ? { hash: e.hash } : {}),
      ...(e.note !== undefined ? { note: e.note } : {}),
      ...(e.tag !== undefined ? { tag: e.tag } : {}),
      step: s,
      event: k,
    };
    made.push(c);
    byId.set(c.id, c);
    for (const p of parents) links.push({ kind: "parent", from: p, to: c.id, step: s, event: k });
    if (copy !== undefined) links.push({ kind: "copy", from: copy, to: c.id, step: s, event: k });
    const first = attached === null && headAt === null;
    settle(s, k, () => {
      if (copy === undefined) {
        tips.set(e.branch, c.id);
        if (attached === e.branch) headAt = c.id;
      } else if (attached === null) headAt = c.id;
      if (first) {
        attached = e.branch;
        headAt = c.id;
      }
    });
  }

  const refs: GitRef[] = names.map((name) => ({ name, at: at.get(name) ?? [], ...(name === HEAD ? { attached: heads } : {}) }));
  return { branches, made, links, moves, refs, tags, rows: most };
}

/** 3 次の Bézier 曲線を点で区切る。始まりの点は含めない */
function cubic(p0: Point, c1: Point, c2: Point, p3: Point): Point[] {
  const n = LOOK.git.samples;
  return Array.from({ length: n }, (_, k): Point => {
    const t = (k + 1) / n;
    const u = 1 - t;
    const at = (i: 0 | 1): number => u * u * u * p0[i] + 3 * u * u * t * c1[i] + 3 * u * t * t * c2[i] + t * t * t * p3[i];
    return [at(0), at(1)];
  });
}

/**
 * 札を動かす線。高さの違う札の間は、低い側の札の x で縦に進み、高い側の札の高さで横に進む鉤形にする。
 * 一番上でない帯の commit は上の帯の commit と列の半分ずれるので、縦の線は上の帯の字の間を通る
 */
function elbow(from: Point, to: Point): Point[] {
  if (Math.abs(from[1] - to[1]) < 0.5) return [from, to];
  return from[1] > to[1] ? [from, [from[0], to[1]], to] : [from, [to[0], from[1]], to];
}

/** 丸の真ん中と半径 */
type Circle = { cx: number; cy: number; r: number };

/**
 * 枝へ分かれる線。親の丸から縦に出て曲がり、`ty` の高さを横へ `tx` まで進む。
 * `dx` は縦に出る所を丸の真ん中から横へずらす長さ (#3547)。丸の幅に収まる出口は丸の縁から縦に出し、
 * 丸の幅を越える出口は丸の縁から斜めに出て、ずらした所で縦に折れる
 */
function fork(p: Circle, tx: number, ty: number, dx = 0): Point[] {
  const sign = ty > p.cy ? 1 : -1;
  const x = p.cx + dx;
  const inside = Math.abs(dx) < p.r;
  const lead: Point[] = inside ? [] : [[p.cx + Math.sign(dx) * p.r * Math.SQRT1_2, p.cy + sign * p.r * Math.SQRT1_2]];
  const p0: Point = [x, p.cy + sign * (inside ? Math.sqrt(p.r * p.r - dx * dx) : Math.abs(dx))];
  const turn = Math.max(0, Math.min(LOOK.git.turn, tx - x));
  const p3: Point = [x + turn, ty];
  const curve = cubic(p0, [p0[0], p0[1] + (ty - p0[1]) * 0.7], [x + turn * 0.2, ty], p3);
  return [...lead, p0, ...curve, ...(tx > p3[0] ? [[tx, ty] as Point] : [])];
}

/**
 * 同じ commit から同じ向きに分かれる線の出口を、行き先の帯ごとに横へ離す長さ (#3547)。
 * 出口の間は、崩れの検査が並んだ線に求める間 (`APART.line`) に線の太さを足した値にし、2本の線の縁どうしの間も検査の下限を下回らない。
 * 遠い帯へ行く線ほど左から出す。近い帯へ行く線は先に右へ曲がるので、遠い帯へ縦に進む線を横切らない。
 * 1本だけ分かれる commit の線は丸の真ん中から出す
 */
function exits(forks: { from: GitPlaced; ty: number }[]): Map<string, number> {
  const apart = APART.line + LOOK.stroke.git;
  const groups = new Map<string, { id: string; cy: number; ys: number[] }>();
  for (const { from, ty } of forks) {
    const key = `${from.id}\n${Math.sign(ty - from.cy)}`;
    const group = groups.get(key) ?? { id: from.id, cy: from.cy, ys: [] };
    if (!group.ys.includes(ty)) group.ys.push(ty);
    groups.set(key, group);
  }
  const out = new Map<string, number>();
  for (const { id, cy, ys } of groups.values()) {
    ys.sort((a, b) => Math.abs(b - cy) - Math.abs(a - cy));
    ys.forEach((ty, k) => out.set(`${id}\n${ty}`, (k - (ys.length - 1) / 2) * apart));
  }
  return out;
}

/** 枝から入る線。親の帯の線を横へ進み、曲がって子の丸へ縦に入る */
function join(p: Circle, c: Circle): Point[] {
  const sign = c.cy < p.cy ? 1 : -1;
  const p0: Point = [p.cx + p.r, p.cy];
  const p3: Point = [c.cx, c.cy + sign * c.r];
  const turn = Math.max(0, Math.min(LOOK.git.turn, c.cx - p0[0]));
  const h: Point = [c.cx - turn, p.cy];
  const curve = cubic(h, [c.cx - turn * 0.2, p.cy], [c.cx, p3[1] + (p.cy - p3[1]) * 0.7], p3);
  return [p0, ...(h[0] > p0[0] ? [h] : []), ...curve];
}

/** 当て直しの線。元の丸の縁から写しの丸の縁へ、S 字に縦に渡る。同じ帯の時は丸の上を弧で渡る */
function copyLine(p: Circle, c: Circle): Point[] {
  if (Math.abs(p.cy - c.cy) < 0.5) {
    const top = p.cy - p.r;
    const lift = LOOK.git.turn * 0.7;
    return [[p.cx, top], ...cubic([p.cx, top], [p.cx, top - lift], [c.cx, top - lift], [c.cx, top])];
  }
  const sign = c.cy < p.cy ? -1 : 1;
  const p0: Point = [p.cx, p.cy + sign * p.r];
  const p3: Point = [c.cx, c.cy - sign * c.r];
  const mid = (p3[1] - p0[1]) * 0.5;
  return [p0, ...cubic(p0, [p0[0], p0[1] + mid], [p3[0], p3[1] - mid], p3)];
}

/** The reference history is a parent graph. Histories with moving refs retain their seats. */
function historyRows(diagram: DiagramModel, walked: Walked): GitLayout | undefined {
  const hand = currentDesign();
  const look = hand.composition?.git;
  if (
    !look ||
    diagram.view === "follow" ||
    !walked.made.length ||
    diagram.boxes.length ||
    diagram.steps.some((step) =>
      step.events.some(
        (event) =>
          event.type !== "branch" &&
          event.type !== "set" &&
          (event.type !== "commit" || event.copy !== undefined),
      ),
    )
  )
    return;
  const forkOrigins = walked.links
    .filter((link) => link.kind === "branch")
    .map((link) => link.from);
  if (new Set(forkOrigins).size !== forkOrigins.length) return undefined;
  const unit = hand.type?.unit ?? 1;
  const margin = hand.composition!.margin / unit;
  const r = look.radius / unit;
  const row = look.row / unit;
  const near = look.near / unit;
  const notes = new Map(diagram.git?.branches.map((branch) => [branch.id, branch.note]));
  const headings = Math.max(
    ...walked.branches.map((id) =>
      Math.max(textWidth(id, TYPE.regionName), textWidth(notes.get(id) ?? "", TYPE.regionNote)),
    ),
  );
  const textOf = (c: Made) => [
    ...(c.hash === undefined ? [] : [[c.hash, TYPE.gitHash] as const]),
    ...(c.note === undefined ? [] : [[c.note, TYPE.gitNote] as const]),
  ];
  const half = Math.max(
    r,
    ...walked.made.flatMap((c) => textOf(c).map(([text, style]) => textWidth(text, style) / 2)),
  );
  const first = Math.max(look.startX / unit, margin + headings + near + half);
  const pitch = Math.max(look.pitch / unit, half * 2 + near);
  const width = Math.max(
    hand.composition!.width / unit,
    first + (walked.made.length - 1) * pitch + half + margin,
    stripNeed(diagram) + margin * 2,
  );
  const lanes: GitLane[] = walked.branches.map((id, i) => {
    const note = notes.get(id);
    return {
      id,
      x: margin,
      y: margin + i * row,
      line: look.startY / unit + i * row,
      w: width - margin * 2,
      h: row,
      tagBase: 0,
      color: "slate",
      ...(note === undefined ? {} : { note }),
    };
  });
  const laneById = new Map(lanes.map((lane) => [lane.id, lane]));
  const commits: GitPlaced[] = walked.made.map((c, i) => {
    const cx = first + i * pitch;
    const cy = laneById.get(c.branch)?.line ?? margin;
    const rows = textOf(c);
    const baselines = rows.map(
      ([, style], j) => cy + look.note / unit + style.size * 0.35 + j * hand.gitLineStep,
    );
    const text = rows.length
      ? {
          ...union(
            rows.map(([line, style], j) => textBox(line, cx, baselines[j]!, style, "middle")),
          ),
          lines: rows.map(([line]) => line),
          baselines,
        }
      : undefined;
    return {
      id: c.id,
      branch: c.branch,
      step: c.step,
      event: c.event,
      parents: c.parents,
      cx,
      cy,
      r,
      ...(text ? { text } : {}),
      ...(c.hash === undefined ? {} : { hash: c.hash }),
      color: laneById.get(c.branch)?.color ?? "slate",
      last: i === walked.made.length - 1,
    };
  });
  const positions = new Map(commits.map((c) => [c.id, c]));
  const firstOn = new Map(
    lanes.flatMap((lane) => {
      const commit = commits.find((c) => c.branch === lane.id);
      return commit ? [[lane.id, commit] as const] : [];
    }),
  );
  const forks = new Map(
    walked.links.flatMap((link) => {
      const target = link.kind === "branch" ? firstOn.get(link.to) : undefined;
      return target ? [[target.id, link] as const] : [];
    }),
  );
  const earlyJunction = new Map(
    [...forks].map(([id, fork]) => {
      const a = positions.get(fork.from)!,
        b = positions.get(id)!;
      return [fork.from, a.cx + (b.cx - a.cx) * 0.52];
    }),
  );
  const early = new Set(
    walked.links.flatMap((link) => {
      const a = positions.get(link.from),
        b = positions.get(link.to);
      return a && b && a.branch === b.branch && b.parents.length > 1 ? [a.id] : [];
    }),
  );
  const links: GitLink[] = walked.links.flatMap((link) => {
    const a = positions.get(link.from);
    const b = positions.get(link.to) ?? firstOn.get(link.to);
    if (!a || !b) return [];
    const shared = earlyJunction.get(a.id);
    const start: Point = [
      link.kind !== "branch" && shared !== undefined && shared < b.cx - half - near
        ? shared - look.bendTail / unit
        : a.cx + r,
      a.cy,
    ];
    const end: Point = [b.cx - r, b.cy];
    if (a.cy === b.cy) {
      if (!early.has(a.id) || b.parents.length < 2)
        return [{ ...link, points: [start, end], color: "slate" as const }];
      const join: Point = [b.cx - half - near, b.cy];
      return [
        { ...link, points: [[a.cx + r, a.cy], join], color: "slate" as const },
        { ...link, points: [join, end], color: "slate" as const },
      ];
    }
    const fork = forks.get(b.id);
    const junction =
      link.kind === "branch" || (fork && fork.from === a.id)
        ? a.cx + (b.cx - a.cx) * 0.52
        : b.cx - half - near;
    if (link.kind === "branch") {
      const main = walked.links.find((candidate) => {
        const child = positions.get(candidate.to);
        return candidate.from === a.id && candidate.kind === "parent" && child?.branch === a.branch;
      });
      const entry: Point = early.has(a.id) ? [junction - look.bendTail / unit, a.cy] : start;
      const rise = Math.sign(b.cy - a.cy);
      const leavesCommit = main !== undefined && entry[0] < (positions.get(main.to)?.cx ?? 0) - r;
      return [
        {
          ...link,
          points: leavesCommit
            ? [
                [a.cx, a.cy + rise * r],
                [a.cx, b.cy],
                [junction + look.bendTail / unit, b.cy],
              ]
            : [entry, [junction, a.cy], [junction, b.cy], [junction + look.bendTail / unit, b.cy]],
          color: "slate" as const,
        },
      ];
    }
    if (fork && fork.from === a.id)
      return [
        {
          ...link,
          points: [[junction + look.bendTail / unit, b.cy], end],
          tip: true,
          color: "slate" as const,
        },
      ];
    return [
      {
        ...link,
        points: [start, [junction, a.cy], [junction, b.cy], end],
        tip: true,
        color: "slate" as const,
      },
    ];
  });
  const bottom = Math.max(
    ...lanes.map((lane) => lane.line + r),
    ...commits.map((c) => (c.text ? c.text.y + c.text.h : c.cy + c.r)),
  );
  const strip = layoutStrip(diagram, margin, bottom + near, width - margin * 2);
  const layout: GitLayout = {
    kind: "git",
    reveal: "serial",
    width,
    height: (strip ? strip.y + strip.h : bottom) + margin,
    lanes,
    commits,
    links,
    refs: walked.refs,
    moves: [],
    tags: [],
    boxes: [],
    edges: [],
    labels: [],
    lifelines: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
    regions: [],
    ...(strip ? { strip } : {}),
  };
  layout.badges = badgesOf(diagram, layout);
  return layout;
}

export function layoutGit(diagram: DiagramModel, lang?: NotationLang): GitLayout {
  const { margin, gap, box: B, region: R, git: G, carrier: C } = LOOK;
  const walked = walk(diagram);
  if (typography() === READER_LOOK.type && diagram.view !== "follow" && walked.made.length)
    return readerGit(diagram, walked, lang);
  const compact = historyRows(diagram, walked);
  if (compact) return compact;
  const notes = new Map((diagram.git?.branches ?? []).map((b) => [b.id, b.note]));
  const laneIndex = new Map(walked.branches.map((id, i) => [id, i]));
  const colorOf = (branch: string): ColorKey => G.colors[(laneIndex.get(branch) ?? 0) % G.colors.length] as ColorKey;

  // 列。親より 1 列右で、同じ帯では前に積んだ commit より右
  const col = new Map<string, number>();
  const laneLast = new Map<string, number>();
  for (const c of walked.made) {
    const k = Math.max(0, ...c.parents.map((p) => (col.get(p) ?? -1) + 1), (laneLast.get(c.branch) ?? -1) + 1);
    col.set(c.id, k);
    laneLast.set(c.branch, k);
  }
  /** hash と一言の行と、行ごとの字。hash は等幅で書く */
  const linesOf = (c: Made): { text: string; style: TextStyle }[] => [
    ...(c.hash !== undefined ? [{ text: c.hash, style: TYPE.gitHash }] : []),
    ...(c.note !== undefined ? [{ text: c.note, style: TYPE.gitNote }] : []),
  ];
  const textW = (c: Made): number => Math.max(0, ...linesOf(c).map((line) => textWidth(line.text, line.style)));
  const tagW = (ref: string): number => textWidth(ref, hasWide(ref) ? TYPE.carrierJa : TYPE.carrier) + C.tagPadX * 2;
  const refWidth = Math.max(0, ...walked.refs.map((r) => tagW(r.name)));
  const pitch = Math.max(G.pitch, ...walked.made.map((c) => textW(c) + G.textGap), refWidth + G.textGap);

  // 帯の左上の名前と添え書き。最初の列の commit の字と札は、名前の右に置く
  const headers = walked.branches.map((id) => ({ w: Math.max(R.icon, textWidth(id, TYPE.regionName), textWidth(notes.get(id) ?? "", TYPE.regionNote)) }));
  const headerRight = margin + R.inset + Math.max(0, ...headers.map((h) => h.w));
  const firstHalf = Math.max(G.r, ...walked.made.filter((c) => col.get(c.id) === 0 && laneIndex.get(c.branch) === 0).map((c) => textW(c) / 2), refWidth / 2);
  const x0 = Math.max(G.x0, headerRight + gap + firstHalf);

  // 帯の高さ。札が 2 段より多く重なる commit がある帯は、その分だけ線を下げる。
  // 一番上でない帯の下は、その帯の commit へ札を動かす線の名前を置く帯だけ、名前の分を空ける
  const named = new Set(
    walked.moves.flatMap((mv) => {
      const source = diagram.steps[mv.step]?.events[mv.event];
      return mv.line && mv.to && source?.type === "edge" && source.label !== undefined ? [walked.made.find((c) => c.id === mv.to?.commit)?.branch ?? ""] : [];
    }),
  );
  const extraRows = (branch: string): number =>
    Math.max(0, ...walked.made.filter((c) => c.branch === branch).map((c) => (walked.rows.get(c.id) ?? 0) - 2)) * G.row;
  // 一番上の帯の commit が字を持たない時は、札を丸のすぐ上に置き、字の分の高さを帯から除く
  const topText = walked.made.some((c) => laneIndex.get(c.branch) === 0 && linesOf(c).length > 0);
  const lanes: GitLane[] = [];
  let y = margin;
  walked.branches.forEach((id, i) => {
    const top = i === 0;
    const tagBase = top && topText ? G.tagTop : G.tag;
    const line = y + (top ? G.topLine - (G.tagTop - tagBase) : G.line) + extraRows(id);
    const h =
      line -
      y +
      (typography() === READER_LOOK.type
        ? READER_LOOK.git.followBelow / READER_LOOK.type.unit
        : top
          ? G.topBelow
          : named.has(id)
            ? G.below
            : G.bare);
    lanes.push({ id, x: margin, y, w: 0, h, line, color: colorOf(id), tagBase });
    y += h + R.gap;
  });
  const lanesBottom = y - R.gap;
  const laneOf = new Map(lanes.map((l) => [l.id, l]));

  const commits: GitPlaced[] = walked.made.map((c) => {
    const lane = laneOf.get(c.branch) as GitLane;
    const isTop = laneIndex.get(c.branch) === 0;
    const cx = x0 + pitch * (col.get(c.id) ?? 0) + (isTop ? 0 : pitch / 2);
    const cy = lane.line;
    const lines = linesOf(c);
    // 一番上の帯は丸の上へ、下の行を丸に近く積む。ほかの帯は丸の下へ、上の行を丸に近く積む
    const baselines = lines.map((_, k) =>
      isTop
        ? cy - G.above - (lines.length - 1 - k) * currentDesign().gitLineStep
        : cy + G.under + k * currentDesign().gitLineStep,
    );
    const boxes = lines.map((line, k) =>
      textBox(line.text, cx, baselines[k] as number, line.style, "middle"),
    );
    const text =
      boxes.length === 0
        ? undefined
        : { ...union(boxes), lines: lines.map((line) => line.text), baselines };
    // 当て直した commit は元の commit の色で描く
    const color = c.copy !== undefined ? colorOf(walked.made.find((m) => m.id === c.copy)?.branch ?? c.branch) : colorOf(c.branch);
    return {
      id: c.id,
      branch: c.branch,
      color,
      cx,
      cy,
      r: G.r,
      step: c.step,
      event: c.event,
      parents: c.parents,
      ...(c.copy !== undefined ? { copy: c.copy } : {}),
      ...(c.hash !== undefined ? { hash: c.hash } : {}),
      ...(c.note !== undefined ? { note: c.note } : {}),
      ...(text ? { text } : {}),
      ...(c.orphan ? { orphan: c.orphan.step, orphanEvent: c.orphan.event } : {}),
    };
  });
  const placed = new Map(commits.map((c) => [c.id, c]));

  // 枝へ分かれる線の行き先の高さ。枝を切る線は枝の帯の線へ、親から子への線は別の帯の子へ分かれる。merge commit へ入る線と当て直しの線は分かれる線でない。
  // 枝を切る線は、その枝に後で commit を積む時だけ引く。積まない枝の帯へ引くと、線が何も無い所で途切れる
  const forkTo = (l: Walked["links"][number]): number | undefined => {
    const from = placed.get(l.from);
    if (!from) return undefined;
    if (l.kind === "branch") return walked.made.some((c) => c.branch === l.to) ? laneOf.get(l.to)?.line : undefined;
    const to = placed.get(l.to);
    if (l.kind === "copy" || !to || Math.abs(from.cy - to.cy) < 0.5 || walked.made.find((m) => m.id === l.to)?.joined === l.from) return undefined;
    return to.cy;
  };
  const forkTos = new Map(walked.links.map((l) => [l, forkTo(l)]));
  const offsets = exits(
    walked.links.flatMap((l) => {
      const ty = forkTos.get(l);
      return ty === undefined ? [] : [{ from: placed.get(l.from) as GitPlaced, ty }];
    }),
  );
  const links: GitLink[] = walked.links.flatMap((l): GitLink[] => {
    const from = placed.get(l.from);
    if (!from) return [];
    const ty = forkTos.get(l);
    const dx = ty === undefined ? 0 : (offsets.get(`${from.id}\n${ty}`) ?? 0);
    if (l.kind === "branch") {
      if (ty === undefined) return [];
      return [{ ...l, points: fork(from, from.cx + dx + G.turn, ty, dx), color: colorOf(l.to) }];
    }
    const to = placed.get(l.to) as GitPlaced;
    let points: Point[];
    if (ty !== undefined) points = fork(from, to.cx - to.r, ty, dx);
    else if (l.kind === "copy") points = copyLine(from, to);
    else if (Math.abs(from.cy - to.cy) < 0.5) points = [[from.cx + from.r, from.cy], [to.cx - to.r, to.cy]];
    else points = join(from, to);
    return [{ ...l, points, color: to.color }];
  });

  /** 札の段の四角。一番上の帯は字の上に、ほかの帯は丸の上に重ねる */
  const tagRect = (ref: string, slot: Slot): Rect => {
    const c = placed.get(slot.commit) as GitPlaced;
    const base = laneOf.get(c.branch)?.tagBase ?? G.tag;
    const w = tagW(ref);
    return { x: c.cx - w / 2, y: c.cy - base - slot.row * G.row - C.tagH / 2, w, h: C.tagH };
  };
  const center = (r: Rect): Point => [r.x + r.w / 2, r.y + r.h / 2];
  /**
   * 札を動かす線の端の四角。着いた札が段の終わりまでその段に留まる時はその四角。
   * 同じ段のうちに消えるか先へ進む時は、段の終わりにその札が出ている四角で、枝に戻った HEAD は戻った枝の札の四角 (#3648)。
   * 段の終わりに札が出ていない時 (同じ段で枝を消した時) は着いた段の四角のまま
   */
  const lineEnd = (m: Walked["moves"][number], to: Rect): Rect => {
    const slot = m.to;
    if (!slot || walked.tags.some((t) => t.ref === m.ref && t.step === m.step && t.slot.commit === slot.commit && t.slot.row === slot.row)) return to;
    const name = m.ref === HEAD ? (walked.refs.find((r) => r.name === HEAD)?.attached?.[m.step] ?? HEAD) : m.ref;
    const end = walked.tags.find((t) => t.ref === name && t.step === m.step);
    return end ? tagRect(name, end.slot) : to;
  };
  // 札を動かす線は札と同じ墨の灰で引く。札は枝の色を持たず、同じ札の通り道に重なる線どうしを 1 本に見せるため
  const moves: GitMove[] = walked.moves.map((m) => {
    const from = m.from ? tagRect(m.ref, m.from) : undefined;
    const to = m.to ? tagRect(m.ref, m.to) : undefined;
    const source = diagram.steps[m.step]?.events[m.event];
    const carried = m.line && source?.type === "edge" && source.carry.kind !== "none" && !(source.carry.kind === "tag" && source.carry.text === source.from);
    return {
      ref: m.ref,
      step: m.step,
      event: m.event,
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
      ...(m.to ? { target: m.to.commit } : {}),
      ...(carried ? { carried: true } : {}),
      ...(m.line && from && to ? { line: elbow(center(from), center(lineEnd(m, to))) } : {}),
      color: "slate",
    };
  });
  const tags: GitTag[] = walked.tags.map((t) => ({ ...tagRect(t.ref, t.slot), ref: t.ref, step: t.step }));

  // 箱は commit の並びの右に縦に並べる。最初の箱は 2 本目の帯の線の高さに置く
  const colors = boxColors(diagram);
  const right = Math.max(
    x0,
    ...commits.flatMap((c) => [c.cx + c.r, ...(c.text ? [c.text.x + c.text.w] : [])]),
    ...tags.map((t) => t.x + t.w),
    ...moves.flatMap((m) => [m.from, m.to].flatMap((r) => (r ? [r.x + r.w] : []))),
  );
  const boxX = right + G.boxGap;
  const firstCy = (lanes[1] ?? lanes[0])?.line ?? margin + B.h / 2;
  // 形を持つ箱は、中身が形の内に収まる大きさにする (#3520)。高くなった箱の分だけ下の箱を下げる
  let top = 0;
  const boxes: SceneBox[] = diagram.boxes.map((b, i) => {
    const fit = shapedSize(diagram, b.id, boxWidth(diagram, b.id, true), true);
    const { w, h } = fit;
    // 最初の箱は、高くなっても真ん中を 2 本目の帯の線の高さに置く
    const y = i === 0 ? firstCy - h / 2 : top;
    top = y + h + gap;
    return {
      id: b.id,
      name: b.name,
      ...(b.sub !== undefined ? { sub: b.sub } : {}),
      ...(b.icon !== undefined ? { icon: b.icon } : {}),
      color: colors.get(b.id) ?? "slate",
      x: boxX,
      y,
      ...fit,
      cx: boxX + w / 2,
      cy: y + h / 2,
    };
  });

  const regions: SceneRegion[] = lanes.map((lane, i) => {
    const note = notes.get(lane.id);
    return {
      id: lane.id,
      lines: [lane.id],
      ...(note !== undefined ? { note } : {}),
      icon: "branch",
      color: lane.color,
      x: lane.x,
      y: lane.y,
      w: 0,
      h: lane.h,
      header: { x: lane.x + R.inset, y: lane.y + R.inset, w: headers[i]?.w ?? 0, h: R.nameY - R.inset + (note !== undefined ? R.line : 0) + gap / 2 },
    };
  });

  const layout: GitLayout = {
    kind: "git",
    width: 0,
    height: 0,
    regions,
    boxes,
    lifelines: [],
    edges: [],
    labels: [],
    actions: [],
    badges: [],
    paths: [],
    ends: [],
    lanes,
    commits,
    links,
    tags,
    refs: walked.refs,
    moves,
  };
  layout.badges = badgesOf(diagram, layout);
  layout.labels = labelsOf(diagram, layout);

  const contentRight = Math.max(right, ...boxes.map((b) => b.x + b.w), ...layout.labels.map((l) => l.x + l.w)) + R.pad;
  const width = Math.max(contentRight + margin, stripNeed(diagram) + margin * 2);
  for (const region of regions) region.w = width - margin * 2;
  for (const lane of lanes) lane.w = width - margin * 2;
  const bottom = Math.max(lanesBottom, ...boxes.map((b) => b.y + b.h), ...layout.labels.map((l) => l.y + l.h));
  const strip = layoutStrip(diagram, margin, bottom + gap, width - margin * 2);
  layout.width = width;
  layout.height = (strip ? strip.y + strip.h : bottom) + margin;
  if (strip) layout.strip = strip;
  // 中身の帯だけを書き換える段の番号は帯の左上に置くので、帯を置いた後に決め直す
  layout.badges = badgesOf(diagram, layout);
  return layout;
}

function union(rects: Rect[]): Rect {
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  return { x, y, w: Math.max(...rects.map((r) => r.x + r.w)) - x, h: Math.max(...rects.map((r) => r.y + r.h)) - y };
}

/**
 * 段で最初に起きる、番号を置ける出来事。commit の親からの線と枝を切る線は線を、札を動かす線は札が着く commit を返す。
 * 札を動かす線は段が終わると消えるので、番号は線ではなく着いた commit の脇に置く
 */
function firstMark(layout: GitLayout, step: number): { event: number; points?: Point[]; target?: GitPlaced; color: ColorKey } | undefined {
  const marks = [
    ...layout.links.filter((l) => l.step === step && l.kind !== "copy").map((l) => ({ event: l.event, points: l.points, color: l.color })),
    ...layout.moves.flatMap((m) => {
      const target = layout.commits.find((c) => c.id === m.target);
      return m.step === step && m.line && target ? [{ event: m.event, target, color: target.color }] : [];
    }),
  ].sort((a, b) => a.event - b.event);
  return marks[0];
}

/**
 * 段の番号の丸の真ん中どうしの間の下限 (#3547)。丸の縁どうしの間を、崩れの検査が近すぎる番号に数える下限 (`APART.badge`) より狭くしない。
 * 線の上の番号 (`badgeOnPath`) と同じ値で離し、描いた図と検査が食い違わないようにする
 */
const BADGES_APART = LOOK.badge.r * 2 + APART.badge;

/**
 * commit の丸の右、下、左、上のうち、段の番号の丸が札と字と丸に掛からず、枝の帯の枠線 (`frames` の高さの線) にも掛からず、
 * 先に置いた番号からも離れた最初の点 (#3525)。無ければ `undefined`
 */
function besideCommit(c: GitPlaced, taken: Point[], avoid: Rect[], frames: number[]): Point | undefined {
  const { r, inset } = LOOK.badge;
  const d = c.r + inset + r;
  const spots: Point[] = [
    [c.cx + d, c.cy],
    [c.cx, c.cy + d],
    [c.cx - d, c.cy],
    [c.cx, c.cy - d],
  ];
  return spots.find(
    (p) => taken.every(([x, y]) => Math.hypot(p[0] - x, p[1] - y) >= BADGES_APART) && avoid.every((a) => gapBetween(badgeRect(p), a) >= LOOK.label.touch) && !onFrameLine(p[1], frames),
  );
}

/**
 * 線の上で、段の番号の丸が札と字と丸 (`avoid`) に掛からず、枝の帯の枠線 (`frames` の高さの線、#3525) にも掛からず、先に置いた番号 (`taken`) からも離れた最初の点。
 * 札はどの段に留まる札も避ける。済んだ段の番号は最後の段まで残るので、後の段に来る札にも掛けない。無ければ `undefined`
 */
function clearOnPath(points: Point[], taken: Point[], avoid: Rect[], frames: number[]): Point | undefined {
  const { r, along: start, short } = LOOK.badge;
  const length = pathLength(points);
  const first = length < short ? Math.min(r + 1, length / 2) : start;
  for (let d = first; d <= length; d += 1) {
    const p = along(points, d);
    const rect = badgeRect(p);
    if (taken.every(([x, y]) => Math.hypot(p[0] - x, p[1] - y) >= BADGES_APART) && avoid.every((a) => gapBetween(rect, a) >= LOOK.label.touch) && !onFrameLine(p[1], frames)) return p;
  }
  return undefined;
}

/**
 * 段の番号。commit を積む段と枝を切る段は、段で最初に引く線の始まりから少し進んだ所に置き、先に置いた番号と札と字と丸を避けて線に沿って進める。
 * 札を動かす段は、札が着いた commit の丸の脇に置く。線の番号と commit の脇の番号は、枝の帯の枠線を避ける (#3525)。
 * 線の無い段は、箱を書き換える段なら箱の左上の角に、帯を書き換える段なら帯の左上の角の丸みの中に、
 * 何も起きない段は一番上の枝の先端の commit の脇に置き、脇が埋まっていれば前の段の番号の所に置く。
 * 前の段の番号と同じ所に来た番号は、前の番号の脇に並べる (#3525)
 */
function badgesOf(diagram: DiagramModel, layout: GitLayout): SceneBadge[] {
  const { inset } = LOOK.badge;
  const taken: Point[] = [];
  const all = [...layout.links.map((l) => l.points), ...layout.moves.flatMap((m) => (m.line ? [m.line] : []))];
  const out: SceneBadge[] = [];
  const avoid: Rect[] = [
    ...layout.tags,
    ...layout.commits.flatMap((c) => [{ x: c.cx - c.r, y: c.cy - c.r, w: c.r * 2, h: c.r * 2 }, ...(c.text ? [c.text] : [])]),
  ];
  const frames = frameLines([...layout.regions, ...(layout.strip ? [layout.strip] : [])]);
  diagram.steps.forEach((step, s) => {
    const mark = firstMark(layout, s);
    const near = mark?.target ? besideCommit(mark.target, taken, avoid, frames) : undefined;
    if (mark && (mark.points || near)) {
      const points = mark.points;
      const point = near ?? (points ? (clearOnPath(points, taken, avoid, frames) ?? badgeOnPath(points, taken, all.filter((p) => p !== points), frames)) : [0, 0]);
      taken.push(point);
      out.push({ step: s, x: point[0], y: point[1], color: mark.color });
      return;
    }
    const box = step.events.flatMap((e) => (e.type === "swap" || e.type === "action" ? [e.box] : [])).map((id) => layout.boxes.find((b) => b.id === id))[0];
    if (box) {
      out.push(cornerOf(box, s));
      return;
    }
    if (layout.strip && step.events.some((e) => e.type === "strip")) {
      const [x, y] = stripBadge(layout.strip);
      out.push({ step: s, x, y, color: "slate" });
      return;
    }
    // 何も起きない段と、着いた commit の脇が埋まっている札の段は、一番上の枝の先端の commit の脇に置く。
    // 先端が無いか、脇が埋まっている時は前の段の番号の所に置き、前の番号の脇に並べる
    const tip = layout.commits.find((c) => c.id === layout.refs[0]?.at[s]);
    const spot = tip ? besideCommit(tip, taken, avoid, frames) : undefined;
    if (tip && spot) {
      taken.push(spot);
      out.push({ step: s, x: spot[0], y: spot[1], color: tip.color });
      return;
    }
    const before = out[out.length - 1];
    const lane = layout.lanes[0];
    out.push(before ? { ...before, step: s } : { step: s, x: (lane?.x ?? 0) + (lane?.w ?? 0) - inset - LOOK.badge.r, y: (lane?.y ?? 0) + inset + LOOK.badge.r, color: lane?.color ?? "slate" });
  });
  return besideSameSpot(out, badgeBlocked(layout, avoid));
}

/**
 * 札を動かす線の名前。一番上の帯の commit へ動かす線は札の段のさらに上に、ほかの帯の commit へ動かす線は丸の下の字のさらに下に置き、
 * 丸と字と、その段の終わりに留まる札と、同じ時刻に見える段の番号を避ける
 */
function labelsOf(diagram: DiagramModel, layout: GitLayout): SceneLabel[] {
  const G = LOOK.git;
  const labels: SceneLabel[] = [];
  const circles: Rect[] = layout.commits.map((c) => ({ x: c.cx - c.r, y: c.cy - c.r, w: c.r * 2, h: c.r * 2 }));
  const texts: Rect[] = layout.commits.flatMap((c) => (c.text ? [c.text] : []));
  const headers = layout.regions.map((r) => r.header);
  for (const move of layout.moves) {
    const source = diagram.steps[move.step]?.events[move.event];
    if (source?.type !== "edge" || source.label === undefined || !move.line) continue;
    const target = layout.commits.find((c) => c.id === source.to);
    if (!target) continue;
    const top = layout.lanes[0]?.id === target.branch;
    const w = labelWidth(source.label) + LOOK.label.padX * 2;
    const [middle] = move.line.reduce(
      (sum, p) => [sum[0] + p[0] / (move.line as Point[]).length, 0],
      [0, 0],
    );
    const read = typography() === READER_LOOK.type;
    const mx = read ? target.cx : middle;
    const rows = Math.max(
      0,
      ...layout.tags
        .filter((t) => t.step === move.step && Math.abs(t.x + t.w / 2 - target.cx) < 0.5)
        .map((t) => target.cy - t.y),
    );
    // 置く側を書いた名前は、その側の線の脇から探す
    const side = source.labelSide ?? (top ? "above" : "below");
    const base =
      source.labelSide !== undefined
        ? undefined
        : top
          ? { x: mx - w / 2, y: target.cy - Math.max(rows, (layout.lanes[0]?.tagBase ?? G.tag) + LOOK.carrier.tagH / 2) - LOOK.label.soft - LOOK.label.h }
          : { x: mx - w / 2, y: target.cy + G.labelUnder };
    const seen = layout.badges.filter((b) => b.step <= move.step).map((b) => badgeRect([b.x, b.y]));
    const tags = layout.tags.filter((t) => t.step === move.step);
    labels.push(
      placeLabel(
        {
          step: move.step,
          event: move.event,
          text: source.label,
          points: move.line,
          color: move.color,
          side,
          ...(base ? { base } : {}),
        },
        {
          hard: [...circles, ...layout.boxes, ...(currentDesign().surface ? labels : [])],
          soft: [...texts, ...tags, ...headers, ...labels.filter((l) => l.step === move.step)],
          touch: seen,
        },
      ),
    );
  }
  return labels;
}
