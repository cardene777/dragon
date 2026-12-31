/**
 * GIF と mp4 のコマの計画と、頁の中でコマを詰める処理 (#3644)。
 *
 * 命令の書き出し (`export/capture.ts`) は画面なしの Chromium の頁で、書き出す入口 (`capture/index.ts`) は読み手の頁で、
 * どちらもこの計画でコマの数と間引きを決め、この処理でコマを詰める。同じ図なら、どちらで書き出してもコマの数と縦横が揃う。
 *
 * mp4 は WebCodecs で H.264 にして `mediabunny` で箱に入れ、GIF は `gifenc` で詰める。
 * 詰める道具は引数で受け取り、この file は読まない。描く入口と命令が読む部品に道具を持ち込まないため。
 * この file は Node の組み込みの module も読まない。書き出す入口が頁で読むため。
 */

/** CSS の 1px を何画素で撮るか。mp4 と PNG はこの倍率で、GIF は 1 倍で詰める */
export const FILM_SCALE = 2;
export const OVERVIEW_HOLD_SECONDS = 1;

/** 既定の 1 秒のコマの数。mp4 は 30 コマ、GIF は 10 コマ */
export const FILM_RATES = { fps: 30, gifFps: 10 } as const;

export interface GifFramePlan {
  /** 書く元のコマの番号 */
  source: number;
  /** GIF の 1/100 秒単位の間隔 */
  delay: number;
}

export interface FilmPlan {
  /** 1 周の秒 */
  total: number;
  /** 撮る 1 秒のコマの数 */
  fps: number;
  /** 撮るコマの数 */
  frames: number;
  mp4: boolean;
  /** GIF に書く元のコマと、1/100 秒単位の間隔 */
  gifFrames: GifFramePlan[];
  /** GIF の色の表を作る絵の時刻 (秒)。最初の絵と段ごとの止め絵 */
  samples: number[];
  holdFrom?: number;
}

/** GIF の k 枚目を k / gifFps 秒に最も近い元のコマへ置き、1/100 秒の丸めを次のコマへ持ち越す */
export function planGifFrames(total: number, fps: number, gifFps: number, sourceFrames: number): GifFramePlan[] {
  const count = fps === gifFps ? sourceFrames : Math.round(total * gifFps);
  return Array.from({ length: count }, (_, k) => ({
    source: Math.min(sourceFrames - 1, Math.round((k * fps) / gifFps)),
    delay: Math.round(((k + 1) * 100) / gifFps) - Math.round((k * 100) / gifFps),
  }));
}

/**
 * 1 周 (`timeline.total` 秒) を撮る計画。mp4 を作る時は mp4 の速さで撮り、GIF はそのコマを間引いて使う。
 * GIF だけを作る時は GIF の速さで撮る
 */
export function planFilm(
  timeline: { total: number; stills: readonly number[] },
  want: { mp4: boolean; gif: boolean; fps?: number; gifFps?: number; holdOverview?: boolean },
): FilmPlan {
  const gifFps = want.gifFps ?? FILM_RATES.gifFps;
  const fps = want.mp4 ? (want.fps ?? FILM_RATES.fps) : gifFps;
  const holdFrom = want.holdOverview ? timeline.total : undefined;
  const total = timeline.total + (want.holdOverview ? OVERVIEW_HOLD_SECONDS : 0);
  const frames = Math.round(total * fps);
  return {
    total,
    fps,
    frames,
    mp4: want.mp4,
    gifFrames: want.gif ? planGifFrames(total, fps, gifFps, frames) : [],
    samples: [0, ...timeline.stills, ...(holdFrom === undefined ? [] : [holdFrom])],
    ...(holdFrom === undefined ? {} : { holdFrom }),
  };
}

/**
 * 時刻 `t` の段。再生の部品と同じく、始まりが `t` 以前の最後の段 (`player.ts` の `stepAt`)。
 * HTML で描く図 (判定の表) の動画は、コマごとにこの段を図に書いて撮る。命令の書き出しと書き出す入口が同じ物を使う (#3923、#3937)
 */
export function stepAt(starts: readonly number[], t: number): number {
  let found = 0;
  starts.forEach((start, i) => {
    if (start <= t) found = i;
  });
  return found;
}

/** mp4 を詰める時に使う `mediabunny` の部品。型だけを読み、字の並びにして頁へ送る `makeFilm` に import を残さない */
type FilmMediabunny = Pick<
  typeof import("mediabunny"),
  | "BufferTarget"
  | "Mp4OutputFormat"
  | "Output"
  | "QUALITY_MEDIUM"
  | "VideoSampleSource"
  | "VideoSample"
