/**
 * 記法の字から動く図を置く部品 (#3032)。
 *
 * 記法を読み、再生の部品 (`mountDiagram`) で描く。頁の側では SVG を組まない。
 * 記法か言葉か色味か明暗が替わると、前の再生の部品を片付けてから置き直す (動きの時計を残さない)。
 * `whole` を渡すと、枠の幅に関わらず全体を止めて見せる (`fixed`)。縮小版と小さな図に使う。
 * 寄って追う見せ方は小さな枠では動く所だけが大きく映り、何の図かが分からないため。
 * `json` を渡すと、記法ではなく原本の JSON の字として読む (#3034、使い方の JSON の節)。
 * 後から読む種類の図は、種類の塊 (描く部品と、その種類の個別ブロックの読み方、#3349) が届いてから読む。塊が届くまでは枠に読み込み中を出す。
 * 足したブロックの定義を持つ記法は、定義を読む処理の塊 (#3399) が届いてから読む (#3407)。
 * 配管の図は、見本帳の build が収めた並べ方 (`vite-pipe-layouts.ts`、#3748) を読んでから描き、道を探さずに描く。
 */
import {
  type Diagram,
  diagramKind,
  type LineStyle,
  lookOf,
  mountDiagram,
  parseNotation,
  type Player,
  readDiagram,
  type StoredPipeLayout,
  type Theme,
} from "@cardenelabs/dragon/light";
import { type MouseEvent, type ReactElement, useEffect, useMemo, useRef, useState } from "react";

import type { Lang } from "../text";
import { useDefinitions, useKind, useLine, useLook, useParts, useValidator } from "./kinds";
import { KindState } from "./KindState";

interface Props {
  notation: string;
  lang: Lang;
  theme: Theme;
  /** 図の色味。上の帯で選んだ色味を受け取る (#3033) */
  palette: string;
  /** 線の描き方 (#3643)。書かなければ定規の線 */
  line?: LineStyle;
  /** 枠の幅に関わらず全体を止めて見せる */
  whole?: boolean;
  /** `notation` に記法ではなく原本の JSON の字を渡す */
  json?: boolean;
  /** 段が替わるたびに今の段 (0 から) を受け取る */
  onStep?: (step: number) => void;
  /** 流さずに段 `pausedAt` (0 から) の止め絵で置く。段の数を超えた時は最後の段で止める */
  pausedAt?: number;
  /** 頁で見せる形。再生のボタンを出さず、全部を描いた図を置く。箱を押すと説明が開く */
  still?: boolean;
  /** 押して説明を開いた物の名札を受け取る。閉じた時は `undefined` */
  onPick?: (id: string | undefined) => void;
  onReady?: () => void;
  className?: string;
  compact?: boolean;
}

/** 原本の JSON の字を読む。JSON として読めない時と検査を通らない時は `null` */
function readJson(text: string): Diagram | null {
  let input: unknown;
  try {
    input = JSON.parse(text);
  } catch {
    return null;
  }
  const read = readDiagram(input);
  return read.ok ? read.diagram : null;
}

/**
 * 記法の字か、原本の JSON の字を読んだ物。読む前に、どの塊 (図の種類と時系列図の見た目) を待つかを決める (#3720)。
 * JSON として読めない時は `undefined`
 */
function sourceOfText(text: string, json: boolean): string | object | undefined {
  if (!json) return text;
  try {
    const input: unknown = JSON.parse(text);
    return typeof input === "object" && input !== null ? input : undefined;
  } catch {
    return undefined;
  }
}

/** 記法の字を読む。読めない時は `null` */
function readNotation(text: string): Diagram | null {
  const parsed = parseNotation(text);
  return parsed.ok ? parsed.diagram : null;
}

