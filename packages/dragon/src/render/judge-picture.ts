import { Motion } from "./motion";
import { phaseFrames } from "./reveal";
import { currentDesign, readerParts } from "../look/design";
import { READER_LOOK } from "../look/typography";
import { cellId, rowKeys } from "../blocks/pop/comparison-fields";
/**
 * 判定の表 (#3879) を、書き出す絵の形で描く (#3891)。頁の表 (`judge.ts`) と違い、例の名前と添え書きをその例の✓と✕の行の上の帯に置き、
 * 左の例の列を持たない。枠と地と字と✓と✕と判定の札を SVG の要素で描き、`foreignObject` を使わないので、ブラウザでない道具でも同じ絵になる。
 *
 * 絵の幅は記事の本文ほどの枠 (`LOOK.judge.picture.width`) にする。帯の形でも収まらない表は規則の列を分け、帯の形の表を縦に積む。
 * どの段にも例の帯を置き、判定の列は最後の段に置く。字は縮めずに頁の表と同じ大きさで描き、幅は同梱した字の送り幅の表で測る。
 *
 * 色は色味の値と、それを混ぜた色を塗る。段を送る時は頁の表と同じく、根に `data-play` を、照らした列に `data-on` と `data-now` を書く (`showJudge`)。
 * 切り抜きや模様のように `url(#…)` で読む物を持たず、書き出した SVG が読む物は字の file の `data:` だけにする。
 * 角を落とす色味 (`corner: "cut"`) では、頁の表と同じく枠の右上と左下を落とし、番号の丸と判定の札の角を丸めない
 */
import type { JudgeLayout, JudgeRow } from "../kinds/judge/layout";
import { textWidth } from "../layout/measure";
import { wrap } from "../layout/wrap";
import {
  FONT_VARS,
  LOOK,
  type Palette,
  paletteVars,
  text,
  type TextStyle,
  type Theme,
  WRAP,
} from "../look/values";
import { noteGlyph } from "../blocks/pop/draw";
import { judgeNoteId } from "../kinds/judge/layout";
import { CHECK_MARK_PATHS as ICON_PATHS } from "../blocks/check/mark";
import { esc } from "./parts";
import { r1 } from "./round";

const J = LOOK.judge;
const P = J.picture;
const L = J.line;
const CUT = LOOK.corner.cut;
const N = LOOK.note;
/** 札で見せる表 (#3890) の、名前の右の i の丸と名前の間を足した幅 */
const MARK_W = N.markGap + 2 * N.badge;

type Judge = JudgeLayout["judge"];
type Cell = JudgeRow["cells"][number];

/** 字の形。太さは頁の表の CSS と同じ */
const STYLE = {
  head: text(J.text, 700),
  no: text(J.no, 700),
  value: text(J.small, 500),
  caseName: text(J.caseName, 700),
  note: text(J.small, 500),
  mark: text(J.small, 700, "mono"),
  dash: text(J.dash, 500),
  word: text(J.verdict, 700),
} as const;

/** 字の大きさ `size` の行の高さ */
const lineOf = (size: number): number => size * P.lead;

type Rgb = [number, number, number];

/** `#` で始まる色の値の成分と濃さ。読めない値 (色の名前、関数の形) は undefined */
function rgbOf(value: string): { rgb: Rgb; alpha: number } | undefined {
  const digits = /^#([0-9a-f]+)$/iu.exec(value.trim())?.[1] ?? "";
  if (![3, 4, 6, 8].includes(digits.length)) return undefined;
  const full = digits.length <= 4 ? [...digits].map((d) => d + d).join("") : digits;
  const at = (i: number): number => Number.parseInt(full.slice(i, i + 2), 16);
  return { rgb: [at(0), at(2), at(4)], alpha: full.length === 8 ? at(6) / 255 : 1 };
}

