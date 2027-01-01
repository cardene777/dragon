/**
 * 原本 (版2) と、描く処理が読む図の形 (版1と同じ欄と並び) の組み直し (#3346)。
 *
 * 版2の原本は図の宣言を `blocks` のブロックの名前ごとの欄に持ち、版1の原本は同じ宣言を根の欄と図の種類の欄に持つ。
 * 2 つの形の欄の対応は `HOMES` の 1 つの表が持ち、組み直し (`toModel`、`fromModel`)、版1の原本の移し (`upgrade`)、
 * 版1の誤りの場所の戻し (`toVersion1Pointer`) が同じ表を読む。
 *
 * 描く処理の形は版1と同じ欄と同じ並びで組み、版の欄も `1` を持つ。図の id はこの形の字から作るので、
 * 版2の原本を足す前と同じ図からは同じ id の SVG を描く。
 */
import { lifelinesOf } from "./blocks/lifeline/read";
import { readyParts } from "./kinds/registry";
import type { Diagram, DiagramBlocks, DiagramModel, TryItem } from "./schema";

/** この道具が読める原本の版。版1の原本は読む時にこの版へ移す (#3346) */
export const FORMAT_VERSION = 2;

/** 描く処理の形の版の欄。版1の原本と同じ形なので、版1の `1` を持つ */
export const MODEL_VERSION = 1;

/** 版2の原本の欄と、版1の原本での置き場。版1の置き場は根の欄か、図の種類の欄 (`<種類の欄>.<欄>`) */
export const HOMES = [
  ["group", "regions"],
  ["box", "boxes"],
  ["strip", "strip"],
  ["path", "state.paths"],
  ["branch", "git.branches"],
  ["scale", "time.scale"],
  ["period", "time.period"],
  ["row", "time.rows"],
  ["task", "time.tasks"],
  ["point", "time.points"],
  ["zoom", "time.zoom"],
  ["item", "lineup.items"],
  ["role", "lineup.roles"],
  ["hold", "pipe.holds"],
  ["table", "er.tables"],
  ["circle", "venn.sets"],
  ["gauge", "gauge"],
  ["card", "cards.items"],
  ["comparison", "columns"],
  ["value-scale", "valueScale"],
  ["density", "density"],
  ["annotation", "annotation"],
] as const satisfies readonly (readonly [keyof DiagramBlocks, string])[];

type Obj = Record<string, unknown>;

const isObject = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);
/** 書かない値。無いか、空の並び */
const blank = (value: unknown): boolean => value === undefined || (Array.isArray(value) && value.length === 0);

/**
 * 版1に無かった欄のうち、描く処理の形と原本の根に同じ形で置く欄。
 * 量の図 (#3560) の見た目と項目、2つの軸で置く図 (#3622) の軸と課題、回り続ける図の見た目 (#3638)、量の行き先の図の見た目 (#3641)
 */
const ROOTED = ["chart", "matrix", "cycle", "sankey", "architecture", "placement"] as const;

/** `from` の `ROOTED` の欄のうち、書いた欄だけ */
const rooted = (from: object): Obj => Object.fromEntries(ROOTED.flatMap((key) => ((from as Obj)[key] === undefined ? [] : [[key, (from as Obj)[key]]])));

/**
 * 描く処理の形を版2の原本にする。空の並びは書かず、`blocks` の欄は `HOMES` の順に並べる。
 * 試す図 (#3337) は版1に無かった種類なので `HOMES` を通さず、部品 (`part`) とチップ (`item`) と並べる組 (`side`) と関門 (`check`、#3476) をこの順に置く。
 * 舞台 (#3593) を持つ試す図は、舞台の欄 (`stage`) だけを置く。
 * 量の図 (#3560) も版1に無かった種類で、見た目と項目を `blocks` でなく根の種類の欄 (`chart`) のまま移す。2つの軸で置く図 (#3622) の軸と課題と、回り続ける図の見た目 (#3638) も根の欄 (`matrix` と `cycle`) のまま移す
 * 手順の図 (#3561) も版1に無かった種類なので、箱 (`box`) と判断 (`choice`) と中身の帯 (`strip`) と今回は通らない道 (`path`) をこの順に置く。
 * パイプ図の置き方 (`layout`、Tracelyth #165) は、見せ方と同じく根の欄のまま移す
 */
