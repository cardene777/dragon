/**
 * 編集画面の図の側 (#3031)。前の編集画面の舞台の配置を、今の再生の部品で戻す。
 *
 * 上の段に色味と線の描き方 (#3643) と道具 (語りの字の大きさ、格子、全画面、全体に合わせる、縮小、拡大、書き出す) を置く。
 * 書き出すの釦は右端に置き、押すと今の図を PNG、SVG、GIF、MP4、HTML に書き出す形を選ばせる (`ExportMenu.tsx`、#3644、#3667)。
 * 命令で書き出す人のために、図の下の `dragon export` の案内は残す。
 * 携帯の幅では道具を指で押せる大きさ (44px) にして 1 列に収めるため、全体に合わせるの釦を出さず、
 * 倍率を縮小と拡大の間の釦にして、押すと全体に合わせる (#3065)。
 * 図は再生の部品 (`mountDiagram`) で描き、頁の側では SVG を組まない (`useFittedFigure.ts`)。
 * 止めて見せる図 (`data-view="fixed"`) は枠に合わせた倍率 (`fit.ts`) で描き、拡大と縮小はその倍率に掛ける。
 * 寄って追う図は再生の部品が枠の幅で描き直すので、倍率を当てない。窓の下の全体図は枠の中に収まるまで縮めさせる (#3554)。
 * 段を 2 つ以上持つ図は、左上に今の段の札を出す。
 * 字の重なりがある時は、今の段で重なる字を再生の部品に点線で囲ませ、知らせの欄の段の札で頼まれた段へ移って止める (#3178)。
 */
import {
  type Diagram,
  LINE_STYLES,
  type LineStyle,
  type Overlap,
  type Player,
  printNotation,
  renderDiagram,
  type Theme,
  type Timeline,
} from "@cardenelabs/dragon/light";
import { type CSSProperties, type ReactElement, useEffect, useRef, useState } from "react";

import { FigureWaiting } from "../site/FigureWaiting";
import { SITE_PALETTES } from "../site/site-colors";
import { usePhone } from "../site/usePhone";
import { type Lang, TEXT } from "../text";
import { type ExportFigure, ExportMenu, exportFigureIn } from "./ExportMenu";
import { ZOOM_RANGE, ZOOM_STEP, zoomed } from "./fit";
import { useFittedFigure } from "./useFittedFigure";

interface Props {
  /** 最後に描けた図 */
  diagram: Diagram | null;
  palette: string;
  onPalette: (id: string) => void;
  theme: Theme;
  lang: Lang;
  /** 書く欄に誤りがあり、最後に描けた図を出している */
  kept: boolean;
  /** 書き出しの案内に出す書類名 */
  fileName: string;
  /** 描けた図の字の重なり */
  overlaps: Overlap[];
  /** 知らせの欄の段の札で頼まれた移り先。`count` が増えるたびに移る */
  jump: { step: number; count: number } | null;
  /** 最初に開いた図の種類の部品を待っている (#3248)。前の図があれば前の図を残すので立てない */
  waiting: boolean;
}

/** 語りの字の倍率の段と範囲 */
const SAY_STEP = 1.15;
const SAY_RANGE = [0.7, 1.6] as const;
const clampSay = (v: number): number => Math.min(SAY_RANGE[1], Math.max(SAY_RANGE[0], v));

interface ToolProps {
  /** `data-playground` の札 */
  name: string;
  /** 線の絵の名前 (`editor/icons/<icon>.svg`) */
  icon: string;
  label: string;
  onClick: () => void;
  pressed?: boolean;
  disabled?: boolean;
}

/** 図の側の道具の釦。字の代わりに線の絵を出し、名前は読み上げと押す前の説明に出す */
function Tool({ name, icon, label, onClick, pressed, disabled }: ToolProps): ReactElement {
  return (
    <button type="button" className="pg-tool" data-playground={name} aria-label={label} title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      <span className="pg-icon" data-icon={icon} aria-hidden="true" />
    </button>
  );
}

