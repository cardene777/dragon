/** 指定した GIF の速さを、元の動画の速さで割り切れない時も保つ書き出し (#4144)。 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import prepare from "./export-gif-rates.prepare";
import { readGif } from "./export-support";
import { prepared } from "./prepared";

const done = (): Awaited<ReturnType<typeof prepare>> => prepared(import.meta.url);

describe("GIF の指定した速さ (#4144)", () => {
  it("export-gif-other-rates", () => {
    const otherDelays = readGif(readFileSync(done().other.files.gif as string)).frames.map((frame) => frame.delay * 10);
    const defaultDelays = readGif(readFileSync(done().defaults.files.gif as string)).frames.map((frame) => frame.delay * 10);
    expect(otherDelays.reduce((sum, delay) => sum + delay, 0) / otherDelays.length, "fps 24、gifFps 5 の GIF の平均間隔 (ミリ秒)").toBe(200);
    expect(defaultDelays, "既定の組の GIF の間隔 (ミリ秒)").toEqual(Array.from({ length: defaultDelays.length }, () => 100));
  });
});
