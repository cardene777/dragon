/**
 * 構成図 (`architecture`) の定義 (#3345)。
 * 5 つの付け方を全て受け付ける。形を省いた時は左右の格子、layers は上下の帯、rooms は戸口のある区画。
 * 並べ方 (`layout.ts`) は種類の登録の file (`kind-use/architecture.ts`) が登録簿へ登録し、この定義は読まない (#3763)
 */
import type { EagerKind } from "../kind";

export const ARCHITECTURE_SHAPES = ["layers", "rooms"] as const;
export type ArchitectureShape = (typeof ARCHITECTURE_SHAPES)[number];

export const kind: EagerKind = {
  name: "architecture",
  boxColors: "status",
  boxFocus: "authored",
  drawingTypography: true,
  imageNumbering: "edge-step",
  trimHiddenReceiptRoom: true,
  originalPage: true,
  detail: { resultsOnArrival: true, headings: "places", targets: ["box", "edge", "group"] },
  notation: {
    placement: { fitGrid: true },
    shapes: ARCHITECTURE_SHAPES,
    edgeFlags: ["main", "async"],
  },
  accepts: ["place", "connect", "ride-on-line", "attach-to-box", "attach-to-figure"],
  short: true,
};
