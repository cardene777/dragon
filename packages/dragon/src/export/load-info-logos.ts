import { infoLine } from "../blocks/pop/about";
import type { Info } from "../blocks/pop/block";
import { infoLogoKeys, infoLogoNames, registerInfoLogos } from "../blocks/pop/info-logos";
import { isNotationJson } from "../notation-json-shape";

export function sourceInfo(source: string | object): Info[] {
  if (typeof source === "string") {
    if (!/^\s*info\s+/mu.test(source)) return [];
    const info: Info[] = [];
    for (const line of source.split(/\r?\n/u)) {
      const text = line.trim();
      if (/^step\s/u.test(text)) break;
      const match = infoLine(text);
      if (match?.[3]) info.push({ id: match[1]!, title: match[2]!.trim(), text: match[3].trim() });
    }
    return info;
  }
  const info = (source as { info?: unknown }).info;
  return Array.isArray(info)
    ? info.filter(
        (item): item is Info =>
          typeof item?.id === "string" &&
          typeof item.title === "string" &&
          typeof item.text === "string",
      )
    : [];
}

const buckets = new Map<number, Promise<void>>();

function isInfoList(source: string | object): source is readonly Pick<Info, "text">[] {
  return Array.isArray(source);
}

export async function artworkInfo(source: string | object): Promise<Info[]> {
  if (!isNotationJson(source)) return sourceInfo(source);
  const [{ notationJsonInput }, { readForm }] = await Promise.all([
    import("../notation-json"),
    import("../notation-json-form"),
  ]);
  return sourceInfo(notationJsonInput(readForm(source, "en").data, "en").diagram);
}

export async function loadInfoLogos(source: string | object): Promise<void> {
  const prepared = isNotationJson(source) ? await artworkInfo(source) : source;
  const info = isInfoList(prepared) ? prepared : sourceInfo(prepared);
  await loadLogoNames(infoLogoNames(info));
}

export async function loadLogoNames(names: Iterable<string>): Promise<void> {
  const list = [...names];
  if (!list.length) return;
  const { logoBucket } = await import("./info-logo-index");
  const needed = new Set<number>();
  for (const name of list) {
    const key = infoLogoKeys(name).find((candidate) => Object.hasOwn(logoBucket, candidate));
    if (key !== undefined) needed.add(logoBucket[key]!);
  }
  if (!needed.size) return;
  const { logoLoaders } = await import("./info-logo-loaders.js");
  await Promise.all(
    [...needed].map((id) => {
      const pending = buckets.get(id);
      if (pending) return pending;
      const loading = logoLoaders[id]!()
        .then(({ default: logos }) => registerInfoLogos(logos))
        .catch((error: unknown) => {
          buckets.delete(id);
          throw error;
        });
      buckets.set(id, loading);
      return loading;
    }),
  );
}
