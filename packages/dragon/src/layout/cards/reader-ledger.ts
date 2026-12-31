/**
 * 手書き風の、持ち主の間で動かないカードの図。
 *
 * 持ち主ごとの列に、使い終えたカードは破線、段の間に作ったカードは緑、在り続けるカードは白で並べ、列の下に合計を書く。
 */
import { formatCardAmount } from "../../blocks/card/amount";
import {
  iconAt,
  linesAt,
  measured,
  picture,
  type PicturePart,
  pictureTop,
  px,
} from "../../blocks/box/picture";
import type { OperationLink } from "../../blocks/box/operation";
import { panel, panelRoom } from "../../blocks/box/panel";
import type { Layout } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import type { CardsLayout } from "../../kinds/cards/layout";
import { refusedHeight, refusedTile } from "./reader-refused";

export function ledgerCards(diagram: DiagramModel, layout: CardsLayout, lang: NotationLang) {
  const look = READER_LOOK.cardFlow;
  const box = READER_LOOK.parts.box;
  const ja = lang === "ja";
  const pad = px(READER_LOOK.padding);
  const inset = px(box.padding);
  const gap = px(READER_LOOK.gap);
  const row = px(look.row);
  const rowGap = px(look.rowGap);
  const icon = px(box.icon + box.gap);
  const owners = diagram.boxes;
  const top = pictureTop();
  const first = top + px(READER_LOOK.panel.head + READER_LOOK.panel.foot);
  const last = Math.max(0, ...layout.cards.map((card) => card.step));
  const shown = layout.cards.filter((card) => card.step === last);
  const made = new Set(
    layout.cards.flatMap((card) => (card.state === "created" ? [`${card.column}/${card.id}`] : [])),
  );
  const totals = new Map(layout.totals.filter((one) => one.step === last).map((one) => [one.column, one.rows]));
  const amountOf = (card: { amount?: string }): string => formatCardAmount(card.amount ?? "");

  const heads = owners.map((owner) => ({
    id: owner.id,
    name: owner.name,
    side: owner.sub ?? layout.columns.find((column) => column.id === owner.id)?.mark,
    icon: owner.icon,
  }));
  const least = Math.max(
    ...heads.map(panelRoom),
    ...shown.map(
      (card) =>
        measured(card.name, "name") +
        measured(amountOf(card), "note") +
        (card.icon ? icon : 0) +
        inset * 5,
    ),
  );
  const widest = Math.max(
    px(READER_LOOK.width),
    owners.length * least + gap * (owners.length - 1) + pad * 2,
  );
  const lane = Math.min(
    px(look.widest),
    (widest - pad * 2 - gap * (owners.length - 1)) / owners.length,
  );
  const start = (widest - owners.length * lane - gap * (owners.length - 1)) / 2;

  const columns = owners.map((owner) => {
    const cards = shown.filter((card) => card.column === owner.id);
    const refusals = layout.refusals.filter((one) => one.column === owner.id);
    const refusedRoom = refusals.reduce(
      (sum, one) => sum + refusedHeight(one.reason, lane - inset * 2) + rowGap,
      0,
    );
    return { owner, cards, refusals, h: cards.length * (row + rowGap) + refusedRoom };
  });
  const body = Math.max(row + rowGap, ...columns.map((column) => column.h));
  const totalLines = Math.max(0, ...[...totals.values()].map((rows) => rows.length));
  const foot = totalLines ? px(look.total) * totalLines + rowGap : 0;
  const bottom = first + body - rowGap + px(READER_LOOK.panel.foot) + foot;

  const parts: PicturePart[] = [];
  for (const [i, { owner, cards, refusals }] of columns.entries()) {
    const x = start + i * (lane + gap);
    parts.push(...panel(heads[i]!, { x, y: top, w: lane, h: bottom - top }));
    let y = first;
    for (const card of cards) {
      const gone = card.state === "removed";
      const fresh = !gone && made.has(`${owner.id}/${card.id}`);
      const frame = { x: x + inset, y, w: lane - inset * 2, h: row };
      const cy = y + row / 2;
      const value = amountOf(card);
      const right = frame.x + frame.w - inset;
      parts.push({
        id: `${owner.id}/${card.id}`,
        detailId: card.id,
        detailParent: owner.id,
        beat: Math.max(0, ...layout.cards.filter((one) => one.id === card.id && one.event !== undefined).map((one) => one.step)),
        box: frame,
        touch: frame,
        ...(fresh ? { role: "blue" as const, tone: "role" as const } : { tone: "paper" as const }),
        dashed: gone,
        weight: box.stroke,
        glyph: iconAt(card, frame.x + inset + px(box.icon / 2), cy),
        words: [
          ...linesAt([card.name], frame.x + inset + (card.icon ? icon : 0), cy, "name"),
          ...linesAt([value], right, cy, "note", "end"),
        ].map((word) => (gone ? { ...word, faint: true } : word)),
      });
      if (gone && value)
        parts.push({
          id: `${owner.id}/${card.id}-strike`,
          detailId: card.id,
          beat: last,
          wire: {
            points: [
              [right - measured(value, "note"), cy],
              [right, cy],
            ],
            quiet: true,
            width: box.stroke,
          },
        });
      y += row + rowGap;
    }
    for (const [k, one] of refusals.entries()) {
      const h = refusedHeight(one.reason, lane - inset * 2);
      parts.push({
        ...refusedTile(`${owner.id}-refused-${k}`, one.reason, { x: x + inset, y, w: lane - inset * 2, h }, lang),
        detailId: owner.id,
        beat: one.step,
      });
      y += h + rowGap;
    }
    const rows = totals.get(owner.id);
    if (!rows) continue;
    const line = bottom - foot;
    parts.push(
      {
        id: `${owner.id}-total-rule`,
        detailId: owner.id,
        beat: 0,
        wire: {
          points: [
            [x + inset, line],
            [x + lane - inset, line],
          ],
          quiet: true,
          width: READER_LOOK.operation.groupStroke,
        },
      },
      {
        id: `${owner.id}-total`,
        detailId: owner.id,
        beat: last,
        words: rows.flatMap((one, k) => {
          const cy = line + rowGap / 2 + px(look.total) * (k + 0.5);
          return [
            ...(k ? [] : linesAt([ja ? "合計" : "Total"], x + inset * 2, cy, "note")),
            ...linesAt([formatCardAmount(one.now)], x + lane - inset * 2, cy, "name", "end"),
          ];
        }),
      },
    );
  }
  const gone = shown.some((card) => card.state === "removed");
  const legend: NonNullable<Layout["wireLegend"]> = [
    ...(shown.some((card) => card.state !== "removed" && made.has(`${card.column}/${card.id}`))
      ? [{ label: ja ? "新しく作った" : "New", swatch: "blue" as const }]
      : []),
    ...(gone
      ? [{ label: ja ? "使い終えた" : "Spent", swatch: "paper" as const, dashed: true as const }]
      : []),
  ];
  const links: (OperationLink & { label: string; item: string })[] = [];
  return {
    ...picture(diagram, widest, bottom + pad, parts, diagram.steps.length + 1),
    links,
    ...(legend.length ? { wireLegend: legend } : {}),
  };
}
