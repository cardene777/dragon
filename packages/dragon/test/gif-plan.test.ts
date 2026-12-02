/** GIF のコマを元の動画の時刻から選び、1/100 秒の丸めを次のコマへ持ち越す計画 (#4144)。 */
import { describe, expect, it } from "vitest";
import { planFilm } from "../src/export/film";

interface PlannedGifFrame {
  source: number;
  delay: number;
}

describe("GIF のコマの計画 (#4144)", () => {
  it("gif-plan-keeps-requested-rate", () => {
    const total = 2;
    for (const { fps, gifFps } of [
      { fps: 24, gifFps: 5 },
      { fps: 60, gifFps: 15 },
      { fps: 30, gifFps: 10 },
      { fps: 24, gifFps: 7 },
    ]) {
      const plan = planFilm(
        { total, stills: [] },
        { mp4: true, gif: true, fps, gifFps },
      ) as ReturnType<typeof planFilm> & { gifFrames?: PlannedGifFrame[] };
      expect(plan.gifFrames, `fps ${fps}、gifFps ${gifFps} の GIF 計画が無い`).toBeDefined();
      const frames = plan.gifFrames ?? [];
      expect(
        frames.map(({ source }) => source),
        `fps ${fps}、gifFps ${gifFps} で最も近い元のコマを選んでいない`,
      ).toEqual(
        Array.from({ length: Math.round(total * gifFps) }, (_, k) =>
          Math.min(plan.frames - 1, Math.round((k * fps) / gifFps)),
        ),
      );
      expect(
        frames.reduce((sum, frame) => sum + frame.delay, 0) / frames.length,
        `fps ${fps}、gifFps ${gifFps} の間隔の平均`,
      ).toBeCloseTo(100 / gifFps, 10);
      expect(
        Math.abs(frames.reduce((sum, frame) => sum + frame.delay, 0) / 100 - total),
        `fps ${fps}、gifFps ${gifFps} の GIF 全体の長さ`,
      ).toBeLessThanOrEqual(1 / gifFps);
      if (fps === 30 && gifFps === 10) {
        expect(
          frames.map(({ source }) => source),
          "既定の組で選ぶ元のコマ",
        ).toEqual(Array.from({ length: 20 }, (_, k) => k * 3));
        expect(
          frames.map(({ delay }) => delay),
          "既定の組の間隔",
        ).toEqual(Array.from({ length: 20 }, () => 10));
      }
    }

    const partial = planFilm(
      { total: 1.04, stills: [] },
      { mp4: true, gif: true, fps: 30, gifFps: 10 },
    ) as ReturnType<typeof planFilm> & { gifFrames?: PlannedGifFrame[] };
    const partialFrames = partial.gifFrames ?? [];
    expect(
      partialFrames.map(({ delay }) => delay),
      "時間軸が割り切れない時の既定の組の間隔",
    ).toEqual(Array.from({ length: 10 }, () => 10));
  });
});