>;

/** 詰める道具。`mb` は `mediabunny`、`gif` は `gifenc` の module (使う部品だけを持つ物でもよい) */
export interface FilmTools {
  mb: FilmMediabunny;
  gif: any;
}

/** 詰める大きさと速さ。`width` と `height` は CSS の px で、mp4 はその `scale` 倍で詰める */
export interface FilmSize {
  width: number;
  height: number;
  scale: number;
  fps: number;
  mp4: boolean;
  gifFrames: readonly GifFramePlan[];
}

/**
 * 頁の中でコマを詰める箱。`sample` で GIF の色の表の元を集め、`seal` で色の表を決めてから `push` でコマを渡す。
 * 渡す絵は CSS の px の `scale` 倍の大きさで描いた物
 */
export interface FilmBox {
  sample(image: CanvasImageSource): void;
  seal(): void;
  push(image: CanvasImageSource, i: number): Promise<void>;
  finish(): Promise<{ mp4?: Uint8Array; gif?: Uint8Array }>;
  cancel(): Promise<void>;
}

/**
 * コマを詰める箱を作る。GIF の色の表は集めた絵から 1 つだけ作り、全てのコマをその表で塗る。
 * コマごとに表を作ると、寄って追う図でコマ全体が動いた後、止まった所の淡い色がコマごとの表でばらばらに残る。
 *
 * 命令の書き出しは、この関数の字の並び (`makeFilm.toString()`) を撮る頁へ送って動かす。
 * そのため関数の外の名前 (import した部品やこの file の定数) を読まず、引数と頁の組み込みの物だけで書く
 */
