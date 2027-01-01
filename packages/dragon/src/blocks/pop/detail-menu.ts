import { adoptStyle, type Styles } from "../../adopt-css";
import { DETAIL_GLOW, DETAIL_MENU, DETAIL_MENU_CSS, DETAIL_VIEW_CSS } from "../../look/detail-menu";
import { READER_LOOK } from "../../look/typography";
import { LOOK } from "../../look/values";
import { HAND_DRAWING } from "../../look/hand-drawing";
import { drawImageNumber } from "../step/number-artwork";
import type { Rendered } from "../../render/draw";
import type { Timeline } from "../../timeline";
import { esc } from "../../render/parts";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { receiptEntries } from "../strip/receipt-entries";
import { detailEntities } from "./about";
import { readerFacts } from "./reader-fields";
import { comparisonFacts } from "./comparison-fields";
import type { GitLayout } from "../../kinds/git/layout";
import type { DetailKind, MenuPlace } from "./block";
import { detailPosition } from "./detail-position";
import { detailScroll } from "./detail-scroll";
import {
  availableDetailPlaces,
  chooseDetailPlace,
  detailMenuPreference,
  DETAIL_PLACES,
  isDetailPlace,
  MENU_PREFERENCE_EVENT,
} from "./menu-preference";
import { fitAsyncWires } from "../edge/async-dash";
import { logoBucket } from "../../export/info-logo-index";
import {
  infoChipNames,
  infoLogo,
  infoLogoKeys,
  infoTechnologyNames,
  isTechnologyInfo,
} from "./info-logos";
import { detailGlow, isDetailArtwork, type GlowPath, type GlowNumber } from "./detail-glow";
import { progress, sentences, type DetailTarget } from "./progress";

const svgNS = "http://www.w3.org/2000/svg";
const PLACE_ICONS = {
  right:
    '<rect x="1.5" y="4" width="13" height="16" rx="2"/><rect class="on" x="17" y="4" width="5.5" height="16" rx="1.5"/>',
  inside:
    '<rect x="1.5" y="4" width="21" height="16" rx="2"/><rect class="on" x="13" y="7" width="6.5" height="10" rx="1.5"/>',
  below:
    '<rect x="1.5" y="2.5" width="21" height="12" rx="2"/><rect class="on" x="1.5" y="17" width="21" height="5" rx="1.5"/>',
};
const WORDS = {
  ja: {
    places: ["役割", "接続元", "接続先"],
    procedures: ["内容", "前の手順", "次の手順"],
    flow: ["内容", "前の手順", "次の手順"],
    state: ["説明", "前の状態", "次の状態"],
    sequence: ["役割", "送信元", "送信先"],
    history: ["変更内容", "親コミット", "子コミット"],
    records: ["説明", "参照元", "参照先"],
    ideas: ["説明", "親項目", "子項目"],
    hierarchy: ["説明", "親項目", "子項目"],
    pairing: ["説明", "対応先", "対応先"],
    connections: ["説明", "つながり", "つながり"],
    period: ["内容", "", "同時進行"],
    schedule: ["内容", "", "同時進行"],
    quantity: ["説明", "", ""],
    distribution: ["説明", "流入元", "流出先"],
    calculation: ["説明", "", ""],
    threshold: ["説明", "", ""],
    density: ["説明", "", ""],
    metric: ["説明", "", ""],
    checks: ["説明", "", ""],
    quadrants: ["説明", "", ""],
    beforeAfter: ["説明", "", ""],
    gridValues: ["説明", "", ""],
    overlap: ["説明", "", ""],
    lanes: ["役割", "差し戻し元", "差し戻し先"],
    belongings: ["説明", "", ""],
    layers: ["役割", "", ""],
    ranges: ["説明", "", ""],
    annotations: ["説明", "", ""],
    equivalence: ["説明", "", ""],
    stockroom: ["説明", "使用する物", "使用先"],
    trial: ["役割", "移動元", "移動先"],
    transaction: ["役割", "受取元", "送り先"],
    purchase: ["役割", "送信元", "送信先"],
    field: "説明",
    columns: "項目",
    reference: "参照先",
    linking: "対応関係",
    group: "グループ",
    milestone: "内容",
    question: ["内容", "前の手順", "分岐先"],
    exchanges: "やりとり",
    lane: "役割",
    branchRecords: "コミット",
    branch: "ブランチ",
    version: "タグ",
    copiedFrom: "コピー元",
    copiedTo: "コピー先",
    recordState: "状態",
    unused: "どのブランチからもたどれない、使われなくなったコミット。",
    branchFrom: "分岐元",
    branchTo: "マージ先",
    action: "内容",
    change: "内容",
    event: "出来事",
    values: "値",
    transfer: "内容",
    request: "内容",
    requestedBy: "依頼元",
    requestedFrom: "依頼先",
    call: "呼び出し",
    contents: "中身",
    close: "閉じる",
    placeLabel: "説明の場所",
    place: { right: "図の外", inside: "図の中", below: "図の下" },
    progress: "進み具合",
    start: "開始",
    finish: "終了",
  },
  en: {
    places: ["Role", "From", "To"],
    procedures: ["Details", "Previous step", "Next step"],
    flow: ["Details", "Previous step", "Next step"],
    state: ["About", "Previous states", "Next states"],
    sequence: ["Role", "From", "To"],
    history: ["Changes", "Parent commits", "Child commits"],
    records: ["About", "Referenced by", "References"],
    ideas: ["About", "Parent", "Children"],
    hierarchy: ["About", "Parent", "Children"],
    pairing: ["About", "Matches", "Matches"],
    connections: ["About", "Connections", "Connections"],
    period: ["Details", "", "Overlapping times"],
    schedule: ["Details", "", "Overlapping work"],
    quantity: ["About", "", ""],
    distribution: ["About", "From", "To"],
    calculation: ["About", "", ""],
    threshold: ["About", "", ""],
    density: ["About", "", ""],
    metric: ["About", "", ""],
    checks: ["About", "", ""],
    quadrants: ["About", "", ""],
    beforeAfter: ["About", "", ""],
    gridValues: ["About", "", ""],
    overlap: ["About", "", ""],
    lanes: ["Role", "Returned from", "Returned to"],
    belongings: ["About", "", ""],
    layers: ["Role", "", ""],
    ranges: ["About", "", ""],
    annotations: ["About", "", ""],
    equivalence: ["About", "", ""],
    stockroom: ["About", "Uses", "Used by"],
    trial: ["Role", "From", "To"],
    transaction: ["Role", "From", "To"],
    purchase: ["Role", "From", "To"],
    field: "About",
    columns: "Fields",
    reference: "References",
    linking: "How they link",
    group: "Group",
    milestone: "Details",
    question: ["Details", "Previous step", "Branches"],
    exchanges: "Exchange order",
    lane: "Role",
    branchRecords: "Commits",
    branch: "Branch",
    version: "Tag",
    copiedFrom: "Copied from",
    copiedTo: "Copied to",
    recordState: "Status",
    unused: "No branch reaches this commit any more.",
    branchFrom: "Branched from",
    branchTo: "Merged into",
    action: "Details",
    change: "Details",
    event: "What happens here",
    values: "Value",
    transfer: "Details",
    request: "Details",
    requestedBy: "Requested by",
    requestedFrom: "Requests to",
    call: "Call",
    contents: "Contents",
    close: "Close",
    placeLabel: "Details placement",
    place: { right: "Beside", inside: "Inside", below: "Below" },
    progress: "Progress",
    start: "Start",
    finish: "End",
  },
} as const;

/** 線の文が「起きる事」ではなく「関係の説明」に当たる見出しの組 */
const RELATION_HEADINGS: ReadonlySet<DetailKind["headings"]> = new Set([
  "records",
  "ideas",
  "hierarchy",
  "pairing",
  "connections",
  "distribution",
]);

export function detailTexts(diagram: DiagramModel, kind: DetailKind, lang: NotationLang) {
  const words = WORDS[lang];
  const hasEdgeText =
    kind.targets.includes("edge") &&
    (diagram.steps.some(({ body }) => Boolean(body)) ||
      diagram.about?.some(({ id }) => id.includes("->")));
  return [
    ...words[kind.headings],
    ...Object.values(words.place),
    ...(kind.serial ? [] : [words.transfer]),
    words.call,
    ...(kind.targets.includes("edge") ? ["→"] : []),
    ...(hasEdgeText && !RELATION_HEADINGS.has(kind.headings) ? [words.event] : []),
    ...(kind.serial ? [words.exchanges] : []),
    ...(kind.targets.includes("group") && diagram.boxes.some((box) => box.region)
      ? [words.contents]
      : []),
    ...(diagram.strip ? [words.progress] : []),
    ...(diagram.about ?? []).map(({ text }) => text),
    ...(diagram.info ?? []).flatMap(({ title, text }) => [title, text]),
  ];
}

const edgeKey = (step: number, event: number) => `edge:${step}:${event}`;
const boxKey = (id: string) => "box:" + id;
const groupKey = (id: string) => "group:" + id;
const paragraphs = (text: string, lead = false) =>
  sentences(text)
    .map((line) => `<p${lead ? ' class="dg-detail-lead"' : ""}>${esc(line)}</p>`)
    .join("");
const section = (title: string, body: string) =>
  body
    ? `<section class="dg-detail-section"><h3 class="dg-detail-label">${esc(title)}</h3>${body}</section>`
    : "";