/** 色 `color` を `amount` の割合で `base` に混ぜた色。頁の表の `color-mix(in srgb, …)` と同じ色になる */
function mix(color: string, amount: number, base: string): string {
  const c = rgbOf(color);
  const b = rgbOf(base);
  if (!c || !b || c.alpha < 1 || b.alpha < 1)
    return `color-mix(in srgb,${color} ${r1(amount * 100)}%,${base})`;
  const parts = b.rgb.map((v, i) => Math.round(v + ((c.rgb[i] as number) - v) * amount));
  return `#${parts.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** 線の色。8 桁の色の値は色と濃さに分けて書く。ブラウザでない道具は 8 桁の値を読まないことがある */
function stroke(value: string): string {
  const c = rgbOf(value);
  if (!c || c.alpha === 1) return ` stroke="${esc(value)}" stroke-width="${L}"`;
  return ` stroke="${value.slice(0, 7)}" stroke-opacity="${r1(c.alpha)}" stroke-width="${L}"`;
}

/** 字の要素。`mid` は行の真ん中で、基準線は字の大きさの割合だけ下げる。`base` は基準線を直に渡す。`cls` は段を送る時に色を替える字の印 */
function textEl(
  s: string,
  x: number,
  mid: number,
  style: TextStyle,
  fill: string,
  extra: { anchor?: "middle"; dragon?: string; cls?: string; verdict?: string; base?: number } = {},
): string {
  const attrs = [
    extra.dragon ? ` data-dragon="${extra.dragon}"` : "",
    extra.verdict ? ` data-verdict="${extra.verdict}"` : "",
    extra.cls ? ` class="${extra.cls}"` : "",
    ` x="${r1(x)}" y="${r1(extra.base ?? mid + style.size * P.mid)}"`,
    extra.anchor ? ` text-anchor="${extra.anchor}"` : "",
    ` font-size="${style.size}" font-weight="${style.weight}" fill="${esc(fill)}"`,
  ];
  return `<text${attrs.join("")}>${esc(s)}</text>`;
}

/** 四角の角のうち、表の枠の角に当たる所 */
interface Corners {
  tl?: boolean;
  tr?: boolean;
  br?: boolean;
  bl?: boolean;
}

/**
 * 四角の形。表の枠の角に当たる角は、枠の内側の丸みで丸め、角を落とす色味では右上と左下を落とす。
 * 枠の角に当たらない四角は `rect` で描く
 */
function box(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  corners: Corners,
  cut: boolean,
  attrs: string,
): string {
  const r = cut
    ? Math.min(CUT - L, (x1 - x0) / 4, (y1 - y0) / 4)
    : Math.min(J.radius - L, (x1 - x0) / 2, (y1 - y0) / 2);
  const tl = !cut && corners.tl === true;
  const br = !cut && corners.br === true;
  const tr = corners.tr === true;
  const bl = corners.bl === true;
  if (!tl && !tr && !br && !bl)
    return `<rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(x1 - x0)}" height="${r1(y1 - y0)}"${attrs}/>`;
  const turn = (x: number, y: number): string =>
    cut ? `L${r1(x)} ${r1(y)}` : `A${r1(r)} ${r1(r)} 0 0 1 ${r1(x)} ${r1(y)}`;
  const d = [
    tl ? `M${r1(x0)} ${r1(y0 + r)}${turn(x0 + r, y0)}` : `M${r1(x0)} ${r1(y0)}`,
    tr ? `L${r1(x1 - r)} ${r1(y0)}${turn(x1, y0 + r)}` : `L${r1(x1)} ${r1(y0)}`,
    br ? `L${r1(x1)} ${r1(y1 - r)}${turn(x1 - r, y1)}` : `L${r1(x1)} ${r1(y1)}`,
    bl ? `L${r1(x0 + r)} ${r1(y1)}${turn(x0, y1 - r)}` : `L${r1(x0)} ${r1(y1)}`,
    "Z",
  ];
  return `<path d="${d.join("")}"${attrs}/>`;
}

/** 表の枠の形。角を落とす色味では右上と左下を落とした多角形、ほかは角を丸めた四角。`inset` だけ内側に寄せる */
function frame(
  width: number,
  top: number,
  height: number,
  inset: number,
  cut: boolean,
  attrs: string,
): string {
  const [x0, y0, x1, y1] = [inset, top + inset, width - inset, top + height - inset];
  if (!cut)
    return `<rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(x1 - x0)}" height="${r1(y1 - y0)}" rx="${r1(J.radius - inset)}"${attrs}/>`;
  const points = [
    [x0, y0],
    [width - CUT, y0],
    [x1, top + CUT],
    [x1, y1],
    [CUT, y1],
    [x0, top + height - CUT],
  ];
  return `<polygon points="${points.map(([x, y]) => `${r1(x as number)},${r1(y as number)}`).join(" ")}"${attrs}/>`;
}

/** 番号の丸の幅。番号の字が長い時は左右の余白を残して広げる */
const badgeOf = (no: number, least: number, style: TextStyle): number =>
  Math.max(least, textWidth(String(no), style) + 2 * J.badgeX);

/** 判定の語 */
const wordOf = (row: JudgeRow, judge: Judge): string =>
  row.verdict === "pass" ? judge.words.pass : judge.words.block;

/** 判定の札の大きさ。札は語だけを持つ (#3890) */
function pillOf(row: JudgeRow, judge: Judge): { w: number; h: number } {
  return { w: 2 * J.pillX + textWidth(wordOf(row, judge), STYLE.word), h: 2 * J.pillY + lineOf(J.verdict) };
}

/** 印の高さ。✕は外れた値を印の下に持つ */
const markHeight = (cell: Cell): number =>
  cell.mark === "skip"
    ? lineOf(J.dash)
    : J.icon + (cell.value === undefined ? 0 : L + lineOf(J.small));

/** 描く色。色味の値と、それを混ぜた色 */
interface Ink {
  surf: string;
  sunk: string;
  ink: string;
  mute: string;
  line: string;
  blue: string;
  /** 色の地の上の字。i の丸の中の i */
  onC: string;
  green: string;
  rose: string;
  cut: boolean;
  face?: { blue: string; green: string; rose: string };
}

