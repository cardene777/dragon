import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const directory = new URL("../src/export/logos/", import.meta.url);
const chunkCount = 256;
const largeChunks = 64;
const vendorChunks = 48;
const regularChunks = chunkCount - largeChunks - vendorChunks;
const firstLarge = chunkCount - largeChunks;
const stem = (i) => String(i).padStart(2, "0");
const names = Array.from({ length: chunkCount }, (_, i) => `${stem(i)}.js`);
const shortName = (key) => key.replace(/^(amazon|aws|apache|google|microsoft|azure)(?=.)/u, "");
const checksum = (key) => {
  let hash = 2166136261;
  for (const char of key) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return hash >>> 0;
};

// An optional source is a JSON object (or an ES module exporting it). Otherwise
// rebuild the directory and shards from the data already checked into the repo.
const source = process.argv[2];
const logos = source
  ? source.endsWith(".json")
    ? JSON.parse(await readFile(source, "utf8"))
    : (await import(pathToFileURL(resolve(source)).href)).default
  : Object.assign(
      Object.create(null),
      ...(await Promise.all(
        (await readdir(directory))
          .filter((name) => names.includes(name))
          .map(async (name) => (await import(new URL(name, directory).href)).default),
      )),
    );
if (!Object.keys(logos).length) throw new Error("The info-logo catalog is empty.");

const buckets = names.map(() => Object.create(null));
const keys = Object.keys(logos).sort();
const vendors = new Set(keys.filter((key) => shortName(key) !== key).map(shortName));
for (const key of keys) {
  const logo = logos[key];
  if (!key || /\s/u.test(key)) throw new Error(`Invalid logo key: ${key}`);
  if (typeof logo !== "string" || !logo.startsWith("data:image/svg+xml,")) {
    throw new Error(`Invalid SVG for ${key}`);
  }
  // Large illustrations and vendor aliases have their own chunks so they do not
  // inflate downloads for smaller, unrelated marks.
  const short = shortName(key);
  const hash = checksum(short);
  const bucket =
    logo.length > 8 * 1024
      ? firstLarge + (hash % largeChunks)
      : vendors.has(short)
        ? regularChunks + (hash % vendorChunks)
        : hash % regularChunks;
  buckets[bucket][key] = logo;
}

await mkdir(directory, { recursive: true });
const sourceNote = "// Generated from Iconify Logos 1.2.21 and Simple Icons 1.2.108, CC0.\n";
const keyLists = buckets.map((bucket) => Object.keys(bucket).join(" "));
await Promise.all([
  ...buckets.map((bucket, i) =>
    writeFile(new URL(names[i], directory), `export default ${JSON.stringify(bucket, null, 1)}\n`),
  ),
  writeFile(
    new URL("../src/export/info-logo-index.ts", import.meta.url),
    `${sourceNote}const keysByBucket = ${JSON.stringify(keyLists, null, 2)};
const index: Record<string, number> = Object.create(null);
keysByBucket.forEach((keys, id) => {
  if (!keys) return;
  for (const key of keys.split(" ")) index[key] = id;
});
export const logoBucket: Readonly<Record<string, number>> = index;
`,
  ),
  writeFile(
    new URL("../src/export/info-logo-loaders.js", import.meta.url),
    `${sourceNote}export const logoLoaders = [\n${names.map((name) => `  () => import("./logos/${name}"),`).join("\n")}\n];\n`,
  ),
  writeFile(
    new URL("../src/export/info-logo-all.js", import.meta.url),
    `${sourceNote}${names.map((name, id) => `import bucket${id} from "./logos/${name}";`).join("\n")}\n\nexport const logoTables = [\n${names.map((_, id) => `  bucket${id},`).join("\n")}\n];\n`,
  ),
]);
