/**
 * 記録の列の描き方 (#3441)。
 *
 * 記録は 1 件を 1 行に詰め、新しい方から 3 件を上から新しい順に積み、記録が足されると下へ滑り、古い記録は消えて畳んだ印に数える (#3536)。
 * 行には番号、中のチップの名前と欄の値、止まった所、エラーの名前の札、印の札を左から並べ、1 行に入らない記録の列は止まった所とエラーの名前を 2 行目へ送る。
 * 機械の列と違って、記録の間につながりを引かず、prev と hash と SHA-256 を出さない。
 * 印と欄の値は、書き換えた段から新しい値に替わる。印は `yes` の印を部品の色、`no` の印を橙で出す。
 * 網の節の関門で止まった記録 (#3476) は、印の札に再試行できるかの印 (再試行できるは橙、直して送り直すは止まった色) を出し、
 * 止まった所とエラーの名前の札を同じ色で出す。
 * この file は試す図を描く部品 (`render/try.ts`) だけが読み、見本帳を開いた時に読む塊に入れない。
 */
import { recordKey, type TryLogPlaced, type TryMoment } from "../../kinds/try/layout";
import { hasWide, textBox } from "../../layout/measure";
import { TRY_LOOK } from "../../look/try";
import { LOOK, type TextStyle, TYPE } from "../../look/values";
import { frameShape, partRadius } from "../../render/corner";
import type { Shown } from "../../render/ink";
import { esc, r1, sansOf, write } from "../../render/parts";
import type { TryKit, TryWindow } from "../../render/try";
import { cs } from "../color/draw";

const T = TRY_LOOK;
const B = T.block;
const C = T.chip;
const LR = T.record.row;

/** 記録の列ごとの題と、記録と畳んだ印 */
export function logRows(k: TryKit): void {
  const { layout, title, base, node } = k;
  for (const log of layout.logs ?? []) {
    base.push(`<g data-part="${esc(log.id)}" style="${cs(T.color.part)}">${title(log.title)}</g>`);
    node.push(drawLog(k, log));
  }
}

