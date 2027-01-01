import type { Info } from "./block";

const PAGE_LOGOS = "dragon-info-logos";
const documents = new WeakMap<Document, Readonly<Record<string, string>>>();

const aliases: Readonly<Record<string, string>> = {
  apigateway: "awsapigateway",
  bigquery: "googlebigquery",
  cloudfront: "awscloudfront",
  s3: "awss3",
  ses: "awsses",
  sqs: "awssqs",
  google広告: "googleads",
  広告: "googleads",
  googleドライブ: "googledrive",
  ドライブ: "googledrive",
  firebasecloudmessaging: "firebase",
  lookerstudio: "looker",
  evm: "ethereum",
};
const shared: Record<string, string> = Object.create(null);

type InfoLogoLoader = (info: readonly Pick<Info, "text">[]) => Promise<void>;
let loader: InfoLogoLoader | undefined;

export function registerInfoLogoLoader(load: InfoLogoLoader): void {
  loader = load;
}

export function requestInfoLogos(doc: Document, info: readonly Info[]): Promise<void> | undefined {
  if (loader && [...infoLogoNames(info)].some((name) => !infoLogo(doc, name))) return loader(info);
}

export function registerInfoLogos(logos: Readonly<Record<string, string>>): void {
  Object.assign(shared, logos);
}

const shortName = (key: string): string =>
  key.replace(/^(amazon|aws|apache|google|microsoft|azure)(?=.)/u, "");

export function infoLogoKey(name: string): string {
  const normalized = name.toLowerCase().replace(/[\s._-]/gu, "");
  if (/^erc\d+$/u.test(normalized)) return "ethereum";
  const shorter = shortName(normalized);
  if (Object.hasOwn(aliases, normalized)) return aliases[normalized]!;
  return Object.hasOwn(aliases, shorter) ? aliases[shorter]! : normalized;
}

export function infoLogoKeys(name: string): readonly [string, string] {
  const key = infoLogoKey(name);
  return [key, shortName(key)];
}

export function findInfoLogo(
  entries: Readonly<Record<string, string>>,
  name: string,
): string | undefined {
  const [key, shorter] = infoLogoKeys(name);
  const value = Object.hasOwn(entries, key)
    ? entries[key]
    : Object.hasOwn(entries, shorter)
      ? entries[shorter]
      : undefined;
  return typeof value === "string" && value.startsWith("data:image/svg+xml,") ? value : undefined;
}

export function infoLogo(doc: Document, name: string): string | undefined {
  let entries = documents.get(doc);
  if (!entries) {
    try {
      entries = JSON.parse(doc.getElementById(PAGE_LOGOS)?.textContent ?? "{}") as Record<
        string,
        string
      >;
      if (!entries || typeof entries !== "object") return;
    } catch {
      return;
    }
    documents.set(doc, entries);
  }
  return findInfoLogo(entries, name) ?? findInfoLogo(shared, name);
}

export const infoChipNames = (text: string): string[] => text.split(", ");

export const infoTechnologyNames = (text: string): string[] =>
  text
    .split(/,\s*/u)
    .map((name) => name.trim())
    .filter(Boolean);

export const TECHNOLOGY_INFO = ["技術", "使っている技術", "Technology", "Tech", "Built with"];
export const isTechnologyInfo = ({ title }: Pick<Info, "title">): boolean =>
  TECHNOLOGY_INFO.some((name) => name.toLowerCase() === title.trim().toLowerCase());

const plainTechnology = /^(http|cloud|files|ads|maps|pay|rest|meet)$/iu;

export const technologyLogoNames = (name: string): boolean => !plainTechnology.test(name);

/** 項目の札と技術の一覧で引く名前を集める。 */
export function infoLogoNames(info: readonly Pick<Info, "text">[]): Set<string> {
  const names = new Set<string>();
  for (const { text } of info) {
    for (const name of infoChipNames(text)) names.add(name);
    for (const name of infoTechnologyNames(text)) names.add(name);
  }
  return names;
}

export function infoLogoEntries(
  info: readonly Pick<Info, "text">[],
  lookup: (name: string) => string | undefined,
): Record<string, string> {
  const entries: Record<string, string> = Object.create(null);
  for (const name of infoLogoNames(info)) {
    const logo = lookup(name);
    if (logo) entries[infoLogoKey(name)] = logo;
  }
  return entries;
}

export function infoLogosElement(entries: Readonly<Record<string, string>>): string {
  if (!Object.keys(entries).length) return "";
  return `<script type="application/json" id="${PAGE_LOGOS}">${JSON.stringify(entries).replaceAll("<", "\\u003c")}</script>`;
}

export const drawnLogo = (name: string): string | undefined =>
  typeof document === "undefined" ? findInfoLogo(shared, name) : infoLogo(document, name);