export function LiveFigure({
  notation,
  lang,
  theme,
  palette,
  line,
  whole = false,
  json = false,
  onStep,
  pausedAt,
  still = false,
  onPick,
  onReady,
  className,
  compact = false,
}: Props): ReactElement {
  const host = useRef<HTMLDivElement>(null);
  const [paper, setPaper] = useState<number>();
  useEffect(() => {
    const el = host.current;
    if (!compact || !el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) setPaper(Math.floor(entry.contentRect.width));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [compact]);
  const source = useMemo(() => sourceOfText(notation, json), [notation, json]);
  const kind = source === undefined ? undefined : diagramKind(source);
  // 原本の JSON は原本の形の検査の塊も待つ。記法から読んだ図は検査を要らない (#3400)
  const checked = useValidator(json).status === "ready";
  // 足したブロックの定義を持つ記法は、定義を読む処理の塊も待つ (#3407)
  const defined = useDefinitions(json ? "" : notation).status === "ready";
  // 手描きの線を選んだ図は、描き替える処理の塊も待つ (#3643)
  const drawn = useLine(line).status === "ready";
  // 種類の行に `[shape: pipe]` を書いた時系列図は、パイプ図の部品で描く見た目の塊も待つ (#3720)
  const looked = useLook(lookOf(source)).status === "ready";
  // 絵柄集の絵柄と技術のロゴを書いた図は、その図が使う分が届くのを待つ
  const pictured = useParts(notation, source).status !== "loading";
  const ready =
    useKind(kind).status === "ready" && checked && defined && drawn && looked && pictured;
  const diagram = useMemo((): Diagram | null => {
    if (!ready) return null;
    const read = json ? readJson(notation) : readNotation(notation);
    if (!read) return null;
    // 写して作り直すと記法から読んだ図の印が消えて検査が要るので、読んだ図の見せ方を直に替える (#3400)
    if (whole) read.view = "fixed";
    return read;
  }, [notation, whole, json, ready]);
  // 段の知らせ先は描くたびに替わりうるので、置き直さずに最新の物を呼ぶ
  const stepTo = useRef(onStep);
  const readyTo = useRef(onReady);
  useEffect(() => {
    stepTo.current = onStep;
    readyTo.current = onReady;
  }, [onStep, onReady]);

  useEffect(() => {
    const el = host.current;
    if (!el || !diagram || !ready || (compact && !paper)) return;
    let player: Player | undefined;
    let gone = false;
    let painted = 0;
    const mount = (layouts?: StoredPipeLayout[]): void => {
      if (gone) return;
      player = mountDiagram(el, diagram, {
        palette,
        theme,
        lang,
        ...(line ? { line } : {}),
        ...(layouts ? { layouts } : {}),
        ...(still ? { controls: "none" as const } : {}),
        ...(compact ? { compactPaper: paper } : {}),
        pausedAt,
        onStep: (step) => stepTo.current?.(step),
      });
      if (readyTo.current)
        painted = requestAnimationFrame(() => {
          painted = requestAnimationFrame(() => readyTo.current?.());
        });
    };
    // 配管の図は build が収めた並べ方を読んでから描き、道を探さずに描く (#3748)
    if (diagram.kind === "pipe") void import("./pipe-layouts").then((m) => m.pipeLayoutsFor(notation, lang)).then(mount, () => mount());
    else mount();
    return () => {
      gone = true;
      cancelAnimationFrame(painted);
      player?.destroy();
    };
  }, [diagram, ready, palette, theme, lang, line, pausedAt, still, notation, compact, paper]);

  // 押せる物は、図の側が `box:<名札>` の印を付けている。図の中の何も無い所を押すと選び直しになる。
  // 図は影の木の中に在り、`event.target` は影の木の外の枠に替わるので、通った要素の並びから探す
  const pick = (event: MouseEvent<HTMLDivElement>): void => {
    const path = event.nativeEvent.composedPath();
    if (!path.some((el) => el instanceof SVGElement)) return;
    const hit = path
      .find((el): el is Element => el instanceof Element && el.hasAttribute("data-dt-hit"))
      ?.getAttribute("data-dt-hit");
    onPick?.(hit?.startsWith("box:") ? hit.slice("box:".length) : undefined);
  };

  return (
    <div ref={host} className={className} onClickCapture={onPick && pick}>
      <KindState kind={kind} lang={lang} />
    </div>
  );
}
