/**
 * 時間軸の部品の描き方 (#3536)。
 *
 * 承認した描き直しの案の形で描く。量の移り変わりを、量の線とその下の面で残し、上限を点線で、今の時刻を縦の点線と点で示し、
 * 今より先の時刻を斜線で塗る。送って量を引いた所は費用の分だけ下がる縦の線と引いた量の字で、買い足した所は上がる点線と足した量の字で残す。
 * 量が費用に足りずに断った送信は、0 から費用の高さまでの点線の棒が量の線を突き抜ける形と、その時の量の所の × で示す。
 * 題の行の右に今の量を大きな字で書き、その右に上限を書く。どの絵も出来事の時点ごとに替わり、書いた線と印はその後も残る。
 * この file は試す図を描く部品 (`render/try.ts`) だけが読み、見本帳を開いた時に読む塊に入れない。
 */
import type { TryTickPlaced } from "../../kinds/try/layout";
import { hasWide, textWidth } from "../../layout/measure";
import type { Point } from "../../layout/scene";
import { TRY_LOOK } from "../../look/try";
import { type TextStyle, TYPE } from "../../look/values";
import { partRadius } from "../../render/corner";
import { ALWAYS } from "../../render/ink";
import { esc, r1, sansOf, write } from "../../render/parts";
import type { TryKit } from "../../render/try";
import { cs } from "../color/draw";

const T = TRY_LOOK;
const TK = T.tick;

/** 時間軸の部品ごとの題と今の量と、量の線と目盛りと印 */
export function tickParts(k: TryKit): void {
  (k.layout.ticks ?? []).forEach((tick, i) => drawTick(k, tick, i));
}

const pts = (points: Point[]): string => points.map((p) => `${r1(p[0])},${r1(p[1])}`).join(" ");

