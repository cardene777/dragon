/**
 * `dragon export --format svg` (#3891)。
 *
 * SVG は全ての図の種類で最後の段の止め絵を書き、描いた字の書体を `data:` で埋める。
 * 形を選ばない書き出しは今どおり mp4、GIF、HTML、PNG の 4 つを書き、SVG は `--format svg` を選んだ時だけ書く。
 * 書き出しの説明 (README と使い方の頁と編集画面の案内) は、書ける形に SVG を並べる。
 *
 * 場面を持つ担当表も、場面ごとの図を並べた止めた形で書き出せる (#4018)。
 *
 * 書き出しと命令は file を読み込む段 (`at-load.ts`) で済ませ、件は書いた file を読んで確かめる。
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { drawOverview, parseNotation, renderDiagram } from "../src/core";
import "../src/kind-use/lineup";
import "../src/kind-use/sequence";
import * as built from "../dist/index.js";
import { LOOK } from "../src/look/values";
import { READER_LOOK } from "../src/look/typography";
import { collinearOverlap, crossing } from "../src/layout/architecture/ports";
import { lineGap, type Point } from "../src/layout/scene";
import { atLoad } from "./at-load";
import { smallSequence } from "./diagram-data";
import { exporter, type Format, formatOf, runCli, runCliInProcess } from "./export-support";

/** repo の根。vitest を回す場所 */
const REPO = process.cwd();
/** 書き出せる形を並べる説明の file */
const DOCS = [
  "README.md",
  "README.ja.md",
  "packages/dragon/README.md",
  "packages/dragon/README.ja.md",
  "apps/playground-spa/src/docs/content.ts",
  "apps/playground-spa/src/text.ts",
] as const;

