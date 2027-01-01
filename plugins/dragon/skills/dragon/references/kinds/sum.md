# sum

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

How an amount is worked out: a price with shipping and a discount, a bill, a score.
Pick `chart` with `[shape: waterfall]` when the sizes of the changes matter more than the formula.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line | Meaning |
|---|---|
| `term shoe as Shoes: $85 [icon: shopping-bag]` | One number in the formula. |
| `[op: +]` | Adds to what came before. |
| `[op: −]` | Takes away from what came before. |
| `[op: =]` | The answer. You are told when it does not match the math. |

## Attributes

| On | Optional attributes | Use |
| --- | --- | --- |
| Term | `op`, `main`, `color`, `icon`, `note` | Choose an operator, emphasize the answer, or annotate the amount. |

## Requirements and limits

Write one or more terms in calculation order. A `step` or `say` is optional. When writing an explicit answer, put a term with `[op: =]` at the end.

## How to write it well

- Write the terms in the order they are added or taken away, and the answer last with `[op: =, main]`.
- Every `op` is `+`, `−`, `×`, `÷`, or `=`. Write units and currency signs in the value (`$88`, `8,800 yen`).
- `dragon check` reports an answer that does not match the terms.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
sum What you pay
step Add up
  term shoes as Shoes: $85
  term ship as Shipping: $8 [op: +]
  term off as Discount: $5 [op: −]
  term total as You pay: $88 [op: =, main]
```

## Example

```dragon
// The price to pay, shown as adding and subtracting
sum How the price is worked out
about shoe: The price of one pair of white running shoes, tax included.
about ship: From Tokyo to Osaka. Free when the order is over $100.
about off: For the first order only.
about total: The amount charged to the card.
step Add and subtract
  say Add shipping to the shoes, then take the discount off.
  term shoe as Shoes: $85 [icon: shopping-bag]
  term ship as Shipping: $8 [op: +, icon: truck]
  term off as First order: $5 [op: −, icon: tag]
  term total as You pay: $88 [op: =, main, icon: wallet]
```

## The same diagram in JSON

This short JSON draws the [sum example in the cheatsheet](../cheatsheet.md#sum).

```json
{
  "kind": "sum",
  "title": "What you pay",
  "steps": [
    {
      "title": "Add up",
      "say": "Add up",
      "terms": [
        {
          "id": "shoes",
          "name": "Shoes",
          "value": "$85"
        },
        {
          "id": "ship",
          "name": "Shipping",
          "value": "$8",
          "op": "+"
        },
        {
          "id": "off",
          "name": "Discount",
          "value": "$5",
          "op": "−"
        },
        {
          "id": "total",
          "name": "You pay",
          "value": "$88",
          "op": "=",
          "main": true
        }
      ]
    }
  ]
}
```