export function mountDetail(
  root: HTMLElement,
  rendered: Rendered,
  kind: DetailKind,
  numbering: "edge-step" | "ordered-box" | undefined,
  lang: NotationLang,
  styles?: Styles,
  placement?: MenuPlace,
  playback?: {
    open?(): void;
    close?(): void;
    followJudgeCase?: (cell: Element) => void;
    scroll?: { viewport?: HTMLElement; nameSize: number };
  },
) {
  const doc = root.ownerDocument;
  const win = doc.defaultView!;
  const { diagram } = rendered;
  const layout = rendered.layout.presentation ?? rendered.layout;
  const entities = detailEntities(diagram);
  const facts = readerFacts(diagram, lang, kind.headings === "distribution");
  for (const item of comparisonFacts(diagram, kind.headings, lang).values())
    facts.set(item.id, item);
  for (const item of rendered.layout.presentation?.facts ?? []) facts.set(item.id, item);
  const history = "commits" in layout ? (layout as GitLayout) : undefined;
  const branches = new Set(diagram.git?.branches.map(({ id }) => id));
  const questions = new Set(diagram.flow?.choices.map(({ id }) => id));
  const words = WORDS[lang];
  const [does, from, to] = words[kind.headings];
  const fieldsTitle = {
    hierarchy: lang === "ja" ? "値" : "Value",
    period: lang === "ja" ? "期間" : "Period",
    schedule: lang === "ja" ? "期間" : "Period",
    quantity: lang === "ja" ? "数値" : "Counts",
    distribution: lang === "ja" ? "数値" : "Counts",
    density: lang === "ja" ? "数値" : "Counts",
    metric: lang === "ja" ? "数値" : "Counts",
    calculation: lang === "ja" ? "計算式" : "Calculation",
    threshold: lang === "ja" ? "範囲" : "Range",
    checks: lang === "ja" ? "結果" : "Result",
    quadrants: lang === "ja" ? "位置" : "Position",
    beforeAfter: lang === "ja" ? "数値" : "Counts",
    gridValues: lang === "ja" ? "比較内容" : "Comparison",
    overlap: lang === "ja" ? "数値" : "Counts",
    belongings: lang === "ja" ? "数量" : "Amount",
    ranges: lang === "ja" ? "数値" : "Amount",
    annotations: lang === "ja" ? "読み方" : "Reading",
    equivalence: lang === "ja" ? "相違点" : "Differences",
    stockroom: lang === "ja" ? "数量" : "Amount",
    trial: lang === "ja" ? "入力値" : "Input",
    transaction: lang === "ja" ? "残高" : "Balances",
    purchase: lang === "ja" ? "金額" : "Prices",
  } as Partial<Record<DetailKind["headings"], string>>;
  const fieldsHeading = fieldsTitle[kind.headings] ?? words.values;
  const transactions = kind.headings === "transaction";
  const known = new Map<string, DetailTarget>();
  const groups = new Map((diagram.regions ?? []).map((group) => [group.id, group]));
  const boxes = new Map(
    diagram.boxes.map((box) => [
      box.id,
      { ...box, note: box.sub, value: undefined as string | undefined },
    ]),
  );
  for (const item of entities.values())
    if (!item.edge && !groups.has(item.id) && !boxes.has(item.id))
      boxes.set(item.id, { ...item, note: item.note, value: item.value });
  for (const item of facts.values())
    if (!groups.has(item.id) && !boxes.has(item.id))
      boxes.set(item.id, { ...item, note: item.note, value: undefined });
  const about = new Map(diagram.about?.map((entry) => [entry.id, entry.text]));
  const info = new Map<string, NonNullable<DiagramModel["info"]>>();
  for (const entry of diagram.info ?? []) {
    const items = info.get(entry.id) ?? [];
    items.push(entry);
    info.set(entry.id, items);
  }
  const extra = (id: string, name = id) =>
    (info.get(id) ?? info.get(name) ?? [])
      .map(({ title, text }) => {
        let body: string;
        const names = isTechnologyInfo({ title }) ? infoTechnologyNames(text) : infoChipNames(text);
        const chips = names.map((name) => {
          const icon = infoLogo(doc, name);
          const slot =
            icon !== undefined || infoLogoKeys(name).some((key) => Object.hasOwn(logoBucket, key));
          return { name, icon, slot };
        });
        if (/[。.]$/u.test(text) && !chips.some(({ slot }) => slot)) body = paragraphs(text, true);
        else if (/^https?:\/\/[^\s]+$/iu.test(text))
          body = `<div class="dg-detail-info"><a href="${esc(text)}" target="_blank" rel="noopener">${esc(text)}</a></div>`;
        else
          body = `<div class="dg-detail-peers">${chips
            .map(
              ({ name, icon, slot }) =>
                `<span class="dg-detail-info-chip"${slot ? ' data-logo=""' : ""}>${icon ? `<img src="${esc(icon)}" alt="">` : slot ? `<span data-logo-pending="${esc(name)}" aria-hidden="true"></span>` : ""}${esc(name)}</span>`,
            )
            .join("")}</div>`;
        return `<div data-dt-info="">${section(title, body)}</div>`;
      })
      .join("");
  type DetailEdge = {
    key: string;
    step: number;
    event: number;
    from: string;
    to: string;
    label?: string;
    item?: string;
    items?: readonly string[];
    action?: true;
    stationary?: true;
    description?: string;
    code?: string;
    movement?: "money" | "request";
  };
  const writtenEdges = diagram.steps.flatMap((step, s) =>
    step.events.flatMap<DetailEdge>((event, i) =>
      event.type === "edge"
        ? [{ ...event, key: edgeKey(s, i), step: s, event: i }]
        : event.type === "action" &&
            (kind.serial ||
              (kind.resultsOnArrival &&
                !step.events.some(
                  (other) =>
                    other.type === "edge" || (other.type === "action" && other.box !== event.box),
                ) &&
                step.events.findIndex((other) => other.type === "action") === i))
          ? [
              {
                from: event.box,
                to: event.box,
                label: kind.serial ? event.label : step.title,
                step: s,
                event: i,
                key: edgeKey(s, i),
                action: true as const,
                ...(kind.resultsOnArrival ? { stationary: true as const } : {}),
              },
            ]
          : [],
    ),
  );
  const mapped =
    rendered.layout.presentation?.links ??
    ("links" in layout && !history
      ? (layout.links as Array<{
          from: string;
          to: string;
          points: readonly (readonly number[])[];
          step?: number;
          event?: number;
        }>)
      : undefined);
  const retraced = (written: DetailEdge, points: readonly (readonly number[])[]): boolean => {
    const drawn = rendered.layout.edges.find(
      (edge) => edge.step === written.step && edge.event === written.event,
    )?.points;
    return (
      drawn?.length === points.length &&
      [...drawn].reverse().every(([x, y], i) => x === points[i]![0] && y === points[i]![1])
    );
  };
  const derived: DetailEdge[] =
    mapped?.map((edge, i) => ({
      ...edge,
      key: "edge:part:" + i,
      step: edge.step ?? 0,
      event: edge.event ?? i,
    })) ?? [];
  // 今回は通らない道も、答えの行き先として選べる
  const spare: DetailEdge[] = (kind.sparePaths ? rendered.layout.paths : []).map((path, i) => ({
    key: "edge:path:" + i,
    from: path.from,
    to: path.to,
    label: path.label?.text,
    step: Math.max(
      0,
      diagram.steps.findIndex((step) =>
        step.events.some((event) => event.type === "edge" && event.from === path.from),
      ),
    ),
    event: -1 - i,
    description:
      about.get(path.from + "->" + path.to) ??
      (lang === "ja" ? "今回は通らない道。" : "Not taken this time."),
  }));
  const edges: DetailEdge[] = rendered.layout.presentation
    ? derived
    : history
      ? history.links.map((link, i) => ({ ...link, key: "edge:history:" + i }))
      : [
          ...writtenEdges,
          ...derived.filter(
            (edge, i) =>
              !writtenEdges.some(
                (written) =>
                  (written.from === edge.from && written.to === edge.to) ||
                  (written.from === edge.to &&
                    written.to === edge.from &&
                    retraced(written, mapped![i]!.points)),
              ),
          ),
          ...spare,
        ];
  const edgeByKey = new Map(edges.map((edge) => [edge.key, edge]));
  const bandParts = new Map<Element, string>();
  const commitOf = (id: string) => history?.commits.find((c) => c.id === id);
  /** 枝の最初の記録への線か */
  const opensBranch = (edge: { from: string; to: string }) => {
    const to = commitOf(edge.to);
    return (
      to !== undefined &&
      commitOf(edge.from)?.branch !== to.branch &&
      history?.commits.find((c) => c.branch === to.branch) === to
    );
  };
  const copies = new Set(
    history?.links.flatMap((link, i) => (link.kind === "copy" ? ["edge:history:" + i] : [])),
  );
  const peerName = (id: string) => {
    const field = facts.get(id);
    return commitOf(id)?.note ?? field?.qualifiedName ?? boxes.get(id)?.name ?? id;
  };
  const terminalName = (id: string) =>
    (id === "start" || id === "finish") && !boxes.has(id) ? words[id] : undefined;
  const tableOf = (id: string) => facts.get(id)?.container;
  const tableName = (id: string) => peerName(tableOf(id) ?? id);
  const heading = (key: string) => {
    const target = known.get(key);
    if (!target) return "";
    if (target.kind === "box") return peerName(target.id);
    if (target.kind === "group") return groups.get(target.id)?.name ?? "";
    const edge = edgeByKey.get(key);
    return (
      edge?.label ||
      (kind.headings === "records" && edge
        ? `${tableName(edge.from)} → ${tableName(edge.to)}`
        : "") ||
      // 今回は通らない道は段を持たないので、行き先の名前を題にする
      (edge && spare.includes(edge) ? (terminalName(edge.to) ?? peerName(edge.to)) : "") ||
      diagram.steps[target.step]?.title ||
      ""
    );
  };
  if (styles) styles.adopt("dragon-detail-menu", DETAIL_MENU_CSS);
  else
    adoptStyle(root.getRootNode() as Document | ShadowRoot, "dragon-detail-menu", DETAIL_MENU_CSS);
  const host = doc.createElement("div");
  host.className = "dg-detail";
  host.lang = lang;
  host.dataset.theme = rendered.theme;
  const view = doc.createElement("div");
  view.className = "dg-detail-view";
  view.dataset.theme = rendered.theme;
  const panel = doc.createElement("aside");
  panel.className = "dg-detail-panel";
  panel.hidden = true;
  // 再生と全体図では字の座標系が異なる。SVG の規則を全体図の中に閉じる。
  const sheet = view.attachShadow({ mode: "open" });
  sheet.innerHTML = styles?.markup(rendered.svg) ?? rendered.svg;
  if (styles) styles.adopt("dragon-detail-view", DETAIL_VIEW_CSS, sheet);
  else adoptStyle(sheet, "dragon-detail-view", DETAIL_VIEW_CSS);
  const svg = sheet.querySelector<SVGSVGElement>("svg")!;
  if (rendered.fitContents)
    svg.style.setProperty("--dt-natural-width", svg.getAttribute("width") + "px");
  svg.removeAttribute("aria-hidden");
  svg.setAttribute("role", "group");
  host.append(view, panel);
  root.prepend(host);
  const pan =
    playback?.scroll &&
    detailScroll(root, view, svg, playback.scroll.viewport, playback.scroll.nameSize);
  let beforeOpenX: number | undefined;
  const parts = new Map<Element, Set<string>>();
  const captionParts = new Map<string, SVGTextElement>();
  const glowPaths: GlowPath[] = [];
  const glowNumbers: GlowNumber[] = [];
  const boxNumbers = new Map(layout.boxes.map(({ id }, i) => [id, i + 1]));
  const numberedEdges = edges.map((edge, i) => ({
    ...edge,
    number: kind.serial
      ? i + 1
      : numbering === "ordered-box"
        ? (boxNumbers.get(edge.from) ?? edge.step + 1)
        : edge.step + 1,
  }));
  for (const id of boxes.keys())
    if (
      kind.targets.includes("box") &&
      (info.has(id) ||
        info.has(boxes.get(id)!.name) ||
        about.has(id) ||
        about.has(boxes.get(id)!.name) ||
        boxes.get(id)?.note ||
        boxes.get(id)?.value !== undefined ||
        facts.get(id)?.fields?.length ||
        facts.get(id)?.neighbors?.some(({ ids }) => ids.length > 0) ||
        facts.get(id)?.linked?.length ||
        branches.has(id) ||
        edges.some((edge) => edge.from === id || edge.to === id))
    )
      known.set(boxKey(id), { kind: "box", id });
  for (const id of groups.keys())
    if (kind.targets.includes("group")) known.set(groupKey(id), { kind: "group", id });
  for (const edge of edges)
    if (kind.targets.includes("edge"))
      known.set(edge.key, { kind: "edge", step: edge.step, event: edge.event });

  const stamps = new Map<string, string>();
  const resultEntries = receiptEntries(diagram, false, diagram.boxes[0]?.id);
  const arrivalEntries = kind.resultsOnArrival
    ? receiptEntries(diagram, false, diagram.boxes[0]?.id, true)
    : [];
  let placeResult: ((id: string, tag: string, row: number) => Element | undefined) | undefined;
  const stampSteps = new Map<string, { step: number; tag: string }[]>();
  for (const receipt of resultEntries) {
    const tag = [...receipt.fields].reverse().find((field) => field.tag)?.tag;
    if (tag || !stamps.has(receipt.owner)) {
      stamps.set(receipt.owner, tag ?? "");
      const steps = stampSteps.get(receipt.owner) ?? [];
      steps.push({ step: receipt.step, tag: tag ?? "" });
      stampSteps.set(receipt.owner, steps);
    }
  }
  const bind = (drawingSvg: SVGSVGElement, placed: Rendered["layout"], timeline?: Timeline) => {
    const live = timeline !== undefined;
    const nodes = new Map<string, SVGGraphicsElement>();
    const entityArtwork = new Map<string, SVGGraphicsElement[]>();
    for (const el of drawingSvg.querySelectorAll<SVGGraphicsElement>(
      "[data-node],[data-segment],[data-band-name],[data-picture-part],[data-commit],[data-detail-branch],[data-detail-id],[data-tree-node],[data-mind-idea],[data-lineup-lane],[data-lineup-card],[data-task],[data-point],[data-table],[data-row],[data-chart-series],[data-chart-bar],[data-chart-arc],[data-chart-point],[data-chart-line],[data-chart-name],[data-chart-value],[data-chart-dot],[data-chart-mark],[data-dot-series],[data-venn-name],[data-venn-set],[data-venn-total],[data-venn-region],[data-venn-lit],[data-matrix-item],[data-card]",
    )) {
      const id =
        el.dataset.detailId ??
        el.dataset.node ??
        el.dataset.segment ??
        el.dataset.bandName ??
        el.dataset.picturePart ??
        el.dataset.commit ??
        el.dataset.detailBranch ??
        el.dataset.treeNode ??
        el.dataset.mindIdea ??
        el.dataset.lineupLane ??
        el.dataset.lineupCard ??
        el.dataset.vennName ??
        el.dataset.vennSet ??
        el.dataset.vennTotal ??
        el.dataset.vennLit ??
        el.dataset.vennRegion ??
        el.dataset.matrixItem ??
        el.dataset.card ??
        el.dataset.task ??
        el.dataset.point ??
        el.dataset.table ??
        el.dataset.row ??
        el.dataset.chartSeries ??
        el.dataset.chartBar ??
        el.dataset.chartArc ??
        el.dataset.chartPoint ??
        el.dataset.chartLine ??
        el.dataset.chartName ??
        el.dataset.chartValue ??
        el.dataset.chartDot ??
        el.dataset.chartMark ??
        el.dataset.dotSeries;
      if (id && boxes.has(id) && known.has(boxKey(id))) {
        const list = entityArtwork.get(id) ?? [];
        list.push(el);
        entityArtwork.set(id, list);
      }
      if (id && (boxes.has(id) || groups.has(id)) && !nodes.has(id)) nodes.set(id, el);
    }
    const artwork = drawingSvg.querySelector("svg>g") ?? drawingSvg;
    const written = [...artwork.querySelectorAll<SVGGraphicsElement>("text")];
    for (const [id, entity] of boxes) {
      if (nodes.has(id) || !known.has(boxKey(id))) continue;
      const label = written.find(
        (text) =>
          text.textContent === entity.name &&
          !text.closest("[data-node]") &&
          (diagram.boxes.some((box) => box.id === id) || !text.closest("[data-detail-id]")),
      );
      if (label) nodes.set(id, label);
    }
    const hit = (el: Element, keys: string[], activate = false, focusable = true) => {
      const usable = keys.filter((key) => known.has(key));
      if (!usable.length) return;
      if (!live) parts.set(el, new Set([...(parts.get(el) ?? []), ...usable]));
      if (activate && !el.closest("a[href]")) {
        el.setAttribute("data-dt-hit", usable[0]!);
        el.setAttribute("role", "button");
        (el as SVGElement).style.setProperty("cursor", "pointer");
        if (focusable) el.setAttribute("tabindex", "0");
        el.setAttribute("aria-label", heading(usable[0]!));
      }
    };
    for (const id of boxes.keys())
      if (kind.targets.includes("box")) {
        const node = nodes.get(id);
        if (node) {
          hit(node, [boxKey(id)], true);
          for (const extra of entityArtwork.get(id) ?? [])
            if (extra !== node) hit(extra, [boxKey(id)], true, false);
        }
      }
    if (kind.headings === "distribution") {
      for (const band of drawingSvg.querySelectorAll<SVGElement>("[data-band]")) {
        const keys = edges.filter((e) => e.from + ">" + e.to === band.dataset.band);
        if (!keys.length) continue;
        hit(
          band,
          keys.map((e) => e.key),
          true,
          !bandParts.has(band),
        );
        if (!live) bandParts.set(band, keys[0]!.key);
      }
    }
    for (const id of groups.keys())
      if (kind.targets.includes("group")) {
        const node = nodes.get(id);
        if (node) {
          hit(node, [groupKey(id)], false);
          const label = node.querySelector<SVGGraphicsElement>("[data-region-heading],.dg-bz");
          if (!label) continue;
          hit(label, [groupKey(id)], true);
          const header = label.getBBox?.();
          if (header?.width && header.height && label.hasAttribute("data-region-heading")) {
            const target = doc.createElementNS(svgNS, "rect");
            for (const [name, value] of Object.entries({
              x: header.x,
              y: header.y,
              width: header.width,
              height: header.height,
            }))
              target.setAttribute(name, String(value));
            target.setAttribute("data-dt-group-target", "");
            target.setAttribute("fill", "transparent");
            target.style.setProperty("pointer-events", "all", "important");
            label.prepend(target);
          }
        }
      }
    for (const node of drawingSvg.querySelectorAll("[data-detail-edge-target]"))
      hit(node, [node.getAttribute("data-detail-edge-target")!], true);
    for (const node of drawingSvg.querySelectorAll("[data-detail-related]"))
      hit(node, [boxKey(node.getAttribute("data-detail-related")!)]);
    const firstNode =
      placed.boxes.map((box) => nodes.get(box.id)).find(Boolean) ?? nodes.values().next().value;
    const drawing = firstNode?.closest("svg>g") ?? drawingSvg;
    const matrix = (drawing as SVGGraphicsElement).getScreenCTM?.();
    const point = ([x, y]: readonly number[]) =>
      matrix
        ? { x: (x ?? 0) * matrix.a + matrix.e, y: (y ?? 0) * matrix.d + matrix.f }
        : { x: x ?? 0, y: y ?? 0 };
    const routes = (history?.links ?? (placed.edges.length ? placed.edges : (mapped ?? []))).map(
      (route, i) => ({
        key: history ? "edge:history:" + i : edgeKey(route.step ?? 0, route.event ?? i),
        points: route.points.map(point),
      }),
    );
    if (mapped && !placed.edges.length) routes.forEach((route, i) => (route.key = derived[i]!.key));
    const relatedKeys = (link: string) =>
      link.startsWith("edge:")
        ? [link]
        : edges.filter((edge) => edge.from + ">" + edge.to === link).map((edge) => edge.key);
    for (const part of drawingSvg.querySelectorAll(
      "[data-detail-owner],[data-detail-attachment]",
    )) {
      const owner = part.getAttribute("data-detail-owner");
      const attachment = part.getAttribute("data-detail-attachment");
      if (owner && !live) parts.set(part, new Set([...(parts.get(part) ?? []), boxKey(owner)]));
      if (attachment && !live) parts.set(part, new Set(["attachment:" + attachment]));
    }
    for (const part of drawingSvg.querySelectorAll("[data-detail-owners]")) {
      const owners = JSON.parse(part.getAttribute("data-detail-owners")!) as string[];
      hit(part, owners.map(boxKey), true);
    }
    const distance = (
      p: { x: number; y: number },
      q: { x: number; y: number },
      r: { x: number; y: number },
    ) => {
      const dx = r.x - q.x,
        dy = r.y - q.y;
      const t = Math.max(
        0,
        Math.min(1, ((p.x - q.x) * dx + (p.y - q.y) * dy) / (dx * dx + dy * dy || 1)),
      );
      return Math.hypot(p.x - q.x - dx * t, p.y - q.y - dy * t);
    };
    const pathElements = drawingSvg.querySelectorAll<SVGPathElement>(
      "path.dg-h-wire,path.dg-h-tip,path.dg-wire,path.dg-tip,path.dg-e,path.dg-eh,path.dg-git-l,path.dg-git-cp,path.dg-picture-wire,path[data-pen-shaft],.dg-cy-head path,path[d][data-travel-path], [data-arc] path.dg-cy-edge, [data-arc] path.dg-cy-arc,[data-arc] path.dg-bd-ret,path.dg-tree-l,path.dg-tree-h,path.dg-mind-l1,path.dg-mind-l2,.dg-er-ln path",
    );
    const wireTabs = new Set<string>();
    for (const path of pathElements) {
      if (rendered.layout.presentation && !path.closest("[data-detail-wire]")) continue;
      if (path.closest("defs,mask,clipPath")) continue;
      if (!path.getScreenCTM || !path.getTotalLength) continue;
      const ctm = path.getScreenCTM();
      const length = path.getTotalLength();
      if (!ctm || !length) continue;
      const sample = [0, 0.25, 0.5, 0.75, 1].map((t) =>
        path.getPointAtLength(t * length).matrixTransform(ctm),
      );
      const arc = path.closest("[data-arc]")?.getAttribute("data-arc");
      const candidates = routes
        .map((route) => ({
          key: route.key,
          score: sample.reduce(
            (sum, p) =>
              sum +
              Math.min(
                ...route.points.slice(1).map((end, i) => distance(p, route.points[i]!, end)),
              ),
            0,
          ),
        }))
        .sort((a, b) => a.score - b.score);
      const historyEdge = path.closest("[data-history-edge]")?.getAttribute("data-history-edge");
      const pair =
        path.closest("[data-detail-wire]")?.getAttribute("data-detail-wire") ??
        path.closest("[data-link]")?.getAttribute("data-link");
      const related =
        historyEdge !== null && historyEdge !== undefined
          ? ["edge:history:" + historyEdge]
          : arc || pair
            ? relatedKeys(arc ?? pair!)
            : candidates
                .filter((p) => p.score < 30 && p.score <= candidates[0]!.score + 1)
                .map((p) => p.key);
      const shared = path.closest("[data-links]")?.getAttribute("data-links");
      const usable = (
        shared ? (JSON.parse(shared) as string[]).flatMap(relatedKeys) : related
      ).filter((key) => known.has(key));
      if (!usable.length) continue;
      const tip = path.matches(
        ".dg-h-tip,.dg-tip,.dg-eh,.dg-cy-head path,.dg-picture-wire:not([data-picture-wire]),.dg-tree-h,[data-end]",
      );
      if (!live) {
        const group = path.closest("[data-detail-wire]");
        if (rendered.layout.presentation && group) hit(group, usable);
        hit(path, usable);
        const blocked =
          path.hasAttribute("data-blocked-wire") ||
          usable.every((key) => {
            const edge = edgeByKey.get(key);
            if (!edge) return false;
            return (
              rendered.layout.edges.some(
                (part) =>
                  part.step === edge.step && part.event === edge.event && part.color === "rose",
              ) ||
              (edge.step < 0 &&
                diagram.boxes.some((box) => box.id === edge.to && box.color === "rose"))
            );
          });
        glowPaths.push({
          path,
          keys: usable,
          tip,
          blocked,
          preserveWeight:
            kind.preserveWireWeights &&
            usable.some((key) => edgeByKey.get(key)?.movement === "money"),
        });
      }
      const target = doc.createElementNS(svgNS, "path");
      target.setAttribute("d", path.getAttribute("d") ?? "");
      target.setAttribute("data-dt-wire-target", "");
      if (
        historyEdge !== null &&
        historyEdge !== undefined &&
        history?.links[Number(historyEdge)]?.kind === "copy"
      )
        target.setAttribute("data-dt-dashed-target", "");
      const transform = path.getAttribute("transform");
      if (transform) target.setAttribute("transform", transform);
      path.after(target);
      hit(target, usable, true, !wireTabs.has(usable[0]!));
      wireTabs.add(usable[0]!);
    }
    for (const edge of placed.edges) {
      const key = edgeKey(edge.step, edge.event);
      if (!known.has(key) || wireTabs.has(key) || edge.points.length < 2) continue;
      const target = doc.createElementNS(svgNS, "path");
      target.setAttribute(
        "d",
        edge.points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(""),
      );
      target.setAttribute("data-dt-wire-target", "");
      drawing.append(target);
      hit(target, [key], true);
      wireTabs.add(key);
    }
    // 線の分かれ目の点は、通る線のどれかが光る時に一緒に光る
    for (const dot of drawingSvg.querySelectorAll("[data-fork]")) {
      const pairs = dot.closest("[data-links]")?.getAttribute("data-links");
      const keys = pairs ? (JSON.parse(pairs) as string[]).flatMap(relatedKeys) : [];
      hit(dot, keys);
      if (!live) for (const key of keys) glowNumbers.push({ element: dot, number: 0, key });
    }
    for (const node of drawingSvg.querySelectorAll("[data-detail-wire],[data-arc]")) {
      const link = node.getAttribute("data-detail-wire") ?? node.getAttribute("data-arc")!;
      hit(node, relatedKeys(link));
    }
    if (!live)
      for (const marker of drawingSvg.querySelectorAll("[data-picture-number]")) {
        const owner = marker.closest("[data-detail-wire],[data-detail-edge-target]");
        const relation =
          owner?.getAttribute("data-detail-wire") ?? owner?.getAttribute("data-detail-edge-target");
        if (!relation) continue;
        const keys = relatedKeys(relation);
        hit(marker, keys);
        for (const key of keys)
          glowNumbers.push({ element: marker, number: Number(marker.textContent), key });
      }
    // 始まりと終わりの印は、そこを通る線と一緒に薄くする
    const marks = kind.sparePaths
      ? [...drawingSvg.querySelectorAll('g[data-end="start"],g[data-end="finish"]')]
      : [];
    for (const [i, end] of placed.ends.entries())
      if (marks[i])
        hit(
          marks[i],
          edges
            .filter((edge) =>
              end.kind === "start"
                ? edge.from === "start"
                : edge.to === "finish" && (!end.box || edge.from === end.box),
            )
            .map((edge) => edge.key),
        );
    for (const path of drawingSvg.querySelectorAll("[data-path]")) {
      const [from, to] = (path.getAttribute("data-path") ?? "").split("->");
      const key = spare.find((edge) => edge.from === from && edge.to === to)?.key;
      const line = path.querySelector<SVGPathElement>(".dg-path");
      if (!key || !known.has(key) || !line) {
        hit(path, [boxKey(from ?? ""), boxKey(to ?? "")]);
        continue;
      }
      hit(path, [key]);
      if (!live)
        for (const part of path.querySelectorAll<SVGPathElement>(".dg-path,.dg-path-h"))
          glowPaths.push({
            path: part,
            keys: [key],
            tip: part.matches(".dg-path-h"),
            blocked: false,
            preserveWeight: false,
          });
      const target = doc.createElementNS(svgNS, "path");
      target.setAttribute("d", line.getAttribute("d") ?? "");
      target.setAttribute("data-dt-wire-target", "");
      line.after(target);
      hit(target, [key], true);
    }
    const captions = [
      ...drawingSvg.querySelectorAll<SVGTextElement>(".dg-cap text, text.dg-le, text.dg-lj"),
    ];
    for (const label of placed.labels) {
      const p = point([label.x + label.w / 2, label.y + label.h / 2]);
      const rank = (el: SVGTextElement) => {
        const r = el.getBoundingClientRect();
        return Math.hypot(r.x + r.width / 2 - p.x, r.y + r.height / 2 - p.y);
      };
      const ranked = captions
        .filter((el) => el.textContent?.replace(/\s/gu, "") === label.text.replace(/\s/gu, ""))
        .sort((a, b) => rank(a) - rank(b));
      const match = ranked[0];
      if (match) {
        captions.splice(captions.indexOf(match), 1);
        const key = edgeKey(label.step, label.event);
        if (!live) captionParts.set(key, match);
        hit(match.closest(".dg-cap") ?? match, [key], true);
      }
    }
    const serial = [...drawingSvg.querySelectorAll("[data-serial-number]")];
    if (kind.serial) {
      const unit = READER_LOOK.type.unit;
      const { diameter, type, stroke, gap } = READER_LOOK.parts.number;
      const put = (edge: (typeof numberedEdges)[number], x: number, y: number) => {
        const temp = doc.createElementNS(svgNS, "g");
        temp.innerHTML = drawImageNumber(
          { value: edge.number, at: [x - (diameter / 2 + gap) / unit, y] },
          {
            ...HAND_DRAWING.imageNumber,
            radius: diameter / 2 / unit,
            size: type / unit,
            stroke: stroke / unit,
          },
        );
        const el = temp.firstElementChild!;
        drawing.append(el);
        hit(el, [edge.key], true);
        glowNumbers.push({ element: el, number: edge.number, key: edge.key });
      };
      for (const item of placed.labels) {
        const edge = numberedEdges.find(
          (candidate) => candidate.key === edgeKey(item.step, item.event),
        );
        if (!edge || live || serial.length) continue;
        // 字の幅は並びの計算の物を使う。書体が読み込まれる前に測ると、丸が字から離れる
        put(edge, item.x + LOOK.label.padX, item.y + item.h / 2);
      }
      for (const action of placed.actions) {
        const chips = drawingSvg.querySelectorAll(`[data-act="${action.step}/${action.event}"]`);
        const edge = numberedEdges.find(
          (candidate) => candidate.key === edgeKey(action.step, action.event),
        );
        if (edge) for (const [i, el] of chips.entries()) hit(el, [edge.key], true, i === 0);
        const life = placed.lifelines.find((line) => line.id === action.box);
        if (edge && !live && !serial.length)
          put(
            edge,
            life ? life.x + (diameter / 2 + gap) / unit : action.x,
            action.y + action.h / 2,
          );
      }
      for (const el of serial) {
        const [step, event] = el.getAttribute("data-serial-number")!.split("/").map(Number);
        const edge = numberedEdges.find(({ key }) => key === edgeKey(step!, event!));
        if (!edge) continue;
        hit(el, [edge.key], true);
        if (!live) glowNumbers.push({ element: el, number: edge.number, key: edge.key });
      }
    }
    const numberEls = [
      ...drawingSvg.querySelectorAll('[data-dragon="image-number"]:not([data-serial-number])'),
    ];
    for (const [i, marker] of (placed.imageNumbers ?? []).entries()) {
      const el = numberEls[i];
      if (!el) continue;
      const key = marker.box
        ? boxKey(marker.box)
        : marker.edge
          ? edgeKey(marker.edge.step, marker.edge.event)
          : edges.find((e) => e.step === marker.value - 1)?.key;
      if (key) hit(el, [key], true);
      if (!live)
        glowNumbers.push({
          element: el,
          number: marker.value,
          ...(key?.startsWith("edge:") ? { key } : {}),
        });
    }
    if (!live && !numberEls.length && numbering) {
      const set =
        numbering === "ordered-box"
          ? layout.boxes.map((box, i) => ({
              key: boxKey(box.id),
              number: i + 1,
              x: box.x + 3,
              y: box.y + 3,
            }))
          : layout.labels.map((label) => ({
              key: edgeKey(label.step, label.event),
              number: label.step + 1,
              x: label.x - 8,
              y: label.y + label.h / 2,
            }));
      for (const marker of set) {
        const el = doc.createElementNS(svgNS, "g");
        el.setAttribute("data-dt-badge", "");
        el.setAttribute("transform", `translate(${marker.x} ${marker.y})`);
        el.innerHTML =
          '<rect x="-9" y="-9" width="18" height="18" rx="9"/><text text-anchor="middle" dominant-baseline="central">' +
          marker.number +
          "</text>";
        drawing.append(el);
        hit(el, [marker.key], true);
        glowNumbers.push({
          element: el,
          number: marker.number,
          ...(marker.key.startsWith("edge:") ? { key: marker.key } : {}),
        });
      }
    }
    if (live && numbering !== "edge-step" && root.hasAttribute("data-reader-replay")) return nodes;
    const paintStamp = (id: string, tag: string, row = 0) => {
      const node = nodes.get(id);
      const outline = node?.querySelector<SVGGraphicsElement>(".dg-st");
      if (!node || !outline) return;
      const box = outline.getBBox();
      const stamp = READER_LOOK.parts.stamp;
      const units = rendered.layout.readerTypography
        ? READER_LOOK.type.unit
        : kind.headings === "places" ||
            (kind.headings === "procedures" && !svg.querySelector("[data-node]"))
          ? 1
          : READER_LOOK.type.unit;
      const compact = rendered.svg.includes("data-reader-parts");
      const h = compact ? stamp.height / units : 21;
      const type = compact ? stamp.type / units : 16;
      const width = tag ? Math.max(h, [...tag].length * type + (2 * stamp.padding) / units) : h;
      const el = doc.createElementNS(svgNS, "g");
      el.setAttribute("data-dt-badge", "");
      const rise = compact ? stamp.rise / units : 8;
      el.setAttribute(
        "transform",
        `translate(${box.x + box.width - width * (kind.insetStamp ? 1 : 0.8)} ${box.y - rise - row * (h + DETAIL_MENU.resultGap / units)})`,
      );
      if (tag) el.setAttribute("data-stamped", "");
      el.innerHTML =
        `<rect width="${width}" height="${h}" rx="${compact ? stamp.radius / units : 5}"/>` +
        (tag
          ? `<text x="${width / 2}" y="${h / 2}" text-anchor="middle" dominant-baseline="central" style="font-size:${type}px">${esc(tag)}</text>`
          : `<path transform="scale(${h / 21})" d="M6 4h6l3 3v10H6zM12 4v4h3m-6 3h3m-3 3h3"/>`);
      node.append(el);
      if (kind.resultsOnArrival && !live && !timeline) el.setAttribute("data-dt-result", "");
      else hit(el, [boxKey(id)], true);
      return el;
    };
    if (!timeline) {
      if (kind.resultsOnArrival) placeResult = paintStamp;
      else for (const [id, tag] of stamps) paintStamp(id, tag);
      return nodes;
    }
    const rules: string[] = [];
    const at = (step: number, id: string) => {
      const arrival = timeline.edges.filter(
        (time) =>
          time.step === step &&
          placed.edges.some(
            (edge) => edge.step === step && edge.event === time.event && edge.to === id,
          ),
      );
      return Math.max(
        timeline.steps[step]?.start ?? 0,
        ...arrival.map((time) => time.drawn),
        ...timeline.events
          .filter(
            (time) =>
              time.step === step && diagram.steps[step]?.events[time.event]?.type === "action",
          )
          .map((time) => time.at),
      );
    };
    const pct = (t: number) => Math.max(0, Math.min(100, (t / timeline.total) * 100));
    for (const [id, steps] of stampSteps) {
      for (const [i, { step, tag }] of steps.entries()) {
        const el = paintStamp(id, tag);
        if (!el) continue;
        const start = at(step, id);
        const next = steps[i + 1];
        const name = `${drawingSvg.classList[1]}-stamp-${rules.length}`;
        const end = next ? `${pct(at(next.step, id))}%{opacity:0;visibility:hidden}` : "";
        const last = next ? "opacity:0;visibility:hidden" : "opacity:1;visibility:visible";
        rules.push(
          `@keyframes ${name}{0%{opacity:0;visibility:hidden}${pct(start)}%{opacity:1;visibility:visible}${end}100%{${last}}}`,
        );
        el.classList.add("dg-a");
        el.style.cssText = `animation-name:${name};animation-timing-function:step-end;animation-fill-mode:both`;
      }
    }
    if (rules.length) {
      drawingSvg.setAttribute("data-dt-live-stamps", "");
      const style = doc.createElementNS(svgNS, "style");
      style.textContent = rules.join("");
      drawingSvg.prepend(style);
    }
    return nodes;
  };
  const nodes = bind(svg, layout);
  const results = new Map<string, Element[]>();
  const shownStages = new Set<number>();
  const glow = detailGlow(win, glowPaths, glowNumbers, {
    clear() {
      for (const badges of results.values()) for (const badge of badges) badge.remove();
      results.clear();
      shownStages.clear();
    },
    arrive(batch, selected, reduced) {
      if (!placeResult) return;
      const steps = new Set(batch.map(({ key }) => edgeByKey.get(key)?.step));
      for (const { owner, step } of arrivalEntries) {
        if (!steps.has(step) || shownStages.has(step)) continue;
        const ownerEdges = selected.filter(
          ({ key, to }) => to === owner && edgeByKey.get(key)?.step === step,
        );
        if (ownerEdges.length && !batch.some((edge) => ownerEdges.includes(edge))) continue;
        const badges = results.get(owner) ?? [];
        const tags =
          diagram.steps[step]?.events.flatMap((event) =>
            event.type === "strip" && event.tag ? [event.tag] : [],
          ) ?? [];
        for (const tag of tags) {
          const badge = placeResult(owner, tag, badges.length);
          if (!badge) continue;
          badges.push(badge);
          if (!reduced) {
            badge.animate(
              [
                {
                  opacity: 0,
                  scale: DETAIL_MENU.resultScale,
                  transformOrigin: "center",
                  transformBox: "fill-box",
                },
                { opacity: 1, scale: 1, transformOrigin: "center", transformBox: "fill-box" },
              ],
              { duration: DETAIL_MENU.resultMs },
            );
          }
        }
        shownStages.add(step);
        results.set(owner, badges);
      }
    },
  });
  const icons = new Map<string, string>();
  const namedIcons = new Map<string, SVGGraphicsElement>();
  for (const path of svg.querySelectorAll<SVGGraphicsElement>("[data-detail-id] .dg-gl")) {
    const id = path.closest("[data-detail-id]")?.getAttribute("data-detail-id");
    if (id && !namedIcons.has(id)) namedIcons.set(id, path);
  }
  for (const [id, node] of nodes) {
    const path = node.querySelector<SVGGraphicsElement>(".dg-gl") ?? namedIcons.get(id);
    const d = path?.getAttribute("d");
    if (!d || !path?.getBBox) continue;
    const r = path.getBBox();
    const color = win.getComputedStyle(path).stroke;
    if (r.width || r.height)
      icons.set(
        id,
        `<svg viewBox="${r.x - 3} ${r.y - 3} ${r.width + 6} ${r.height + 6}" aria-hidden="true"><path d="${esc(d)}" fill="none" stroke="${esc(color === "none" ? "var(--ink)" : color)}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      );
  }

  // 記録は丸の記号を絵の代わりにし、題と札には一言を書く
  for (const { id } of history?.commits ?? []) {
    const circle = nodes.get(id)?.querySelector(".dg-git-c");
    if (!circle) continue;
    const { fill, stroke } = win.getComputedStyle(circle);
    icons.set(
      id,
      `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="1.4"/><text x="12" y="12" text-anchor="middle" dominant-baseline="central" fill="var(--ink)" font-size="${id.length > 2 ? 8 : id.length > 1 ? 11 : 13}">${esc(id)}</text></svg>`,
    );
  }

  const peer = (id: string, label?: string) => {
    const box = boxes.get(id);
    return box
      ? `<button type="button" class="dg-detail-chip" data-peer="${esc(boxKey(id))}">${icons.get(id) ?? ""}<span>${esc(label ?? commitOf(id)?.note ?? box.name)}</span></button>`
      : "";
  };
  /** 押せない名前の札 */
  const peerless = (names: string[]) =>
    names.length
      ? `<div class="dg-detail-peers">${names.map((name) => `<span class="dg-detail-info-chip">${esc(name)}</span>`).join("")}</div>`
      : "";
  const peers = (ids: string[], qualify = false) =>
    ids.length
      ? `<div class="dg-detail-peers">${[...new Set(ids)].map((id) => peer(id, qualify ? peerName(id) : undefined)).join("")}</div>`
      : "";
  const fieldText = (field: { value: string; tag?: string }) =>
    [field.value, field.tag === field.value && kind.resultsOnArrival ? undefined : field.tag]
      .filter(Boolean)
      .join(" ");
  const stageStatus = (stage: ReturnType<typeof progress>[number]): string => {
    if (!stage.status) return "";
    const { name, value, tag } = stage.status;
    const state = kind.resultsOnArrival && /^(?:状態|status)$/iu.test(name);
    const valueText = state ? value || tag || "" : fieldText(stage.status);
    return `${stage.labelStatus && !state ? name + " " : ""}${valueText}`;
  };
  const track = (target: DetailTarget) => {
    const stages = progress(diagram, target, kind.resultsOnArrival);
    if (!stages.length) return "";
    // 今回は通らない道でしかつながらない物は、どの段にも関わらない
    if (target.kind === "box") {
      const ways = edges.filter((edge) => edge.from === target.id || edge.to === target.id);
      if (ways.length && ways.every((edge) => spare.includes(edge))) return "";
    }
    return section(
      diagram.strip ? words.progress : lang === "ja" ? "進み具合" : "Progress",
      `<ol class="dg-detail-track"${kind.resultsOnArrival ? ' data-arrival-track=""' : ""}>${stages
        .map(
          (stage) =>
            `<li${stage.here ? " data-here" : ""}><span class="dg-detail-num">${stage.step + 1}</span><div><div class="dg-detail-line"><b>${esc(stage.title)}</b>${
              stage.status
                ? `<span class="dg-detail-status"${kind.resultsOnArrival ? ' data-track-status=""' : ""}>${esc(stageStatus(stage))}</span>`
                : ""
            }</div>${paragraphs(
              stage.text,
            )}${stage.state.length || stage.values.length ? `<div class="dg-detail-fields">${stage.state.map((value) => `<span class="dg-detail-pair"><span>${lang === "ja" ? "状態" : "State"}</span><span>${esc(value)}</span></span>`).join("")}${stage.values.map((f) => `<span class="dg-detail-pair"><span>${esc(f.name)}</span><span>${esc(fieldText(f))}</span></span>`).join("")}</div>` : ""}</div></li>`,
        )
        .join("")}</ol>`,
    );
  };
  const serialTrack = (target: DetailTarget) => {
    if (!kind.serial || !numberedEdges.length) return "";
    const stages = new Map(progress(diagram, target).map((stage) => [stage.step, stage]));
    return section(
      words.exchanges,
      `<ol class="dg-detail-track">${numberedEdges
        .map((edge, i) => {
          const stage =
            numberedEdges[i + 1]?.step === edge.step ? undefined : stages.get(edge.step);
          const current =
            target.kind === "box"
              ? edge.from === target.id || edge.to === target.id
              : target.kind === "edge" && edge.step === target.step && edge.event === target.event;
          return `<li${current ? " data-here" : ""}><span class="dg-detail-num">${edge.number}</span><div><div class="dg-detail-line"><b>${esc(edge.label ?? diagram.steps[edge.step]?.title ?? "")}</b>${stage?.status ? `<span class="dg-detail-status">${esc(fieldText(stage.status))}</span>` : ""}</div>${stage?.values.length ? `<div class="dg-detail-fields">${stage.values.map((f) => `<span class="dg-detail-pair"><span>${esc(f.name)}</span><span>${esc(fieldText(f))}</span></span>`).join("")}</div>` : ""}</div></li>`;
        })
        .join("")}</ol>`,
    );
  };
  const content = (key: string, target: DetailTarget) => {
    const icon = target.kind === "box" ? icons.get(target.id) : undefined;
    const places = DETAIL_PLACES.map(
      (place) =>
        `<button type="button" data-menu-place="${place}"><svg viewBox="0 0 24 24" aria-hidden="true">${PLACE_ICONS[place]}</svg>${words.place[place]}</button>`,
    ).join("");
    const head = `<div class="dg-detail-bar"><div class="dg-detail-places" role="group" aria-label="${words.placeLabel}">${places}</div><button type="button" class="dg-detail-close" aria-label="${words.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><header class="dg-detail-head">${icon ? `<span class="dg-detail-icon">${icon}</span>` : ""}<h2>${esc(heading(key))}</h2></header>`;
    if (target.kind === "box") {
      const item = boxes.get(target.id);
      const factsHere = facts.get(target.id);
      const incoming = edges.filter((e) => e.to === target.id && !e.action);
      const outgoing = edges.filter((e) => e.from === target.id && !e.action);
      const upper =
        kind.headings === "hierarchy" ? outgoing.map((e) => e.to) : incoming.map((e) => e.from);
      const lower =
        kind.headings === "hierarchy" ? incoming.map((e) => e.from) : outgoing.map((e) => e.to);
      const rows = (lines: typeof edges, other: "from" | "to") =>
        lines
          .map((edge) => {
            const id = edge[other];
            const terminal = terminalName(id);
            const shown = terminal
              ? `<span>${terminal}</span>`
              : peer(id, kind.headings === "records" ? peerName(id) : undefined);
            return `<div class="dg-detail-relation">${edge.label ? `<span class="dg-detail-status dg-detail-amount">${esc(edge.label)}</span>` : ""}${shown}</div>`;
          })
          .join("");
      const choice = questions.has(target.id);
      const commit = history?.commits.find((c) => c.id === target.id);
      const description =
        about.get(target.id) ??
        about.get(item?.name ?? "") ??
        (kind.headings === "places" ? "" : (factsHere?.note ?? item?.note ?? ""));
      const fields = factsHere?.fields ?? [];
      const contentLabel =
        kind.headings === "beforeAfter"
          ? lang === "ja"
            ? "比較内容"
            : "Comparison"
          : lang === "ja"
            ? "内容"
            : "Details";
      const countLabel = lang === "ja" ? "値" : "Amount";
      // 値が1つだけの時は、見出しと同じ事を言う行の名前を出さない
      const lone = lang === "ja" ? "値" : "Count";
      const numeric = (value: string) => /^[+−-]?\d/u.test(value.trim());
      const descriptiveValue =
        (kind.headings === "ranges" || kind.headings === "beforeAfter") &&
        (fields.length
          ? !fields.every(({ value }) => numeric(value))
          : item?.value !== undefined && !numeric(item.value));
      const valueHeading = descriptiveValue
        ? contentLabel
        : (factsHere?.fieldsHeading ?? fieldsHeading);
      const fieldName = (name: string) =>
        descriptiveValue && name === countLabel ? contentLabel : name;
      const arranged = section(
        valueHeading,
        fields.length === 1 && [valueHeading, countLabel, lone].includes(fieldName(fields[0]!.name))
          ? paragraphs(fields[0]!.value, true)
          : fields.length
            ? `<div class="dg-detail-value-rows">${fields
                .map((f) => `<span>${esc(fieldName(f.name))}</span><span>${esc(f.value)}</span>`)
                .join("")}</div>`
            : "",
      );
      const neighbors =
        factsHere?.neighbors
          ?.map((group) => section(group.heading, peers(group.ids, kind.headings === "records")))
          .join("") ?? "";
      const related =
        factsHere?.related
          ?.map((group) =>
            section(
              group.heading,
              group.rows
                .map(
                  ({ id, label }) =>
                    `<div class="dg-detail-relation"><span class="dg-detail-status">${esc(label)}</span>${peer(id)}</div>`,
                )
                .join(""),
            ),
          )
          .join("") ?? "";
      // 番号の札は、図の中の札と同じ色で塗る
      const columns = factsHere?.columns?.length
        ? section(
            words.columns,
            `<div class="dg-detail-items">${factsHere.columns
              .map((column) => {
                const chip = svg.querySelector(`[data-value="${CSS.escape(column.id)}"] .dg-er-id`);
                const face = chip ? ` style="background:${win.getComputedStyle(chip).fill}"` : "";
                return `<div class="dg-detail-item"><button type="button" data-peer="${esc(boxKey(column.id))}">${icons.get(column.id) ?? "<i></i>"}<span>${esc(column.name)}</span><span class="dg-detail-item-value"${face}>${esc(column.value)}</span></button>${column.note ? `<div>${paragraphs(column.note, true)}</div>` : ""}</div>`;
              })
              .join("")}</div>`,
          )
        : "";
      const stages = factsHere?.stages;
      const travel = stages?.length
        ? section(
            factsHere?.stageHeading ?? (lang === "ja" ? "移動履歴" : "History"),
            `<ol class="dg-detail-track"${transactions ? ' data-event-track=""' : ""}>${stages.map((s) => `<li><span class="dg-detail-num">${s.number ?? s.step + 1}</span><div class="dg-detail-line">${esc(s.name)}</div></li>`).join("")}</ol>`,
          )
        : "";
      const profile = factsHere?.peers
        ? section(
            kind.headings === "records" ? words.reference : to,
            peers(factsHere.peers, kind.headings === "records"),
          )
        : "";
      const subject =
        kind.headings === "records" && target.id.includes(".")
          ? words.field
          : (kind.headings === "period" || kind.headings === "schedule") &&
              diagram.time?.points?.some((p) => p.id === target.id)
            ? words.milestone
            : does;
      if (kind.headings === "pairing" || kind.headings === "connections") {
        const equal = [...incoming, ...outgoing].sort(
          (a, b) =>
            (Number.parseFloat(b.label ?? "") || 0) - (Number.parseFloat(a.label ?? "") || 0),
        );
        const linked = equal.map((e) => ({ e, id: e.from === target.id ? e.to : e.from }));
        const region = diagram.boxes.find((box) => box.id === linked[0]?.id)?.region;
        const caption =
          kind.headings === "pairing"
            ? (diagram.regions?.find((r) => r.id === region)?.name ?? to)
            : to;
        const group =
          kind.headings === "connections" && item?.region
            ? groups.get(item.region)?.name
            : undefined;
        return (
          head +
          section(subject, paragraphs(description, true)) +
          extra(target.id, item?.name) +
          section(words.group, group ? paragraphs(group, true) : "") +
          section(
            caption,
            kind.headings === "pairing"
              ? peers(linked.map((e) => e.id))
              : linked
                  .map(
                    ({ e, id }) =>
                      `<div class="dg-detail-relation"><span class="dg-detail-status">${esc(e.label ?? "")}</span>${peer(id)}</div>`,
                  )
                  .join(""),
          )
        );
      }
      if (branches.has(target.id))
        return (
          head +
          section(words.lane, paragraphs(description, true)) +
          extra(target.id, item?.name) +
          section(
            words.branchFrom,
            peers(
              edges
                .filter((e) => opensBranch(e) && commitOf(e.to)?.branch === target.id)
                .map((e) => e.from),
            ),
          ) +
          section(
            words.branchRecords,
            peers(history?.commits.filter((c) => c.branch === target.id).map((c) => c.id) ?? []),
          ) +
          section(
            words.branchTo,
            peers(
              edges
                .filter(
                  (e) =>
                    !opensBranch(e) &&
                    !copies.has(e.key) &&
                    commitOf(e.from)?.branch === target.id &&
                    commitOf(e.to)?.branch !== target.id,
                )
                .map((e) => e.to),
            ),
          ) +
          section(
            words.copiedTo,
            peers(
              edges
                .filter((e) => copies.has(e.key) && commitOf(e.from)?.branch === target.id)
                .map((e) => e.to),
            ),
          )
        );
      if (commit)
        return (
          head +
          section(
            does,
            paragraphs(
              about.get(target.id) ?? (diagram.steps[commit.step]?.body || description),
              true,
            ),
          ) +
          section(
            words.recordState,
            commit.orphan === undefined ? "" : paragraphs(words.unused, true),
          ) +
          extra(target.id, item?.name) +
          section(
            words.version,
            peerless(
              commit.pills?.filter((one) => one.kind === "tag").map((one) => one.text) ?? [],
            ),
          ) +
          section(words.branch, peer(commit.branch)) +
          section(
            from,
            peers(
              incoming
                .filter((e) => !branches.has(e.from) && !copies.has(e.key))
                .map((e) => e.from),
            ),
          ) +
          section(
            to,
            peers(
              outgoing.filter((e) => !branches.has(e.to) && !copies.has(e.key)).map((e) => e.to),
            ),
          ) +
          section(
            words.copiedFrom,
            peers(incoming.filter((e) => copies.has(e.key)).map((e) => e.from)),
          ) +
          section(
            words.copiedTo,
            peers(outgoing.filter((e) => copies.has(e.key)).map((e) => e.to)),
          ) +
          section(
            words.call,
            diagram.steps[commit.step]?.code
              ? `<pre class="dg-detail-code">${esc(diagram.steps[commit.step]!.code!)}</pre>`
              : "",
          )
        );
      if (transactions)
        return (
          head +
          section(subject, paragraphs(description, true)) +
          extra(target.id, item?.name) +
          section(
            words.requestedBy,
            peers(incoming.filter((e) => e.movement === "request").map((e) => e.from)),
          ) +
          section(
            words.requestedFrom,
            peers(outgoing.filter((e) => e.movement === "request").map((e) => e.to)),
          ) +
          section(
            from,
            rows(
              incoming.filter((e) => e.movement === "money"),
              "from",
            ),
          ) +
          section(
            to,
            rows(
              outgoing.filter((e) => e.movement === "money"),
              "to",
            ),
          ) +
          arranged +
          travel
        );
      return (
        head +
        section(
          choice ? words.question[0] : (factsHere?.heading ?? subject),
          paragraphs(description, true),
        ) +
        extra(target.id, item?.name) +
        (factsHere?.relationRows === "off"
          ? ""
          : section(
              choice ? words.question[1] : from,
              factsHere?.relationRows === "amounts" ||
                (!choice && kind.headings === "flow") ||
                kind.headings === "state" ||
                kind.headings === "distribution"
                ? rows(incoming, "from")
                : peers(upper, kind.headings === "records"),
            ) +
            section(
              choice ? words.question[2] : to,
              factsHere?.relationRows === "amounts" ||
                choice ||
                kind.headings === "state" ||
                kind.headings === "distribution"
                ? rows(outgoing, "to")
                : peers(lower, kind.headings === "records"),
            )) +
        (item?.value === undefined || fields.length
          ? ""
          : section(
              valueHeading,
              `<div class="dg-detail-relation"><span>${esc(item.name)}</span><span>${esc(item.value)}</span></div>`,
            )) +
        arranged +
        columns +
        neighbors +
        related +
        travel +
        profile +
        (kind.serial ? serialTrack(target) : track(target))
      );
    }
    if (target.kind === "group")
      return (
        head +
        section(
          does,
          paragraphs(
            [
              ...new Set(
                [
                  nodes.get(target.id)?.querySelector(".dg-bx")
                    ? undefined
                    : groups.get(target.id)?.note,
                  about.get(target.id),
                ].filter(Boolean),
              ),
            ].join("。"),
            true,
          ),
        ) +
        extra(target.id, groups.get(target.id)?.name) +
        section(
          words.contents,
          peers(diagram.boxes.filter((box) => box.region === target.id).map((box) => box.id)),
        )
      );
    const edge = edgeByKey.get(key);
    if (!edge) return head;
    const request = edge.movement === "request";
    const code = transactions ? edge.code : (edge.code ?? diagram.steps[target.step]?.code);
    const description = edge.description || about.get(edge.from + "->" + edge.to);
    const stepBody = diagram.steps[edge.step]?.body ?? "";
    const edgeHeading = edge.action
      ? words.action
      : kind.headings === "state"
        ? words.change
        : request
          ? words.request
          : words.transfer;
    const linking = facts.get(edge.from)?.links?.find(({ to }) => to === edge.to)?.text;
    // 段に書いていない結びは、段の説明を持たない
    const hasStep =
      !linking ||
      diagram.steps[edge.step]?.events.some(
        (event) => event.type === "edge" && event.from === edge.from && event.to === edge.to,
      );
    const body = description || (hasStep ? stepBody : "");
    const descriptionHeading = RELATION_HEADINGS.has(kind.headings)
      ? does
      : body
        ? words.event
        : edgeHeading;
    return (
      head +
      `<div class="dg-detail-peers">${peer(edge.from, kind.headings === "records" ? peerName(edge.from) : undefined)}${edge.action && edge.from === edge.to ? "" : `<span aria-hidden="true">→</span>${peer(edge.to, kind.headings === "records" ? peerName(edge.to) : undefined)}`}</div>` +
      section(words.linking, paragraphs(linking ?? "", true)) +
      section(descriptionHeading, paragraphs(body || (request ? heading(key) : ""), true)) +
      section(words.call, code ? `<pre class="dg-detail-code">${esc(code)}</pre>` : "") +
      extra(edge.from + "->" + edge.to) +
      (kind.serial ? serialTrack(target) : spare.includes(edge) ? "" : track(target))
    );
  };
  let selection: string | undefined;
  let anchor: Element | undefined;
  let returnFocus: Element | undefined;
  let openedByKey = false;
  const overviewTarget = (key: string) =>
    [...svg.querySelectorAll("[data-dt-hit]")].find((el) => el.getAttribute("data-dt-hit") === key);
  const original = new Map<SVGElement, string>();
  const ringCenter = [
    '.dg-ch-focus-label,[data-mirror="name"] text',
    '.dg-ch-focus-number[data-chart-maximum],[data-mirror="share"] text',
  ].map((selector) => {
    const text = svg.querySelector(selector);
    return { text, original: text?.textContent ?? "" };
  });
  const checks: number[] = [];
  const reset = () => {
    checks.splice(0).forEach((timer) => win.clearTimeout(timer));
    for (const el of svg.querySelectorAll(
      "[data-dt-trace],[data-dt-selected-art],[data-dt-card-lit]",
    )) {
      el.removeAttribute("data-dt-trace");
      el.removeAttribute("data-dt-selected-art");
      el.removeAttribute("data-dt-card-lit");
    }
    for (const el of svg.querySelectorAll("[data-dt-selected-outline]"))
      el.removeAttribute("data-dt-selected-outline");
    glow.clear();
    for (const el of svg.querySelectorAll("[data-dt-owned-number]"))
      el.removeAttribute("data-dt-owned-number");
    svg.querySelector("[data-dt-active-outline]")?.removeAttribute("data-dt-active-outline");
    for (const [el, css] of original) {
      if (css) el.setAttribute("style", css);
      else el.removeAttribute("style");
    }
    original.clear();
    for (const { text, original } of ringCenter)
      if (text && text.textContent !== original) text.textContent = original;
    for (const band of bandParts.keys()) band.removeAttribute("data-dt-band-lit");
    for (const caption of captionParts.values()) caption.removeAttribute("data-dt-caption-lit");
    svg.querySelector("[data-dt-active]")?.removeAttribute("data-dt-active");
  };
  const fit = () => {
    const clipped = root.hasAttribute("data-detail-clipped");
    const narrow = pan?.fit();
    const mode = narrow
      ? "below"
      : detailMenuPreference(win, placement ?? diagram.menu ?? "auto", clipped);
    const available = narrow ? ["below"] : availableDetailPlaces(win.innerWidth, clipped);
    panel.toggleAttribute("data-one-place", available.length === 1);
    panel.style.setProperty(
      "--dt-inside-height",
      Math.max(0, view.offsetHeight - DETAIL_MENU.shift * 2) + "px",
    );
    for (const button of panel.querySelectorAll<HTMLButtonElement>("[data-menu-place]")) {
      const place = button.dataset.menuPlace;
      button.hidden = !isDetailPlace(place) || !available.includes(place);
      button.setAttribute("aria-pressed", String(place === mode));
    }
    host.dataset.place = mode;
    const columns = mode === "below" && view.clientWidth > DETAIL_MENU.narrow;
    host.toggleAttribute("data-columns", columns);
    const track = panel.querySelector<HTMLElement>(".dg-detail-track");
    track?.toggleAttribute(
      "data-horizontal",
      columns && track.clientWidth >= track.childElementCount * DETAIL_MENU.trackMin,
    );
    if (mode === "right") {
      const width = Math.min(
        win.innerWidth - DETAIL_MENU.margin * 2,
        root.clientWidth + DETAIL_MENU.width + DETAIL_MENU.sideGap,
        DETAIL_MENU.figure + DETAIL_MENU.width + DETAIL_MENU.sideGap,
      );
      host.style.setProperty("--dt-row-width", Math.max(0, width) + "px");
    }
    fitAsyncWires(svg);
    glow.resize();
    const titleWraps = (title: Element) => {
      const range = doc.createRange();
      range.selectNodeContents(title);
      return (range.getClientRects?.().length ?? 0) > 1;
    };
    if (
      track?.hasAttribute("data-arrival-track") &&
      track.hasAttribute("data-horizontal") &&
      [...track.querySelectorAll(".dg-detail-line > b")].some(titleWraps)
    ) {
      track.removeAttribute("data-horizontal");
    }
    for (const status of panel.querySelectorAll<HTMLElement>("[data-track-status]")) {
      const row = status.parentElement!;
      row.removeAttribute("data-stacked-status");
      const title = row.querySelector("b");
      row.toggleAttribute(
        "data-stacked-status",
        status.scrollWidth > status.clientWidth + 1 || Boolean(title && titleWraps(title)),
      );
    }
    const selected = selection && known.get(selection);
    if (mode !== "inside" || panel.hidden || !anchor || !selected || host.hidden) return;
    const bounds = view.getBoundingClientRect();
    {
      const edge = selected.kind === "edge" && edgeByKey.get(selection!);
      const ids =
        selected.kind === "box"
          ? [selected.id]
          : edge
            ? [edge.from, edge.to]
            : selected.kind === "group"
              ? diagram.boxes.filter((box) => box.region === selected.id).map((box) => box.id)
              : [];
      const protectedBoxes = [...new Set(ids)].flatMap((id) => {
        const node = nodes.get(id);
        const outline = node?.querySelector(".dg-st") ?? node;
        return outline ? [outline.getBoundingClientRect()] : [];
      });
      const menus = {
        left: ((panel.dataset.side = "left"), panel.getBoundingClientRect()),
        right: ((panel.dataset.side = "right"), panel.getBoundingClientRect()),
      };
      const { side } = detailPosition(
        bounds,
        menus,
        anchor.getBoundingClientRect(),
        protectedBoxes,
        selected.kind,
        DETAIL_MENU.shift,
        false,
      );
      panel.dataset.side = side;
    }
  };
  const close = (focus = false) => {
    if (!selection) return;
    const was = openedByKey ? (returnFocus ?? anchor) : undefined;
    if (!openedByKey) (sheet.activeElement as SVGElement | null)?.blur?.();
    reset();
    selection = undefined;
    anchor = undefined;
    returnFocus = undefined;
    openedByKey = false;
    panel.hidden = true;
    panel.replaceChildren();
    fit();
    playback?.close?.();
    if (beforeOpenX !== undefined) pan?.restore(beforeOpenX);
    beforeOpenX = undefined;
    if (focus) (was as HTMLElement | undefined)?.focus?.({ preventScroll: true });
  };
  /** 押した線の段。箱は、その箱に着いた段か、着く前に出て行く箱ならその1つ前の段 */
  const stepOf = (target: DetailTarget): number | undefined => {
    if (target.kind === "edge") return target.step;
    if (target.kind !== "box") return undefined;
    const { id } = target;
    const arrive = edges.filter((e) => e.to === id).map((e) => e.step);
    const leave = edges.filter((e) => e.from === id).map((e) => e.step);
    if (!arrive.length && !leave.length) return undefined;
    const first = Math.min(...arrive);
    const out = Math.min(...leave);
    return out <= first ? Math.max(0, out - 1) : first;
  };
  /** 図の中の値を、押した所の段の値へ替える。閉じると `original` から元へ戻る */
  const showValues = (step: number | undefined) => {
    if (step === undefined) return;
    const fields = new Map<string, SVGElement[]>();
    for (const el of svg.querySelectorAll<SVGElement>("[data-field][data-field-step]")) {
      const id = el.dataset.field ?? "";
      fields.set(id, [...(fields.get(id) ?? []), el]);
    }
    for (const list of fields.values()) {
      const now = list.filter((el) => Number(el.dataset.fieldStep) <= step).at(-1) ?? list[0];
      for (const el of list) {
        if (!original.has(el)) original.set(el, el.getAttribute("style") ?? "");
        el.style.setProperty("animation", "none", "important");
        el.style.setProperty("opacity", el === now ? "1" : "0", "important");
      }
    }
  };
  const open = (key: string, source: Element, live = false, keyboard = false) => {
    const target = known.get(key);
    if (!target) return;
    if (selection === key) {
      close();
      return;
    }
    if (!selection) {
      beforeOpenX = pan?.remember();
      openedByKey = keyboard;
      if (keyboard) returnFocus = source;
      if (live) playback?.open?.();
    }
    reset();
    selection = key;
    if (target.kind === "box" && ringCenter.every(({ text }) => text)) {
      const part = [...svg.querySelectorAll("[data-chart-share]")].find(
        (node) => node.getAttribute("data-chart-series") === target.id,
      );
      if (part) {
        ringCenter[0]!.text!.textContent = part.getAttribute("data-chart-item-name");
        ringCenter[1]!.text!.textContent = part.getAttribute("data-chart-share");
      }
    }
    const shown = overviewTarget(key) ?? svg;
    anchor = target.kind === "box" ? (nodes.get(target.id) ?? shown) : live ? shown : source;
    const active = new Set([key]);
    if (target.kind === "box") {
      active.add("attachment:" + target.id);
      anchor.setAttribute("data-dt-active", "");
      if (transactions) {
        anchor.setAttribute("data-dt-active-outline", "");
        for (const owner of svg.querySelectorAll("[data-detail-owner]"))
          if (owner.getAttribute("data-detail-owner") === target.id)
            owner.querySelector("[data-picture-number]")?.setAttribute("data-dt-owned-number", "");
      }
      for (const el of svg.querySelectorAll<SVGElement>("[data-detail-id]"))
        if (el.dataset.detailId === target.id) el.setAttribute("data-dt-selected-art", "");
      for (const el of svg.querySelectorAll<SVGElement>("[data-segment]"))
        if (el.dataset.segment === target.id) el.setAttribute("data-dt-selected-art", "");
      const recent = facts.get(target.id)?.path ?? [];
      const reduced = win.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      recent.forEach((id, i) => {
        const ring = nodes.get(id)?.querySelector("[data-detail-ring]");
        if (!ring) return;
        const show = () => ring.setAttribute("data-dt-trace", "");
        if (reduced || i === 0) show();
        else checks.push(win.setTimeout(show, i * DETAIL_GLOW.stepMs));
      });
      const tracePath = facts.get(target.id)?.tracePath ?? [];
      for (let i = 1; i < tracePath.length; i++)
        for (const edge of edges)
          if (edge.from === tracePath[i - 1] && edge.to === tracePath[i]) active.add(edge.key);
      for (const edge of edges)
        if (edge.item === target.id || edge.items?.includes(target.id)) active.add(edge.key);
      const linked = facts.get(target.id)?.linked ?? [];
      for (const id of linked) active.add(boxKey(id));
      if (history && branches.has(target.id)) {
        const lane = history.lanes.find((lane) => lane.id === target.id);
        const own = new Set(
          history.commits
            .filter((commit) =>
              lane ? Math.abs(commit.cy - lane.line) < 0.01 : commit.branch === target.id,
            )
            .map((commit) => commit.id),
        );
        for (const id of own) active.add(boxKey(id));
        for (const [i, edge] of history.links.entries())
          if (
            edge.kind !== "copy" &&
            (own.has(edge.to) || (own.has(edge.from) && !opensBranch(edge)))
          ) {
            active.add("edge:history:" + i);
            active.add(boxKey(edge.from));
            active.add(boxKey(edge.to));
          }
      }
      const north = new Set([target.id]);
      if (kind.follow === "ancestors") {
        const queue = [target.id];
        for (const id of queue)
          for (const edge of edges.filter((e) => e.to === id))
            if (!north.has(edge.from)) {
              north.add(edge.from);
              queue.push(edge.from);
            }
      }
      for (const edge of edges.filter((e) =>
        kind.follow === "ancestors"
          ? north.has(e.to) || e.from === target.id
          : [e.from, e.to, tableOf(e.from), tableOf(e.to)].includes(target.id),
      )) {
        active.add(edge.key);
        active.add(boxKey(edge.from));
        active.add(boxKey(edge.to));
      }
      if (kind.follow === "branch") {
        const orientation = kind.headings === "hierarchy";
        const before = (e: DetailEdge) => (orientation ? e.to : e.from);
        const after = (e: DetailEdge) => (orientation ? e.from : e.to);
        const select = (e: DetailEdge) => {
          active.add(e.key);
          active.add(boxKey(e.from));
          active.add(boxKey(e.to));
        };
        const seen = new Set([target.id]);
        let id = target.id;
        for (
          let parent = edges.find((e) => after(e) === id);
          parent && !seen.has(before(parent));
          parent = edges.find((e) => after(e) === id)
        ) {
          select(parent);
          // 段に書いた線のうち、同じ段で同じ親へ上がった物は、親の値を一緒に作った物なので残す
          const written = (e: DetailEdge) => !e.key.startsWith("edge:part:");
          const { step, to } = parent;
          if (written(parent))
            for (const e of edges) if (written(e) && e.step === step && e.to === to) select(e);
          id = before(parent);
          seen.add(id);
        }
        const next = [target.id];
        for (const at of next)
          for (const e of edges.filter((edge) => before(edge) === at)) {
            select(e);
            if (!seen.has(after(e))) {
              seen.add(after(e));
              next.push(after(e));
            }
          }
      }
    }
    if (target.kind === "edge") {
      const edge = edgeByKey.get(key)!;
      active.add(boxKey(edge.from));
      active.add(boxKey(edge.to));
    }
    if (target.kind === "group") {
      const inside = new Set(
        diagram.boxes.filter((box) => box.region === target.id).map((box) => box.id),
      );
      for (const id of inside) active.add(boxKey(id));
      for (const edge of edges)
        if (inside.has(edge.from) && inside.has(edge.to)) active.add(edge.key);
    }
    for (const [id, fact] of facts)
      if (fact.container && active.has(boxKey(id))) active.add(boxKey(fact.container));
    const cardParts = [...svg.querySelectorAll("[data-detail-parent]")];
    const selectedOwner =
      target.kind === "box" &&
      cardParts.some((card) => card.getAttribute("data-detail-parent") === target.id);
    if (target.kind !== "group")
      for (const card of cardParts) {
        const parent = card.getAttribute("data-detail-parent");
        const id = card.getAttribute("data-detail-id");
        if (
          (target.kind === "box" && parent === target.id) ||
          (id &&
            edges.some(
              (edge) =>
                active.has(edge.key) &&
                edge.item === id &&
                (edge.from === parent || edge.to === parent),
            ))
        )
          card.setAttribute("data-dt-card-lit", "");
      }
    for (const outline of svg.querySelectorAll("[data-detail-outline]"))
      if (parts.get(outline.closest("[data-picture-part]")!)?.has(key))
        outline.setAttribute("data-dt-selected-outline", "");
    const paints = [
      ...svg.querySelectorAll<SVGElement>(
        "path,rect,circle,ellipse,line,polyline,polygon,text,use",
      ),
    ].flatMap((el) => {
      if (!isDetailArtwork(el)) return [];
      const row = el.closest("[data-row]")?.getAttribute("data-row");
      if (row && facts.get(row)?.container && active.has(boxKey(row))) return [];
      if (el.closest("[data-dt-card-lit]")) return [];
      let part: Element | null = el;
      while (part && !parts.has(part)) part = part.parentElement;
      if (!part) return [];
      const relation = part.getAttribute("data-detail-related");
      const parent = part.closest("[data-detail-parent]")?.getAttribute("data-detail-parent");
      const attachmentOwner = el.closest("[data-detail-owner]")?.getAttribute("data-detail-owner");
      const foreign =
        (attachmentOwner && target.kind === "box" && attachmentOwner !== target.id) ||
        (parent &&
          target.kind === "box" &&
          !parts.get(part)!.has(key) &&
          (selectedOwner || !active.has(boxKey(parent)))) ||
        (relation &&
          target.kind === "box" &&
          parts.get(part)!.has(key) === false &&
          svg.querySelector(`[data-detail-related="${CSS.escape(target.id)}"]`) &&
          !active.has(boxKey(relation)));
      if (!foreign && [...parts.get(part)!].some((k) => active.has(k))) return [];
      const owner = el.closest("[data-detail-id]")?.getAttribute("data-detail-id");
      if (!foreign && owner && active.has(boxKey(owner))) return [];
      const computed = win.getComputedStyle(el);
      return [
        [el, computed.fill, computed.stroke, computed.fillOpacity, computed.strokeOpacity] as const,
      ];
    });
    for (const [el, fill, stroke, fillOpacity, strokeOpacity] of paints) {
      original.set(el, el.getAttribute("style") ?? "");
      if (el.matches(".dg-quantity-hatch") && fill.startsWith("url("))
        el.style.setProperty("opacity", String(DETAIL_MENU.dim / 100), "important");
      for (const [name, value, opacity] of [
        ["fill", fill, fillOpacity],
        ["stroke", stroke, strokeOpacity],
      ] as const) {
        if (!value || (!/^(rgb|color)\(/u.test(value) && !value.startsWith("rgba("))) continue;
        const opaque = `color(from ${value} srgb r g b / 1)`;
        el.style.setProperty(
          name,
          `color-mix(in srgb,${opaque} ${Number(opacity) * DETAIL_MENU.dim}%,var(--bg))`,
          "important",
        );
        el.style.setProperty(name + "-opacity", "1", "important");
      }
    }
    showValues(stepOf(target));
    for (const k of active) captionParts.get(k)?.setAttribute("data-dt-caption-lit", "");
    for (const [band, edge] of bandParts)
      if (active.has(edge)) band.setAttribute("data-dt-band-lit", "");
    panel.innerHTML = content(key, target);
    panel.setAttribute("aria-label", heading(key));
    panel.hidden = false;
    fit();
    if (pan) {
      const bounds = anchor.querySelector(".dg-st,[data-picture-box]") ?? anchor;
      const name = target.kind === "box" ? boxes.get(target.id)?.name : undefined;
      const label = name
        ? [...anchor.querySelectorAll("text")].find((text) => text.textContent === name)
        : undefined;
      pan.reveal(bounds, label);
    }
    const fork = kind.follow === "ancestors" && target.kind === "box" && questions.has(target.id);
    const lighting = numberedEdges.filter(
      ({ key, from }) =>
        active.has(key) &&
        !(kind.follow === "ancestors" && target.kind === "box" && from === target.id && !fork),
    );
    const outgoingWave = Math.max(0, ...lighting.map((e) => e.number)) + 1;
    const orderedLighting =
      kind.follow === "incoming-first" && target.kind === "box"
        ? lighting.map((e) => ({ ...e, number: e.to === target.id ? 1 : 2 }))
        : fork && target.kind === "box"
          ? lighting.map((e) => (e.from === target.id ? { ...e, number: outgoingWave } : e))
          : lighting;
    glow.show(
      kind.follow === "together"
        ? orderedLighting.map((e) => ({ ...e, number: 1 }))
        : kind.follow === "outgoing-first" && target.kind === "box"
          ? orderedLighting.map((e) => ({ ...e, number: e.from === target.id ? 1 : 2 }))
          : kind.follow === "by-weight"
            ? [...orderedLighting]
                .sort(
                  (a, b) =>
                    (Number.parseFloat(b.label ?? "") || 0) -
                    (Number.parseFloat(a.label ?? "") || 0),
                )
                .map((e, i) => ({ ...e, number: i + 1 }))
            : orderedLighting,
    );
    if (host.dataset.place === "below" && anchor) {
      const bottom = panel.getBoundingClientRect().bottom;
      const room = anchor.getBoundingClientRect().top - DETAIL_MENU.margin;
      const top = Math.min(bottom - win.innerHeight + DETAIL_MENU.sideGap, room);
      if (top > 0)
        win.scrollBy({
          top,
          behavior: win.matchMedia?.("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
    }
  };
  const hitTarget = (at: Element, x: number, y: number) => {
    if (at.closest("a[href]")) return null;
    const hit = at.closest("[data-dt-hit]");
    if (!hit?.hasAttribute("data-dt-dashed-target")) return hit;
    const layer = hit.getRootNode() as Document | ShadowRoot;
    return (
      layer
        .elementsFromPoint?.(x, y)
        .find((el) =>
          el.matches("[data-dt-wire-target][data-dt-hit]:not([data-dt-dashed-target])"),
        ) ?? hit
    );
  };
  const clickTarget = (event: MouseEvent) =>
    hitTarget(event.target as Element, event.clientX, event.clientY);
  const followJudgeCase = playback?.followJudgeCase;
  if (followJudgeCase && diagram.judge?.cases.some(({ scene }) => scene !== undefined)) {
    const tabbed = new Set<string>();
    for (const cell of svg.querySelectorAll<SVGElement>(
      'g[data-dragon="judge-cell"][data-case],g[data-dragon="judge-verdict"][data-case]',
    )) {
      const row = cell.getAttribute("data-case")!;
      const scene = diagram.judge.cases[Number(row)]?.scene;
      if (scene === undefined) continue;
      cell.setAttribute("data-follow", scene);
      cell.style.cursor = "pointer";
      cell.style.pointerEvents = "bounding-box";
      if (!tabbed.has(row)) {
        cell.setAttribute("tabindex", "0");
        cell.setAttribute("role", "button");
        cell.setAttribute("aria-label", scene);
        tabbed.add(row);
      }
    }
    svg.addEventListener("keydown", (event) => {
      const cell = event.target as Element;
      if (!cell.hasAttribute("data-follow") || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      followJudgeCase(cell);
    });
  }
  svg.addEventListener("click", (event) => {
    const follow = (event.target as Element).closest("[data-follow]");
    if (follow && followJudgeCase) {
      event.preventDefault();
      followJudgeCase(follow);
      return;
    }
    const hit = clickTarget(event);
    if (hit) {
      event.preventDefault();
      open(hit.getAttribute("data-dt-hit")!, hit);
    } else close();
  });
  host.addEventListener("pointerdown", () => (view.dataset.dtPointer = ""));
  // 選んだ物の枠は、キーボードで移った時だけ出す。頁のほかの所から移って来る時も数える
  const onTab = (event: KeyboardEvent): void => {
    if (event.key === "Tab") delete view.dataset.dtPointer;
  };
  doc.addEventListener("keydown", onTab, true);
  panel.addEventListener("click", (event) => {
    const el = (event.target as Element).closest("button");
    const place = el?.getAttribute("data-menu-place");
    if (isDetailPlace(place)) {
      chooseDetailPlace(win, place);
      el?.focus({ preventScroll: true });
      const top = panel.getBoundingClientRect().top;
      if (top < 0 || top >= win.innerHeight)
        panel.scrollIntoView?.({ block: "start", inline: "nearest" });
      return;
    }
    if (el?.matches(".dg-detail-close")) close(true);
    const key = el?.getAttribute("data-peer");
    if (key) {
      open(key, el!);
      panel.querySelector<HTMLElement>(".dg-detail-close")?.focus({ preventScroll: true });
    }
  });
  host.addEventListener("keydown", (event) => {
    const target = event.composedPath()[0] as Element;
    if (target.closest("a[href]")) return;
    const el = target.closest("[data-dt-hit]");
    if (el && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      open(el.getAttribute("data-dt-hit")!, el, false, true);
      panel.querySelector<HTMLElement>(".dg-detail-close")?.focus({ preventScroll: true });
    }
  });
  const onEscape = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !selection || event.defaultPrevented) return;
    event.preventDefault();
    close(true);
  };
  doc.addEventListener("keydown", onEscape);
  const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(fit);
  resize?.observe(view);
  resize?.observe(panel);
  if (pan) resize?.observe(root);
  win.addEventListener("resize", fit);
  win.addEventListener(MENU_PREFERENCE_EVENT, fit);
  fit();
  return {
    get opened() {
      return selection !== undefined;
    },
    close,
    refreshLogos() {
      for (const slot of panel.querySelectorAll<HTMLElement>("[data-logo-pending]")) {
        const logo = infoLogo(doc, slot.dataset.logoPending!);
        if (!logo) continue;
        const image = doc.createElement("img");
        image.alt = "";
        image.src = logo;
        slot.replaceWith(image);
      }
    },
    openAt(x: number, y: number, original: Element) {
      const visible = host.hidden ? undefined : sheet.elementFromPoint?.(x, y);
      const hit = (visible && hitTarget(visible, x, y)) || hitTarget(original, x, y);
      if (hit) open(hit.getAttribute("data-dt-hit")!, hit, hit.getRootNode() !== sheet);
    },
    footer(element: HTMLElement) {
      host.insertBefore(element, panel);
    },
    trace(from: string, to: string) {
      if (selection) close();
      const route = numberedEdges.find((edge) => edge.from === from && edge.to === to);
      glow.show(route ? [route] : []);
    },
    attachPlayback(live: SVGSVGElement, placed: Rendered["layout"], timeline: Timeline) {
      pan?.setPlayback(live);
      live.removeAttribute("aria-hidden");
      live.setAttribute("role", "group");
      live.setAttribute("aria-label", diagram.title);
      bind(live, placed, timeline);
      const select = (event: Event, keyboard: boolean) => {
        if ((event.target as Element | null)?.closest("a[href]")) return;
        const el = keyboard
          ? (event.target as Element | null)?.closest("[data-dt-hit]")
          : clickTarget(event as MouseEvent);
        if (!el) return;
        event.preventDefault();
        event.stopPropagation();
        open(el.getAttribute("data-dt-hit")!, el, true, keyboard);
        if (keyboard)
          panel.querySelector<HTMLElement>(".dg-detail-close")?.focus({ preventScroll: true });
      };
      live.addEventListener("click", (event) => select(event, false));
      live.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") select(event, true);
      });
    },
    show(visible: boolean) {
      host.hidden = !visible;
      if (visible) fit();
      pan?.restore();
    },
    destroy() {
      doc.removeEventListener("keydown", onEscape);
      doc.removeEventListener("keydown", onTab, true);
      win.removeEventListener("resize", fit);
      win.removeEventListener(MENU_PREFERENCE_EVENT, fit);
      glow.clear();
      pan?.destroy();
      resize?.disconnect();
      host.remove();
    },
  };
}