export function Stage({ diagram, palette, onPalette, theme, lang, kept, fileName, overlaps, jump, waiting }: Props): ReactElement {
  const t = TEXT[lang];
  const stage = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [controls, setControls] = useState<HTMLDivElement | null>(null);
  const [step, setStep] = useState(0);
  const [factor, setFactor] = useState(1);
  const [grid, setGrid] = useState(false);
  const [say, setSay] = useState(1);
  const [full, setFull] = useState(false);
  // 線の描き方は色味と同じく描く時に選び、記法には書かない (#3643)
  const [line, setLine] = useState<LineStyle>("pen");
  const phone = usePhone();
  const player = useRef<Player | null>(null);
  const fit = useFittedFigure(host, diagram, {
    palette,
    theme,
    lang,
    line,
    onStep: setStep,
    controls,
    // 図の枠は画面の高さで決まり、寄って追う図は枠の中で送る。窓の下の全体図は枠の中に収める (#3554)
    fitOverview: true,
    onPlayer: (placed) => {
      player.current = placed;
    },
  });

  // 今の段で重なる字を囲む。図を置き直すと囲みも消えるので、置き直す時の値も見る
  useEffect(() => {
    player.current?.mark(overlaps.filter((o) => o.step === step).flatMap((o) => o.spots.map((spot) => spot.rect)));
  }, [overlaps, step, diagram, palette, theme, lang]);

  useEffect(() => {
    if (jump) player.current?.goTo(jump.step);
  }, [jump]);

  useEffect(() => {
    const onChange = (): void => setFull(document.fullscreenElement !== null && document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFull = (): void => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void stage.current?.requestFullscreen().catch(() => undefined);
  };

  const count = diagram?.steps.length ?? 0;
  const current = diagram?.steps[Math.min(step, count - 1)];
  const phased = count > 1 && current !== undefined;
  const scale = fit ? zoomed(fit.scale, factor) : null;
  const level = scale === null ? "—" : `${Math.round(scale * 100)}%`;
  const zoomBy = (by: number): void => {
    if (!fit) return;
    // 範囲の端で押しても、倍率の数だけ増えて戻りが遅れないよう、範囲に収めた倍率から係数を出し直す
    setFactor(zoomed(fit.scale, factor * by) / fit.scale);
  };
  /** 今置いている図の SVG か、HTML で描く図 (判定の表) の根の要素。書き出す釦が書き出す入口へ渡す */
  const figure = (film = false): ExportFigure | null =>
    exportFigureIn(
      host.current,
      () =>
        diagram ? renderDiagram(diagram, { picture: true, palette, theme, lang }).svg : undefined,
      film,
    );
  /** 今の図の 1 周の秒と段ごとの止め絵の時刻。GIF の色の表を `dragon export` と同じ絵から作るために渡す */
  const figureTimeline = (): Timeline | undefined =>
    diagram ? renderDiagram(diagram, { palette, theme, lang }).timeline : undefined;
  const figureStyle = {
    ...(fit && scale !== null ? { "--fig-w": `${fit.width * scale}px` } : {}),
    "--say": String(say),
  } as CSSProperties;

  return (
    <section className="pg-stage" data-playground="stage" ref={stage}>
      <div className="pg-stage-bar">
        <span className="pg-live">
          <span className="pg-live-dot" aria-hidden="true" />
          {t.stage.live}
        </span>
        {/* 釦と見本の丸を分け、指で触る時は丸の大きさのまま釦だけを 44px にする (#3077) */}
        <div className="pg-swatches" role="group" aria-label={t.palette}>
          {SITE_PALETTES.map((p) => (
            <button
              key={p.id}
              type="button"
              className="pg-swatch"
              data-playground={`palette-${p.id}`}
              aria-pressed={palette === p.id}
              aria-label={t.paletteNames[p.id] ?? p.name}
              title={t.paletteNames[p.id] ?? p.name}
              onClick={() => onPalette(p.id)}
            >
              <span
                className="pg-swatch-dot"
                aria-hidden="true"
                style={{ background: `linear-gradient(135deg, ${p.light.page} 50%, ${p.dark.page} 50%)`, borderColor: p.light["c-blue"] }}
              />
            </button>
          ))}
        </div>
        {/* 線の描き方の選び口 (#3643)。色味の丸の隣に、定規の線と手描きの線の 2 つの釦を置き、押すと図を描き直す */}
        <div className="pg-lines" data-playground="line-style" role="group" aria-label={t.stage.line}>
          {LINE_STYLES.map((id) => (
            <button
              key={id}
              type="button"
              className="pg-tool"
              data-playground={`line-${id}`}
              aria-pressed={line === id}
              aria-label={t.stage.lineNames[id]}
              title={t.stage.lineNames[id]}
              onClick={() => setLine(id)}
            >
              <span className="pg-icon" data-icon={`line-${id}`} aria-hidden="true" />
            </button>
          ))}
        </div>
        <span className="pg-gap" />
        <Tool name="font-down" icon="text-down" label={t.stage.fontDown} onClick={() => setSay(clampSay(say / SAY_STEP))} />
        <Tool name="font-up" icon="text-up" label={t.stage.fontUp} onClick={() => setSay(clampSay(say * SAY_STEP))} />
        <Tool name="grid" icon="grid" label={t.stage.grid} pressed={grid} onClick={() => setGrid(!grid)} />
        <Tool name="fullscreen" icon="fullscreen" label={t.stage.fullscreen} pressed={full} onClick={toggleFull} />
        <span className="pg-tool-sep" aria-hidden="true" />
        {fit && (
          <>
            {!phone && (
              <Tool
                name="fit"
                icon="fit"
                label={t.stage.fit}
                disabled={!fit}
                onClick={() => setFactor(1)}
              />
            )}
            <Tool
              name="zoom-out"
              icon="zoom-out"
              label={t.stage.zoomOut}
              disabled={!fit || scale === ZOOM_RANGE[0]}
              onClick={() => zoomBy(1 / ZOOM_STEP)}
            />
            {phone && (
              <button
                type="button"
                className="pg-tool pg-zoom-fit"
                data-playground="zoom-level"
                aria-label={`${t.stage.fit} (${level})`}
                title={t.stage.fit}
                disabled={!fit}
                onClick={() => setFactor(1)}
              >
                {level}
              </button>
            )}
            <Tool
              name="zoom-in"
              icon="zoom-in"
              label={t.stage.zoomIn}
              disabled={!fit || scale === ZOOM_RANGE[1]}
              onClick={() => zoomBy(ZOOM_STEP)}
            />
            {!phone && (
              <span className="pg-zoom" data-playground="zoom-level" aria-label={t.stage.zoom}>
                {level}
              </span>
            )}
          </>
        )}
        {/* 今の図を PNG、SVG、GIF、MP4、HTML に書き出す (#3644、#3667)。道具の列の右端に置き、携帯の幅では区切りを省いて列を短く保つ。HTML には描けた図を記法に戻して渡す */}
        {!phone && <span className="pg-tool-sep" aria-hidden="true" />}
        <ExportMenu
          t={t.stage}
          lang={lang}
          figure={figure}
          diagram={() => diagram ?? null}
          timeline={figureTimeline}
          source={() => (diagram ? printNotation(diagram) : null)}
          palette={palette}
          theme={theme}
          line={line}
          name={fileName.replace(/\.dragon$/u, "")}
        />
      </div>
      <div className="pg-stage-play" data-playground="playback-row" ref={setControls} />

      <div className="pg-figure" data-playground="figure" data-grid={grid ? "on" : undefined} data-phased={phased ? "on" : undefined} style={figureStyle}>
        {phased && (
          <p className="pg-phase" data-playground="phase-badge">
            <span className="pg-phase-dot" aria-hidden="true" />
            {t.stage.phase(step + 1, count, current.title)}
          </p>
        )}
        {kept && <p className="pg-kept">↺ {t.kept}</p>}
        {waiting && <FigureWaiting lang={lang} />}
        <div className="pg-player" ref={host} />
      </div>

      <div className="pg-stage-foot">
        <p className="pg-hint">
          {t.exportLead} <code>dragon export {fileName}</code> {t.exportTail}
        </p>
      </div>
    </section>
  );
}
