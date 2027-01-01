/**
 * 書き出しの既定のコマの数 (#3115)。使い方の文の既定のとおり、mp4 は 1 秒 30 コマ、GIF は 1 秒 10 コマで撮る。
 *
 * 既定のコマの数で実際に撮ると、一番小さい図でも 20 秒かかり、1 件の上限 (10 秒、#3381) に収まらない。
 * 撮る部品 (`film`) を代わりの物に替え、書き出しが既定のコマの数を撮る部品へ渡すことを確かめる。
 * 渡したコマの数のとおりに撮って書くことは、`export.test.ts` の `export-frame-counts-follow-rates` が 1 秒 2 コマで確かめる。
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { film } from "../src/export/capture";
import { exportDiagram } from "../src/export/index";
import { OVERVIEW_HOLD_SECONDS } from "../src/export/film";
import { drawExportPlayback } from "../src/render/draw";
import { smallArchitecture } from "./diagram-support";
import "../src/kinds/basics";
import "../src/kind-use/architecture";

vi.mock("../src/export/capture", async (original) => {
  const real = await original<typeof import("../src/export/capture")>();
  return {
    ...real,
    launch: vi.fn(() => Promise.resolve({ close: () => Promise.resolve() })),
    stage: vi.fn(() => Promise.resolve({ page: { close: () => Promise.resolve() } })),
    still: vi.fn(() => Promise.resolve(Buffer.alloc(0))),
    film: vi.fn(() => Promise.resolve({ frames: 0 })),
  };
});

const scratch = (): string => mkdtempSync(join(tmpdir(), "dragon-export-defaults-"));

describe("書き出しのコマと形 (#3115)", () => {
  it("export-default-frame-rates", async () => {
    const diagram = smallArchitecture();
    const replay = drawExportPlayback(diagram, { lang: "ja" })?.playback;
    expect(replay, "頁と同じ絵で再生する図が無い").toBeDefined();
    const total = replay!.timeline.total;
    await exportDiagram(diagram, { outDir: scratch(), formats: ["mp4", "gif"] });
    await exportDiagram(diagram, { outDir: scratch(), formats: ["gif"] });
    const [both, gifOnly] = vi.mocked(film).mock.calls.map(([, plan]) => plan);
    expect(both, "mp4 と GIF を撮る部品を呼んでいない").toBeDefined();
    expect(both?.holdFrom, "再生が終わる時刻").toBe(total);
    expect(both?.total, "撮る長さが図の1周と最後の止め絵の長さでない").toBe(
      total + OVERVIEW_HOLD_SECONDS,
    );
    expect(both?.fps, "mp4 の既定のコマの数 (1 秒)").toBe(30);
    // GIF は mp4 のコマを 3 つに 1 つ使う = 1 秒 10 コマ
    expect(both?.gifFrames.slice(0, 3), "mp4 と撮る時の GIF のコマの間引き").toEqual([{ source: 0, delay: 10 }, { source: 3, delay: 10 }, { source: 6, delay: 10 }]);
    expect(gifOnly?.fps, "GIF だけの既定のコマの数 (1 秒)").toBe(10);
    expect(gifOnly?.gifFrames.slice(0, 3), "GIF だけを撮る時の間引き").toEqual([{ source: 0, delay: 10 }, { source: 1, delay: 10 }, { source: 2, delay: 10 }]);
  });
});
