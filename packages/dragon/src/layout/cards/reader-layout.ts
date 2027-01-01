import type { CardsLayout } from "../../kinds/cards/layout";
import { cardTransfers } from "../../blocks/card/transfer";
import { formatCardAmount } from "../../blocks/card/amount";
import {
  picture,
  pictureTop,
  px,
  measured,
  iconAt,
  linesAt,
  type PicturePart,
} from "../../blocks/box/picture";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { operationWire, type OperationLink } from "../../blocks/box/operation";
import { panel } from "../../blocks/box/panel";
import { ledgerCards } from "./reader-ledger";
import { refusedHeight, refusedTile } from "./reader-refused";
import { crossesRect, type Layout, type Point, type Rect } from "../scene";
import { r1 } from "../../render/parts";

/** 緑の札と破線の札の見分け方。破線の札が在る図だけに出す */
const cardLegend = (lang: NotationLang): NonNullable<Layout["wireLegend"]> => [
  { label: lang === "ja" ? "保有中" : "Holds now", swatch: "blue" },
  { label: lang === "ja" ? "引き渡し済み" : "Handed over", swatch: "paper", dashed: true },
];

export function readerCards(diagram: DiagramModel, layout: CardsLayout, lang: NotationLang) {
  if (diagram.boxes.length >= 3 && diagram.boxes.length <= READER_LOOK.operation.maxColumns)
    return ownerCards(diagram, lang) ?? ledgerCards(diagram, layout, lang);
  const transfers = layout.simple && diagram.boxes.length === 2 ? cardTransfers(diagram) : [];
  if (!transfers.length) return ledgerCards(diagram, layout, lang);
  const owners = diagram.boxes;
  const cards = layout.cards.filter((card) => card.step === diagram.steps.length - 1);
  const places = new Map<string, { x: number; y: number; w: number; h: number }>();
  const look = READER_LOOK.cardFlow;
  const box = READER_LOOK.parts.box;
  const pad = px(READER_LOOK.padding);
  const margin = px(box.padding);
  const width = Math.max(
    px(look.lane),
    ...cards.map(
      (card) =>
        measured(card.name, "name") +
        measured(formatCardAmount(card.amount ?? ""), "name") +
        px(box.icon + box.padding * 4),
    ),
  );
  const gap = Math.max(
    px(look.gap),
    ...transfers.map((t) => measured(t.label + "を渡す", "edge") + margin * 2),
  );
  const canvas = Math.max(px(READER_LOOK.width), 2 * (width + pad) + gap);
  const start = (canvas - 2 * width - gap) / 2;
  const top = pictureTop();
  const row = px(look.row);
  const pitch = row + px(look.rowGap);
  const first = top + px(READER_LOOK.panel.head + READER_LOOK.panel.foot);
  const parts: PicturePart[] = [];
  const links: {
    from: string;
    to: string;
    points: Point[];
    label: string;
    step: number;
    event: number;
  }[] = [];
  const grouped = owners.map((owner) => cards.filter((card) => card.column === owner.id));
  let bottom = first;
  for (const [i, owner] of owners.entries()) {
    const x = start + i * (width + gap);
    const items = grouped[i]!;
    const sentOrReceived = transfers.flatMap((t, slot) =>
      items.filter((c) => c.id === t.from || c.id === t.to).map((c) => ({ card: c, slot })),
    );
    const rest = items.filter((c) => !sentOrReceived.some((t) => t.card === c));
    const render = (card: (typeof items)[number], at: number, leftOver = false, slot = 0) => {
      const frame = { x: x + margin, y: at, w: width - margin * 2, h: row };
      const cy = at + row / 2;
      const tx = frame.x + margin;
      const value = formatCardAmount(card.amount ?? "");
      const removed = card.state === "removed";
      places.set(card.id, frame);
      const arrived = 3 + slot;
      const tile: PicturePart = {
        id: card.id,
        beat: leftOver ? transfers.length + 1 : 1,
        replay: { step: 0, beat: leftOver ? transfers.length + 2 : arrived },
        box: frame,
        tone: removed ? "paper" : "role",
        role: removed ? undefined : "blue",
        dashed: removed,
        weight: box.stroke,
        glyph: iconAt(card, tx + px(box.icon / 2), cy),
        words: [
          ...linesAt([card.name], tx + (card.icon ? px(box.icon + box.gap) : 0), cy, "name"),
          ...(value
            ? linesAt([value], frame.x + frame.w - margin, cy, "name", "end").map((word) =>
                removed ? { ...word, faint: true } : word,
              )
            : []),
        ],
      };
      parts.push(tile);
      if (removed)
        parts.push({
          ...tile,
          id: card.id + "-before",
          replayOnly: true,
          replay: { step: 0, beat: 0, untilBeat: arrived },
          dashed: false,
          words: tile.words?.map((word) => ({ ...word, faint: undefined })),
        });
      if (removed && value) {
        const right = frame.x + frame.w - margin;
        parts.push({
          id: card.id + "-strike",
          detailId: card.id,
          beat: 1,
          replay: { step: 0, beat: arrived },
          wire: {
            points: [
              [right - measured(value, "name"), cy],
              [right, cy],
            ],
            quiet: true,
            width: box.stroke,
          },
        });
      }
    };
    for (const { card, slot } of sentOrReceived) render(card, first + slot * pitch, false, slot);
    let y = first + transfers.length * pitch;
    if (rest.length) {
      const title = lang === "ja" ? "残り" : "Remaining";
      parts.push({
        id: owner.id + "-held",
        detailId: owner.id,
        beat: transfers.length + 1,
        replay: { step: 0, beat: transfers.length + 2 },
        words: linesAt([title], x + margin, y + px(look.labelRoom / 2), "edge"),
      });
      y += px(look.labelRoom);
      for (const card of rest) {
        render(card, y, true);
        y += pitch;
      }
    }
    bottom = Math.max(bottom, y - px(look.rowGap) + px(READER_LOOK.panel.foot));
  }
  owners.forEach((owner, i) => {
    const x = start + i * (width + gap);
    parts.unshift(
      ...panel(
        { id: owner.id, name: owner.name, side: owner.sub, icon: owner.icon },
        { x, y: top, w: width, h: bottom - top },
      ),
    );
  });
  for (const [i, transfer] of transfers.entries()) {
    const from = places.get(transfer.from),
      to = places.get(transfer.to);
    if (!from || !to) continue;
    const y = from.y + row / 2;
    const points: Point[] =
      from.x < to.x
        ? [
            [from.x + from.w, y],
            [to.x, y],
          ]
        : [
            [from.x, y],
            [to.x + to.w, y],
          ];
    const label = lang === "ja" ? transfer.label + "を渡す" : "Transfer " + transfer.label;
    links.push({ ...transfer, points, label, event: i });
    parts.push({
      id: transfer.from + "-transfer",
      beat: 2 + i,
      wire: {
        points,
        arrow: true,
        ink: true,
        width: READER_LOOK.parts.wire.stroke,
        detail: transfer.from + ">" + transfer.to,
        label: {
          x: (points[0]![0] + points[1]![0]) / 2,
          cy: y - margin,
          text: label,
          style: "edge",
          align: "middle",
        },
      },
    });
  }
  return {
    ...picture(diagram, canvas, bottom + pad, parts, transfers.length + 3),
    links,
    wireLegend: cardLegend(lang),
  };
}

