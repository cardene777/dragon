/**
 * 縦に並ぶ物の真ん中を、望む高さの近くに置く。上下の順は変えず、`gap` ずつ離して `from` から `to` に収める。
 */
export function apart(
  wanted: readonly number[],
  sizes: readonly number[],
  gap: number,
  from: number,
  to: number,
): number[] {
  const order = wanted.map((_, i) => i).sort((a, b) => wanted[a]! - wanted[b]! || a - b);
  const half = order.map((i) => sizes[i]! / 2);
  const at = order.map((i) => wanted[i]!);
  const end = at.length - 1;
  const need = (i: number) => half[i - 1]! + gap + half[i]!;
  for (let pass = 0; pass < 40; pass++) {
    for (let i = 1; i <= end; i++) {
      const short = need(i) - (at[i]! - at[i - 1]!);
      if (short <= 0) continue;
      at[i - 1]! -= short / 2;
      at[i]! += short / 2;
    }
    at[0] = Math.max(from + half[0]!, at[0]!);
    for (let i = 1; i <= end; i++) at[i] = Math.max(at[i]!, at[i - 1]! + need(i));
    at[end] = Math.min(to - half[end]!, at[end]!);
    for (let i = end; i > 0; i--) at[i - 1] = Math.min(at[i - 1]!, at[i]! - need(i));
  }
  const placed: number[] = [];
  order.forEach((who, i) => (placed[who] = at[i]!));
  return placed;
}
