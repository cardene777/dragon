/**
 * 手書き風のウォーターフォール図の、残りを行で並べる形。
 *
 * 1行に、名前、増えた分か減った分、棒、その時の合計を書く。棒は、残っている分を砂色、増えた分を緑、減った分を赤い点線の枠で見せる。
 */
import {
  iconAt,
  linesAt,
  measured,
  type PartLayout,
  picture,
  type PicturePart,
  pictureTop,
  px,
  rowsOf,
} from "../../blocks/box/picture";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { valueFace, valueWeave } from "./reader-values";
import { changeInk, iconLead, type WaterfallValues } from "./waterfall-values";

const WORDS = {
  ja: { change: "増減", total: "ここまでの合計" },
  en: { change: "Change", total: "Total so far" },
} satisfies Record<NotationLang, unknown>;

export function waterfallRows(
  diagram: DiagramModel,
  { steps, shown, change, low, high }: WaterfallValues,
  lang: NotationLang,
): PartLayout {
  const R = READER_LOOK.waterfall;
  const say = WORDS[lang];
  const chart = diagram.chart!;
  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const [inset, gap] = [px(R.inset), px(R.gap)];
  const names = steps.map(({ item }) => rowsOf(item.name, "name", px(R.name)));
  const widest = (texts: string[]) => Math.max(0, ...texts.map((text) => measured(text, "name")));
  // 絵の無い項目も、名前の初めをほかの行とそろえる
  const lead = Math.max(...steps.map(({ item }) => iconLead(item)));
  const nameW = lead + widest(names.flat());
  const changeW = Math.max(
    measured(say.change, "note"),
    widest(steps.filter(({ whole }) => !whole).map(({ value }) => change(value))),
  );
  const totalW = Math.max(measured(say.total, "note"), widest(steps.map(({ to }) => shown(to))));
  const changeX = pad + inset + nameW + gap + changeW;
  const totalX = w - pad - inset;
  const x0 = changeX + gap;
  const scale = (totalX - totalW - gap - x0) / (high - low || 1);
  const at = (value: number) => x0 + (value - low) * scale;

  const parts: PicturePart[] = [
    {
      id: "head",
      beat: 0,
      words: [
        ...linesAt([say.change], changeX, top + px(R.head / 2), "note", "end"),
        ...linesAt([say.total], totalX, top + px(R.head / 2), "note", "end"),
      ],
    },
  ];
  let y = top + px(R.head);
  const first = y;
  for (const { item, index, value, whole, from, to, color } of steps) {
    const lines = names[index]!;
    const h = px(R.row + (lines.length - 1) * R.line);
    const cy = y + h / 2;
    const own = { detailId: item.id, beat: index };
    const bar = (a: number, b: number) => ({
      x: Math.min(at(a), at(b)),
      y: cy - px(R.bar) / 2,
      w: Math.max(px(R.least), Math.abs(at(a) - at(b))),
      h: px(R.bar),
    });
    parts.push({
      id: "row-" + item.id,
      ...own,
      tone: "paper",
      weight: 0,
      radius: R.radius,
      box: { x: pad, y, w: w - pad * 2, h },
      glyph: iconAt(item, pad + inset + px(READER_LOOK.parts.box.icon / 2), cy),
      words: [
        ...linesAt(lines, pad + inset + lead, cy, "name"),
        ...linesAt([shown(to)], totalX, cy, "name", "end"),
      ],
    });
    if (!whole)
      parts.push({
        id: "change-" + item.id,
        ...own,
        role: changeInk(value),
        words: linesAt([change(value)], changeX, cy, "name", "end"),
      });
    // 0をまたがない段だけ、変わらずに残っている分が在る
    const kept = whole || from * to <= 0 ? 0 : Math.abs(from) < Math.abs(to) ? from : to;
    if (kept !== 0)
      parts.push({
        id: "kept-" + item.id,
        ...own,
        tone: "sand",
        rim: "ink",
        weight: R.edge,
        radius: R.barRadius,
        box: bar(0, kept),
      });
    const woven = whole || (item.pattern ?? chart.pattern ?? "none") !== "none";
    parts.push({
      id: item.id,
      beat: index,
      ...valueFace(color),
      ...(woven ? valueWeave(chart, item) : {}),
      rim: "ink",
      rimDashed: !whole && value < 0,
      weight: R.edge,
      radius: R.barRadius,
      box: bar(from, to),
    });
    y += h + px(R.between);
  }
  y -= px(R.between);
  if (low < 0)
    parts.push({
      id: "zero",
      beat: 0,
      wire: {
        points: [
          [at(0), first],
          [at(0), y],
        ],
        ink: true,
        width: R.edge,
      },
    });
  return picture(diagram, w, y + pad, parts, steps.length + 1);
}
