/**
 * 英語の画面の字と、最初の画面の見本 3 枚 (`intro`、`oauth`、`ccip`) の英語の記法 (#3646)。
 *
 * `text.ts` がこの file を `import()` で読み、build はこの file を 1 つの後から読む塊 (英語の塊) にする。
 * 日本語の字と日本語の見本は最初に読む script が持ち、英語は英語で開いた時と英語に替えた時だけ読む。
 * 頁は英語の塊が届いてから英語で描くので (`text.ts` の `openLang` と `langChanger`)、届く前に日本語の字で代えて描くことは無い。
 * 表の形は日本語の表 (`text.ts` の `Text`) と同じで、鍵の過不足は型で落とす。
 */
import paymentEn from "../../../packages/dragon/examples/payment.en.dragon?raw";

import type { FirstScreenKey } from "./examples";
import { type CountedPart, partTexts, type Text } from "./text";

export const EN_TEXT = {
  title: "dragon — write it as text, get a moving diagram",
  tagline: "Write it as text, get a moving diagram",
  language: "Language",
  palette: "Palette",
  paletteNames: { handwritten: "Handwritten", clear: "Clear", paper: "Paper and ink", night: "Night gauges", arcade: "Arcade screen", sea: "Navy and ecru" },
  site: {
    nav: { home: "Home", catalog: "Catalog", editor: "Editor", docs: "Docs", "release-notes": "Release notes" },
    navLabel: "Main navigation",
    openMenu: "Open navigation",
    closeMenu: "Close navigation",
    openEditor: "Open editor →",
    toDark: "Switch to dark",
    toLight: "Switch to light",
    home: {
      chip: (n: number) => `${n} kinds of diagrams`,
      title: ["", "Diagrams", " beyond the template"],
      lead: "Write boxes and lines one at a time, and the layout and the routes are worked out for you.\nMove anything later with one more line.",
      readDocs: "Read the docs",
      demo: { pick: "Pick an example", hint: "Press a box to see its note and its lines" },
      kinds: { eyebrow: "Diagram kinds", title: "Start from what you want to show", lead: (n: number) => `${n} kinds of diagrams, in six groups by what they show.`, more: "See them all in the catalog →" },
      llm: {
        eyebrow: "Write with an LLM",
        title: "Ask for it, then adjust it with one line",
        lead: "There is a JSON form that LLMs write well.\nWhen something is wrong, the reply says where it is and how to fix it, so the LLM can correct itself.",
        ask: "Ask",
        request: "Draw an architecture diagram from uploading a photo to viewing it. Make the resizer the main part.",
        answer: "The JSON the LLM returns",
        figure: "It becomes a diagram as is",
        tune: "One line for each adjustment",
        words: [
          ["row", "Set the order in a row"],
          ["gap", "Widen the space between boxes"],
          ["size", "Set the size of a box"],
          ["move", "Nudge a box"],
          ["pad", "Add space inside a frame"],
          ["out / in", "Pick the sides a line leaves and enters"],
          ["via", "Pick the route of a line"],
          ["side / along", "Place the name of a line"],
        ],
      },
      features: {
        eyebrow: "Why dragon",
        title: "The diagram explains itself",
        items: [
          { title: "Write it as text", text: "Write boxes, lines and steps one line at a time. No coordinates, no hand-built parts." },
          { title: "Press to read more", text: "Press a box to open its note and light up the lines joined to it. Readers start from what they want to know." },
          { title: "Hand it over by URL or file", text: "Put the notation in a URL to share it, or export it to mp4, GIF, HTML, PNG or SVG with the CLI." },
        ],
      },
      steps: {
        eyebrow: "3 steps",
        title: "Start writing in a minute",
        items: [
          { title: "Open the editor", text: "Open the editor in your browser. Nothing to install." },
          { title: "Write the notation", text: "Write boxes, lines and steps one line at a time. The first line picks the diagram kind." },
          { title: "Hand over the diagram", text: "Check the diagram on the right, then share it by URL or as a file." },
        ],
      },
      closing: { title: "Try writing one now", lead: "Write one notation file and have a diagram a minute later." },
    },
    // カタログの頁だけが使う字は `catalog/text.ts` が持つ
    catalog: {
      parts: partTexts("en"),
      loading: "Loading",
      loadFailed: "Could not load the diagram",
      pageLoadFailed: "Could not load the page",
      reload: "Reload",
    },
    screens: {
      catalog: { title: "Catalog" },
      editor: { title: "Editor", lead: "" },
      docs: { title: "Docs" },
      "release-notes": { title: "Release notes" },
      embedding: { title: "Embedding samples" },
      "not-found": { title: "This page could not be found" },
    },
    // 更新履歴の頁と見つからない頁と組み込みの見本の頁だけが使う字は、各頁の `text.ts` が持つ (#3880)
  },
  notation: "Notation",
  editor: "Diagram notation",
  pasteHere: "Paste the notation from the clipboard here",
  fold: "Hide",
  unfold: "Show",
  split: { shelf: "Border between the shelf and the notation", code: "Border between the notation and the diagram" },
  readable: (part: CountedPart, count: number, steps: number) =>
    `Reads fine — ${count} ${count === 1 ? part : { box: "boxes", branch: "branches", row: "rows", lane: "lanes", part: "parts", item: "items" }[part]}, ${steps} ${steps === 1 ? "step" : "steps"}`,
  notJson: (message: string) => `Not valid JSON — ${message}`,
  cannotDraw: (message: string) => `Cannot draw — ${message}`,
  kept: "Showing the last diagram that drew",
  exportLead: "Export the same diagram",
  exportTail: "to MP4, GIF, HTML, PNG, or SVG",
  /** 図の種類の組 (`kind-groups.ts`) の名前と、その組が答える問い */
  kindGroups: { build: { name: "Structure", about: "What it is made of and what flows" }, order: { name: "Process", about: "What order it goes in and where it splits" }, link: { name: "Relations", about: "What is joined to what, and how" }, number: { name: "Time and numbers", about: "When, how many, and how much" }, compare: { name: "Comparison", about: "What is the same and what differs" }, part: { name: "Parts and roles", about: "Which part, and who takes care of it" } },
  shelf: {
    label: "Shelf",
    open: "Open the shelf",
    close: "Close the shelf",
    newFile: "New file",
    tabs: { samples: "Samples", parts: "Parts", notation: "Notation" },
    filter: "Filter…",
    filterLabel: "Filter the list",
    nothing: "Nothing matches",
    kinds: { architecture: "Architecture diagram", pipe: "Money flow", layers: "Layer diagram", flow: "Flowchart", sequence: "Sequence diagram", state: "State diagram", steps: "Step diagram", cycle: "Cycle diagram", git: "Git branch diagram", er: "ER diagram", mind: "Mind map", tree: "Tree diagram", match: "Mapping diagram", net: "Network diagram", chart: "Chart", time: "Timeline", plan: "Gantt chart", sankey: "Sankey diagram", sum: "Formula", scale: "Gauge", heat: "Heat map", stat: "Key figures", judge: "Decision table", matrix: "Quadrant matrix", compare: "Before and after", table: "Comparison table", venn: "Venn diagram", pairs: "Contrast diagram", lineup: "Assignment board", cards: "Handover diagram", nest: "Nested diagram", parts: "Breakdown", stock: "Allocation diagram", try: "Simulation", checkout: "Checkout trial" },
    partsHint: "Click to add to the editor. Declarations go before the first step, step lines go to the last step",
    notationHint: "How to write the open diagram",
  },
  code: {
    file: "File name",
    import: "Import a file (.dragon or .json)",
    export: "Export the notation as a .dragon file",
  },
  stage: {
    live: "Live preview",
    fontDown: "Smaller narration text",
    fontUp: "Larger narration text",
    grid: "Show the grid",
    fullscreen: "Full screen",
    fit: "Fit to the frame",
    zoomOut: "Zoom out",
    zoomIn: "Zoom in",
    zoom: "Zoom level",
    phase: (n: number, total: number, title: string) => `Step ${n} / ${total} · ${title}`,
    export: "Export",
    exportMenu: "Export format",
    exportFailed: (reason: string) => `Could not export: ${reason}`,
    line: "Line style",
    lineNames: { ruler: "Ruler", pen: "Hand-drawn" },
  },
  notices: {
    line: (line: number) => `Line ${line}`,
    count: (n: number) => `${n} ${n === 1 ? "error" : "errors"}`,
    hints: (n: number) => `${n} ${n === 1 ? "notice" : "notices"}`,
    goTo: (line: number) => `Go to line ${line}`,
  },
  overlaps: {
    count: (n: number) => `${n} text ${n === 1 ? "overlap" : "overlaps"}`,
    step: (n: number) => `Step ${n}`,
    goTo: (n: number) => `Go to step ${n}`,
  },
} as const satisfies Text;

/** 最初の画面の見本の英語の記法。正は `packages/dragon/examples` の `.en.dragon` の file */
export const EN_FIRST_EXAMPLES: Readonly<Record<FirstScreenKey, string>> = { payment: paymentEn };