export function fromModel(model: DiagramModel, version: number): Diagram {
  const own = readyParts(model.kind)?.model;
  if (own)
    return {
      ...own.from(model, version),
      ...(model.placement ? { placement: model.placement } : {}),
      ...(model.about?.length ? { about: model.about } : {}),
      ...(model.info?.length ? { info: model.info } : {}),
      ...(model.menu ? { menu: model.menu } : {}),
    };
  const source = model as unknown as Obj;
  const blocks: Obj = {};
  if (model.kind === "try" && model.try?.stage !== undefined) {
    blocks.stage = model.try.stage;
  } else if (model.kind === "try") {
    blocks.part = model.try?.parts ?? [];
    if (!blank(model.try?.items)) blocks.item = model.try?.items;
    if (!blank(model.try?.sides)) blocks.side = model.try?.sides;
    if (!blank(model.try?.checks)) blocks.check = model.try?.checks;
  } else if (model.kind === "flow") {
    if (!blank(model.boxes)) blocks.box = model.boxes;
    if (
      model.placement ||
      model.regions?.some((group) => group.move || group.pad !== undefined || group.parent)
    )
      if (!blank(model.regions)) blocks.group = model.regions;
    if (!blank(model.flow?.choices)) blocks.choice = model.flow?.choices;
    if (model.strip !== undefined) blocks.strip = model.strip;
    if (!blank(model.flow?.paths)) blocks.path = model.flow?.paths;
    if (!blank(model.gauge)) blocks.gauge = model.gauge;
  } else {
    for (const [field, home] of HOMES) {
      const [section, inner] = home.split(".");
      const value = inner === undefined ? source[section ?? ""] : (source[section ?? ""] as Obj | undefined)?.[inner];
      if (!blank(value)) blocks[field] = value;
    }
  }
  return {
    version,
    kind: model.kind,
    title: model.title,
    ...(model.flowLayout ? { flowLayout: model.flowLayout } : {}),
    ...(model.about?.length ? { about: model.about } : {}),
    ...(model.info?.length ? { info: model.info } : {}),
    ...(model.carry ? { carry: model.carry } : {}),
    ...(model.menu !== undefined ? { menu: model.menu } : {}),
    ...(model.view !== undefined ? { view: model.view } : {}),
    // 箱の説明の見せ方 (#3877) も、見せ方と同じく根の欄のまま移す
    ...(model.note !== undefined ? { note: model.note } : {}),
    ...(model.layout !== undefined ? { layout: model.layout } : {}),
    ...(model.numbers ? { numbers: model.numbers } : {}),
    ...(model.routes !== undefined ? { routes: model.routes } : {}),
    ...(model.define !== undefined ? { define: model.define } : {}),
    ...rooted(source),
    ...(model.compare ? { compare: model.compare } : {}),
    // 列の図の見た目 (#3625) は版1に無かった欄なので、`HOMES` を通さず根の欄 (`lineup`) に移す
    ...(model.lineup?.shape !== undefined || model.lineup?.unit !== undefined
      ? {
          lineup: {
            ...(model.lineup.shape ? { shape: model.lineup.shape } : {}),
            ...(model.lineup.unit ? { unit: model.lineup.unit } : {}),
          },
        }
      : {}),
    // 集合の重なりの図の見た目 (#3635) も同じく根の欄 (`venn`) に移す。集まりは `HOMES` の `circle` が移す
    ...(model.venn && (model.venn.shape !== undefined || model.venn.unitLabel !== undefined)
      ? {
          venn: {
            ...(model.venn.shape ? { shape: model.venn.shape } : {}),
            ...(model.venn.unit !== undefined ? { unit: model.venn.unit } : {}),
            ...(model.venn.unitLabel ? { unitLabel: model.venn.unitLabel } : {}),
          },
        }
      : {}),
    // 時系列図の見た目 (#3720) も根の欄 (`sequence`) に移す。生存線の並びは箱の並びから組み直せるので書かない
    ...(model.sequence?.shape !== undefined ? { sequence: { shape: model.sequence.shape } } : {}),
    // 選べる図の見た目 (#3873) も根の欄 (`try`) に移す
    ...(model.operationShape ? { operationShape: model.operationShape } : {}),
    ...(model.try?.shape || model.try?.unit
      ? {
          try: {
            ...(model.try.shape ? { shape: model.try.shape } : {}),
            ...(model.try.unit ? { unit: model.try.unit } : {}),
          },
        }
      : {}),
    blocks: blocks as DiagramBlocks,
    steps: model.steps,
    // 場面 (#3878) は、段と同じく根の欄のまま移す
    ...(model.scenes !== undefined ? { scenes: model.scenes } : {}),
  };
}