/** 印。✓と✕は頁の表と同じ絵柄を線で描き、✕は外れた値を下に持つ。照らせない印は「—」。`data-y` は印の真ん中 */
function markEl(cell: Cell, cx: number, mid: number, ink: Ink): string {
  if (cell.mark === "skip")
    return `<g class="jm" data-dragon="judge-mark" data-mark="skip" data-y="${r1(mid)}">${textEl("—", cx, mid, STYLE.dash, ink.mute, { anchor: "middle" })}</g>`;
  const top = mid - markHeight(cell) / 2;
  const color = cell.mark === "pass" ? ink.green : ink.rose;
  const icon = `<path transform="translate(${r1(cx - J.icon / 2)} ${r1(top)})" d="${ICON_PATHS[cell.mark]}" fill="none" stroke="${esc(color)}" stroke-width="${J.stroke}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const value =
    cell.value === undefined
      ? ""
      : textEl(cell.value, cx, top + J.icon + L + lineOf(J.small) / 2, STYLE.mark, color, {
          anchor: "middle",
          dragon: "judge-value",
          cls: "jx",
        });
  return `<g class="jm" data-dragon="judge-mark" data-mark="${cell.mark}" data-y="${r1(top + J.icon / 2)}">${icon}${value}</g>`;
}

/** 札で見せる表 (#3890) の i の丸。真ん中を `(cx, cy)` に置き、頁の表と箱の札の印と同じ丸と字の形を描く */
function markOf(cx: number, cy: number, ink: Ink): string {
  return `<g data-dragon="note-mark"><circle class="dg-nbc" cx="${r1(cx)}" cy="${r1(cy)}" r="${N.badge}" fill="${esc(ink.blue)}"/><g fill="${esc(ink.onC)}">${noteGlyph(cx, cy, "dg-nbi")}</g></g>`;
}

/** 判定の札。語だけを持ち、外れた規則は✕のセルで読む (#3890) */
function pillEl(
  row: JudgeRow,
  judge: Judge,
  cx: number,
  mid: number,
  ink: Ink,
  corner?: number,
  width?: number,
  height?: number,
  strokeWidth?: number,
): string {
  const size = pillOf(row, judge);
  if (width !== undefined) size.w = width;
  if (height !== undefined) size.h = height;
  const color = row.verdict === "pass" ? ink.green : ink.rose;
  const fill =
    (row.verdict === "pass" ? ink.face?.green : ink.face?.rose) ?? mix(color, 0.14, ink.surf);
  const top = mid - size.h / 2;
  const items = [
    `<rect x="${r1(cx - size.w / 2)}" y="${r1(top)}" width="${r1(size.w)}" height="${r1(size.h)}" rx="${ink.cut ? 0 : r1(Math.min(corner ?? J.pill, size.h / 2))}" fill="${esc(fill)}"${corner === undefined ? "" : ` stroke="${esc(color)}"${strokeWidth === undefined ? "" : ` stroke-width="${r1(strokeWidth)}"`}`}/>`,
    textEl(
      wordOf(row, judge),
      cx,
      height === undefined ? top + J.pillY + lineOf(J.verdict) / 2 : mid,
      STYLE.word,
      color,
      {
        anchor: "middle",
        dragon: "judge-word",
        verdict: row.verdict,
      },
    ),
  ];
  return `<g class="jp">${items.join("")}</g>`;
}

/** 表の下に並べる規則の note の、項の左端から note の左端までの幅。番号の丸と規則の名前の後ろに note を置く */
const noteIndent = (name: string, no: number): number => badgeOf(no, J.badge, STYLE.no) + J.badgeGap + textWidth(name, STYLE.head) + J.notes.nameGap;

/**
 * 札で見せない表 (#4008) の、表の下 (段に分けた時は最後の段の後) に並べる規則の note。`top` は表の下端。
 * 1 項は番号の丸と規則の名前と note で、note は絵の幅で折り、2 行目からは note の左端に揃える。並べる規則が無い時は何も描かない
 */
function ruleNotesEl(judge: Judge, W: number, top: number, ink: Ink): { svg: string; bottom: number } {
  if (judge.pop) return { svg: "", bottom: top };
  const x = L + J.padX;
  let y = top + J.notes.top;
  const items = judge.rules.flatMap((rule, i) => {
    if (rule.note === undefined) return [];
    const mid = y + lineOf(J.text) / 2;
    const base = mid + STYLE.head.size * P.mid;
    const badge = badgeOf(i + 1, J.badge, STYLE.no);
    const indent = noteIndent(rule.name, i + 1);
    const lines = wrap(rule.note, STYLE.note, W - 2 * L - 2 * J.padX - indent);
    const parts = [
      `<rect x="${r1(x)}" y="${r1(mid - J.badge / 2)}" width="${r1(badge)}" height="${J.badge}" rx="${ink.cut ? 0 : J.badge / 2}" fill="${esc(ink.face?.blue ?? mix(ink.blue, 0.14, ink.sunk))}"/>`,
      textEl(String(i + 1), x + badge / 2, mid, STYLE.no, ink.blue, {
        anchor: "middle",
        dragon: "judge-rule-note-no",
      }),
      textEl(rule.name, x + badge + J.badgeGap, mid, STYLE.head, ink.ink, {
        dragon: "judge-rule-note-name",
      }),
      ...lines.map((line, k) =>
        textEl(line, x + indent, mid, STYLE.note, ink.mute, { dragon: "judge-rule-note", base: base + k * lineOf(J.small) }),
      ),
    ];
    y += lineOf(J.text) + Math.max(0, lines.length - 1) * lineOf(J.small) + J.notes.gap;
    return [`<g data-dragon="judge-rule-note-item" data-rule="${esc(rule.id)}">${parts.join("")}</g>`];
  });
  if (items.length === 0) return { svg: "", bottom: top };
  return { svg: `<g data-dragon="judge-rule-notes">${items.join("")}</g>`, bottom: y - J.notes.gap };
}

/** 規則の列の見出し。番号の丸と名前を 1 行に並べ、値をその下に置く。札を持つ規則 (`marked`) は名前の右に i の丸を置く */
function headEl(
  judge: Judge,
  col: number,
  left: number,
  right: number,
  top: number,
  height: number,
  lit: string,
  ink: Ink,
  marked: boolean,
): string {
  const rule = judge.rules[col];
  if (!rule) return "";
  const cx = (left + right) / 2;
  const badge = badgeOf(col + 1, J.badge, STYLE.no);
  const lines = lineOf(J.text) + (rule.value === undefined ? 0 : lineOf(J.small));
  const first = top + (height - lines) / 2 + lineOf(J.text) / 2;
  const nameW = textWidth(rule.name, STYLE.head);
  const start = cx - (badge + J.badgeGap + nameW + (marked ? MARK_W : 0)) / 2;
  const items = [
    lit,
    `<rect class="jb" x="${r1(start)}" y="${r1(first - J.badge / 2)}" width="${r1(badge)}" height="${J.badge}" rx="${ink.cut ? 0 : J.badge / 2}" fill="${esc(ink.face?.blue ?? mix(ink.blue, 0.14, ink.sunk))}"/>`,
    textEl(String(col + 1), start + badge / 2, first, STYLE.no, ink.blue, {
      anchor: "middle",
      dragon: "judge-no",
    }),
    textEl(rule.name, start + badge + J.badgeGap, first, STYLE.head, ink.ink, {
      dragon: "judge-rule-name",
      cls: "jt",
    }),
  ];
  if (marked) items.push(markOf(start + badge + J.badgeGap + nameW + N.markGap + N.badge, first, ink));
  if (rule.value !== undefined)
    items.push(
      textEl(
        rule.value,
        cx,
        first + (lineOf(J.text) + lineOf(J.small)) / 2,
        STYLE.value,
        ink.mute,
        { anchor: "middle", dragon: "judge-rule-value", cls: "jt" },
      ),
    );
  return `<g class="jh" data-dragon="judge-head" data-rule="${esc(rule.id)}" data-col="${col}">${items.join("")}</g>`;
}

/**
 * 列を絵の幅に収まる所で段に分ける。`widths` の最後は判定の列で、最後の段に入る。
 * 判定の列だけの段にしないよう、前の段の最後の規則の列が判定の列と並んで収まる時は、その列を最後の段へ移す
 */
function split(widths: number[], limit: number): number[][] {
  const blocks: number[][] = [[]];
  let used = 0;
  widths.forEach((w, i) => {
    const current = blocks.at(-1) as number[];
    if (current.length > 0 && used + w > limit) {
      blocks.push([i]);
      used = w;
    } else {
      current.push(i);
      used += w;
    }
  });
  const last = blocks.at(-1) as number[];
  const before = blocks.at(-2);
  const moved = before?.at(-1);
  if (
    before &&
    moved !== undefined &&
    last.length === 1 &&
    before.length > 1 &&
    (widths[moved] as number) + (widths[last[0] as number] as number) <= limit
  ) {
    before.pop();
    last.unshift(moved);
  }
  return blocks;
}

/** 列の幅。規則の列は見出しと全ての行の印と外れた値が入る幅、判定の列は見出しと全ての札が入る幅に左の区切りの線を足す */
function columnWidths(judge: Judge, marked: ReadonlySet<string>): number[] {
  const rules = judge.rules.map((rule, col) => {
    const head =
      badgeOf(col + 1, J.badge, STYLE.no) +
      J.badgeGap +
      textWidth(rule.name, STYLE.head) +
      (marked.has(judgeNoteId.rule(rule.id)) ? MARK_W : 0);
    const value = rule.value === undefined ? 0 : textWidth(rule.value, STYLE.value);
    const cells = judge.rows.map(({ cells: all }) => {
      const cell = all[col];
      if (!cell) return 0;
      return cell.mark === "skip"
        ? textWidth("—", STYLE.dash)
        : Math.max(J.icon, cell.value === undefined ? 0 : textWidth(cell.value, STYLE.mark));
    });
    return Math.max(head, value, J.mark, ...cells) + 2 * J.padX;
  });
  const verdict =
    L +
    2 * J.padX +
    Math.max(
      textWidth(judge.words.verdict, STYLE.head),
      ...judge.rows.map((row) => pillOf(row, judge).w),
    );
  return [...rules, verdict];
}

/** 判定の表を、例を帯に置いた SVG の絵にする。色味の変数と、段を送る時の見た目の規則を根に持つ */
function judgeMotion(
  columns: number,
  duration: number | undefined,
  starts?: readonly number[],
  hideAnswers = false,
): string {
  const look = currentDesign().reveal;
  if (!look || !duration) return "";
  const motion = new Motion("dg-judge-" + columns, duration, duration);
  const restore = duration - look.restore;
  const beat = (restore - look.lead) / columns;
  const selectors = Array.from({ length: columns }, (_, i) => {
    const start = starts?.[i] ?? look.lead + i * beat;
    const end = starts?.[i + 1] ?? (i + 1 < columns && !starts ? start + beat : undefined);
    const state = motion.kf(phaseFrames(start, end, restore, duration));
    const clock = `animation:${duration}s linear both;animation-delay:calc(var(--at,0) * -1s);animation-play-state:var(--play,running)`;
    const selector = `[data-judge-animation] [data-col="${i}"]`;
    const column = `${selector}{${clock};${state}}`;
    if (!hideAnswers) return column;
    const answer = motion.kf(phaseFrames(start, end, restore, duration, 0));
    return column + `${selector}[data-judge-answer]{${clock};${answer}}`;
  });
  return (
    selectors.join("") +
    motion.frames.join("") +
    "@media(prefers-reduced-motion:reduce){[data-judge-animation] [data-col]{animation:none!important}}"
  );
}

function checklistPicture(
  layout: JudgeLayout,
  palette: Palette,
  theme: Theme,
  ink: Ink,
  titleOutside: boolean,
  playback?: number,
  still = false,
  starts?: readonly number[],
): string {
  const table = layout.checklist!;
  const { rules, rows, words } = layout.judge;
  const design = currentDesign();
  const unit = design.type?.unit ?? 1;
  const total = table.widths.reduce((sum, w) => sum + w, 0);
  const width = total + table.pad * 2;
  const look = design.composition!.checklist;
  const quantity = design.composition!.quantity;
  const read = readerParts();
  const reader = READER_LOOK.checklist;
  const y =
    read && !titleOutside
      ? (READER_LOOK.artworkTop + reader.head) / unit - table.row
      : table.pad + (titleOutside ? 0 : (design.type!.title + look.titleGap) / unit);
  const height = y + (rows.length + 1) * table.row + table.pad;
  const centers = table.widths.map(
    (w, i) => table.pad + table.widths.slice(0, i).reduce((sum, n) => sum + n, 0) + w / 2,
  );
  const names = [words.case, ...rules.map((rule) => rule.name), words.verdict];
  const hit = (key: string | undefined, i: number, mid: number) =>
    key && read
      ? ` data-detail-id="${esc(key)}"><rect data-detail-row-hit="" fill="transparent" pointer-events="all" x="${r1(centers[i]! - table.widths[i]! / 2)}" y="${r1(mid - table.row / 2)}" width="${r1(table.widths[i]!)}" height="${r1(table.row)}"/>`
      : ">";
  const first = names
    .map((name, i) => {
      const rule = rules[i - 1];
      const condition = read ? rule?.value : undefined;
      const center = read ? y + table.row - reader.head / (2 * unit) : y + table.row / 2;
      const separation = reader.headingLineGap / (2 * unit);
      const mid = condition ? center - separation : center;
      const left = i === 0 || (i === names.length - 1 && !read);
      const x =
        i === 0
          ? table.pad + table.inset
          : left
            ? width - table.pad - table.widths[i]! + table.inset
            : centers[i]!;
      const style = rule ? { ...STYLE.head, size: look.condition / unit } : STYLE.head;
      const note = condition
        ? textEl(
            condition,
            x,
            center + separation,
            { ...STYLE.note, size: READER_LOOK.type.note / unit },
            ink.mute,
            { anchor: "middle", base: center + separation + style.size * P.mid },
          )
        : "";
      return `<g data-col="${Math.max(0, i - 1)}"${hit(rule?.id, i, center)}${textEl(name, x, mid, style, ink.ink, left ? {} : { anchor: "middle" })}${note}</g>`;
    })
    .join("");
  // 押した行を順に囲む輪。外れた値を持つ所は、値の字ごと囲む
  const ringOf = (cell: Cell, cx: number, mid: number): string => {
    const r = reader.trace / unit;
    if (cell.value === undefined)
      return `<circle data-detail-ring="" cx="${r1(cx)}" cy="${r1(mid)}" r="${r1(r)}" fill="none" visibility="hidden"/>`;
    const w = Math.max(r * 2, textWidth(cell.value, STYLE.mark) + (reader.ringPad * 2) / unit);
    const h = table.row - (reader.between + reader.ringInset * 2) / unit;
    return `<rect data-detail-ring="" x="${r1(cx - w / 2)}" y="${r1(mid - h / 2)}" width="${r1(w)}" height="${r1(h)}" rx="${r1(reader.radius / unit)}" fill="none" visibility="hidden"/>`;
  };
  const verdict = rules.length;
  const keys = rowKeys(rows);
  const contents = rows
    .map((row, index) => {
      const mid = y + (index + 1.5) * table.row;
      const cells = row.cells
        .map(
          (cell, i) =>
            `<g data-col="${i}"${playback && !still ? ' data-judge-answer=""' : ""}${hit(cellId(keys[index]!, cell.rule), i + 1, mid)}${cell.mark === "skip" ? `<path data-mark="skip" d="M${r1(centers[i + 1]! - look.skipWidth / 2 / unit)} ${r1(mid)}h${r1(look.skipWidth / unit)}" stroke="${quantity.rule}" stroke-width="${look.skipStroke / unit}" stroke-linecap="round"/>` : markEl(read ? cell : { rule: cell.rule, col: cell.col, mark: cell.mark }, centers[i + 1]!, mid, ink)}${read ? ringOf(cell, centers[i + 1]!, mid) : ""}</g>`,
        )
        .join("");
      return (
        `<g data-col="0"${hit(keys[index], 0, mid)}${textEl(row.name, table.pad + table.inset, read && row.note ? mid - reader.nameRise / unit : mid, read ? { ...STYLE.caseName, size: READER_LOOK.type.name / unit } : STYLE.caseName, ink.ink)}${read && row.note ? textEl(row.note, table.pad + table.inset, mid + reader.noteDrop / unit, { ...STYLE.note, size: READER_LOOK.type.note / unit }, ink.mute) : ""}</g>` +
        cells +
        `<g data-col="${verdict}"${playback && !still ? ' data-judge-answer=""' : ""}${hit(keys[index], verdict + 1, mid)}${pillEl(row, layout.judge, centers[verdict + 1]!, mid, ink, design.box.radius, table.widths.at(-1)! - table.inset * 2, look.pillHeight / unit, quantity.hairline / unit)}</g>`
      );
    })
    .join("");
  const bottom = y + table.row * (rows.length + 1);
  const grid = [
    ...Array.from(
      { length: rows.length },
      (_, i) => `M${r1(table.pad)} ${r1(y + table.row * (i + 2))}h${r1(total)}`,
    ),
    ...centers
      .slice(0, -1)
      .map((cx, i) => `M${r1(cx + table.widths[i]! / 2)} ${r1(y)}V${r1(bottom)}`),
  ].join("");
  const motion = judgeMotion(names.length - 1, playback, starts, !still);
  const cell = (design.surface?.grid ?? 16) / unit;
  const color = palette[theme]["grid-line"] ?? "var(--hair)";
  const style = esc(
    `${design.fonts ?? FONT_VARS};${paletteVars(palette, theme)};font-family:var(--sans)${still && playback ? `;--at:${playback};--play:paused` : ""}`,
  );
  const title = titleOutside
    ? ""
    : textEl(
        layout.title ?? "",
        read ? READER_LOOK.padding / unit : table.pad,
        read
          ? READER_LOOK.checklist.titleBaseline / unit
          : table.pad + ((design.type?.title ?? 26) / unit) * 0.45,
        {
          ...STYLE.head,
          size: (read ? READER_LOOK.type.title : (design.type?.title ?? 26)) / unit,
        },
        ink.ink,
        read ? { base: READER_LOOK.checklist.titleBaseline / unit } : {},
      );
  const gridState = motion ? ' data-col="0" data-reveal="ruling"' : "";
  const bands = rows
    .map(
      (_, i) =>
        `<rect x="${r1(table.pad)}" y="${r1(y + table.row * (i + 1) + reader.between / (2 * unit))}" width="${r1(total)}" height="${r1(table.row - reader.between / unit)}" rx="${r1(reader.radius / unit)}" fill="var(--surf)"/>`,
    )
    .join("");
  const ruling = read
    ? `<g${gridState}>${bands}</g>`
    : `<path${gridState} d="${grid}" stroke="${quantity.rule}" stroke-width="${design.composition!.chart.gridStroke / unit}" fill="none"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" data-dragon="judge"${motion ? ' data-judge-animation=""' : ""} width="${width * unit}" height="${height * unit}" viewBox="0 0 ${width} ${height}" style="${style}"><style>${motion}@media(prefers-reduced-motion:reduce){[data-judge-animation] [data-col]{animation:none}}</style><defs><pattern id="dg-check-paper" patternUnits="userSpaceOnUse" width="${cell}" height="${cell}"><rect width="${cell}" height="${cell}" fill="var(--bg)"/><path d="M0 ${cell}V0H${cell}" stroke="${esc(color)}" stroke-width="${(design.surface?.gridStroke ?? 0.85) / unit}" fill="none"/></pattern></defs><rect width="${width}" height="${height}" fill="url(#dg-check-paper)" data-dg-fixed=""/>${title}${ruling}${first}${contents}</svg>`;
}

export function judgePicture(
  layout: JudgeLayout,
  palette: Palette,
  theme: Theme,
  titleOutside = false,
  playback?: number,
  still = false,
  starts?: readonly number[],
): string {
  const hand = currentDesign().surface;
  const judge = layout.judge;
  const { rules, rows, words } = judge;
  const tone = palette[theme];
  const ink: Ink = {
    surf: tone.surf ?? "",
    sunk: tone.sunk ?? "",
    ink: tone.ink ?? "",
    mute: tone.mute ?? "",
    line: tone.line ?? "",
    blue: tone["c-blue"] ?? "",
    onC: tone["on-c"] ?? "",
    green: tone["c-green"] ?? "",
    rose: tone["c-rose"] ?? "",
    cut: palette.corner === "cut",
    ...(hand
      ? {
          face: {
            blue: tone["face-blue"] ?? tone.sunk ?? "",
            green: tone["face-green"] ?? tone.sunk ?? "",
            rose: tone["face-rose"] ?? tone.sunk ?? "",
          },
        }
      : {}),
  };
  if (layout.checklist)
    return checklistPicture(layout, palette, theme, ink, titleOutside, playback, still, starts);
  const verdictIndex = rules.length;

  // 段に分け、どの段も同じ幅 (絵の幅) に広げる。広げた分は列の幅の割合で配る
  // 札で見せる表 (#3890) の札を持つ規則と例。名前の右に i の丸を置く
  const marked = new Set((layout.noteCards ?? []).map((note) => note.box));
  const widths = columnWidths(judge, marked);
  const groups = layout.compact ? [widths.map((_, i) => i)] : split(widths, P.width - 2 * L);
  const sums = groups.map((group) => group.reduce((sum, i) => sum + (widths[i] as number), 0));
  const bands = rows.map(
    (row, i) =>
      2 * J.padX +
      textWidth(row.name, STYLE.caseName) +
      (marked.has(judgeNoteId.case(i)) ? MARK_W : 0) +
      (row.note === undefined ? 0 : P.noteGap + textWidth(row.note, STYLE.note)),
  );
  // 表の下の規則の note は名前の右から絵の幅で折るので、16 字より狭く折らない幅まで絵を広げる (#4009)
  const noteNeeds = judge.pop
    ? []
    : rules.flatMap((rule, i) =>
        rule.note === undefined
          ? []
          : [2 * L + 2 * J.padX + noteIndent(rule.name, i + 1) + Math.min(textWidth(rule.note, STYLE.note), WRAP.least * STYLE.note.size)],
      );
  const W = Math.ceil(
    Math.max(P.width, ...sums.map((sum) => sum + 2 * L), ...bands.map((band) => band + 2 * L), ...noteNeeds),
  );

  // 行の高さ。全ての段で揃えるので、全ての列の印と札から決める
  const headH =
    2 * J.padY +
    lineOf(J.text) +
    (rules.some((rule) => rule.value !== undefined) ? lineOf(J.small) : 0);
  const bandH = J.padY + lineOf(J.caseName);
  const contents = rows.map((row) =>
    Math.max(lineOf(J.text), ...row.cells.map(markHeight), pillOf(row, judge).h),
  );
  const marksH = contents.map((content) => P.markTop + content + J.padY);
  const H =
    3 * L +
    headH +
    rows.reduce((sum, _, i) => sum + bandH + (marksH[i] as number), 0) +
    Math.max(0, rows.length - 1) * L;

  const blocks: string[] = [];
  let top = 0;
  groups.forEach((group, b) => {
    const sum = sums[b] as number;
    const extra = W - 2 * L - sum;
    let x = L;
    const cols = group.map((index) => {
      const w = (widths[index] as number) * (sum > 0 ? 1 + extra / sum : 1);
      const at = { index, left: index === verdictIndex ? x + L : x, right: x + w, x };
      x += w;
      return at;
    });
    const last = cols.length - 1;
    const headTop = top + L;
    const headBottom = headTop + headH;
    const gridState = hand ? ` data-col="${cols[0]?.index ?? 0}" data-reveal="ruling"` : "";
    const parts = [
      frame(
        W,
        top,
        H,
        0,
        ink.cut,
        ` data-dragon="judge-frame"${gridState} fill="${esc(ink.surf)}"`,
      ),
      box(
        L,
        headTop,
        W - L,
        headBottom,
        { tl: true, tr: true },
        ink.cut,
        `${gridState} fill="${esc(ink.sunk)}"`,
      ),
    ];
    // 見出し。照らした列の地は、表の枠の角に当たる角を枠の内側の形に合わせる
    cols.forEach((col, k) => {
      const lit = box(
        col.left,
        headTop,
        col.right,
        headBottom,
        { tl: k === 0, tr: k === last },
        ink.cut,
        ' class="jl" fill="none"',
      );
      parts.push(
        col.index === verdictIndex
          ? `<g class="jh" data-dragon="judge-verdict-head" data-col="${verdictIndex}">${lit}${textEl(words.verdict, (col.left + col.right) / 2, headTop + headH / 2, STYLE.head, ink.ink, { anchor: "middle", cls: "jt" })}</g>`
          : headEl(judge, col.index, col.left, col.right, headTop, headH, lit, ink, marked.has(judgeNoteId.rule(rules[col.index]?.id ?? ""))),
      );
    });
    const verdict = cols.find((col) => col.index === verdictIndex);
    const lines = [`M${L} ${r1(headBottom + L / 2)}H${r1(W - L)}`];
    if (verdict) lines.push(`M${r1(verdict.x + L / 2)} ${r1(headTop)}V${r1(headBottom + L)}`);
    let y = headBottom + L;
    rows.forEach((row, i) => {
      // 帯。例の名前と添え書きを 1 行に置き、頁の表と同じく小さい添え書きも名前と同じ基準線に揃える
      const nameMid = y + J.padY + lineOf(J.caseName) / 2;
      const base = nameMid + STYLE.caseName.size * P.mid;
      const nameX = L + J.padX;
      const band = [
        textEl(row.name, nameX, nameMid, STYLE.caseName, ink.ink, { dragon: "judge-case-name" }),
      ];
      const nameW = textWidth(row.name, STYLE.caseName);
      if (marked.has(judgeNoteId.case(i)))
        band.push(markOf(nameX + nameW + N.markGap + N.badge, nameMid, ink));
      if (row.note !== undefined)
        band.push(
          textEl(
            row.note,
            nameX + textWidth(row.name, STYLE.caseName) + P.noteGap,
            nameMid,
            STYLE.note,
            ink.mute,
            { dragon: "judge-note", base },
          ),
        );
      parts.push(
        `<g data-dragon="judge-band" data-case="${i}"${hand ? ` data-col="${cols[0]?.index ?? 0}"` : ""}>${band.join("")}</g>`,
      );
      // 印の行
      const marksTop = y + bandH;
      const marksBottom = marksTop + (marksH[i] as number);
      const isLast = i === rows.length - 1;
      const mid = marksTop + P.markTop + (contents[i] as number) / 2;
      cols.forEach((col, k) => {
        const lit = box(
          col.left,
          marksTop,
          col.right,
          marksBottom,
          isLast ? { bl: k === 0, br: k === last } : {},
          ink.cut,
          ' class="jl" fill="none"',
        );
        const cx = (col.left + col.right) / 2;
        const cell = row.cells[col.index];
        if (col.index === verdictIndex)
          parts.push(
            `<g class="jd" data-dragon="judge-verdict" data-case="${i}" data-col="${verdictIndex}">${lit}${pillEl(row, judge, cx, mid, ink)}</g>`,
          );
        else if (cell)
          parts.push(
            `<g class="jc" data-dragon="judge-cell" data-case="${i}" data-rule="${esc(cell.rule)}" data-col="${col.index}">${lit}${markEl(cell, cx, mid, ink)}</g>`,
          );
      });
      if (verdict)
        lines.push(
          `M${r1(verdict.x + L / 2)} ${r1(marksTop)}V${r1(marksBottom + (isLast ? 0 : L))}`,
        );
      if (!isLast) lines.push(`M${L} ${r1(marksBottom + L / 2)}H${r1(W - L)}`);
      y = marksBottom + (isLast ? 0 : L);
    });
    parts.push(`<path${gridState} d="${lines.join("")}" fill="none"${stroke(ink.line)}/>`);
    // 表の枠の線は中身の上に描き、照らした列の地の角を枠の内側に収める
    parts.push(frame(W, top, H, L / 2, ink.cut, `${gridState} fill="none"${stroke(ink.line)}`));
    blocks.push(`<g data-dragon="judge-block" data-block="${b}">${parts.join("")}</g>`);
    top += H + (b === groups.length - 1 ? 0 : P.blockGap);
  });
  // 札で見せない表の規則の note は、見出しの狭い列に折らず、最後の段の後にまとめて並べる (#4008)
  const notes = ruleNotesEl(judge, W, top, ink);
  blocks.push(notes.svg);
  top = notes.bottom;

  // 段を送る間は、照らす前の列の印と判定を見せず、今照らしている列を頁の表と同じ色の地で示す
  const now = ink.face?.blue ?? mix(ink.blue, 0.16, ink.sunk);
  const css = [
    ".jx{font-family:var(--mono)}",
    "[data-play] .jc:not([data-on]) .jm,[data-play] .jd:not([data-on]) .jp{opacity:0}",
    `[data-play] .jh[data-now]>.jl{fill:${now}}`,
    `[data-play] .jh[data-now] .jt{fill:${ink.blue}}`,
    `[data-play] .jh[data-now] .jb{fill:${ink.face?.blue ?? mix(ink.blue, 0.14, now)}}`,
    `[data-play] .jc[data-now]>.jl,[data-play] .jd[data-now]>.jl{fill:${ink.face?.blue ?? mix(ink.blue, 0.06, ink.surf)}}`,
  ].join("");
  const entry = judgeMotion(widths.length, playback, starts);
  const inset = hand?.judgeInset ?? 0;
  const type = currentDesign().type;
  const unit = type?.unit ?? 1;
  const title = type && !titleOutside && layout.title ? layout.title : "";
  const titleSize = (type?.title ?? 0) / unit;
  const header = title ? titleSize + LOOK.margin : 0;
  const height = Math.ceil(top + header) + inset * 2;
  const width = Math.max(
    W + inset * 2,
    title ? Math.ceil(textWidth(title, { ...STYLE.head, size: titleSize })) + inset * 2 : 0,
  );
  const cell = (hand?.grid ?? 0) / unit;
  const pattern = `dg-judge-paper-${theme}`;
  const paper = hand
    ? `<defs><pattern id="${pattern}" patternUnits="userSpaceOnUse" width="${cell}" height="${cell}"><rect width="${cell}" height="${cell}" fill="var(--bg)"/><path d="M0 ${cell}V0H${cell}" fill="none" stroke="var(--grid-line)" stroke-width="${hand.gridStroke / unit}"/></pattern></defs><rect data-dg-fixed="" width="${width}" height="${height}" fill="url(#${pattern})"/>`
    : "";
  const heading = title
    ? `<text x="${inset}" y="${inset + titleSize}" font-size="${titleSize}" font-weight="700" fill="var(--ink)">${esc(title)}</text>`
    : "";
  const style = esc(
    `${currentDesign().fonts ?? FONT_VARS};${paletteVars(palette, theme)};font-family:var(--sans)${still && playback ? `;--at:${playback};--play:paused` : ""}`,
  );
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" data-dragon="judge"${entry ? ' data-judge-animation=""' : ""} data-corner="${palette.corner}" width="${width * unit}" height="${height * unit}" viewBox="0 0 ${width * unit} ${height * unit}" style="${style}">` +
    `<style>${css}${entry}${hand ? "text{font-synthesis:none}" : ""}</style>${hand ? `<g transform="scale(${unit})">${paper}${heading}<g transform="translate(${inset} ${inset + header})">${blocks.join("")}</g></g>` : blocks.join("")}</svg>`
  );
}
