import { fail } from "../../read-kit";
import type { SourceLine } from "../../tokenize";
import type { NotationLang } from "../../words";
import type { About, Info } from "./block";

const words = {
  ja: {
    shape: "about <ID>: <文> の形で書いてください。",
    kind: "この図には about を書けません。",
    unknown: (id: string) => `about の対象「${id}」がありません。`,
    repeated: (id: string) => `about の対象「${id}」はすでに書かれています。`,
  },
  en: {
    shape: "Write about <id>: <text>.",
    kind: "This kind of diagram does not accept about.",
    unknown: (id: string) => `There is no about target “${id}”.`,
    repeated: (id: string) => `An about entry for “${id}” already exists.`,
  },
};

export function readAbout(line: SourceLine, lang: NotationLang): About {
  const match = /^about\s+([^:]+?)\s*:\s*(\S.*)$/u.exec(line.text);
  if (!match) throw fail(line, 0, words[lang].shape);
  return { id: match[1]!.replace(/\s*->\s*/u, "->"), text: match[2]!.trim() };
}

export const infoLine = (text: string): RegExpExecArray | null =>
  /^info\s+(\S+)\s+(.+?):\s+(\S.*)$/u.exec(text);

export function readInfo(line: SourceLine, lang: NotationLang): Info {
  const match = infoLine(line.text);
  if (!match)
    throw fail(
      line,
      0,
      lang === "ja"
        ? "info <ID> <項目の名前>: <中身> の形で書いてください。"
        : "Write info <id> <heading>: <content>.",
    );
  return { id: match[1]!, title: match[2]!.trim(), text: match[3]!.trim() };
}

export function infoProblem(
  { id, title }: Info,
  seen: Set<string>,
  targets: Set<string>,
  lang: NotationLang,
) {
  if (!targets.has(id))
    return lang === "ja"
      ? `info の対象「${id}」がありません。`
      : `There is no info target “${id}”.`;
  const key = JSON.stringify([id, title]);
  if (seen.has(key))
    return lang === "ja"
      ? `info の「${id}」の項目「${title}」はすでに書かれています。`
      : `An info entry “${title}” for “${id}” already exists.`;
  seen.add(key);
}

export type DetailEntity = { id: string; name: string; note?: string; value?: string; edge?: true };

export function detailEntities(model: object): Map<string, DetailEntity> {
  const items = new Map<string, DetailEntity>();
  const visit = (value: unknown): void => {
    if (value === null || typeof value !== "object") return;
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    const record = value as Record<string, unknown>;
    const name = [record.name, record.label, record.id, record.node].find(
      (n): n is string => typeof n === "string",
    );
    const id = typeof record.id === "string" ? record.id : name;
    if (id && name && !items.has(id))
      items.set(id, {
        id,
        name,
        ...(typeof record.note === "string" ? { note: record.note } : {}),
        ...(typeof record.value === "number" || typeof record.value === "string"
          ? { value: String(record.value) }
          : {}),
      });
    if (
      record.type === "edge" &&
      typeof record.from === "string" &&
      typeof record.to === "string"
    ) {
      const id = record.from + "->" + record.to;
      items.set(id, { id, name: name ?? id, edge: true });
    }
    // 表の項目は `<表>.<項目>` で指す
    if (typeof record.id === "string" && Array.isArray(record.fields))
      for (const field of record.fields as Record<string, unknown>[]) {
        if (typeof field?.name !== "string") continue;
        const own = `${record.id}.${field.name}`;
        items.set(own, { id: own, name: field.name });
      }
    for (const [key, child] of Object.entries(record))
      if (key !== "about" && key !== "info" && key !== "define") visit(child);
  };
  visit(model);
  return items;
}

export function aboutTargets(model: object): Set<string> {
  const entities = detailEntities(model);
  return new Set([...entities.keys(), ...[...entities.values()].map(({ name }) => name)]);
}

export function aboutProblem(
  id: string,
  seen: Set<string>,
  targets: Set<string>,
  lang: NotationLang,
) {
  if (!targets.has(id)) {
    const dot = id.indexOf(".");
    const table = id.slice(0, dot);
    if (
      dot > 0 &&
      !id.includes("->") &&
      targets.has(table) &&
      [...targets].some((target) => target.startsWith(table + "."))
    ) {
      const field = id.slice(dot + 1);
      return lang === "ja"
        ? `表「${table}」に項目「${field}」がありません。`
        : `Table “${table}” has no field “${field}”.`;
    }
    return words[lang].unknown(id);
  }
  if (seen.has(id)) return words[lang].repeated(id);
  seen.add(id);
}
