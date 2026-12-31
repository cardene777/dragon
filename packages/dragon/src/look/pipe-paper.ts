import type { ColoredBox, PipeNumbers } from "../blocks/box/appearance";
import type { Paint } from "../blocks/box/operation";
import type { ColorKey } from "./values";
import { authoredBoxColor, paintColorOf } from "./color-role";

export const PIPE_PAPER = {
  labels: { label: 17, labelHeight: 32 },
  numberRows: { regular: 33, under: 50 },
  number: { value: 20, diff: 15, before: 16 },
  pattern: { step: 8, angle: 36, dot: 1.35, stripe: 1.6, dotOpacity: 0.3, stripeOpacity: 0.26 },
} as const;

const iconPaint: Readonly<Record<string, { role: ColorKey; pattern?: "stripes" }>> = {
  user: { role: "amber" },
  receipt: { role: "amber" },
  router: { role: "blue" },
  net: { role: "blue" },
  pool: { role: "violet", pattern: "stripes" },
};

export function pipeBoxPaint(box: ColoredBox & { id: string }): Paint {
  const base = iconPaint[box.icon ?? ""];
  const role = paintColorOf(authoredBoxColor(box)) ?? base?.role ?? "slate";
  const ink = role === "slate" ? undefined : role;
  return {
    role,
    ink,
    mode: box.fill === "none" ? "rim" : box.fill === "all" ? "full" : "head",
    pattern: box.pattern ?? base?.pattern,
    rim: box.border?.color ? paintColorOf(box.border.color) : ink,
    dashed: box.border?.dashed,
  };
}

export function pipeNumberTints(numbers?: PipeNumbers) {
  return {
    plus: paintColorOf(numbers?.plus ?? "green"),
    minus: paintColorOf(numbers?.minus ?? "rose"),
  };
}
