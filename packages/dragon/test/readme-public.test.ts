/**
 * 公開できる形の README (#3881)。
 *
 * GitHub は `dragon` の囲みを字のまま出すので、README を開いた人は描いた図を 1 枚も見られなかった。
 * 4 つの README (repo の 2 つと npm の頁の 2 つ) の頭に、再生の帯つきの図の絵、札、mermaid と比べる表を置き、
 * 図の種類の一覧を種類ごとの絵で見せる。種類ごとの記法の細部は記法の手引き (`quick-start.en.md` と `quick-start.md`) へ移す。
 * 絵は `pnpm readme:images` (`scripts/readme-images.mjs`) が見本の記法から作り直す。
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { KIND_FOLDERS } from "../src/kinds/index";
import "../src/kinds/basics";
import "../src/kind-use/architecture";
// 組み立てが本体に埋める共有のブロック集と絵柄集を、src を読む検査にも置く (#3763)
import "./built-globals";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const read = (path: string): string => readFileSync(join(ROOT, path), "utf8");

/** npm の頁は相対パスの絵を出さないので、npm の README は絵をこの URL で指す */
const RAW = "https://raw.githubusercontent.com/cardene777/dragon/main/";
/** npm の頁の README が repo の file へ繋ぐ時の URL */
const BLOB = "https://github.com/cardene777/dragon/blob/main/";

type Lang = "ja" | "en";
type Readme = { lang: Lang; path: string; npm: boolean };
const READMES: Readme[] = [
  { lang: "en", path: "README.md", npm: false },
  { lang: "ja", path: "README.ja.md", npm: false },
  { lang: "en", path: "packages/dragon/README.md", npm: true },
  { lang: "ja", path: "packages/dragon/README.ja.md", npm: true },
];

/** 言葉ごとの記法の手引き */
const GUIDES: Record<Lang, string> = { en: "packages/dragon/examples/quick-start.en.md", ja: "packages/dragon/examples/quick-start.md" };

/** 図の種類の名前。README の一覧と手引きの節の見出しに同じ名前を使う */
const KIND_LABELS: Record<Lang, Record<string, string>> = {
  ja: {
    architecture: "構成図",
    pipe: "お金の流れ図",
    layers: "レイヤー図",
    flow: "フロー図",
    sequence: "シーケンス図",
    state: "状態遷移図",
    steps: "ステップ図",
    cycle: "循環図",
    git: "Gitのブランチ図",
    er: "ER図",
    mind: "マインドマップ",
    tree: "ツリー図",
    match: "対応図",
    net: "ネットワーク図",
    chart: "グラフ",
    time: "タイムライン",
    plan: "ガントチャート",
    sankey: "サンキー図",
    sum: "計算式の図",
    scale: "ゲージ",
    heat: "ヒートマップ",
    stat: "数字のカード",
    judge: "判定表",
    matrix: "4象限マトリクス",
    compare: "ビフォーアフター図",
    table: "比較表",
    venn: "ベン図",
    pairs: "対比図",
    lineup: "担当表",
    cards: "受け渡し図",
    nest: "入れ子図",
    parts: "分解図",
    stock: "割り当て図",
    try: "シミュレーション図",
    checkout: "購入を試す図",
  },
  en: {
    architecture: "Architecture diagram",
    pipe: "Money flow",
    layers: "Layer diagram",
    flow: "Flowchart",
    sequence: "Sequence diagram",
    state: "State diagram",
    steps: "Step diagram",
    cycle: "Cycle diagram",
    git: "Git branch diagram",
    er: "ER diagram",
    mind: "Mind map",
    tree: "Tree diagram",
    match: "Mapping diagram",
    net: "Network diagram",
    chart: "Chart",
    time: "Timeline",
    plan: "Gantt chart",
    sankey: "Sankey diagram",
    sum: "Formula",
    scale: "Gauge",
    heat: "Heat map",
    stat: "Key figures",
    judge: "Decision table",
    matrix: "Quadrant matrix",
    compare: "Before and after",
    table: "Comparison table",
    venn: "Venn diagram",
    pairs: "Contrast diagram",
    lineup: "Assignment board",
    cards: "Handover diagram",
    nest: "Nested diagram",
    parts: "Breakdown",
    stock: "Allocation diagram",
    try: "Simulation",
    checkout: "Checkout trial",
  },
};

