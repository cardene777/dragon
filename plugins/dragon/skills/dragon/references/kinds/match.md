# match

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

Which thing on the left goes with which thing on the right: questions and the team that answers them, dishes and drinks, fields in two systems.
Pick `pairs` when every part has exactly one partner and the point is how they differ, and `net` when there are no two sides.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line | Meaning |
|---|---|
| `group asks as Customer trouble` | One column. Two groups become left and right. |
| `box late as Parcel is late [icon: truck, note: 12 a month]` | An item in the column. |
| `late -> ship` | Joins an item to its match. The color follows the match. |

## Attributes

| On | Optional attributes | Use |
| --- | --- | --- |
| Box | `note`, `icon`, `color` | Describe or distinguish a matching item. |
| Group | `color` | Distinguish a side of the mapping. |

## Requirements and limits

With two groups, the first is the left column and the second is the right column. Without groups, line destinations form the right column. Draw one or more connections. A single step may be implicit and does not need `say`.

## How to write it well

- Write exactly two groups. The first is the left column.
- Several lines may end at one box. The line takes the color of the box it ends at.
- Order the left column so that lines cross as little as possible.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
match Who answers what
group asks as Questions
  box late as Not here yet
  box size as Wrong size
end
group teams as Teams
  box ship as Delivery
  box back as Returns
end
step Sort
  late -> ship
  size -> back
```

## Example

```dragon
// Connect each kind of request to the team that takes it
match Who answers each request
group asks as Customer trouble
  box late as Parcel is late [icon: truck, note: 12 a month]
  box wrong as Wrong color arrived [icon: package-open, note: 5 a month]
  box size as Wrong size [icon: tabler:ruler-2, note: 31 a month]
  box twice as Charged twice [icon: credit-card, note: 3 a month]
  box paper as Needs a receipt [icon: receipt, note: 9 a month]
end
group teams as Team
  box ship as Shipping team [icon: tabler:phone, note: asks the carrier]
  box back as Returns team [icon: undo, note: sends a new pair]
  box pay as Payments team [icon: coins, note: checks and refunds]
end
about late: Asked when nothing arrives three days after shipping. About 12 a month.
about wrong: A packing mistake. Ask for a photo.
about size: The most common request. Shoes can be swapped if they were not worn outside.
about twice: Happens when the button is pressed twice. One charge is cancelled the same day.
about paper: The order page can print one, so tell them how.
about ship: Calls the carrier and tells the customer where the parcel is.
about back: Makes a return label and sends the new pair.
about pay: Checks the payment service's record and refunds.
step Hand out
  say Each kind of trouble goes to one team.
  late -> ship
  wrong -> back
  size -> back
  twice -> pay
  paper -> pay
```

## The same diagram in JSON

This short JSON draws the [match example in the cheatsheet](../cheatsheet.md#match).

```json
{
  "kind": "match",
  "title": "Who answers what",
  "groups": [
    {
      "id": "asks",
      "name": "Questions",
      "boxes": [
        {
          "id": "late",
          "name": "Not here yet"
        },
        {
          "id": "size",
          "name": "Wrong size"
        }
      ]
    },
    {
      "id": "teams",
      "name": "Teams",
      "boxes": [
        {
          "id": "ship",
          "name": "Delivery"
        },
        {
          "id": "back",
          "name": "Returns"
        }
      ]
    }
  ],
  "steps": [
    {
      "title": "Sort",
      "say": "Not here yet → Delivery\nWrong size → Returns",
      "lines": [
        {
          "from": "late",
          "to": "ship"
        },
        {
          "from": "size",
          "to": "back"
        }
      ]
    }
  ]
}
```