/** 記録の列 1 つ。記録は 1 件 1 行で (#3536)、行の左上を原点に描いて出来事ごとの位置へ動かす */
function drawLog(k: TryKit, log: TryLogPlaced): string {
  const { ctx, layout, diagram, moments, windows, spanOf, track, phasesOf, shownKf, phased, record, cls } = k;
  const { m } = ctx;
  const part = diagram.try?.parts.find((p) => p.type === "log" && p.id === log.id);
  const all = part?.type === "log" ? part.all : undefined;
  const numbers = [
    ...new Set(moments.flatMap((mo) => (mo.state.logs?.[log.id] ?? []).map((r) => r.number))),
  ].sort((a, b) => a - b);
  const recordOf = (mo: TryMoment, n: number) =>
    (mo.state.logs?.[log.id] ?? []).find((r) => r.number === n);
  const styleOf = (text: string, style: TextStyle): TextStyle => (hasWide(text) ? sansOf(style) : style);
  const widthOf = (text: string, style: TextStyle): number => textBox(text, 0, 0, styleOf(text, style)).w;
  const radius = partRadius(ctx.corner, C.radius);
  /** `n` 行目の字の基準線。1 行目から字の行どうしの間ずつ下 */
  const y1 = log.noBaseline - log.top;
  const lineY = (n: number): number => y1 + (n - 1) * log.pitch;

  const records = numbers.map((n) => {
    const moved = track(moments.map((mo) => mo.records?.[recordKey(log.id, n)] ?? null));
    const box = { x: 0, y: 0, w: log.w, h: log.h };
    const frame = frameShape(
      ctx.corner,
      ` class="dg-try-blk" ${ctx.sh}`,
      box,
      `<rect class="dg-try-blk" width="${r1(log.w)}" height="${r1(log.h)}" rx="${B.radius}" ${ctx.sh}/>`,
    );
    const loggedAt = moments.findIndex((mo) => mo.logged?.log === log.id && mo.logged.number === n);
    const ring =
      loggedAt < 0
        ? ""
        : `<g class="dg-a" style="${m.vis((windows[loggedAt] as TryWindow).b, spanOf(moments[loggedAt]?.step ?? 0).end)}">${frameShape(ctx.corner, ' class="dg-halo"', box, `<rect class="dg-halo" width="${r1(log.w)}" height="${r1(log.h)}" rx="${B.radius}"/>`)}${frameShape(ctx.corner, ' class="dg-on"', box, `<rect class="dg-on" width="${r1(log.w)}" height="${r1(log.h)}" rx="${B.radius}"/>`)}</g>`;

    // 番号
    const label = log.labels[n] ?? String(n);
    let x = LR.padX;
    const no = write(undefined, cls("dg-try-no", label), x, y1, label, TYPE.tryBlockNo);
    record(label, styleOf(label, TYPE.tryBlockNo), moved.rests, x, y1);
    x += widthOf(label, TYPE.tryBlockNo) + LR.segGap;
    const namesX = x;

    // 中のチップの名前と欄の値。記録の中身は作った後に変わらず、欄の値だけが書き換えで替わる
    const items = recordOf(moments.find((mo) => recordOf(mo, n)) ?? (moments[0] as TryMoment), n)?.items ?? [];
    const rows = items
      .map((id, i) => {
        if (i > 0) x += LR.segGap;
        const name = layout.names[id] ?? id;
        const nameText = write(undefined, cls("dg-try-cn", name), x, y1, name, TYPE.tryChip);
        record(name, styleOf(name, TYPE.tryChip), moved.rests, x, y1);
        x += widthOf(name, TYPE.tryChip);
        const field = log.field;
        if (field === undefined) return `<g data-item="${esc(id)}">${nameText}</g>`;
        const values = moments.map((mo) => mo.state.items[id]?.[field] ?? "");
        const valueX = x + C.valueGap;
        const valueText = phased(values, valueX, y1, cls("dg-try-cv", values.join("")));
        for (const p of phasesOf(values)) record(p.value, styleOf(p.value, TYPE.tryChipValue), moved.rests, valueX, y1, "start", [p.from, p.to]);
        x = valueX + Math.max(0, ...values.map((v) => widthOf(v, TYPE.tryChipValue)));
        return `<g data-item="${esc(id)}">${nameText}${valueText}</g>`;
      })
      .join("");

    // 印の札。印が替わる時刻で区切り、yes の印と no の印で色を替える。関門で止まった記録は再試行できるかの印を出す (#3476)
    let mark = "";
    const markW = log.mark;
    const stop = log.stops?.[n];
    /** 止まった記録の色。再試行できる記録は橙、直して送り直す記録は止まった色 */
    const stopColor = stop?.retry ? T.color.broken : T.color.stop;
    if ((all || stop) && markW !== undefined) {
      const marks = moments.map((mo) => (all ? (recordOf(mo, n)?.mark ?? "") : recordOf(mo, n) && stop ? stop.mark : ""));
      const phases = phasesOf(marks).filter((p) => p.value !== "");
      const mx = log.w - LR.padX - markW;
      const my = log.markY - log.top;
      const rect = { x: mx, y: my, w: markW, h: T.fold.h };
      const textY = my + T.fold.h / 2 + LOOK.baseline.tag;
      const kinds = [...new Set(phases.map((p) => p.value))];
      mark = kinds
        .map((kind) => {
          const ranges: Shown[] = phases.filter((p) => p.value === kind).map((p) => [p.from, p.to]);
          const color = all ? (kind === all.yes ? T.color.part : T.color.broken) : stopColor;
          for (const [from, to] of ranges) record(kind, styleOf(kind, TYPE.tryChipValue), moved.rests, mx + markW / 2, textY, "middle", [from, to]);
          const anim = kinds.length > 1 ? ` class="dg-a" style="${cs(color)};${shownKf(ranges)}"` : ` style="${cs(color)}"`;
          return (
            `<g data-mark="${esc(kind)}"${anim}>` +
            frameShape(ctx.corner, ' class="dg-try-mb"', rect, `<rect class="dg-try-mb" x="${r1(mx)}" y="${r1(my)}" width="${r1(markW)}" height="${T.fold.h}" rx="${radius}"/>`) +
            `<text class="${cls("dg-try-mk", kind)}" x="${r1(mx + markW / 2)}" y="${r1(textY)}" text-anchor="middle">${esc(kind)}</text></g>`
          );
        })
        .join("");
    }

    // 関門で止まった記録の、止まった所とエラーの名前の札 (#3476、#3478)。1 行に入る時はチップの名前の後ろに並べる。
    // 入らない時はエラーの名前の札を 2 行目へ送り、止まった所も 1 行目の印の札の手前に入らなければ 2 行目の札の前に置く
    let stopRow = "";
    if (stop) {
      const atW = widthOf(stop.at, TYPE.tryChip);
      const markRoom = markW === undefined ? 0 : LR.segGap + markW;
      const codeW = widthOf(stop.error, TYPE.tryChipValue) + LR.codePadX * 2;
      // 置き方の字の行の数 (`rows`) と同じ順で、止まった所とエラーの名前の行を決める
      const atFirst = log.rows === 1 || x + LR.segGap + atW + markRoom + LR.padX <= log.w;
      const atLine = atFirst ? 1 : 2;
      const codeLine = log.rows === 1 ? 1 : atFirst ? 2 : namesX + atW + LR.segGap + codeW + LR.padX <= log.w ? 2 : 3;
      const sx = atFirst ? x + LR.segGap : namesX;
      const sy = lineY(atLine);
      const atText = write(undefined, cls("dg-try-cn", stop.at), sx, sy, stop.at, TYPE.tryChip);
      record(stop.at, styleOf(stop.at, TYPE.tryChip), moved.rests, sx, sy);
      const codeX = codeLine === atLine ? sx + atW + LR.segGap : namesX;
      const codeSy = lineY(codeLine);
      const codeY = codeSy - LOOK.baseline.tag - LR.codeH / 2;
      const code = { x: codeX, y: codeY, w: codeW, h: LR.codeH };
      record(stop.error, styleOf(stop.error, TYPE.tryChipValue), moved.rests, codeX + LR.codePadX, codeSy);
      stopRow =
        `<g data-stop="${n}" style="${cs(stopColor)}">${atText}` +
        frameShape(ctx.corner, ' class="dg-try-code"', code, `<rect class="dg-try-code" x="${r1(codeX)}" y="${r1(codeY)}" width="${r1(codeW)}" height="${LR.codeH}" rx="${radius}"/>`) +
        write(undefined, cls("dg-try-cv", stop.error), codeX + LR.codePadX, codeSy, stop.error, TYPE.tryChipValue) +
        "</g>";
    }
    return `<g class="dg-a" data-record="${n}" style="${moved.style}">${frame}${ring}${no}${rows}${stopRow}${mark}</g>`;
  });

  // 畳んだ印。畳んだ数ごとに字を替え、畳んだ記録が無い間は出さない
  const counts = moments.map((mo) => (mo.state.logs?.[log.id] ?? []).filter((r) => !r.shown).length);
  const foldPhases = phasesOf(counts).filter((p) => p.value > 0);
  const fold =
    foldPhases.length === 0
      ? ""
      : `<g data-fold="${esc(log.id)}">${foldPhases
          .map((p) => {
            const text = log.folds[p.value] ?? String(p.value);
            const style = hasWide(text) ? sansOf(TYPE.tryHint) : TYPE.tryHint;
            const w = textBox(text, 0, 0, style).w + T.fold.padX * 2;
            const x = log.fold.right - w;
            const rect = { x, y: log.fold.y, w, h: T.fold.h };
            const label = write(ctx.ink, cls("dg-try-ft", text), x + T.fold.padX, log.fold.y + T.fold.h / 2 + LOOK.baseline.tag, text, style, [[p.from, p.to]]);
            return `<g class="dg-a" style="${shownKf([[p.from, p.to]])}">${frameShape(ctx.corner, ' class="dg-try-fold"', rect, `<rect class="dg-try-fold" x="${r1(x)}" y="${r1(rect.y)}" width="${r1(w)}" height="${T.fold.h}" rx="${partRadius(ctx.corner, C.radius)}"/>`)}${label}</g>`;
          })
          .join("")}</g>`;
  return `<g data-log="${esc(log.id)}" style="${cs(T.color.part)}">${records.join("")}${fold}</g>`;
}