/** mermaid と比べる表の節の見出しと、表の 4 つの行の頭 */
const COMPARE: Record<Lang, { heading: string; rows: string[] }> = {
  en: { heading: "Why dragon", rows: ["What you get", "Look", "Export", "Writing with AI"] },
  ja: { heading: "mermaidとの違い", rows: ["出来上がる物", "見た目", "書き出し", "AIで書く時"] },
};

/** 図の種類の一覧の節の見出しと、手引きの種類の節をまとめる見出し */
const KINDS_HEADING: Record<Lang, { readme: string; guide: string }> = {
  en: { readme: "Diagram kinds", guide: "Diagram kinds" },
  ja: { readme: "描ける図", guide: "図の種類" },
};

const kinds = (): string[] => Object.keys(KIND_FOLDERS).sort();

/** README の冒頭 (最初の `## ` の見出しの前まで) */
const leadOf = (text: string): string => text.split(/^## /mu)[0] ?? "";

/** `## <見出し>` の節の本文。次の `## ` の見出しの前まで。無ければ空 */
const sectionOf = (text: string, heading: string): string => text.split(new RegExp(`^## ${heading}$`, "mu"))[1]?.split(/^## /mu)[0] ?? "";

/** GitHub が見出しに付ける繋ぎ先の名前 */
const anchorOf = (heading: string): string =>
  heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s/gu, "-");

/**
 * code の囲みと行の中の code を除いた本文。囲みは開いた印と同じ字で、同じ数以上並ぶ行で閉じる (```` の中の ``` は閉じない)。
 * 書き方の例として囲みや code に書いた絵や繋ぎ先は、README が指す物でないため数えない
 */
const withoutFences = (text: string): string => {
  const kept: string[] = [];
  let fence = "";
  for (const line of text.split("\n")) {
    const mark = /^\s*(`{3,}|~{3,})/u.exec(line)?.[1] ?? "";
    if (fence === "" && mark !== "") fence = mark;
    else if (fence !== "" && mark.startsWith(fence) && line.trim() === mark) fence = "";
    else if (fence === "") kept.push(line);
  }
  return kept.join("\n");
};
const withoutCode = (text: string): string => withoutFences(text).replace(/(`+).*?\1/gu, "");

/**
 * 地の文の中の、30語を超える文。codeの囲み、表、HTMLの行、見出し、絵の行は数えない。
 * 英語のREADMEと英語の手引きの図の種類の節が同じ数え方を使う (#3881、#3884)
 */
const longSentences = (text: string): string[] =>
  withoutFences(text)
    .split("\n")
    .filter((line) => line.trim() !== "" && !/^\s*(#|\||<|>|!\[)/u.test(line))
    .flatMap((line) => line.split(/(?<=[.!?])\s+(?=[A-Z`(])/u))
    .filter((sentence) => sentence.split(/\s+/u).filter(Boolean).length > 30);

/** 本文が指す絵の置き場 (`<img src>`、`<source srcset>`、`![](...)`) */
const pictureRefs = (text: string): string[] => {
  const body = withoutCode(text);
  return [
    ...[...body.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gu)].map((m) => m[1] ?? ""),
    ...[...body.matchAll(/<source\b[^>]*\bsrcset="([^"]+)"/gu)].map((m) => m[1] ?? ""),
    ...[...body.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/gu)].map((m) => m[1] ?? ""),
  ];
};

/** 本文が指す繋ぎ先 (`[](...)` と `<a href>`)。絵の `![](...)` は除く */
const linkRefs = (text: string): string[] => {
  const body = withoutCode(text);
  return [...[...body.matchAll(/(?<!!)\[[^\]]*\]\(([^)\s]+)\)/gu)].map((m) => m[1] ?? ""), ...[...body.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gu)].map((m) => m[1] ?? "")];
};

/** README の置き場から見た `docs/readme` の下の file の書き方。npm の README は絶対 URL、repo の README は相対パス */
const docsRef = (readme: Readme, file: string): string =>
  readme.npm ? `${RAW}docs/readme/${file}` : `docs/readme/${file}`;

/**
 * README の置き場から見た図の絵の書き方。日本語のREADMEは日本語の見本から描いた`docs/readme/ja`の下の絵を指す (#3887)。
 * 札は言葉で分けないので`docsRef`で指す
 */
const pictureRef = (readme: Readme, file: string): string => docsRef(readme, readme.lang === "ja" ? `ja/${file}` : file);

/** README の置き場から見た手引きの書き方 */
const guideRef = (readme: Readme): string =>
  readme.npm ? `${BLOB}${GUIDES[readme.lang]}` : GUIDES[readme.lang];

/** `<picture>` の塊のうち、明るい表示の絵と暗い表示の絵を持つ物 */
const hasPicture = (text: string, light: string, dark: string): boolean =>
  [...text.matchAll(/<picture>([\s\S]*?)<\/picture>/gu)].some((m) => {
    const block = m[1] ?? "";
    return (
      block.includes(`media="(prefers-color-scheme: dark)" srcset="${dark}"`) &&
      block.includes(`src="${light}"`)
    );
  });

/** 絵を作り直す script が持つ一覧。まだ無い時は undefined */
type ImagesModule = {
  README_KINDS: { kind: string; example: string }[];
  HERO: {
    examples: string[];
    columns: number;
    cell: { width: number; height: number };
    gap: number;
    scale: number;
  };
  PALETTE: undefined;
  THEMES: string[];
  LANGS?: string[];
};
const loadImagesModule = async (): Promise<ImagesModule | undefined> => {
  const path = join(ROOT, "scripts/readme-images.mjs");
  if (!existsSync(path)) return undefined;
  return (await import(pathToFileURL(path).href)) as ImagesModule;
};

describe("公開できる形の README (#3881)", () => {
  it("readme-public-hero-first", () => {
    // 4 つの README は、最初の `##` の節より前に先頭の絵を持ち、暗い表示では暗い意匠の絵を出す
    for (const readme of READMES) {
      const lead = leadOf(read(readme.path));
      // 仕様の変更 (#3887): 日本語のREADMEは日本語の見本から描いた絵を指す
      expect(hasPicture(lead, pictureRef(readme, "hero.png"), pictureRef(readme, "hero-dark.png")),`${readme.path} の冒頭に、暗い表示の絵も持つ先頭の絵 (<picture>) が無い`).toBe(true);
    }
  });

  it("fits six diagrams and matching outer margins in each README hero", async () => {
    const images = await loadImagesModule();
    expect(images, "scripts/readme-images.mjs が無い").toBeDefined();
    if (!images) return;
    const { examples, columns, cell, gap, scale } = images.HERO;
    expect(examples).toHaveLength(6);
    expect(columns).toBe(3);
    for (const lang of ["en", "ja"] as const) {
      for (const theme of ["hero", "hero-dark"]) {
        const file = `docs/readme/${lang === "ja" ? "ja/" : ""}${theme}.png`;
        const png = readFileSync(join(ROOT, file));
        expect(png.readUInt32BE(16) / scale, file).toBe(3 * cell.width + 4 * gap);
        expect(png.readUInt32BE(20) / scale, file).toBe(2 * cell.height + 3 * gap);
      }
    }
  });

  it("readme-public-badges", () => {
    // 4 つの README は、npm の版、ライセンス、見本帳の 3 つの札を題の下に持つ。札は repo の中に置き、版の札は今の版を書く
    const version = (JSON.parse(read("packages/dragon/package.json")) as { version: string }).version;
    for (const readme of READMES) {
      const lead = leadOf(read(readme.path));
      const pictures = pictureRefs(lead);
      for (const badge of ["npm", "license", "catalog"]) {
        expect(pictures, `${readme.path} の冒頭に ${badge} の札が無い`).toContain(docsRef(readme, `badges/${badge}.svg`));
      }
      expect(pictures.some((src) => src.includes("img.shields.io")), `${readme.path} が外の札 (img.shields.io) を読む`).toBe(false);
    }
    const npm = existsSync(join(ROOT, "docs/readme/badges/npm.svg")) ? read("docs/readme/badges/npm.svg") : "";
    expect(npm, "npm の札が今の版を書いていない").toContain(`v${version}`);
  });

  it("readme-public-compares-with-mermaid", () => {
    // 4 つの README は、mermaid と dragon を比べる表を持ち、表は出来上がる物、見た目、書き出し、AI で書く時の 4 行を持つ
    for (const readme of READMES) {
      const { heading, rows } = COMPARE[readme.lang];
      const section = sectionOf(read(readme.path), heading);
      expect(section, `${readme.path} に ${heading} の節が無い`).not.toBe("");
      expect(
        /^\|\s*\|\s*mermaid\s*\|\s*dragon\s*\|$/mu.test(section),
        `${readme.path} の ${heading} の節に mermaid と dragon の表が無い`,
      ).toBe(true);
      const heads = [...section.matchAll(/^\| ([^|]+?) \|/gmu)].map((m) => m[1]?.trim() ?? "");
      for (const row of rows)
        expect(heads, `${readme.path} の比べる表に ${row} の行が無い`).toContain(row);
    }
  });

  it("readme-public-kinds-gallery", () => {
    // 4つのREADMEは全種類へのリンクを持ち、手元に絵がある時は明暗の両方を指す。
    for (const readme of READMES) {
      const section = sectionOf(read(readme.path), KINDS_HEADING[readme.lang].readme);
      expect(section, `${readme.path} に図の種類の一覧の節が無い`).not.toBe("");
      const links = linkRefs(section);
      for (const kind of kinds()) {
        const name = KIND_LABELS[readme.lang][kind] ?? kind;
        expect(section, `${readme.path} の図の種類の一覧に ${name} が無い`).toContain(name);
        expect(links, `${readme.path} の ${name} が手引きの ${name} の節へ繋がない`).toContain(
          `${guideRef(readme)}#${anchorOf(name)}`,
        );
        const dark = pictureRef(readme, `kinds/${kind}-dark.png`);
        const light = pictureRef(readme, `kinds/${kind}.png`);
        const available = [light, dark].every((path) =>
          existsSync(join(ROOT, path.replace(RAW, ""))),
        );
        if (!available) {
          expect(pictureRefs(section)).not.toContain(light);
          expect(pictureRefs(section)).not.toContain(dark);
          continue;
        }
        // 仕様の変更 (#3887): 日本語のREADMEは日本語の見本から描いた絵を指す
        expect(hasPicture(section, pictureRef(readme, `kinds/${kind}.png`), pictureRef(readme, `kinds/${kind}-dark.png`)),`${readme.path} の ${name} に明るい表示と暗い表示の絵が無い`).toBe(true);
      }
    }
  });

  it("readme-public-pictures-exist", () => {
    // 4 つの README が指す絵の file は、全て `docs/readme` の下に在る
    for (const readme of READMES) {
      const local = pictureRefs(read(readme.path)).map((src) => src.replace(RAW, ""));
      expect(local.length, `${readme.path} が絵を 1 枚も指さない`).toBeGreaterThan(0);
      for (const src of local) {
        expect(src.startsWith("docs/readme/"), `${readme.path} の絵 ${src} が docs/readme の下に無い`).toBe(true);
        expect(existsSync(join(ROOT, src)), `${readme.path} が指す絵 ${src} が無い`).toBe(true);
      }
    }
  });

  it("readme-public-npm-absolute-pictures", () => {
    // npm の README 2 つは、絵を repo の絶対 URL で指す
    for (const readme of READMES.filter((r) => r.npm)) {
      const pictures = pictureRefs(read(readme.path));
      expect(pictures.length, `${readme.path} が絵を 1 枚も指さない`).toBeGreaterThan(0);
      for (const src of pictures) expect(src.startsWith(`${RAW}docs/readme/`), `${readme.path} の絵 ${src} が repo の絶対 URL でない`).toBe(true);
    }
  });

  it("readme-public-npm-refuses-relative-paths", () => {
    // npm の頁に出る README (`packages/dragon/README.md`) は、相対パスで指す絵と、相対パスで指す繋ぎ先を持たない。
    // npm の頁は相対パスを repo の file へ繋がないため。日本語版は GitHub で開くので、隣の英語版への相対の繋ぎを残す
    const text = read("packages/dragon/README.md");
    const relative = [...pictureRefs(text), ...linkRefs(text)].filter((ref) => !/^(https?:|#|mailto:)/u.test(ref));
    expect(relative, "packages/dragon/README.md が相対パスで絵か繋ぎ先を指す").toEqual([]);
  });

  it("readme-images-list-matches-gallery", async () => {
    // `pnpm readme:images` の命令が在り、絵にする種類と見本は README の一覧と同じで、絵は既定の意匠 paper の明るい表示と暗い表示で書く
    const scripts = (JSON.parse(read("package.json")) as { scripts: Record<string, string> }).scripts;
    expect(scripts["readme:images"], "package.json に readme:images の命令が無い").toBe("node scripts/readme-images.mjs");
    const images = await loadImagesModule();
    expect(images, "scripts/readme-images.mjs が無い").toBeDefined();
    if (!images) return;
    const pictured = kinds();
    expect(
      images.README_KINDS.map((entry) => entry.kind).sort(),
      "絵を作る種類が README の一覧と合わない",
    ).toEqual(pictured);
    // 仕様の変更 (#3887): 英語と日本語の2つの言葉で絵を描く。日本語の絵は日本語の見本 (`<見本>.dragon`) から描く
    expect(images.LANGS, "絵が英語と日本語の2つの言葉で描かれない").toEqual(["en", "ja"]);
    for (const { kind, example } of [
      ...images.README_KINDS,
      ...images.HERO.examples.map((example) => ({ kind: "hero", example })),
    ]) {
      expect(
        existsSync(join(ROOT, `packages/dragon/examples/${example}.en.dragon`)),
        `${kind} の絵の見本 ${example}.en.dragon が無い`,
      ).toBe(true);
      expect(
        existsSync(join(ROOT, `packages/dragon/examples/${example}.dragon`)),
        `${kind} の絵の日本語の見本 ${example}.dragon が無い`,
      ).toBe(true);
    }
    expect(images.PALETTE, "色味を渡さず既定の意匠で描く").toBeUndefined();
    expect(images.THEMES, "絵が明るい表示と暗い表示の 2 つで描かれない").toEqual(["light", "dark"]);
  });

  it("guide-has-a-section-per-kind", () => {
    // 記法の手引き 2 つは35種類の節を持ち、各節はその種類の頭の語の書き方を持つ
    for (const lang of ["en", "ja"] as const) {
      const guide = read(GUIDES[lang]);
      const section = sectionOf(guide, KINDS_HEADING[lang].guide);
      expect(section, `${GUIDES[lang]} に図の種類の節 (## ${KINDS_HEADING[lang].guide}) が無い`).not.toBe("");
      for (const kind of kinds()) {
        const name = KIND_LABELS[lang][kind] ?? kind;
        const body = section.split(new RegExp(`^### ${name}$`, "mu"))[1]?.split(/^### /mu)[0] ?? "";
        expect(body, `${GUIDES[lang]} に ${name} の節が無い`).not.toBe("");
        expect(
          body.includes(`\`${kind} `),
          `${GUIDES[lang]} の ${name} の節に \`${kind} …\` の書き方が無い`,
        ).toBe(true);
      }
    }
  });

  it("readme-public-holds-no-kind-notation", () => {
    // 4 つの README は、図の種類ごとの記法の小節を持たない
    for (const readme of READMES) {
      const names = new Set(Object.values(KIND_LABELS[readme.lang]));
      const subsections = [...read(readme.path).matchAll(/^### (.+)$/gmu)].map((m) => (m[1] ?? "").trim());
      const kindSections = subsections.filter((title) => names.has(title) || /(look|looks) of an? .+ (diagram|graph)$/iu.test(title) || /の(見た目|形)$/u.test(title));
      expect(kindSections, `${readme.path} が図の種類ごとの記法の小節を持つ`).toEqual([]);
    }
  });

  it("readme-english-short-lines", () => {
    // 英語版の 2 つの README は、30 語を超える文を持たない。code の囲み、表、HTML の行、見出しは数えない
    // 仕様の変更 (#3884): 数え方を longSentences に出し、英語の手引きの検査と共有する。READMEへの判定は変わらない
    for (const readme of READMES.filter((r) => r.lang === "en")) {
      expect(longSentences(read(readme.path)), `${readme.path} に 30 語を超える文が在る`).toEqual([]);
    }
  });

  it("guide-english-short-lines", () => {
    // 英語の手引きは、英語のREADMEと同じ数え方で30語を超える文を持たない (#3884)
    // 仕様の変更 (#3889): 図の種類の節だけでなく、手引きの全ての節を見る
    expect(longSentences(read(GUIDES.en)), `${GUIDES.en} に30語を超える文が在る`).toEqual([]);
  });
});

/** npm の頁の README 2 つの、説明の頁の節の見出し (#4044) */
const GUIDE_PAGE_HEADING: Record<Lang, string> = { en: "### Guide page", ja: "### 説明のページ" };

/** npm の頁の README の説明の頁の節。code の囲みを除き、節の見出しの後から次の `## ` の見出しの前まで (#4044) */
const guidePageSection = (readme: Readme): string =>
  withoutFences(read(readme.path))
    .split(new RegExp(`^${GUIDE_PAGE_HEADING[readme.lang]}$`, "mu"))[1]
    ?.split(/^## /mu)[0]
    ?.replaceAll("ページ", "頁") ?? "";

/** 節が持たない書き方の名前。`parts` は書き方の名前と、その書き方を読む形 (#4044) */
const absentParts = (text: string, parts: Record<string, RegExp>): string[] =>
  Object.entries(parts)
    .filter(([, pattern]) => !pattern.test(text))
    .map(([part]) => part);

/** 言葉ごとに、節が書く書き方を読む形を持つ README の節の検査 (#4044) */
const expectGuidePageDescribes = (what: string, parts: Record<Lang, Record<string, RegExp>>): void => {
  for (const readme of READMES.filter((r) => r.npm)) {
    const section = guidePageSection(readme);
    expect(section, `${readme.path} に説明の頁の節が無い`).not.toBe("");
    expect(absentParts(section, parts[readme.lang]), `${readme.path} の説明の頁の節が書かない${what}`).toEqual([]);
  }
};

/** 変更の一覧の `file` (repo の根から) の項。項は `- ` で始まる行 (#4044) */
const changelogItems = (file: string): string[] =>
  read(file)
    .split("\n")
    .filter((line) => line.startsWith("- "));

/*
 * #4024 で話題が 2 つ以上の説明の頁は、頁の上のヘッダーに題と全体像と話題のタブを置き、左の目次に開いている話題の問いだけを並べる形になった。
 * #4029 で見出しは h1 から h5 まで段ごとに違う形になった。スキルの参照 page.md は #4036 で直したが、
 * npm の頁の README 2 つは、節に `2-1` の番号が付き、上のタブが無く、左の目次が全ての話題と問いを並べると書いたままだった
 */
describe("README の説明の頁の節がヘッダーのタブと開いている話題の目次と見出しの形を書く (#4044)", () => {
  it("readme-guide-names-no-old-form", () => {
    const old: Record<Lang, RegExp> = {
      // 頁の行の開閉の矢印は #4086 で戻したので、矢印で並びを開け閉めする行は古い形に数えない
      en: /\bnumbered\b|`?\b\d+-\d+\b`?|lists every (?:topic|question)|no tabs at the top|arrow before a topic/iu,
      ja: /番号つき|`?\b\d+-\d+\b`?|全ての話題と問い|全ての話題を並べ|上のタブを持たず/u,
    };
    for (const readme of READMES.filter((r) => r.npm)) {
      const section = guidePageSection(readme);
      expect(section, `${readme.path} に説明の頁の節が無い`).not.toBe("");
      const stale = section
        .split("\n")
        .filter((line) => old[readme.lang].test(line))
        .map((line) => `${readme.path}: ${line}`);
      expect(stale, "節に番号が付く、頁が上のタブを持たない、目次が全ての話題と問いを並べる、話題の前に矢印を置くと読める行").toEqual([]);
    }
  });

  it("readme-guide-describes-header-tabs", () => {
    expectGuidePageDescribes("ヘッダーの形", {
      en: {
        ヘッダーが題と全体像と話題ごとのタブを持つ:
          /header[^\n]*the title and tabs for the overview and each topic/u,
        開いている話題のタブを太字と下線で示す: /tab of the open topic is bold and underlined/u,
        タブが題の横に入らない時は題の下の段へ移る: /tabs do not fit[^\n]*row under the title/u,
        携帯の幅ではタブの段を横に送る: /On a phone[^\n]*row of tabs scrolls sideways/u,
      },
      ja: {
        ヘッダーが題と全体像と話題ごとのタブを持つ: /ヘッダー[^\n]*タイトルと全体像と話題ごとのタブ/u,
        開いている話題のタブを太字と下線で示す: /開いている話題のタブ[^\n]*太字と下線/u,
        タブが題の横に入らない時は題の下の段へ移る: /タブがタイトルの横に入らない[^\n]*タイトルの下へ移/u,
        携帯の幅ではタブの段を横に送る: /スマホの幅[^\n]*タブを横に送/u,
      },
    });
  });

  it("readme-guide-describes-open-topic-menu", () => {
    expectGuidePageDescribes("左の目次の形", {
      en: {
        左の目次は開いている話題の問いだけを並べる:
          /menu on the left lists only the questions of the open topic/u,
        "開いている頁の #### の見出しを並べる": /`####` headings of the open page/u,
        開いている頁を灰色の地と太字で示す: /open page[^\n]*gray background and bold/u,
        番号を出さない: /shows no numbers/u,
        見出しか図の題を並べる頁の行は左に開閉の矢印を持つ:
          /row that lists headings or figure titles has an arrow on its left/u,
        矢印を押すと頁を移らずに並びを開け閉めする:
          /arrow folds or unfolds that list without leaving the page/u,
      },
      ja: {
        左の目次は開いている話題の問いだけを並べる:
          /左の目次は[^\n]*開いている話題の問いだけを並べ/u,
        "開いている頁の #### の見出しを並べる": /開いている頁[^\n]*`####`の見出し/u,
        開いている頁を灰色の地と太字で示す: /開いている頁を灰色の背景と太字で示/u,
        番号を出さない: /番号を出しません/u,
        見出しか図の題を並べる頁の行は左に開閉の矢印を持つ:
          /見出しか図のタイトルを並べる頁の行は左に矢印を持ち/u,
        矢印を押すと頁を移らずに並びを開け閉めする: /矢印を押すと、頁を移らずに[^\n]*開け閉めし/u,
      },
    });
  });

  it("readme-guide-describes-theme-switch", () => {
    expectGuidePageDescribes("明暗の切り替えの形", {
      en: {
        ヘッダーの右の端に明暗の切り替えを置く:
          /right end of the header[^\n]*holds a light and dark switch/u,
        ヘッダーを持たない頁は左の目次の頭に置く: /top of the menu on a page without a header/u,
        "パソコンの表示がダークでもライトで開き、切り替えで頁と図がそろってダークになる":
          /opens light even when the computer shows dark[^\n]*turns the page and its figures dark together/u,
        ブラウザが選んだ明暗を覚える: /browser keeps the choice/u,
        ダークの頁もライトで刷る: /set to dark still prints light/u,
      },
      ja: {
        ヘッダーの右の端に明暗の切り替えを置く: /ヘッダーの右の端[^\n]*ライトとダークの切り替えを置/u,
        ヘッダーを持たない頁は左の目次の頭に置く: /ヘッダーを持たない頁は左の目次の上/u,
        "パソコンの表示がダークでもライトで開き、切り替えで頁と図がそろってダークになる":
          /パソコンの表示がダークでもライトで開き[^\n]*頁と図がそろってダークになり/u,
        ブラウザが選んだ明暗を覚える: /選んだモードはブラウザが覚え/u,
        ダークの頁もライトで刷る: /ダークを選んでいても[^\n]*ライトにし/u,
      },
    });
  });

  it("readme-guide-describes-overview-and-phone", () => {
    expectGuidePageDescribes("全体像と携帯の幅の形", {
      en: {
        全体像の頁は左の目次を出さない: /overview page has no menu on the left/u,
        全体像の頁は本文を中央に置く: /overview page[^\n]*centers the text/u,
        "幅 860px 以下で目次の釦にまとまり、頁を選ぶと閉じる":
          /860px wide or less[^\n]*menu button[^\n]*picking a page closes it/u,
      },
      ja: {
        全体像の頁は左の目次を出さない: /全体像の頁は[^\n]*左の目次を出さず/u,
        全体像の頁は本文を中央に置く: /全体像の頁は[^\n]*本文を中央に置/u,
        "幅 860px 以下で目次の釦にまとまり、頁を選ぶと閉じる":
          /幅860px以下[^\n]*目次のボタン[^\n]*頁を選ぶと閉じ/u,
      },
    });
  });

  it("readme-guide-overview-lists-no-route", () => {
    expectGuidePageDescribes("全体像の図と話題の並びを重ねない形", {
      en: {
        "全体像の頁は最初の ## より前の文と全体像の図を出す":
          /overview page shows the text before the first `##` and the overview figure/u,
        全体像の図を持たない頁は全体像の頁に話題を書いた順に並べる:
          /page with no overview figure.*overview page.*topics in order/u,
      },
      ja: {
        "全体像の頁は最初の ## より前の文と全体像の図を出す":
          /全体像の頁は.*最初の`##`より前の文.*全体像の図を出/u,
        全体像の図を持たない頁は全体像の頁に話題を書いた順に並べる:
          /全体像の図を持たない頁は.*全体像の頁.*話題を書いた順に並べ/u,
      },
    });
    for (const readme of READMES.filter((r) => r.npm)) {
      // 全体像の図と並べて話題の並びを出すと書く文だけに当てる。図を持たない頁の並びを書く文には当てない
      const route = readme.lang === "en" ? /the overview, and the topics in order/u : /全体像と話題の道筋を出す/u;
      expect(route.test(guidePageSection(readme)), `${readme.path} の全体像の図と並べて話題の並び (道筋) を出す文が残る`).toBe(false);
    }
  });

  it("readme-guide-describes-heading-shapes", () => {
    expectGuidePageDescribes("見出しの段ごとの形", {
      en: {
        "h1 は暗い帯に明るい字": /\(`#`\)[^\n]*dark band with light text/u,
        "h2 は字の色の下線": /\(`##`\)[^\n]*underline in the text color/u,
        "h3 は左に話題の色の縦線": /\(`###`\)[^\n]*bar in the topic's color on its left/u,
        "h4 は淡い地の帯": /`####` heading[^\n]*pale band/u,
        "h5 は点線の下線": /`#####` heading[^\n]*dashed underline/u,
      },
      ja: {
        "h1 は暗い帯に明るい字": /\(`#`\)[^\n]*暗い背景に明るい文字/u,
        "h2 は字の色の下線": /\(`##`\)[^\n]*文字の色の下線/u,
        "h3 は左に話題の色の縦線": /\(`###`\)[^\n]*左に話題の色の縦線/u,
        "h4 は淡い地の帯": /`####`の見出し[^\n]*淡い背景/u,
        "h5 は点線の下線": /`#####`の見出し[^\n]*点線の下線/u,
      },
    });
  });

  it("readme-guide-fix-in-changelog", () => {
    const counts = Object.fromEntries(["CHANGELOG.md", "CHANGELOG.ja.md"].map((file) => [file, changelogItems(file).filter((line) => line.trimEnd().endsWith("(#4044)")).length]));
    expect(counts, "(#4044) で終わる変更の一覧の項の数").toEqual({ "CHANGELOG.md": 1, "CHANGELOG.ja.md": 1 });
  });
});
