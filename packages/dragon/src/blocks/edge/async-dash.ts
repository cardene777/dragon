import { ASYNC_WIRE } from "../../look/typography";

/** An odd pattern ends with ink at the tip when followed by an empty gap. */
export function fittedAsyncDash(length: number, scale: number): string {
  const { dash, gap, minGap, maxGap } = ASYNC_WIRE;
  const available = length * scale - dash;
  if (available <= minGap) return "";
  const minCount = Math.max(1, Math.ceil(available / (dash + maxGap)));
  const maxCount = Math.floor(available / (dash + minGap));
  const count =
    minCount <= maxCount
      ? Math.max(minCount, Math.min(maxCount, Math.round(available / (dash + gap))))
      : Math.max(1, maxCount);
  // At some short lengths no whole number of full dashes fits inside the gap range.
  const spacing = Math.max(minGap, Math.min(maxGap, available / count - dash));
  const pattern: number[] = [dash];
  for (let i = 1; i <= count; i++) {
    const ink = i === count ? available - (i - 1) * (dash + spacing) - spacing : dash;
    pattern.push(spacing, ink);
  }
  return [...pattern, 0].map((value) => value / scale).join(" ");
}

export function fitAsyncWire(path: SVGPathElement) {
  const matrix = path.getScreenCTM?.();
  const scale = matrix && Math.hypot(matrix.a, matrix.b);
  if (!scale || typeof path.getTotalLength !== "function") return;
  const dash = fittedAsyncDash(path.getTotalLength(), scale);
  path.style.setProperty("stroke-dasharray", dash || "none");
  path.style.setProperty("stroke-linecap", "butt");
}

export function fitAsyncWires(figure: ParentNode) {
  for (const path of figure.querySelectorAll<SVGPathElement>("[data-async-wire]"))
    fitAsyncWire(path);
}
