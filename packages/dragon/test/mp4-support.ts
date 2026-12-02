/** MP4 の映像 track の色の範囲と、AVC の `avcC` が持つ色差の間引きと輝度の深さを読む。 */
import { readFileSync } from "node:fs";
import { ALL_FORMATS, BufferSource, Input } from "mediabunny";

export async function mp4VideoFormat(
  file: string | Uint8Array,
): Promise<{
  fullRange: boolean | null | undefined;
  chromaFormatIdc: number;
  bitDepthLumaMinus8: number;
}> {
  const bytes = typeof file === "string" ? readFileSync(file) : file;
  const input = new Input({ source: new BufferSource(bytes), formats: ALL_FORMATS });
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error("MP4 に映像 track が無い");
  const [colorSpace, config] = await Promise.all([track.getColorSpace(), track.getDecoderConfig()]);
  if (!config?.description) throw new Error("MP4 の AVC に avcC が無い");
  const description = config.description;
  const data = ArrayBuffer.isView(description)
    ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength)
    : new Uint8Array(description);
  const profile = data[1] as number;
  let chromaFormatIdc = 1;
  let bitDepthLumaMinus8 = 0;
  if ([100, 110, 122, 144].includes(profile)) {
    let p = 6;
    for (let i = 0; i < ((data[5] as number) & 31); i++) {
      const length = ((data[p] as number) << 8) | (data[p + 1] as number);
      p += 2 + length;
    }
    for (let i = 0, count = data[p++] as number; i < count; i++) {
      const length = ((data[p] as number) << 8) | (data[p + 1] as number);
      p += 2 + length;
    }
    chromaFormatIdc = (data[p] as number) & 3;
    bitDepthLumaMinus8 = (data[p + 1] as number) & 7;
  }
  return { fullRange: colorSpace.fullRange, chromaFormatIdc, bitDepthLumaMinus8 };
}
