/**
 * 場面の見た目の試す図 (#3873) で、場面ごとにやり取りと答えが揃うかを確かめる。
 * 記法の読み取りと原本の検査が同じ決まりを使えるよう、読む途中の状態と誤りの場所を持たない。
 */
import type { TryItem, TryPart } from "./schema";

export type TryScenesFault =
  | { kind: "answers"; scene: string; ids: string[] }
  | { kind: "noRows"; scene: string }
  | { kind: "noAnswer"; scene: string };

type TryScenesMessages = {
  scenesAnswers(scene: string, ids: string[]): string;
  scenesNoRows(scene: string): string;
  scenesNoAnswer(scene: string): string;
};

/** 場面の選択肢ごとに、やり取りを1つ以上と答えを1つだけ持つか。最初の誤りの種類と値を返す */
export function validateTryScenes(parts: readonly TryPart[], items: readonly TryItem[]): TryScenesFault | undefined {
  const ask = parts.find((part): part is Extract<TryPart, { type: "ask" }> => part.type === "ask");
  if (!ask || !Array.isArray(ask.fields)) return undefined;
  const [, field = "", from = "", to = ""] = ask.fields;
  const scenes = ask.choices?.[field];
  if (!Array.isArray(scenes)) return undefined;
  const rows = new Set<string>();
  const answers = new Map<string, string[]>();
  for (const item of items) {
    if (!item.values || typeof item.values !== "object") continue;
    const scene = item.values[field];
    if (scene === undefined) continue;
    const sender = item.values[from];
    const receiver = item.values[to];
    if (sender === undefined && receiver === undefined) {
      const ids = [...(answers.get(scene) ?? []), item.id];
      if (ids.length > 1) return { kind: "answers", scene, ids };
      answers.set(scene, ids);
    } else if (sender !== undefined && receiver !== undefined) {
      rows.add(scene);
    }
  }
  for (const scene of scenes) {
    if (!rows.has(scene)) return { kind: "noRows", scene };
    if (!answers.has(scene)) return { kind: "noAnswer", scene };
  }
  return undefined;
}

/** 場面の誤りを、呼ぶ側が渡した言葉の文にする */
export function tryScenesMessage(fault: TryScenesFault, m: TryScenesMessages): string {
  switch (fault.kind) {
    case "answers":
      return m.scenesAnswers(fault.scene, fault.ids);
    case "noRows":
      return m.scenesNoRows(fault.scene);
    case "noAnswer":
      return m.scenesNoAnswer(fault.scene);
  }
}
