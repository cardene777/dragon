import type { Layout, Point } from "../../layout/scene";
import { currentDesign, readerParts } from "../../look/design";
import { HAND_DRAWING } from "../../look/hand-drawing";
import { READER_LOOK } from "../../look/typography";
import { LOOK } from "../../look/values";
import { r1 } from "../../render/parts";
import type { DiagramModel } from "../../schema";

export type ImageNumbering = "edge-step" | "ordered-box";

export const hasStepNumbers = (diagram: DiagramModel): boolean => diagram.steps.length > 1;

export interface ImageNumber {
  value: number;
  at: Point;
  box?: string;
  exact?: true;
  onWire?: true;
  edge?: { step: number; event: number; leg: [Point, Point]; caption: boolean };
}

export const numberLook = () => {
  const base = currentDesign().composition!.imageNumber;
  if (!readerParts()) return base;
  const { diameter, type, stroke } = READER_LOOK.parts.number;
  const unit = READER_LOOK.type.unit;
  return { ...base, radius: diameter / 2 / unit, size: type / unit, stroke: stroke / unit };
};

export function drawImageNumber(number: ImageNumber, look = numberLook()): string {
  const { radius, stroke, size } = look;
  const [x, y] = number.at;
  const fixed = number.edge || number.exact ? ' data-dg-fixed=""' : "";
  return `<g data-dragon="image-number" data-number="${number.value}" transform="translate(${r1(x)} ${r1(y)})"><circle r="${radius}" fill="${number.onWire ? "var(--bg)" : "var(--number-paper,var(--bg))"}"${fixed} stroke="var(--number-outline,var(--line))" stroke-width="${stroke}"/><text x="0" y="0" text-anchor="middle" dominant-baseline="central" fill="var(--number-ink,var(--ink))" style="font:${size}px var(--sans)">${number.value}</text></g>`;
}

/** The sequence of messages and actions is the same in the page and in its images. */
export function serialNumbers(diagram: DiagramModel, layout: Layout) {
  if (layout.presentation) return [];
  const { unit } = READER_LOOK.type;
  const { diameter, gap, stroke, type } = READER_LOOK.parts.number;
  const inset = (diameter / 2 + gap) / unit;
  const marks: { step: number; event: number; value: number; at: Point }[] = [];
  let value = 0;
  diagram.steps.forEach((step, s) =>
    step.events.forEach((event, e) => {
      if (event.type !== "edge" && event.type !== "action") return;
      value++;
      if (event.type === "edge") {
        const label = layout.labels.find(({ step, event }) => step === s && event === e);
        if (label)
          marks.push({
            step: s,
            event: e,
            value,
            at: [label.x + LOOK.label.padX - inset, label.y + label.h / 2],
          });
      } else {
        const action = layout.actions.find(({ step, event }) => step === s && event === e);
        if (!action) return;
        const line = layout.lifelines.find(({ id }) => id === action.box);
        marks.push({
          step: s,
          event: e,
          value,
          at: [line?.x ?? action.x - inset, action.y + action.h / 2],
        });
      }
    }),
  );
  return marks.map((mark) => ({
    ...mark,
    svg: drawImageNumber(mark, {
      ...HAND_DRAWING.imageNumber,
      radius: diameter / 2 / unit,
      size: type / unit,
      stroke: stroke / unit,
    }).replace("<g ", `<g data-serial-number="${mark.step}/${mark.event}" `),
  }));
}
