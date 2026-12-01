/** `export-gif-rates.test.ts` が読む2つのGIFを、検査の10秒上限の外で書き出す (#4144)。 */
import { exportIn, scratch } from "../../../test-support/prepare-tools";
import { smallArchitecture } from "./diagram-support";

export default async function prepare() {
  const [other, defaults] = await Promise.all([
    exportIn(smallArchitecture(), { outDir: scratch("dragon-export-gif-rates-"), formats: ["mp4", "gif"], fps: 24, gifFps: 5 }),
    exportIn(smallArchitecture(), { outDir: scratch("dragon-export-gif-defaults-"), formats: ["mp4", "gif"], fps: 30, gifFps: 10 }),
  ]);
  return { other, defaults };
}