/** 版1の原本か。版1は検査の前に版2の形へ移す */
export const isVersion1 = (input: unknown): input is Obj =>
  typeof input === "object" && input !== null && !Array.isArray(input) && (input as { version?: unknown }).version === 1;

/**
 * 版2の原本を描く処理の形にする。欄と並びは版1の原本を読んでいた時と同じにする
 * (版、種類、題、見せ方、区画、箱、帯、段、生存線、移れる道、枝、チップ、配管の図の始めの値、時間軸の図の欄)。
 * 時系列図の生存線は、箱の並びのまま左から組む。試す図 (#3337) は部品とチップと関門 (#3476) を試す図の欄 (`try`) に持つ。
 * 手順の図 (#3561) は判断と今回は通らない道を手順の図の欄 (`flow`) に持つ。表どうしの関係の図 (#3618) は表を表どうしの関係の図の欄 (`er`) に持つ。
 * 集合の重なりの図 (#3620) は集まりと見た目 (#3635) を集合の重なりの図の欄 (`venn`) に持つ。
 * 持ち主ごとのカードの図 (#3846) は最初の段より前から在るカードを持ち主ごとのカードの図の欄 (`cards`) に持つ
 */
export function toModel(diagram: Diagram): DiagramModel {
  const own = readyParts(diagram.kind)?.model;
  if (own)
    return {
      ...own.to(diagram),
      ...(diagram.placement ? { placement: diagram.placement } : {}),
      ...(diagram.about?.length ? { about: diagram.about } : {}),
      ...(diagram.info?.length ? { info: diagram.info } : {}),
      ...(diagram.menu ? { menu: diagram.menu } : {}),
    };
  const b = diagram.blocks;
  const boxes = b.box ?? [];
  if (diagram.kind === "try")
    return {
      version: MODEL_VERSION,
      kind: diagram.kind,
      title: diagram.title,
      ...(diagram.about?.length ? { about: diagram.about } : {}),
      ...(diagram.info?.length ? { info: diagram.info } : {}),
      ...(diagram.menu !== undefined ? { menu: diagram.menu } : {}),
      ...(diagram.view !== undefined ? { view: diagram.view } : {}),
      ...(diagram.define !== undefined ? { define: diagram.define } : {}),
      boxes,
      steps: diagram.steps,
      ...(diagram.operationShape ? { operationShape: diagram.operationShape } : {}),
      try: {
        parts: b.part ?? [],
        items: (b.item ?? []) as TryItem[],
        ...(b.side !== undefined ? { sides: b.side } : {}),
        ...(b.check !== undefined ? { checks: b.check } : {}),
        ...(b.stage !== undefined ? { stage: b.stage } : {}),
        ...(diagram.try?.shape ? { shape: diagram.try.shape } : {}),
        ...(diagram.try?.unit ? { unit: diagram.try.unit } : {}),
      },
    };
  if (diagram.kind === "flow")
    return {
      version: MODEL_VERSION,
      kind: diagram.kind,
      ...(diagram.flowLayout ? { flowLayout: diagram.flowLayout } : {}),
      title: diagram.title,
      ...(diagram.about?.length ? { about: diagram.about } : {}),
      ...(diagram.info?.length ? { info: diagram.info } : {}),
      ...(diagram.menu !== undefined ? { menu: diagram.menu } : {}),
      ...(diagram.view !== undefined ? { view: diagram.view } : {}),
      ...(diagram.note !== undefined ? { note: diagram.note } : {}),
      ...(diagram.define !== undefined ? { define: diagram.define } : {}),
      ...(diagram.placement ? { placement: diagram.placement } : {}),
      ...(b.group?.length ? { regions: b.group } : {}),
      boxes,
      ...(b.strip !== undefined ? { strip: b.strip } : {}),
      ...(b.gauge !== undefined ? { gauge: b.gauge } : {}),
      steps: diagram.steps,
      ...(diagram.scenes !== undefined ? { scenes: diagram.scenes } : {}),
      flow: { choices: b.choice ?? [], paths: b.path ?? [] },
      ...(diagram.carry ? { carry: diagram.carry } : {}),
    };
  return {
    version: MODEL_VERSION,
    kind: diagram.kind,
    title: diagram.title,
    ...(diagram.about?.length ? { about: diagram.about } : {}),
    ...(diagram.info?.length ? { info: diagram.info } : {}),
    ...(diagram.carry ? { carry: diagram.carry } : {}),
    ...(diagram.menu !== undefined ? { menu: diagram.menu } : {}),
    ...(diagram.view !== undefined ? { view: diagram.view } : {}),
    // 箱の説明の見せ方 (#3877)。札で見せる図だけが持つ
    ...(diagram.note !== undefined ? { note: diagram.note } : {}),
    ...(diagram.layout !== undefined ? { layout: diagram.layout } : {}),
    ...(diagram.numbers ? { numbers: diagram.numbers } : {}),
    ...(diagram.routes !== undefined ? { routes: diagram.routes } : {}),
    ...(diagram.define !== undefined ? { define: diagram.define } : {}),
    ...(b.group !== undefined ? { regions: b.group } : {}),
    ...(b.comparison !== undefined ? { columns: b.comparison } : {}),
    ...(diagram.compare ? { compare: diagram.compare } : {}),
    ...(b["value-scale"] !== undefined ? { valueScale: b["value-scale"] } : {}),
    ...(b.density !== undefined ? { density: b.density } : {}),
    ...(b.annotation !== undefined ? { annotation: b.annotation } : {}),
    boxes,
    ...(b.strip !== undefined ? { strip: b.strip } : {}),
    // 量の目盛り (#3880) は版1に無かった欄なので、版2の原本の `gauge` をそのまま持つ
    ...(b.gauge !== undefined ? { gauge: b.gauge } : {}),
    steps: diagram.steps,
    // 場面 (#3878) は、場面を書ける図の種類 (手順の図と列の図) だけが持つ
    ...(diagram.scenes !== undefined ? { scenes: diagram.scenes } : {}),
    // 時系列図の生存線は箱の並びから組み、見た目 (#3720) は原本の根の `sequence` の欄から移す
    ...(diagram.kind === "sequence" ? { sequence: { ...lifelinesOf(boxes), ...diagram.sequence } } : {}),
    ...rooted(diagram),
    ...(b.path !== undefined ? { state: { paths: b.path } } : {}),
    ...(b.branch !== undefined ? { git: { branches: b.branch } } : {}),
    // 見た目 (#3625) だけを持ちチップを持たない列の図も、見た目を落とさないよう列の図の欄を置く。空のチップの並びは `fromModel` が書き戻さない
    ...(b.item !== undefined || diagram.lineup !== undefined
      ? {
          lineup: {
            items: b.item ?? [],
            ...(b.role !== undefined ? { roles: b.role } : {}),
            ...(diagram.lineup?.shape ? { shape: diagram.lineup.shape } : {}),
            ...(diagram.lineup?.unit ? { unit: diagram.lineup.unit } : {}),
          },
        }
      : {}),
    ...(diagram.operationShape ? { operationShape: diagram.operationShape } : {}),
    ...(b.hold !== undefined ? { pipe: { holds: b.hold } } : {}),
    ...(b.table !== undefined ? { er: { tables: b.table } } : {}),
    ...(b.circle !== undefined || diagram.venn !== undefined ? { venn: { sets: b.circle ?? [], ...(diagram.venn ?? {}) } } : {}),
    // 持ち主ごとのカードの図 (#3846) の、最初の段より前から在るカード
    ...(b.card !== undefined ? { cards: { items: b.card } } : {}),
    ...(b.scale !== undefined || b.row !== undefined || b.task !== undefined
      ? {
          time: {
            ...(b.scale !== undefined ? { scale: b.scale } : {}),
            ...(b.period !== undefined ? { period: b.period } : {}),
            // 作業 (#3562) だけを持つ図も、描く処理は印の列の並びを読むので空の並びを置く
            rows: b.row ?? [],
            ...(b.task !== undefined ? { tasks: b.task } : {}),
            ...(b.point !== undefined ? { points: b.point } : {}),
            ...(b.zoom !== undefined ? { zoom: b.zoom } : {}),
          } as DiagramModel["time"],
        }
      : {}),
  };
}

