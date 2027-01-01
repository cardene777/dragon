/**
 * 図を札の絵として見せる部品 (#3614)。概要の頁とカタログの一覧が使う。
 *
 * 図の種類ごとに縦横の比が違うので、描いた図の大きさを測り、札の枠に全体が収まる倍率で縮める。
 * 頁を開いた時に全部の図を描くと待たせるので、枠が画面へ近づいてから描く。
 */
import type { Theme } from "@cardenelabs/dragon/light";
import { type ReactElement, useEffect, useRef, useState } from "react";

import type { Lang } from "../text";
import { DeferredFigure } from "./DeferredFigure";

/** 全体を収めた図の幅が枠の幅のこの割合より細い時は、この割合まで広げて上から見せる */
const TALL = 0.7;
/** 種類の頁に置く見本の枠の幅。幅を持たずに描く図は、この幅で描いてから縮める */
const PREVIEW_WIDTH = 916;
/** 枠が画面からこの距離まで近づいたら描き始める */
const NEAR = "600px";

interface Props {
  /** 記法の字。まだ届いていない見本は `undefined` */
  text: string | undefined;
  lang: Lang;
  theme: Theme;
  palette: string;
  /** 縦に長い図も全体を収める。書かなければ、細い筋になる図は広げて上から見せる */
  whole?: boolean;
}

export function FigureFace({ text, lang, theme, palette, whole = false }: Props): ReactElement {
  const face = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const box = face.current;
    if (!box || near) return;
    const watch = new IntersectionObserver(
      (entries) => entries.some((entry) => entry.isIntersecting) && setNear(true),
      { rootMargin: NEAR },
    );
    watch.observe(box);
    return () => watch.disconnect();
  }, [near]);

  const shown = near && text !== undefined;
  useEffect(() => {
    const box = face.current;
    const fig = stage.current;
    if (!box || !fig || !shown) return;
    // 縮める前の大きさで比べる。描いた後の矩形は今の倍率で縮んでいるので、その倍率で割り戻す
    let scale = 1;
    const fit = (): void => {
      const svg = fig.querySelector("svg");
      fig.style.width = "";
      const drawnWidth = svg ? svg.getBoundingClientRect().width / scale : 0;
      if (drawnWidth < 1) fig.style.width = `${PREVIEW_WIDTH}px`;
      const width = Math.max(fig.offsetWidth, drawnWidth);
      const height = fig.offsetHeight;
      if (!width || !height) return;
      const all = Math.min(box.clientWidth / width, box.clientHeight / height, 1);
      scale =
        !whole && width * all < box.clientWidth * TALL
          ? Math.min((box.clientWidth * TALL) / width, 1)
          : all;
      const top = Math.max(0, (box.clientHeight - height * scale) / 2);
      fig.style.transform = `translate(-50%, ${top}px) scale(${scale})`;
    };
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    watch.observe(fig);
    return () => watch.disconnect();
  }, [shown, text, whole]);

  return (
    <div ref={face} className="figure-face" aria-hidden="true">
      {shown && (
        <div ref={stage} className="figure-face-stage">
          <DeferredFigure
            className="figure-face-figure"
            notation={text}
            lang={lang}
            theme={theme}
            palette={palette}
            pausedAt={Number.MAX_SAFE_INTEGER}
            whole
          />
        </div>
      )}
    </div>
  );
}