function drawTick(k: TryKit, tick: TryTickPlaced, index: number): void {
  const { ctx, moments, windows, base, lit, node, top, title, phased, phasesOf, shownKf, record } = k;
  const { m } = ctx;
  const { plot } = tick;
  base.push(`<g data-part="${esc(tick.id)}" style="${cs(T.color.part)}">${title(tick.title)}</g>`);

  /** 字を記録する。終わりに揃える字は左端に直して記録する */
  const keep = (text: string, style: TextStyle, x: number, y: number, anchor: "start" | "end" | "middle", shown: [number, number]): void =>
    record(text, style, [{ at: [0, 0], from: shown[0], to: m.last }], anchor === "end" ? x - textWidth(text, style) : x, y, anchor === "end" ? "start" : anchor, shown);
  const styleOf = (style: TextStyle, text: string): TextStyle => (hasWide(text) ? sansOf(style) : style);
  /** 右端を `x` に揃えて書く字。測った幅だけ左から書き始める */
  const toEnd = (cls: string, x: number, y: number, text: string, style: TextStyle): string => write(ctx.ink, cls, x - textWidth(text, style), y, text, style, ALWAYS);

  // 今の量の大きな字と、その右の上限
  const ofX = tick.amount.x;
  const amountX = ofX - tick.amount.ofW - TK.amountGap;
  node.push(
    `<g data-tick-amount="${esc(tick.id)}">${phased(tick.values, amountX, tick.amount.baseline, "dg-tk-am", "end")}${write(ctx.ink, "dg-tk-of", ofX - tick.amount.ofW, tick.amount.baseline, tick.amount.of, TYPE.tryAmountOf, ALWAYS)}</g>`,
  );
  for (const ph of phasesOf(tick.values)) keep(ph.value, TYPE.tryAmount, amountX, tick.amount.baseline, "end", [ph.from, ph.to]);

  // 量の目盛りの横線と字、上限の点線と字、時刻の目盛りの字
  const right = plot.x + plot.w;
  const grid = tick.levels.map(
    (l) =>
      `<line class="dg-tk-grid" x1="${r1(plot.x)}" y1="${r1(l.y)}" x2="${r1(right)}" y2="${r1(l.y)}"/>` +
      toEnd("dg-tk-lv", plot.x - TK.gutterGap, l.y + TYPE.timeTick.size * 0.36, l.text, TYPE.timeTick),
  );
  const capStyle = styleOf(TYPE.tryBadge, tick.cap.text);
  base.push(
    `<g data-tick-plot="${esc(tick.id)}">${grid.join("")}` +
      `<line class="dg-tk-cap" x1="${r1(plot.x)}" y1="${r1(tick.cap.y)}" x2="${r1(right)}" y2="${r1(tick.cap.y)}"/>` +
      toEnd("dg-tk-lv", plot.x - TK.gutterGap, tick.cap.y + TYPE.timeTick.size * 0.36, tick.cap.value, TYPE.timeTick) +
      toEnd(hasWide(tick.cap.text) ? "dg-tk-cp dg-tk-cpj" : "dg-tk-cp", tick.cap.x, tick.cap.baseline, tick.cap.text, capStyle) +
      tick.labels
        .map((label) => {
          const wide = hasWide(label.text);
          return write(ctx.ink, wide ? "dg-tm-tk dg-tm-tkj" : "dg-tm-tk", label.x, label.baseline, label.text, wide ? sansOf(TYPE.timeTick) : TYPE.timeTick, ALWAYS, "middle");
        })
        .join("") +
      "</g>",
  );

  // 時点ごとの量の線と面、先の時刻の斜線、今の時刻の線と点と字。替わらない時点は 1 つの絵にまとめる
  const futureId = `dg-future-${ctx.id}-${index}`;
  const F = TK.future;
  base.push(
    `<pattern id="${esc(futureId)}" width="${F.size}" height="${F.size}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="dg-tk-fl" x1="0" y1="0" x2="0" y2="${F.size}"/></pattern>`,
  );
  const keys = moments.map((_, i) => JSON.stringify([tick.lines[i], tick.now[i]]));
  for (const ph of phasesOf(keys)) {
    const i = keys.indexOf(ph.value);
    const line = tick.lines[i] ?? [];
    const now = tick.now[i];
    if (!now || line.length === 0) continue;
    const first = line[0] as Point;
    const last = line[line.length - 1] as Point;
    const area: Point[] = [[first[0], tick.zero], ...line, [last[0], tick.zero]];
    const future = right - now.x > 0 ? `<rect class="dg-tk-fu" x="${r1(now.x)}" y="${r1(plot.y)}" width="${r1(right - now.x)}" height="${r1(plot.h)}" style="fill:url(#${esc(futureId)})"/>` : "";
    const nowStyle = styleOf(TYPE.tryBadge, now.text);
    base.push(`<g class="dg-a" style="${shownKf([[ph.from, ph.to]])}">${future}</g>`);
    // 今の時刻の線は量の線の下に引き、買い足しと送りで同じ時刻に上下する量の線を隠さない
    lit.push(
      `<g class="dg-a" data-tick-line="${esc(tick.id)}" style="${cs(T.color.part)};${shownKf([[ph.from, ph.to]])}">` +
        `<polygon class="dg-tk-area" points="${pts(area)}"/>` +
        `<line class="dg-tk-now" x1="${r1(now.x)}" y1="${r1(plot.y)}" x2="${r1(now.x)}" y2="${r1(plot.y + plot.h)}"/>` +
        `<polyline class="dg-tk-bal" points="${pts(line)}"/></g>`,
    );
    top.push(
      `<g class="dg-a" data-tick-now="${esc(tick.id)}" style="${cs(T.color.part)};${shownKf([[ph.from, ph.to]])}">` +
        `<circle class="dg-tk-dot" cx="${r1(now.x)}" cy="${r1(now.y)}" r="${TK.dot}"/>` +
        `<text class="${hasWide(now.text) ? "dg-tk-nt dg-tk-ntj" : "dg-tk-nt"}" x="${r1(now.tx)}" y="${r1(tick.nowBaseline)}"${now.anchor === "end" ? ' text-anchor="end"' : ""}>${esc(now.text)}</text></g>`,
    );
    keep(now.text, nowStyle, now.tx, tick.nowBaseline, now.anchor, [ph.from, ph.to]);
  }

  // 送って引いた所、買い足した所、断った送信。出した出来事の時刻から最後まで残す
  for (const mark of tick.marks) {
    const from = windows[mark.moment]?.a ?? 0;
    const shown = m.vis(from, m.last, { f: 0.2 });
    const style = mark.kind === "refused" ? styleOf(TYPE.tryBadge, mark.text) : TYPE.tryPlot;
    const text = `<text class="${mark.kind === "refused" ? "dg-tk-ct" : "dg-tk-mt"}" x="${r1(mark.tx)}" y="${r1(mark.ty)}"${mark.anchor === "end" ? ' text-anchor="end"' : ""}>${esc(mark.text)}</text>`;
    keep(mark.text, style, mark.tx, mark.ty, mark.anchor, [from, Number.POSITIVE_INFINITY]);
    if (mark.kind === "refused") {
      const cy = tick.now[mark.moment]?.y ?? tick.zero;
      node.push(
        `<g class="dg-a" data-tick-sent="refused" style="${cs(T.color.stop)};${shown}">` +
          `<rect class="dg-tk-bar" x="${r1(mark.x - TK.bar / 2)}" y="${r1(mark.y1)}" width="${TK.bar}" height="${r1(Math.max(0, mark.y2 - mark.y1))}" rx="${partRadius(ctx.corner, TK.barRadius)}"/>` +
          `<circle class="dg-tk-x" cx="${r1(mark.x)}" cy="${r1(cy)}" r="${TK.cross}"/>` +
          `<text class="dg-tk-xt" x="${r1(mark.x)}" y="${r1(cy + TYPE.tryCross.size * 0.36)}" text-anchor="middle">×</text>${text}</g>`,
      );
      continue;
    }
    node.push(
      `<g class="dg-a" data-tick-sent="${mark.kind === "spend" ? "ok" : "buy"}" style="${cs("blue")};${shown}">` +
        `<line class="${mark.kind === "spend" ? "dg-tk-drop" : "dg-tk-buy"}" x1="${r1(mark.x)}" y1="${r1(mark.y1)}" x2="${r1(mark.x)}" y2="${r1(mark.y2)}"/>${text}</g>`,
    );
  }
}