/**
 * 版1の原本を、検査の前に版2の形へ移す。形を確かめる前に呼ぶので、知らない欄と形の違う値と空の並びはそのまま移し、検査に任せる
 * (版1で誤りだった原本は、版2でも同じ値の誤りになる)。空の並びを外して欄を整えるのは、検査を通った後の `fromModel` が行う。
 * 図の種類の欄 (`state`、`git`、`time`、`lineup`) は、中の欄を全て移せた時だけ消す。時系列図の生存線の欄 (`sequence`) は、箱の並びから組み直せるので書かない。
 * 時系列図の見た目 (`sequence.shape`、#3720) だけは版2の根の `sequence` の欄に残す。
 * 時系列図でない図の生存線の欄は版1でも書けなかったので、根に残して検査に断らせる
 */
export function upgrade(input: Obj, version: number): Obj {
  const rest: Obj = { ...input };
  delete rest.version;
  if (rest.kind === "sequence") {
    const shape = isObject(rest.sequence) ? rest.sequence.shape : undefined;
    delete rest.sequence;
    if (shape !== undefined) rest.sequence = { shape };
  }
  const out: Obj = {};
  const blocks: Obj = {};
  const moved = new Set<string>();
  for (const [field, home] of HOMES) {
    const [section = "", inner] = home.split(".");
    if (inner === undefined) {
      if (!(section in rest)) continue;
      blocks[field] = rest[section];
      moved.add(section);
      continue;
    }
    const container = rest[section];
    if (isObject(container) && inner in container) blocks[field] = container[inner];
  }
  for (const section of ["state", "git", "time", "lineup"]) {
    const container = rest[section];
    const inners: string[] = HOMES.filter(([, home]) => home.startsWith(`${section}.`)).map(([, home]) => home.slice(section.length + 1));
    if (isObject(container) && Object.keys(container).every((key) => inners.includes(key))) moved.add(section);
  }
  out.version = version;
  for (const [key, value] of Object.entries(rest)) {
    if (key === "steps") out.blocks = blocks;
    if (!moved.has(key)) out[key] = value;
  }
  if (!("blocks" in out)) out.blocks = blocks;
  return out;
}