export async function makeFilm(tools: FilmTools, size: FilmSize): Promise<FilmBox> {
  const { mb, gif } = tools;
  const { width, height, scale, fps, mp4, gifFrames } = size;
  let add: (image: CanvasImageSource, i: number) => Promise<void> = () => Promise.resolve();
  let close: () => Promise<Uint8Array | undefined> = () => Promise.resolve(undefined);
  let cancel: () => Promise<void> = () => Promise.resolve();
  let cancelled = false;
  let finished = false;
  if (mp4) {
    const filmWidth = width * scale;
    const filmHeight = height * scale;
    const codedWidth = Math.ceil(filmWidth / 2) * 2;
    const codedHeight = Math.ceil(filmHeight / 2) * 2;
    const canvas = new OffscreenCanvas(filmWidth, filmHeight);
    const context = canvas.getContext("2d", { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D;
    const target = new mb.BufferTarget();
    const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }), target });
    cancel = () => output.cancel();
    const source = new mb.VideoSampleSource({ codec: "avc", bitrate: mb.QUALITY_MEDIUM, keyFrameInterval: 2 });
    output.addVideoTrack(source, { frameRate: fps });
    try { await output.start(); } catch (error) { await cancel(); throw error; }
    add = async (image, i) => {
      context.drawImage(image, 0, 0, filmWidth, filmHeight);
      const rgba = context.getImageData(0, 0, filmWidth, filmHeight).data;
      const ySize = codedWidth * codedHeight;
      const chromaWidth = codedWidth / 2;
      const i420 = new Uint8Array(ySize + ySize / 2);
      // キャンバスの full-range RGB を、印だけでなく画素値も BT.709 の limited-range I420 へ変える
      for (let y = 0; y < codedHeight; y++) {
        for (let x = 0; x < codedWidth; x++) {
          const p = (Math.min(y, filmHeight - 1) * filmWidth + Math.min(x, filmWidth - 1)) * 4;
          i420[y * codedWidth + x] = Math.round(16 + 0.182586 * (rgba[p] as number) + 0.614231 * (rgba[p + 1] as number) + 0.062007 * (rgba[p + 2] as number));
        }
      }
      for (let y = 0; y < codedHeight; y += 2) {
        for (let x = 0; x < codedWidth; x += 2) {
          let red = 0;
          let green = 0;
          let blue = 0;
          for (let dy = 0; dy < 2; dy++) {
            for (let dx = 0; dx < 2; dx++) {
              const p = (Math.min(y + dy, filmHeight - 1) * filmWidth + Math.min(x + dx, filmWidth - 1)) * 4;
              red += rgba[p] as number;
              green += rgba[p + 1] as number;
              blue += rgba[p + 2] as number;
            }
          }
          red /= 4;
          green /= 4;
          blue /= 4;
          const chroma = (y / 2) * chromaWidth + x / 2;
          i420[ySize + chroma] = Math.round(128 - 0.100644 * red - 0.338572 * green + 0.439216 * blue);
          i420[ySize + ySize / 4 + chroma] = Math.round(128 + 0.439216 * red - 0.398942 * green - 0.040274 * blue);
        }
      }
      const sample = new mb.VideoSample(i420, { format: "I420", codedWidth, codedHeight, timestamp: i / fps, duration: 1 / fps, colorSpace: { primaries: "bt709", transfer: "bt709", matrix: "bt709", fullRange: false } });
      try { await source.add(sample); } finally { sample.close(); }
    };
    close = async () => {
      await output.finalize();
      return new Uint8Array(target.buffer as ArrayBuffer);
    };
  }

  // GIF は CSS の 1px を 1 画素で詰める。前のコマの元の絵と 1 つでも色が違う画素だけを書き、残りは透明にする。
  // 撮る絵は毎回同じなので、動いていない所はぴったり一致する。
  // 差に幅を持たせると、ゆっくり消える物の最後の数段が書かれず、薄い残りになる
  const small = new OffscreenCanvas(width, height);
  const smallContext = small.getContext("2d", { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D;
  const read = (image: CanvasImageSource): Uint8ClampedArray => {
    smallContext.clearRect(0, 0, width, height);
    smallContext.drawImage(image, 0, 0, width, height);
    return smallContext.getImageData(0, 0, width, height).data;
  };
  const encoder = gifFrames.length ? gif.GIFEncoder() : undefined;
  const sampled: Uint8ClampedArray[] = [];
  // 色の表。最後の 1 色は透明に使う
  let colors: number[][] = [];
  // 色ごとに表のどの色で塗るかを 1 度だけ決めて覚える。`gifenc` の `applyPalette` は似た色の組ごとに
  // そのコマで最初に見た色で塗る色を決めるので、同じ色でもコマによって塗る色が変わり、
  // 動いた所だけを書くと、書いたコマごとに淡い色がずれて前の絵の形が浮く
  const nearest = new Map<number, number>();
  const toIndex = (data: Uint8ClampedArray): Uint8Array => {
    const index = new Uint8Array(data.length / 4);
    for (let p = 0; p < index.length; p++) {
      const i = p * 4;
      const key = ((data[i] as number) << 16) | ((data[i + 1] as number) << 8) | (data[i + 2] as number);
      let k = nearest.get(key);
      if (k === undefined) {
        k = gif.nearestColorIndex(colors, [data[i], data[i + 1], data[i + 2]]) as number;
        nearest.set(key, k);
      }
      index[p] = k;
    }
    return index;
  };
  let previous: Uint8ClampedArray | undefined;
  let gifFrame = 0;
  const writeGif = (data: Uint8ClampedArray, delay: number): void => {
    const clear = colors.length;
    const index = toIndex(data);
    const before = previous;
    previous = data;
    if (!before) {
      encoder.writeFrame(index, width, height, { palette: [...colors, [0, 0, 0]], delay, dispose: 1 });
      return;
    }
    let changed = 0;
    for (let p = 0; p < index.length; p++) {
      const i = p * 4;
      if (data[i] === before[i] && data[i + 1] === before[i + 1] && data[i + 2] === before[i + 2]) index[p] = clear;
      else changed++;
    }
    // 変わった所が無いコマは、透明な 1 画素だけを書いて時間だけ進める
    if (!changed) encoder.writeFrame(new Uint8Array([clear]), 1, 1, { transparent: true, transparentIndex: clear, delay, dispose: 1 });
    else encoder.writeFrame(index, width, height, { transparent: true, transparentIndex: clear, delay, dispose: 1 });
  };

  return {
    async cancel() {
      if (cancelled || finished) return;
      cancelled = true;
      try { await cancel(); } finally { sampled.length=0;nearest.clear();previous=undefined; }
    },
    sample(image) {
      sampled.push(read(image));
    },
    seal() {
      const all = new Uint8ClampedArray(sampled.reduce((n, data) => n + data.length, 0));
      let offset = 0;
      for (const data of sampled) {
        all.set(data, offset);
        offset += data.length;
      }
      colors = gif.quantize(all, 255);
    },
    async push(image, i) {
      await add(image, i);
      let frame = gifFrames[gifFrame];
      if (frame?.source !== i) return;
      const data = read(image);
      while (frame?.source === i) {
        writeGif(data, frame.delay * 10);
        frame = gifFrames[++gifFrame];
      }
    },
    async finish() {
      const video = await close();
      if (encoder) encoder.finish();
      finished = true;
      return { ...(video ? { mp4: video } : {}), ...(encoder ? { gif: encoder.bytes() as Uint8Array } : {}) };
    },
  };
}
