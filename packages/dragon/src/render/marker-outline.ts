/** 手書き風の輪郭。端と角の座標は元の幾何のまま保つ。 */
import type { Design } from "../look/design";

type Point = readonly [number, number];
type Curve = NonNullable<Design["surface"]>["curve"];
const xy = ([x, y]: Point) => `${+x.toFixed(3)} ${+y.toFixed(3)}`;

export function markerBend(a: Point, b: Point, hash: (key: string) => number, curve: Curve): string {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const size = Math.hypot(dx, dy);
  if (size <= curve.small) return `L${xy(b)}`;
  const forward = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  const seed = hash([xy(a), xy(b)].sort().join("/"));
  const bend = Math.min(1, size / curve.full) * curve.amplitude *
    (.4 + .6 * (seed % 127) / 126) * (seed % 2 ? 1 : -1);
  const control = (t: number, offset: number): string => {
    const signed = (forward ? 1 : -1) * offset;
    return xy([a[0] + dx * t - dy * signed / size, a[1] + dy * t + dx * signed / size]);
  };
  if (size < curve.double) return `C${control(.31, bend)} ${control(.69, bend)} ${xy(b)}`;
  const half = forward ? bend : -bend;
  return `C${control(.17, half)} ${control(.33, 0)} ${control(.5, 0)}C${control(.67, 0)} ${control(.83, -half)} ${xy(b)}`;
}

export function markerRing(cx: number, cy: number, rx: number, ry: number, seed: number, curve: Curve): string {
  const amplitude = Math.min(curve.amplitude, Math.min(rx, ry) * curve.radial);
  const phase = seed % 360 * Math.PI / 180;
  const sample = (t: number): { p: Point; d: Point } => {
    const offset = amplitude * Math.sin(t + phase);
    const rate = amplitude * Math.cos(t + phase);
    const [cos, sin] = [Math.cos(t), Math.sin(t)];
    return {
      p: [cx + (rx + offset) * cos, cy + (ry + offset) * sin],
      d: [rate * cos - (rx + offset) * sin, rate * sin + (ry + offset) * cos],
    };
  };
  const n = 16;
  const step = 2 * Math.PI / n;
  const position = (p: Point, d: Point, factor: number): string =>
    xy([p[0] + d[0] * factor, p[1] + d[1] * factor]);
  let d = `M${xy(sample(0).p)}`;
  for (let i = 0; i < n; i++) {
    const a = sample(i * step);
    const b = sample((i + 1) * step);
    d += `C${position(a.p, a.d, step / 3)} ${position(b.p, b.d, -step / 3)} ${xy(b.p)}`;
  }
  return d + "Z";
}
