# stat

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

The few numbers that matter, large: last month's shop, a status page, a report's first figure.
Pick `chart` when the comparison between items is the point.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line | Meaning |
|---|---|
| `metric sales as Sales: $72,800 [main, note: 20% more than last month, past: 480 510 498 562 607 728, icon: banknote]` | A name and a number. The one marked `main` stands out. |
| `[past: 480 510 498 562 607 728]` | Past numbers, oldest first, become small bars. |
| `[note: 20% more than last month]` | A short note on how it compares. |

## Attributes

| On | Optional attributes | Use |
| --- | --- | --- |
| Metric | `main`, `note`, `icon`, `color` | Optionally emphasize a number and add context. |
| Metric | `past` | Draws 2 to 24 nonnegative numbers, separated with spaces, oldest first. |

## Requirements and limits

Write one `metric` per card, with a numeric value. A step and `say` are optional. Show the few figures that matter most.

## How to write it well

- Write 2 to 4 cards and mark one with `[main]`.
- Give `note` the comparison (`20% more than last month`).
- `past` takes 2 to 24 plain numbers separated by spaces, oldest first, with the current one last.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
stat Last month
step Sum up
  metric sales as Sales: $72,800 [main, note: 20% more, past: 480 562 607 728]
  metric back as Returns: 41 [note: 6 fewer]
```

## Example

```dragon
// Last month's shop figures on four cards
stat The shoe shop last month
about sales: Shoes and other items, without shipping.
about orders: Cancelled orders are not counted.
about back: 28 were the wrong size, the most common reason.
about wait: The average from order to delivery.
step Sum up
  say Sales grew 20 percent from the month before.
  metric sales as Sales: $72,800 [main, note: 20% more than last month, past: 480 510 498 562 607 728, icon: banknote]
  metric orders as Orders: 827 [note: 96 more than last month, past: 590 640 612 688 731 827, icon: clipboard-list]
  metric back as Returns: 41 [note: 6 fewer than last month, past: 38 44 41 52 47 41, icon: undo]
  metric wait as Delivery: 3.2 days [note: same as last month, past: 4.1 3.8 3.9 3.4 3.2 3.2, icon: truck]
```

## The same diagram in JSON

This short JSON draws the [stat example in the cheatsheet](../cheatsheet.md#stat).

```json
{
  "kind": "stat",
  "title": "Last month",
  "steps": [
    {
      "title": "Sum up",
      "say": "Sum up",
      "metrics": [
        {
          "id": "sales",
          "name": "Sales",
          "value": "$72,800",
          "note": "20% more",
          "past": [
            480,
            562,
            607,
            728
          ],
          "main": true
        },
        {
          "id": "back",
          "name": "Returns",
          "value": "41",
          "note": "6 fewer"
        }
      ]
    }
  ]
}
```
