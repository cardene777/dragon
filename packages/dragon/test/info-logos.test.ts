import { expect, it, vi } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { drawnLogo, infoLogoKeys, infoLogoNames } from "../src/blocks/pop/info-logos";
import { embedPageWith } from "../src/export/embed";
import { pageInfoLogos, usedInfoLogos } from "../src/export/info-logos";
import { logoBucket } from "../src/export/info-logo-index";
import { logoLoaders } from "../src/export/info-logo-loaders.js";
import { loadInfoLogos, sourceInfo } from "../src/export/load-info-logos";
import "./built-globals";

const requests = vi.hoisted(() => new Set<number>());
const bucketOf = (name: string) => {
  const key = infoLogoKeys(name).find((candidate) => Object.hasOwn(logoBucket, candidate));
  return key === undefined ? undefined : logoBucket[key];
};
vi.mock("../src/export/info-logo-loaders.js", async (original) => {
  const { logoLoaders } = await original<typeof import("../src/export/info-logo-loaders.js")>();
  return {
    logoLoaders: logoLoaders.map((load, id) => () => {
      requests.add(id);
      return load();
    }),
  };
});

it("loads only the relevant chunks and retains logos from earlier diagrams", async () => {
  const plain =
    "architecture Shop\nstep Say\n  say Describe the shop.\n    info A Technology: Stripe";
  await loadInfoLogos(sourceInfo(plain));
  expect(requests.size).toBe(0);

  const notation = "architecture Shop\ninfo A Technology: Amazon S3, Node.js\nstep Send";
  await loadInfoLogos(sourceInfo(notation));
  const needed = [...new Set(["Amazon S3", "Node.js"].map(bucketOf))].sort();
  expect([...requests].sort()).toEqual(needed);
  const node = drawnLogo("Node.js");
  expect(node).toMatch(/^data:image\/svg\+xml,/u);
  expect(drawnLogo("Amazon S3")).toBe(usedInfoLogos([{ text: "Amazon S3" }]).awss3);
  expect(infoLogoKeys("Amazon S3")).toEqual(["awss3", "s3"]);

  await loadInfoLogos(
    sourceInfo({ version: 2, info: [{ id: "A", title: "Technology", text: "Stripe" }] }),
  );
  expect(drawnLogo("Stripe")).toMatch(/^data:image\/svg\+xml,/u);
  expect(drawnLogo("Node.js")).toBe(node);
});

it("keeps all architecture gallery logo buckets below 200,000 compressed bytes", () => {
  const gallery = new URL("../examples/", import.meta.url);
  const names = new Set<string>();
  for (const file of readdirSync(gallery)) {
    if (!file.endsWith(".dragon")) continue;
    const source = readFileSync(new URL(file, gallery), "utf8");
    if (!/^architecture\s/mu.test(source)) continue;
    for (const name of infoLogoNames(sourceInfo(source))) names.add(name);
  }
  const buckets = new Set([...names].flatMap((name) => bucketOf(name) ?? []));
  expect(buckets.size).toBeGreaterThan(0);
  const bytes = [...buckets].reduce((total, id) => {
    const file = new URL(`../src/export/logos/${String(id).padStart(2, "0")}.js`, import.meta.url);
    return total + gzipSync(readFileSync(file), { level: 1 }).length;
  }, 0);
  expect(bytes).toBeLessThanOrEqual(200_000);
});

it("loads logos for technology names nested in notation-friendly JSON", async () => {
  const author = {
    kind: "architecture",
    title: "Shop",
    boxes: [{ id: "shop", info: { Technology: "Docker, Kubernetes" } }],
    groups: [{ id: "store", boxes: [{ id: "web", info: { Technology: "Next.js" } }] }],
  };
  await loadInfoLogos(author);
  for (const technology of ["Docker", "Kubernetes", "Next.js"])
    expect(drawnLogo(technology), technology).toMatch(/^data:image\/svg\+xml,/u);
});

it("inlines only the used logo even when other logos share its chunk", async () => {
  const logos = (await logoLoaders[logoBucket.stripe!]!()).default;
  expect(Object.keys(logos).length).toBeGreaterThan(1);
  const page = pageInfoLogos([{ id: "A", title: "Technology", text: "Stripe" }]);
  expect(JSON.parse(page.replace(/^[^>]*>|<\/script>$/gu, ""))).toEqual({ stripe: logos.stripe });
  expect(pageInfoLogos([])).toBe("");
  const embedded = embedPageWith(
    `<html lang="en"><pre class="dragon">architecture Shop
box A
box B
info A Technology: Stripe
step Order
  A -> B: Pay
</pre><script src="./dist/cdn/dragon.js"></script></html>`,
    "/* offline script */",
  );
  expect(embedded).toContain(page);
  expect(embedded).toContain("<script>/* offline script */</script>");
});
