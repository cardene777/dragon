import {
  operationBoard,
  operationTile,
  operationWire,
  type OperationLink,
} from "../../blocks/box/operation";
import { linesAt, measured, pictureTop, px, type PicturePart } from "../../blocks/box/picture";
import { createCheckoutModel } from "../../checkout/model.mjs";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";

export function checkoutReader(diagram: DiagramModel, lang: NotationLang, flowOnly = false) {
  const definition = diagram.checkout;
  if (!definition) return undefined;
  const w = (ja: string, en: string) => (lang === "ja" ? ja : en);
  const { PARTIES, PRODUCT, DELIVERY, initialState } = createCheckoutModel(definition);
  const parties = [PARTIES.buyer!, PARTIES.agent!, PARTIES.seller!, PARTIES.payment!];
  const op = READER_LOOK.operation;
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const width = px(READER_LOOK.width);
  const routes = [
    { from: 0, to: 1, label: w("頼む", "Request"),
      say: w("買う品物と、守ってほしい条件を伝える。", "Name the item and the conditions to keep."),
    },
    { from: 1, to: 2, label: w("聞く", "Ask"),
      say: w("値段と在庫と送り方を聞く。", "Ask for the price, stock, and delivery options."),
    },
    { from: 2, to: 1, label: w("合計", "Total"),
      say: w("送料まで足した合計を返す。", "Return the total with delivery included."),
    },
    { from: 1, to: 0, label: w("承認を聞く", "Approval"),
      say: w("合計と条件を見せて、買ってよいかを聞く。", "Show the total and conditions, and ask whether to buy."),
    },
    { from: 2, to: 3, label: w("請求", "Charge"),
      say: w("承認された合計だけを請求する。", "Charge only the approved total."),
    },
    { from: 3, to: 2, label: w("通った", "Approved"),
      say: w("支払いが通った事を店へ返す。", "Tell the shop that the payment went through."),
    },
  ];
  const { diameter, gap: numberGap } = READER_LOOK.parts.number;
  const gap = Math.max(
    px(op.columnGap + op.wireSpace * 2),
    ...routes.map(({ label }) => measured(label, "edge") + px(diameter + numberGap * 5)),
  );
  const height = px(op.checkout.boxHeight);
  const boxWidth = (width - pad * 2 - gap * 3) / 4;
  const places = parties.map((_, i) => ({
    x: pad + i * (boxWidth + gap),
    y: top,
    w: boxWidth,
    h: height,
  }));
  const parts: PicturePart[] = [];
  parties.forEach((party, i) =>
    parts.push(
      ...operationTile(
        {
          id: party.id,
          name: party.name,
          sub: party.options.note,
          icon: party.options.icon,
        },
        places[i]!,
        { focus: i === 0, role: i === 0 ? "blue" : undefined },
      ),
    ),
  );
  const facts = parties.map((party) => ({
    id: party.id,
    name: party.name,
    note: party.options.note,
    heading: w("役割", "Role"),
  }));
  const links = routes.map(({ from, to, label, say }, i): OperationLink => {
    const a = places[from]!,
      b = places[to]!;
    const forward = from < to;
    const y = top + height * (forward ? 0.3 : 0.7);
    const x1 = forward ? a.x + a.w : a.x;
    const x2 = forward ? b.x : b.x + b.w;
    const port = px(READER_LOOK.parts.wire.tipGap);
    const link = {
      from: parties[from]!.id,
      to: parties[to]!.id,
      label,
      description: say,
      points: [
        [x1, y],
        [x2 + (forward ? -port : port), y],
      ] as OperationLink["points"],
      step: 0,
      event: i,
    };
    const part = operationWire(link, i, {
      number: i + 1,
      centerNumberLabel: true,
      dashed: !forward,
      labelAt: [Math.min(x1, x2) + Math.abs(x1 - x2) * 0.5, y + (forward ? 0 : px(op.titleRow + op.clearance + READER_LOOK.parts.number.stroke))],
    });
    part.wire!.detail = "edge:part:" + i;
    part.badge!.main = true;
    parts.unshift(part);
    return link;
  });
  if (flowOnly) return operationBoard(diagram, width, top + height + pad, parts, 6, facts, links);
  const state = initialState();
  const yen = (n: number) => n.toLocaleString("en-US") + w("円", " JPY");
  const cardTop = top + height + px(op.branchGap);
  const header = px(READER_LOOK.comparison.header);
  const row = px(op.short + op.clearance);
  const tile = (width - pad * 2) / 3;
  parts.push({
    id: "checkout-summary",
    beat: 0,
    tone: "paper",
    box: { x: pad, y: cardTop, w: tile * 3, h: header + row * Object.keys(DELIVERY).length + pad },
  });
  [w("品物", "Product"), w("送り方を選ぶ", "Delivery"), w("合計", "Total")].forEach((name, i) => {
    const x = pad + i * tile;
    parts.push({
      id: "checkout-heading-" + i,
      beat: 0,
      tone: "heading",
      square: true,
      box: { x, y: cardTop, w: tile, h: header },
      words: linesAt([name], x + pad / 2, cardTop + header / 2, "name"),
    });
  });
  parts.push({
    id: "checkout-product",
    beat: 0,
    words: [
      ...linesAt([PRODUCT.name], pad * 1.5, cardTop + header + row, "name"),
      ...linesAt(
        [String(state.qty) + PRODUCT.options.unit + "　" + yen(state.quote.subtotal)],
        pad * 1.5,
        cardTop + header + row * 2,
        "note",
      ),
    ],
  });
  Object.entries(DELIVERY).forEach(([id, delivery], i) => {
    const rect = {
      x: pad * 1.5 + tile,
      y: cardTop + header + pad / 2 + i * row,
      w: tile - pad,
      h: row - pad / 3,
    };
    parts.push({
      id: "checkout-delivery-" + id,
      beat: 0,
      box: rect,
      role: id === state.delivery ? "blue" : undefined,
      tone: id === state.delivery ? "role" : "paper",
      words: [
        ...linesAt([delivery.name], rect.x + pad / 2, rect.y + rect.h / 2, "name"),
        ...linesAt(
          [yen(delivery.fee)],
          rect.x + rect.w - pad / 2,
          rect.y + rect.h / 2,
          "note",
          "end",
        ),
      ],
    });
  });
  parts.push({
    id: "checkout-total",
    beat: 0,
    words: linesAt([yen(state.quote.total)], pad * 1.5 + 2 * tile, cardTop + header + row, "large"),
  });
  return operationBoard(
    diagram,
    width,
    cardTop + header + row * Object.keys(DELIVERY).length + pad * 2,
    parts,
    6,
    facts,
    links,
  );
}
