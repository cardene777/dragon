/**
 * 運ぶ物のブロック (#3345)。
 *
 * 線の上を走る物。何も書かなければ封筒が走り、`[tag: <値>]` で字を書いた札、`[carry: coin]` で硬貨、
 * `[carry: none]` で何も走らせない線になる。1 本の線に運ぶ物は 1 つで、`carry` と `tag` は一緒に書けない。
 * 枝分かれの図 (#3164) の線は札を動かす線で、書かなければ送る側の名前の札を運び、書き戻す時はその札を書かない。
 * 運ぶ物は線の行の属性で行の頭の語を持たないので、線の行を読む処理が `readCarry` を呼び、線の行を書き戻す処理が `carryAttrs` を呼ぶ。
 * 走る時刻は `timing.ts`、描き方は `draw.ts` が持つ。
 */
import { ringDirection } from "../ring/direction";
import type { Block } from "../block";
import type { DiagramModel, Step } from "../../schema";

export type CarryPreference =
  { kind: "coin" } | { kind: "none" } | { kind: "from" } | { kind: "icon"; name: string };
export type Carry = { kind: "envelope" } | { kind: "tag"; text: string } | CarryPreference;

/** `carry` に書ける運ぶ物。封筒は書かない時、札は `tag` で書く。型が欠けを止める (原本の運ぶ物の値に語が無い時は型の検査が落ちる) */
export const CARRIES = ["coin", "none", "from"] as const;

/** Resolve defaults on the drawing copy. The source keeps where each value was written. */
export function resolveCarry(model: DiagramModel): DiagramModel {
  const icons = new Map(model.boxes.map((box) => [box.id, box.icon]));
  const ring = model.kind === "cycle" ? [...icons.keys()] : undefined;
  const steps = (items: Step[]): Step[] =>
    items.map((step) => {
      const events = step.events.map((event) => {
        if (event.type !== "edge") return event;
        const inherited = model.carry && event.carry?.kind === "envelope" &&
          (!ring || ringDirection(ring, event.from, event.to) !== "return");
        const carry = inherited ? model.carry! : event.carry;
        const icon = carry?.kind === "from" ? icons.get(event.from) : undefined;
        if (icon) return { ...event, carry: { kind: "icon" as const, name: icon } };
        return inherited ? { ...event, carry } : event;
      });
      return events.every((event, i) => event === step.events[i]) ? step : { ...step, events };
    });
  const base = steps(model.steps);
  const scenes = model.scenes?.list.map((scene) => {
    const events = steps(scene.steps);
    return events.every((step, i) => step === scene.steps[i]) ? scene : { ...scene, steps: events };
  });
  if (
    base.every((step, i) => step === model.steps[i]) &&
    scenes?.some((scene, i) => scene !== model.scenes!.list[i]) !== true
  )
    return model;
  return {
    ...model,
    steps: base,
    ...(scenes ? { scenes: { ...model.scenes!, list: scenes } } : {}),
  };
}

export const block: Block = {
  name: "carry",
  rank: 84,
  attach: { how: "ride-on-line", except: ["pipe"] },
  words: { attrs: { edge: ["carry", "tag"], diagram: ["carry"] } },
};
