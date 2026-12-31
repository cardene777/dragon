import { spotOf } from "../../blocks/matrix-item/spot";
import type { DiagramModel } from "../../schema";

/** 課題を区画へ置く出来事 1 つ。区画を書かない行の課題は、点数から決まる区画にする */
export interface MatrixPlacement {
  step: number;
  event: number;
  area: string;
  item: string;
}

/** 段の中の、課題を区画へ置く出来事を書いた順に並べる。区画を書かない行の課題は点数から区画を決め、決まらない課題は外す */
export function placementsOf(diagram: DiagramModel): MatrixPlacement[] {
  const axes = diagram.matrix?.axes ?? [];
  const items = new Map((diagram.matrix?.items ?? []).map((item) => [item.id, item]));
  return diagram.steps.flatMap((step, s) =>
    step.events.flatMap((e, i) => {
      if (e.type !== "line" || "part" in e) return [];
      return e.items.flatMap((id) => {
        const item = items.get(id);
        const spot = item ? spotOf(item, axes) : undefined;
        const area = "box" in e ? e.box : spot === undefined ? undefined : diagram.boxes[spot]?.id;
        return area === undefined ? [] : [{ step: s, event: i, area, item: id }];
      });
    }),
  );
}
