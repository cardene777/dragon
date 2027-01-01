/** 色の役の一覧。記法の `color:` に書ける値と、誤りの文に並べる値。 */
export const COLORS = ["blue", "amber", "green", "violet", "rose", "slate", "coin"] as const;
export type Color = (typeof COLORS)[number];
