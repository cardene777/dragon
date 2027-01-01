# scale

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

Whether one value is too low, right, or too high: stock on hand, hours of sleep, a temperature.
Pick `stat` for several numbers at once, and `chart` when it changes over time.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line | Meaning |
|---|---|
| `range 0 100` | The lowest and highest values. |
| `band Too few: 0 20 [color: rose]` | A named band. |
| `set now: 12` | The current value. |

## Attributes

| On | Optional attributes | Use |
| --- | --- | --- |
| Band | `color` | Choose how to distinguish a band. |

## Requirements and limits

Write one `range <min> <max>` with the lower endpoint first. Use `band <name>: <from> <to>` for named intervals and `set now: <value>` for the reading. A step and `say` are optional. Keep only the bands needed to interpret the value.

## How to write it well

- Cover the whole `range` with `band` lines, without gaps.
- Use `rose` for the bad end, `green` for the good band, and `amber` for the one to watch.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
scale Shoes in stock [unit: pairs]
range 0 100
band Too few: 0 20 [color: rose]
band Right: 20 70 [color: green]
band Too many: 70 100 [color: amber]
step Now
  set now: 12
```

## Example

```dragon
// Whether the stock is enough, shown on a scale
scale White running shoes in stock [unit: pairs]
range 0 100
band Too few: 0 20 [color: rose]
band Just right: 20 70 [color: green]
band Too many: 70 100 [color: amber]
about Too few: Under 20 pairs, order from the factory that day. Delivery takes two weeks.
about Just right: Always keep enough to sell for two weeks.
about Too many: They take up space, so sell them at a discount.
step Now
  say 12 pairs are left. That is too few.
  set now: 12
```

## The same diagram in JSON

This short JSON draws the [scale example in the cheatsheet](../cheatsheet.md#scale).

```json
{
  "kind": "scale",
  "title": "Shoes in stock",
  "steps": [
    {
      "title": "Now",
      "say": "Now",
      "now": 12
    }
  ],
  "range": [
    0,
    100
  ],
  "unit": "pairs",
  "bands": [
    {
      "name": "Too few",
      "from": 0,
      "to": 20,
      "color": "rose"
    },
    {
      "name": "Right",
      "from": 20,
      "to": 70,
      "color": "green"
    },
    {
      "name": "Too many",
      "from": 70,
      "to": 100,
      "color": "amber"
    }
  ]
}
```
