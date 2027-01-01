/**
 * 段の間に書き換わる項目の、止まった図での見せ方。
 *
 * 計算の式を書いた項目は式を、値だけを書いた項目は「前の値 → 後の値」を見せる。
 */
import type { DiagramModel } from "../../schema";

export interface ErChange {
  before: string;
  after: string;
  /** 計算の式。答えは後の値に合わせる */
  formula?: string;
  /** 行に書く字 */
  shown: string;
}

/** 書き換わる項目ごとの、前と後の値と計算の式。鍵は `<表>.<項目>` */
export function erChanges(diagram: DiagramModel): ReadonlyMap<string, ErChange> {
  const events = diagram.steps.flatMap((step) => step.events);
  const after = new Map(events.flatMap((e) => (e.type === "cell" ? [[e.field, e.value] as const] : [])));
  const formulas = new Map(events.flatMap((e) => (e.type === "formula" ? [[e.field, e.text] as const] : [])));
  return new Map(
    (diagram.er?.tables ?? []).flatMap((table) =>
      table.fields.flatMap((field): [string, ErChange][] => {
        const ref = `${table.id}.${field.name}`;
        const text = formulas.get(ref);
        const answer = text?.slice(text.lastIndexOf("=") + 1).trim();
        const value = after.get(ref) ?? (text?.includes("=") ? answer : undefined);
        if (value === undefined && text === undefined) return [];
        // 答えに単位が付いた値を後から書いた時は、式の答えもその書き方にそろえる
        const formula =
          text !== undefined && answer && value !== undefined && text.includes("=") && value.startsWith(answer)
            ? `${text.slice(0, text.lastIndexOf("=") + 1)} ${value}`
            : text;
        const last = value ?? field.value;
        if (formula === undefined && last === field.value) return [];
        return [
          [
            ref,
            {
              before: field.value,
              after: last,
              ...(formula === undefined ? {} : { formula }),
              shown: formula ?? `${field.value} → ${last}`,
            },
          ],
        ];
      }),
    ),
  );
}