function ownerCards(diagram: DiagramModel, lang: NotationLang) {
  const look = READER_LOOK.cardFlow;
  const box = READER_LOOK.parts.box;
  const pad = px(READER_LOOK.padding);
  const inset = px(box.padding);
  const top = pictureTop();
  const gap = px(READER_LOOK.gap);
  const row = px(look.row);
  const pitch = row + px(look.rowGap);
  const first = top + px(READER_LOOK.panel.head + READER_LOOK.panel.foot);
  const owners = diagram.boxes;
  const width = px(READER_LOOK.width);
  const lane = (width - 2 * pad - gap * (owners.length - 1)) / owners.length;
  const cardList = new Map((diagram.cards?.items ?? []).map((item) => [item.id, item]));
  const ownersNow = new Map([...cardList.values()].map((item) => [item.id, item.in]));
  const history = [new Map(ownersNow)];
  type Move = { id: string; from: string; to: string; step: number };
  const moves: Move[] = [];
  const refusals: { owner: string; reason: string; id: string; step: number }[] = [];
  for (const [step, phase] of diagram.steps.entries()) {
    for (const event of phase.events) {
      if (event.type === "card") {
        cardList.set(event.id, event);
        ownersNow.set(event.id, event.in);
      } else if (event.type === "card-move") {
        const prior = ownersNow.get(event.card) ?? [];
        const from = prior.find((owner) => !event.in.includes(owner)) ?? prior[0];
        const to = event.in.find((owner) => !prior.includes(owner));
        if (from && to) moves.push({ id: event.card, from, to, step });
        ownersNow.set(event.card, event.in);
      } else if (event.type === "card-delete") {
        ownersNow.set(event.card, []);
      } else if (event.type === "refuse") {
        const previous = moves.find((move) => move.id === event.target)?.from;
        const owner = ownersNow.get(event.target)?.[0] ?? previous;
        if (owner) refusals.push({ owner, reason: event.reason, id: event.target, step });
      }
    }
    history.push(new Map(ownersNow));
  }
  if (!moves.length) return;
  const parts: PicturePart[] = [];
  const links: (OperationLink & { label: string; item: string })[] = [];
  const positions = new Map<string, Rect>();
  const lanes = new Map(owners.map((owner, i) => [owner.id, pad + i * (lane + gap)]));
  const authored = [...cardList.values()];
  const inLane = (owner: string, item: string) =>
    ownersNow.get(item)?.includes(owner) ||
    moves.some((move) => move.id === item && (move.from === owner || move.to === owner)) ||
    diagram.cards?.items.find((card) => card.id === item)?.mark?.includes(owner);
  const refusalHeight = (reason: string) => refusedHeight(reason, lane - inset * 2);
  const bottom =
    first +
    Math.max(1, authored.length) * pitch +
    Math.max(
      inset,
      ...owners.map((owner) =>
        refusals
          .filter((loss) => loss.owner === owner.id)
          .reduce((sum, loss) => sum + refusalHeight(loss.reason) + inset / 2, 0),
      ),
    );
  for (const owner of owners) {
    const id = owner.id;
    const x = lanes.get(id)!;
    parts.push(
      ...panel(
        { id, name: owner.name, side: owner.sub, icon: owner.icon },
        { x, y: top, w: lane, h: bottom - top },
      ),
    );
    for (const [index, card] of authored.entries()) {
      if (!inLane(id, card.id)) continue;
      const y = first + index * pitch;
      const frame = { x: x + inset, y, w: lane - inset * 2, h: row };
      positions.set(id + "/" + card.id, frame);
      const cy = y + row / 2;
      const label = formatCardAmount(card.amount ?? "");
      const moved = moves.some((move) => move.id === card.id && move.to === id);
      const gone = !ownersNow.get(card.id)?.includes(id);
      const icon = card.icon ?? (/^[0-9,.]+枚$/u.test(label) ? "card" : undefined);
      const tile: PicturePart = {
        id: id + "/" + card.id,
        detailId: card.id,
        detailParent: id,
        beat: 0,
        overviewOnly: true,
        box: frame,
        touch: frame,
        dashed: gone,
        role: moved && !gone ? "blue" : undefined,
        tone: moved && !gone ? "role" : "paper",
        weight: box.stroke,
        glyph: iconAt({ icon }, frame.x + inset + px(box.icon / 2), cy),
        words: [
          ...linesAt(
            [card.name],
            frame.x + inset + (icon ? px(box.icon + box.gap) : 0),
            cy,
            "name",
          ),
          ...linesAt([label], frame.x + frame.w - inset, cy, "note", "end"),
        ].map((word) => (gone ? { ...word, faint: true } : word)),
      };
      parts.push(tile);
      let seen = false;
      for (const [i, ownership] of history.entries()) {
        const holders = ownership.get(card.id) ?? [];
        const held = holders.includes(id);
        seen ||= held;
        if (!seen) continue;
        const before = history[i - 1]?.get(card.id);
        const incoming = held && before && !before.includes(id) ? before[0] : undefined;
        const oldLane = incoming === undefined ? undefined : lanes.get(incoming);
        const active = held && (moved || (!!before && !before.includes(id)));
        const from = oldLane === undefined ? undefined : ([oldLane + inset, y] as Point);
        const limit = i === history.length - 1 ? undefined : i;
        const step = Math.max(0, i - 1);
        parts.push({
          ...tile,
          id: tile.id + "/" + i,
          overviewOnly: undefined,
          replayOnly: true,
          replay: { step, after: i > 0, until: limit, untilAfter: true, from },
          dashed: !held,
          role: active ? "blue" : undefined,
          tone: active ? "role" : "paper",
          weight: box.stroke,
          words: tile.words?.map((word) => ({ ...word, faint: !held || undefined })),
        });
      }
    }
    let y = first + authored.length * pitch;
    for (const [i, loss] of refusals.filter((refusal) => refusal.owner === id).entries()) {
      const height = refusalHeight(loss.reason);
      parts.push({
        ...refusedTile(
          id + "-refused-" + i,
          loss.reason,
          { x: x + inset, y, w: lane - inset * 2, h: height },
          lang,
        ),
        detailId: loss.id,
        detailParent: id,
        beat: loss.step,
        replay: { step: loss.step, after: true },
      });
      y += height + inset / 2;
    }
  }
  // 隣でない持ち主へ動く線は、列の間を下りて列の下を回る。ほかの札の上を通らない
  const seatOf = (id: string) => owners.findIndex((owner) => owner.id === id);
  const around = moves.filter((move) => Math.abs(seatOf(move.from) - seatOf(move.to)) !== 1);
  for (const [i, move] of moves.entries()) {
    const a = positions.get(move.from + "/" + move.id);
    const b = positions.get(move.to + "/" + move.id);
    if (!a || !b) continue;
    const from = owners.findIndex((owner) => owner.id === move.from);
    const to = owners.findIndex((owner) => owner.id === move.to);
    const direct = Math.abs(from - to) === 1;
    const sign = Math.sign(to - from);
    const y = a.y + row / 2;
    const turn = around.indexOf(move);
    const lower = bottom + (pitch / 2) * (turn + 1);
    const aside = px(box.gap * 2) * (turn - (around.length - 1) / 2);
    const start = a.x + (sign > 0 ? a.w : 0);
    const stop = b.x + (sign > 0 ? 0 : b.w);
    const ax = start + sign * (inset + gap / 2 - aside);
    const bx = stop - sign * (inset + gap / 2 - aside);
    const points: Point[] = direct
      ? [
          [a.x + (sign > 0 ? a.w : 0), y],
          [b.x + (sign > 0 ? 0 : b.w), y],
        ]
      : [
          [start, y],
          [ax, y],
          [ax, lower],
          [bx, lower],
          [bx, b.y + row / 2],
          [stop, b.y + row / 2],
        ];
    const label = direct ? "" : formatCardAmount(cardList.get(move.id)?.amount ?? "");
    links.push({ ...move, item: move.id, label, points, event: i });
  }
  const bridges: PicturePart[] = [];
  const radius = px(READER_LOOK.parts.number.diameter / 2);
  const hop = px(READER_LOOK.parts.wire.head / 2);
  for (const link of links) {
    const [a, b] = link.points as [Point, Point, ...Point[]];
    const direct = link.points.length === 2;
    const path = operationWire(link, link.step, {
      number: link.event + 1,
      centerNumberLabel: true,
      labelAt: direct
        ? undefined
        : [(link.points[2]![0] + link.points[3]![0]) / 2, link.points[2]![1]],
    });
    if (direct && a[1] === b[1]) {
      const others = links.filter((other) => other !== link);
      const [low, high] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])];
      const sign = Math.sign(b[0] - a[0]);
      const cy = a[1];
      const hits = others
        .flatMap(({ points }) =>
          points.slice(1).flatMap((p, i) => {
            const q = points[i]!;
            return p[0] === q[0] &&
              p[0] - low > hop &&
              high - p[0] > hop &&
              Math.min(p[1], q[1]) < cy &&
              cy < Math.max(p[1], q[1])
              ? [p[0]]
              : [];
          }),
        )
        .sort((x, y) => sign * (x - y));
      const badge = path.badge!;
      const obstructed = (x: number, y: number) =>
        others.some(({ points }) =>
          crossesRect(points, { x: x - radius, y: y - radius, w: 2 * radius, h: 2 * radius }),
        );
      if (obstructed(badge.x, badge.y)) {
        const seats = [low + radius, high - radius];
        const x = seats.find((x) => !obstructed(x, badge.y));
        if (x !== undefined) badge.x = x;
      }
      if (hits.length) {
        const arcs = hits
          .map(
            (x) =>
              `L${r1(x - sign * hop)} ${r1(cy)} A${r1(hop)} ${r1(hop)} 0 0 ${sign > 0 ? 1 : 0} ${r1(x + sign * hop)} ${r1(cy)}`,
          )
          .join(" ");
        path.wire!.path = `M${r1(a[0])} ${r1(cy)} ${arcs} L${r1(b[0])} ${r1(cy)}`;
        path.wire!.bridge = true;
        bridges.push(path);
        continue;
      }
    }
    parts.push(path);
  }
  parts.push(...bridges);
  return {
    ...picture(
      diagram,
      width,
      bottom + (pitch / 2) * around.length + pad,
      parts,
      diagram.steps.length + 1,
    ),
    links,
    wireLegend: cardLegend(lang),
  };
}
