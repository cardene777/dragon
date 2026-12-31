import type { NotationLang } from "../../words";

export type TaskState = "done" | "doing" | "next";

export const TASK_STATE_WORDS: Record<NotationLang, Record<TaskState, string>> = {
  ja: { done: "完了", doing: "進行中", next: "予定" },
  en: { done: "Done", doing: "In progress", next: "Coming up" },
};

/** 今日から見た作業の進み。今日を書いていない図では決めない */
export function taskState(
  task: { from: number; to: number },
  today: number | undefined,
): TaskState | undefined {
  if (today === undefined) return undefined;
  return task.to < today ? "done" : task.from > today ? "next" : "doing";
}
