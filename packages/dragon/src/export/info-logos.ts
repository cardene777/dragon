import { readFileSync } from "node:fs";
import type { Info } from "../blocks/pop/block";
import {
  findInfoLogo,
  infoLogoEntries,
  infoLogoKeys,
  infoLogosElement,
  registerInfoLogos,
} from "../blocks/pop/info-logos";
import { logoBucket } from "./info-logo-index";
import { isNotationJson, notationJsonInput } from "../notation-json";
import { readForm } from "../notation-json-form";
import { sourceInfo } from "./load-info-logos";

const loaded = new Map<number, Readonly<Record<string, string>>>();

function readLogo(key: string): string | undefined {
  if (!Object.hasOwn(logoBucket, key)) return undefined;
  const id = logoBucket[key]!;
  let logos = loaded.get(id);
  if (logos === undefined) {
    const file = new URL(`./logos/${String(id).padStart(2, "0")}.js`, import.meta.url);
    // The generator writes a JSON object after the ES export so synchronous Node
    // exports can use the same assets as the browser, including on Node 18.
    logos = JSON.parse(readFileSync(file, "utf8").slice("export default ".length)) as Record<
      string,
      string
    >;
    loaded.set(id, logos);
  }
  return logos[key];
}

export function usedInfoLogos(info: readonly Pick<Info, "text">[]): Record<string, string> {
  return infoLogoEntries(info, (name) => {
    const entries: Record<string, string> = Object.create(null);
    for (const key of new Set(infoLogoKeys(name))) {
      const logo = readLogo(key);
      if (logo !== undefined) entries[key] = logo;
    }
    return findInfoLogo(entries, name);
  });
}

export function prepareInfoLogos(input: unknown): void {
  if (typeof input === "string" || (input !== null && typeof input === "object"))
    registerInfoLogos(
      usedInfoLogos(
        sourceInfo(isNotationJson(input) ? notationJsonInput(readForm(input, "en").data, "en").diagram : input),
      ),
    );
}

export function pageInfoLogos(info: readonly Info[]): string {
  return infoLogosElement(usedInfoLogos(info));
}