/** 版2の `blocks` の欄の場所から、版1の原本の同じ値の場所 */
const VERSION_1_HOMES: ReadonlyMap<string, string> = new Map(HOMES.map(([field, home]) => [`/blocks/${field}`, `/${home.replace(".", "/")}`]));

/**
 * 版2の `blocks` の欄の場所から、その欄を持っていた版1の図の種類の欄の場所 (`/blocks/branch` なら `/git`)。
 * 図の種類が書けない欄は、版1では図の種類の欄ごと断っていたので、その場所で返す。根の欄から移した欄は `undefined`
 */
export function version1SectionOf(pointer: string): string | undefined {
  const home = HOMES.find(([field]) => `/blocks/${field}` === pointer)?.[1];
  return home?.includes(".") ? `/${home.slice(0, home.indexOf("."))}` : undefined;
}

/**
 * 版2の場所 (JSON Pointer) を、版1の原本の場所へ戻す。`blocks` の欄の場所だけを戻し、ほかの場所 (段の中など) は同じ。
 * `blocks` そのものの場所は、版1の根の場所にする
 */
export function toVersion1Pointer(pointer: string): string {
  if (pointer === "/blocks") return "";
  const match = /^\/blocks\/[^/]+/u.exec(pointer);
  const home = match ? VERSION_1_HOMES.get(match[0]) : undefined;
  return match && home !== undefined ? `${home}${pointer.slice(match[0].length)}` : pointer;
}