const SVG = await atLoad("時系列図を SVG に書き出す", async () => {
  const exportDiagram = await exporter();
  const outDir = mkdtempSync(join(tmpdir(), "dragon-export-svg-"));
  const diagram = smallSequence();
  const lang = "ja" as const;
  try {
    const classic = await exportDiagram(diagram, {
      design: "classic",
      lang,
      outDir,
      name: "classic",
      formats: ["svg"],
    });
    const current = await exportDiagram(diagram, {
      lang,
      outDir,
      name: "current",
      formats: ["svg"],
    });
    return {
      svg: classic.files.svg ? readFileSync(classic.files.svg, "utf8") : "",
      current: current.files.svg ? readFileSync(current.files.svg, "utf8") : "",
      stills: renderDiagram(diagram, { design: "classic", lang }).timeline.stills,
      overview: drawOverview(diagram, { lang }).svg,
    };
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

const DEFAULT = await atLoad("形を選ばずに命令で書き出す", async () => {
  const dir = mkdtempSync(join(tmpdir(), "dragon-export-default-"));
  const file = join(dir, "small.json");
  writeFileSync(file, JSON.stringify(smallSequence()));
  const out = join(dir, "out");
  // 書く形だけを見るので、動画は 1 秒に 1 コマ、GIF は 2 秒に 1 コマで撮る
  const ran = await runCli(["export", file, "--out", out, "--fps", "1", "--gif-fps", "0.5"]);
  return { ran, out };
});

describe("命令の SVG の書き出し (#3891)", () => {
  it("export-svg-writes-last-step-still", () => {
    const { svg, stills } = SVG.get();
    expect(formatOf(Buffer.from(svg)), "SVG として書かない").toBe("svg");
    expect(svg.includes('data-dragon="figure"'), "図の SVG を書かない").toBe(true);
    // 止め絵は動きを止め、最後の段の止め絵の時刻に置く
    expect(svg.includes("--play:paused"), "動きを止めない").toBe(true);
    expect(
      svg.includes(`--at:${stills.at(-1)}`),
      `最後の段の止め絵の時刻 (${stills.at(-1)} 秒) に置かない`,
    ).toBe(true);
    expect(svg.includes("@font-face"), "字の書体を埋めない").toBe(true);
    const urls = [...svg.matchAll(/@font-face\s*\{[^}]*?url\(\s*["']?([^"')]+)/gu)].map((match) =>
      (match[1] ?? "").slice(0, 32),
    );
    expect(urls.length, "字の書体の file の参照").toBeGreaterThan(0);
    expect(
      urls.filter((url) => !url.startsWith("data:font/")),
      "data: でない字の書体の参照",
    ).toEqual([]);
  });

  it("export-svg-default-uses-the-page-overview-still", () => {
    const { current, overview } = SVG.get();
    const time = overview.match(/--at:([\d.]+)/u)?.[1];
    expect(time).toBeDefined();
    expect(formatOf(Buffer.from(current))).toBe("svg");
    expect(current).toContain("--play:paused");
    expect(current).toContain(`--at:${time}`);
    for (const word of ["送る側", "受ける側"]) expect(current).toContain(`>${word}</text>`);
    expect(current).toContain("data:font/");
  });

  it("export-default-writes-no-svg", () => {
    const { ran, out } = DEFAULT.get();
    expect(ran.code, `命令が落ちた: ${ran.stderr}`).toBe(0);
    for (const format of ["mp4", "gif", "html", "png"] as const) {
      const file = join(out, `small.${format}`);
      expect(
        existsSync(file) ? formatOf(readFileSync(file)) : "missing",
        `${file} を ${format} として書かない`,
      ).toBe(format);
    }
    expect(
      readdirSync(out).filter((name) => name.endsWith(".svg")),
      "形を選ばない書き出しが SVG を書いた",
    ).toEqual([]);
  });

  it("export-svg-listed-in-docs", () => {
    // mp4、GIF、HTML、PNG を並べる行は、書ける形の一覧なので SVG も並べる
    const missing = DOCS.flatMap((doc) =>
      readFileSync(join(REPO, doc), "utf8")
        .split("\n")
        .flatMap((line, i) => {
          const low = line.toLowerCase();
          const lists = ["mp4", "gif", "html", "png"].every((word) =>
            new RegExp(`\\b${word}\\b`, "u").test(low),
          );
          return lists && !/\bsvg\b/u.test(low)
            ? [`${doc}:${i + 1}: ${line.trim().slice(0, 80)}`]
            : [];
        }),
    );
    expect(missing, "書ける形に SVG を並べない説明の行").toEqual([]);
  });
});

/** 場面の部品の図。部品の図はブロックの置き場の `gallery/` に在る */
const sceneSample = (file: string): string => readFileSync(join(REPO, "packages/dragon/src/blocks/scene/gallery", file), "utf8");

/** 列の図に場面と目盛りを書いた原本。`show` は場面の見せ方 */
const lineupGauge = (show: "stack" | "pick"): string => `lineup 作業の2つの場面 [scenes: ${show}]

box todo as やること
box doing as 作業中

gauge load as 作業の量 [on: doing, limit: 3, unit: 件, over: 抱えすぎ]

item 検索, 通知, 決済, 請求

step 並べる
  say どの場面も4件を並べる。
  line todo: 検索, 通知, 決済, 請求

scene 少しずつ取る
  step 1件取る
    say 1件だけ取る。
    line doing: 検索
    line todo: 通知, 決済, 請求
    set load: 1
end

scene まとめて取る
  step 全て取る
    say 全て取り、上限を超える。
    line doing: 検索, 通知, 決済, 請求
    set load: 4
    stop 抱えすぎた
end
`;

/** 場面を持つ列の図の、書き出す原本と書き出す形 (#4018) */
const SCENE_CASES: { name: string; text: string; lang: "ja" | "en"; formats: Format[] }[] = [
  { name: "parts/scene.lineup.dragon", text: sceneSample("scene.lineup.dragon"), lang: "ja", formats: ["png", "svg", "html"] },
  { name: "parts/scene.lineup.en.dragon", text: sceneSample("scene.lineup.en.dragon"), lang: "en", formats: ["png", "svg", "html"] },
  { name: "列の図の場面と目盛り (stack)", text: lineupGauge("stack"), lang: "ja", formats: ["svg", "html"] },
  { name: "列の図の場面と目盛り (pick)", text: lineupGauge("pick"), lang: "ja", formats: ["svg", "html"] },
];

/** 書き出した結果。書いた形と書き出しが選んだ見せ方を、落ちた時は断りの文を持つ */
interface SceneTried {
  name: string;
  files: string[];
  view?: string;
  error?: string;
}

const SCENE_EXPORTED = await atLoad("場面を持つ列の図を書き出す", async (): Promise<SceneTried[]> => {
  const exportDiagram = await exporter();
  const tried: SceneTried[] = [];
  for (const { name, text, lang, formats } of SCENE_CASES) {
    const parsed = parseNotation(text, { lang });
    if (!parsed.ok) {
      tried.push({ name, files: [], error: `記法を読めない: ${JSON.stringify(parsed.errors)}` });
      continue;
    }
    const outDir = mkdtempSync(join(tmpdir(), "dragon-scene-export-"));
    try {
      const result = await exportDiagram(parsed.diagram, { outDir, name: "scene", formats, lang });
      tried.push({ name, files: Object.keys(result.files).sort(), view: result.view });
    } catch (error) {
      tried.push({ name, files: [], error: (error as Error).message });
    }
  }
  return tried;
});

/** 書き出した結果のうち、名前が `names` の物の名前と断りの文と書いた形と見せ方 */
const sceneTried = (names: string[]): [string, string, string[], string][] =>
  SCENE_EXPORTED.get()
    .filter((t) => names.includes(t.name))
    .map((t) => [t.name, t.error ?? "", t.files, t.view ?? ""]);

describe("場面を持つ列の図は止めた形で書き出す (#4018)", () => {
  // 書き出しは枠で段を追う絵を描き直さず、場面ごとの図を並べた止めた形 (`fixed`) で書く。描き直していた時は、担当表の帯を読めずに落ちていた
  it("scene-lineup-sample-exports", () => {
    expect(sceneTried(["parts/scene.lineup.dragon", "parts/scene.lineup.en.dragon"]), "列の図の場面の見本を書き出した形と見せ方").toEqual([
      ["parts/scene.lineup.dragon", "", ["html", "png", "svg"], "fixed"],
      ["parts/scene.lineup.en.dragon", "", ["html", "png", "svg"], "fixed"],
    ]);
  });

  it("scene-lineup-gauge-exports-both-shows", () => {
    expect(sceneTried(["列の図の場面と目盛り (stack)", "列の図の場面と目盛り (pick)"]), "列の図に場面と目盛りを書いた原本を書き出した形と見せ方").toEqual([
      ["列の図の場面と目盛り (stack)", "", ["html", "svg"], "fixed"],
      ["列の図の場面と目盛り (pick)", "", ["html", "svg"], "fixed"],
    ]);
  });
});

function builtDiagram(source: string) {
  const parsed = built.parseNotation(source);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return parsed.diagram;
}

it("一段の構成図では静止画と再生の線に番号を出さない", () => {
  const diagram = builtDiagram(`architecture Connection
box a as Sender
box b as Receiver
step Connect
  a -> b`);
  const { overview, playback } = built.drawExportPlayback(diagram)!;
  expect(overview.svg).not.toContain('data-dragon="image-number"');
  expect(playback.svg).not.toContain('data-dragon="image-number"');
  expect(built.drawOverview(diagram).layout.imageNumbers ?? []).toHaveLength(0);
});

it("複数段の構成図では名前の無い線の長い区間に番号を置く", () => {
  const diagram = builtDiagram(`architecture Connection
box a as Sender
box b as Middle
box c as Receiver
row a, b, c
gap across 180, down 150
step First
  a -> c [out: bottom, in: bottom]
step Second
  b -> c: Deliver`);
  const { layout } = built.drawOverview(diagram);
  const edge = layout.edges.find(({ step }) => step === 0)!;
  const mark = layout.imageNumbers!.find(({ value }) => value === 1)!;
  const { a, b } = edge.points
    .slice(1)
    .map((point, i) => [edge.points[i]!, point] as const)
    .map(([a, b]) => ({ a, b, length: Math.hypot(b[0] - a[0], b[1] - a[1]) }))
    .sort((a, b) => b.length - a.length)[0]!;
  expect(mark.at[0]).toBeCloseTo((a[0] + b[0]) / 2);
  expect(mark.at[1]).toBeCloseTo((a[1] + b[1]) / 2);
  expect(mark.onWire).toBe(true);
});

it.each([1, 5])("同じ向きの線を別々に描き、両方の名前を出す (%i組)", (count) => {
  const boxes = Array.from({ length: count }, (_, i) => `box skill${i} as Skill ${i}`);
  const lines = boxes.flatMap((_, i) => [
    `  skill${i} -> doc: design ^1.0.0`,
    `  skill${i} -> doc: verify ^1.0.0`,
  ]);
  const diagram = builtDiagram(
    [
      "architecture Dependencies",
      ...boxes,
      "box doc as Design documentation",
      "step Followed contents",
      ...lines,
    ].join("\n"),
  );
  const { overview, playback } = built.drawExportPlayback(diagram)!;
  for (const rendered of [overview, playback]) {
    expect(rendered.layout.labels.map(({ text }) => text).sort()).toEqual([
      ...Array(count).fill("design ^1.0.0"),
      ...Array(count).fill("verify ^1.0.0"),
    ]);
    for (let i = 0; i < count; i++) {
      const pair = rendered.layout.edges.filter(({ from }) => from === `skill${i}`);
      expect(pair).toHaveLength(2);
      expect(pair[0]?.points).not.toEqual(pair[1]?.points);
    }
  }
});

const crampedParallel = await atLoad("同じ向きの線の場所不足を命令で確かめる", async () => {
  const dir = mkdtempSync(join(tmpdir(), "dragon-parallel-"));
  try {
    const file = join(dir, "parallel.dragon");
    writeFileSync(
      file,
      `architecture Locked ports
box a as Sender [size: 24x16]
box b as Recipient [size: 24x16]
row a, b
step Deliver
  a -> b: Supply the signed request [out: right, in: left]
  a -> b: Verify the signed request [out: right, in: left]
`,
    );
    return await runCli(["check", file, "--layout", "--json", "--lang", "en"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it("同じ向きの線を分けられないときは線と名前を警告に出す", () => {
  const result = crampedParallel.get();
  expect(result.stderr).toBe("");
  const messages = JSON.parse(result.stdout) as { severity?: string; message?: string }[];
  const warnings = messages.filter(({ severity }) => severity === "warning");
  expect(warnings.some(({ message }) =>
    message?.includes("Supply the signed request") && message.includes("Verify the signed request"),
  )).toBe(true);
  for (const word of ["Supply the signed request", "Verify the signed request"]) {
    expect(
      warnings.some(
        ({ message }) =>
          message?.includes("Sender") && message.includes("Recipient") && message.includes(word),
      ),
    ).toBe(true);
  }
});

it("自分宛ての線の丸と字を一桁でも二桁でも同じだけ離す", () => {
  const messages = Array.from({ length: 10 }, () => "  worker -> worker: Record transaction");
  const parsed = built.parseNotation(
    ["sequence Work", "box worker as Worker", "step Work", ...messages].join("\n"),
  );
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const { overview } = built.drawExportPlayback(parsed.diagram)!;
  const { labels } = overview.layout;
  const { diameter, gap } = READER_LOOK.parts.number;
  const unit = READER_LOOK.type.unit;
  const marks = [
    ...overview.svg.matchAll(/data-serial-number="0\/(\d+)"[^>]*translate\(([\d.]+)/gu),
  ];
  for (const i of [0, 9]) {
    expect(labels[i]?.numbered).toBe(true);
    const x = Number(marks.find((mark) => Number(mark[1]) === i)?.[2]);
    const space = labels[i]!.x + LOOK.label.padX - x - diameter / (2 * unit);
    expect(space).toBeCloseTo(gap / unit, 0);
  }
});

it("連続する自分宛ての線を実線にし、返事の凡例を出さない", () => {
  const parsed = built.parseNotation(`sequence Work
box a as Worker
step Work
  a -> a: Prepare
  a -> a: Process
  a -> a: Finish [reply]`);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const { overview, playback } = built.drawExportPlayback(parsed.diagram)!;
  expect(overview.layout.edges.map((edge) => !!edge.dashed)).toEqual([false, false, false]);
  expect(overview.layout.wireLegend).toBeUndefined();
  expect(playback.layout.wireLegend).toBeUndefined();
  expect(overview.svg.match(/data-serial-number=/gu)).toHaveLength(3);
});

it("指定した辺で出入口を離し、出ていく線の根元は共有する", () => {
  const diagram = builtDiagram(`architecture Ports
box user as User
box agent as Agent [size: 320x170]
box catalog as Catalog
box buy as Purchase
box approve as Approve
box pay as Payment [size: 320x170]
box seller as Seller
box sync as Sync [size: 260x170]
row user, agent, catalog, -
row buy, approve, pay, seller
row -, sync, -, -
gap across 180, down 150
step Connections
  user -> agent
  agent -> user
  agent -> catalog
  catalog -> agent
  agent -> buy [out: bottom, in: top]
  agent -> approve
  agent -> pay [out: bottom, in: top]
  buy -> approve
  approve -> pay
  pay -> seller
  seller -> pay
  sync -> buy [out: left, in: bottom]
  sync -> pay: Query [out: right, in: bottom]
  pay -> sync [out: bottom, in: top]
  sync -> pay`);
  const { layout } = built.drawOverview(diagram);
  const edge = (from: string, to: string) =>
    layout.edges.find((edge) => edge.from === from && edge.to === to)!.points;
  const exit = edge("pay", "sync")[0]!;
  const entry = edge("sync", "pay").at(-1)!;
  const reverseGap = Math.abs(edge("user", "agent").at(-1)![1] - edge("agent", "user")[0]![1]);
  expect(entry[1]).toBeCloseTo(exit[1]);
  expect(Math.abs(entry[0] - exit[0])).toBeGreaterThanOrEqual(reverseGap);
  expect(edge("agent", "buy")[0]).toEqual(edge("agent", "pay")[0]);
});

it("同じ箱から来る矢印を隣に揃え、入口を等間隔にして交差を避ける", () => {
  const boxes = [
    "contract-design",
    "dapp-architecture",
    "financial-standards",
    "multichain-design",
    "wallet-design",
  ];
  const diagram = builtDiagram(
    [
      "architecture Skill dependencies",
      ...boxes.map((name, i) => `box skill${i} as ${name} [note: follows only]`),
      'box doc as design-doc [note: "provides design 1.0.0, verify 1.0.0"]',
      "step Followed contents",
      ...boxes.flatMap((_, i) => [
        `  skill${i} -> doc: design ^1.0.0`,
        `  skill${i} -> doc: verify ^1.0.0`,
      ]),
    ].join("\n"),
  );
  const { layout } = built.drawOverview(diagram, { lang: "en" });
  const target = layout.boxes.find(({ id }) => id === "doc")!;
  const top = layout.edges
    .filter(({ to, points }) => to === "doc" && Math.abs(points.at(-1)![1] - target.y) < 0.01)
    .sort((a, b) => a.points.at(-1)![0] - b.points.at(-1)![0]);
  expect(top.map(({ from }) => from)).toEqual(["skill1", "skill1", "skill0", "skill0"]);
  const gaps = top.slice(1).map((edge, i) => edge.points.at(-1)![0] - top[i]!.points.at(-1)![0]);
  expect(gaps[0]).toBeGreaterThanOrEqual(20 - 0.01);
  for (const gap of gaps) expect(gap).toBeCloseTo(gaps[0]!);
  for (const [i, a] of top.entries()) {
    for (const b of top.slice(i + 1)) {
      const crosses = a.points
        .slice(1)
        .some((p, j) =>
          b.points.slice(1).some((q, k) => crossing([a.points[j]!, p], [b.points[k]!, q])),
        );
      expect(crosses).toBe(false);
    }
  }
});

it("一段の構成図の紙を、描かない番号の分まで広げない", () => {
  const { layout } = built.drawOverview(builtDiagram(`architecture Rerouted
box agent as Agent
box shop as Shop
box approve as Approval
box pay as Payment
box seller as Seller
box sync as Sync
row agent, -, -, -
row shop, approve, pay, seller
row -, -, sync, -
step Connect
  agent -> shop
  shop -> approve
  approve -> pay
  pay -> seller
  seller -> pay
  sync -> shop [out: left, in: bottom]
  sync -> pay
  pay -> sync`));
  const last = Math.max(
    ...layout.boxes.map(({ y, h }) => y + h),
    ...layout.edges.flatMap(({ points }) => points.map(([, y]) => y)),
  );
  expect(layout.height - last, "一番下の箱か線の下の余白").toBeLessThan(30);
});

it("指定した辺を保ち、往復と同じ向きの線を全ての辺で分ける", async () => {
  const overlaps = (a: Point[], b: Point[]) =>
    a.slice(1).some((end, i) =>
      b.slice(1).some((last, j) => collinearOverlap([a[i]!, end], [b[j]!, last])),
    );
  const actual = built.drawOverview(builtDiagram(`architecture Authored return
box pay as Payment
box sync as Sync
row -, pay
row sync, -
gap across 120, down 120
step Connect
  pay -> sync: Query [out: bottom, in: top]
  sync -> pay [out: top, in: bottom]`)).layout;
  const query = actual.edges.find(({ from }) => from === "pay")!;
  const reply = actual.edges.find(({ from }) => from === "sync")!;
  const label = actual.labels.find(({ text }) => text === "Query")!;
  expect(overlaps(query.points, reply.points), "斜めの箱の往復").toBe(false);
  const crosses = query.points.slice(1).some((end, i) =>
    reply.points.slice(1).some((last, j) =>
      crossing([query.points[i]!, end], [reply.points[j]!, last]),
    ),
  );
  expect(crosses, "斜めの箱の往復が交わる").toBe(false);
  const text = { ...label, x: label.x + LOOK.label.padX, w: label.w - 2 * LOOK.label.padX };
  expect(lineGap(query.points, text)).toBeLessThan(lineGap(reply.points, text));
  const sides = ["top", "right", "bottom", "left"];
  const rows = ["row a, b", "row a\nrow b", "row a, -\nrow -, b"];
  const crowded = [];
  for (const [i, row] of rows.entries()) {
    for (const out of sides) {
      for (const into of sides) {
        for (const reverse of [true, false]) {
          const first = `First-${i}-${out}-${into}-${reverse}`;
          const second = `Second-${i}-${out}-${into}-${reverse}`;
          const source = `architecture Ports
box a as Sender
box b as Receiver
${row}
gap across 160, down 160
step Routes
  a -> b: ${first} [out: ${out}, in: ${into}]
  ${reverse ? "b -> a" : "a -> b"}: ${second} [out: ${reverse ? into : out}, in: ${reverse ? out : into}]`;
          const { edges, boxes } = built.drawOverview(builtDiagram(source)).layout;
          expect(edges, first).toHaveLength(2);
          const boundary = (id: string, side: string, [x, y]: Point) => {
            const box = boxes.find((box) => box.id === id)!;
            return side === "top" ? y - box.y :
              side === "bottom" ? y - box.y - box.h :
              side === "left" ? x - box.x : x - box.x - box.w;
          };
          for (const [index, edge] of edges.entries()) {
            expect(boundary(edge.from, reverse && index ? into : out, edge.points[0]!), first).toBeCloseTo(0);
            expect(boundary(edge.to, reverse && index ? out : into, edge.points.at(-1)!), second).toBeCloseTo(0);
          }
          if (overlaps(edges[0]!.points, edges[1]!.points))
            crowded.push({ source, first, second });
        }
      }
    }
  }
  if (crowded.length) {
    const dir = mkdtempSync(join(tmpdir(), "dragon-authored-wires-"));
    try {
      const paths = crowded.map(({ source }, i) => {
        const path = join(dir, `ports-${i}.dragon`);
        writeFileSync(path, source);
        return path;
      });
      const result = await runCliInProcess(["check", ...paths, "--layout", "--json", "--lang", "en"]);
      expect(result.code, result.stderr).toBe(0);
      const records = JSON.parse(result.stdout) as { file: string; severity?: string; message?: string }[];
      for (const [i, { first, second }] of crowded.entries()) {
        expect(records.some(({ file, severity, message }) =>
          file === paths[i] && severity === "warning" &&
          message?.includes(first) && message.includes(second),
        ), `${first} / ${second}`).toBe(true);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});
