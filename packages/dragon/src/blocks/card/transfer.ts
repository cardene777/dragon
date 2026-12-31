import type { DiagramModel, CardItem } from "../../schema";
import { amountOf, writeAmount, formatCardAmount } from "./amount";

export function currentCards(diagram: DiagramModel) {
  const cards = new Map((diagram.cards?.items ?? []).map((card) => [card.id, card]));
  for (const step of diagram.steps) {
    for (const event of step.events) {
      if (event.type === "card") cards.set(event.id, event);
      if (event.type === "card-delete") cards.delete(event.card);
      if (event.type === "card-move") {
        const card = cards.get(event.card);
        if (card) cards.set(event.card, { ...card, in: event.in });
      }
    }
  }
  return cards;
}

/** 札が持ち主の間を動いた順。段の番号と一緒に返す */
export function cardMoves(diagram: DiagramModel) {
  const seats = new Map((diagram.cards?.items ?? []).map((card) => [card.id, card.in]));
  const moves: { id: string; from: string; to: string; step: number }[] = [];
  for (const [step, stage] of diagram.steps.entries())
    for (const event of stage.events) {
      if (event.type === "card") seats.set(event.id, event.in);
      if (event.type === "card-delete") seats.delete(event.card);
      if (event.type !== "card-move") continue;
      const prior = seats.get(event.card) ?? [];
      const from = prior.find((owner) => !event.in.includes(owner)) ?? prior[0];
      const to = event.in.find((owner) => !prior.includes(owner));
      if (from && to) moves.push({ id: event.card, from, to, step });
      seats.set(event.card, event.in);
    }
  return moves;
}

export function cardTransfers(diagram: DiagramModel) {
  const existing = new Map((diagram.cards?.items ?? []).map((card) => [card.id, card]));
  const transfers: { from: string; to: string; label: string; step: number }[] = [];
  for (const [step, stage] of diagram.steps.entries()) {
    const removed = stage.events.flatMap((event) => {
      if (event.type !== "card-delete") return [];
      const card = existing.get(event.card);
      return card ? [card] : [];
    });
    const added = stage.events.filter((event) => event.type === "card");
    const parse = (card: CardItem) => amountOf(card.amount ?? "");
    for (const before of removed) {
      const amount = parse(before);
      if (
        !amount ||
        before.in.length !== 1 ||
        removed.filter((c) => parse(c)?.unit === amount.unit).length !== 1
      )
        continue;
      const own = before.in[0];
      const recipients = added.filter(
        (c) => c.in.length === 1 && c.in[0] !== own && parse(c)?.unit === amount.unit,
      );
      if (recipients.length !== 1) continue;
      const after = recipients[0]!;
      const sent = parse(after)!.value;
      const kept = added
        .filter((c) => c.in.length === 1 && c.in[0] === own && parse(c)?.unit === amount.unit)
        .reduce((sum, c) => sum + parse(c)!.value, 0);
      if (Math.abs(sent + kept - amount.value) > Number.EPSILON * Math.max(1, amount.value))
        continue;
      transfers.push({
        from: before.id,
        to: after.id,
        label: formatCardAmount(writeAmount(sent, amount)),
        step,
      });
    }
    for (const event of stage.events) {
      if (event.type === "card-delete") existing.delete(event.card);
      if (event.type === "card") existing.set(event.id, event);
      if (event.type === "card-move") {
        const card = existing.get(event.card);
        if (card) existing.set(event.card, { ...card, in: event.in });
      }
    }
  }
  return transfers;
}
