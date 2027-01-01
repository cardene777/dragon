# compare

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

Two states of one thing or two options, line by line: before and after a redesign, rent or buy.
Pick `table` for three or more candidates, and `pairs` when parts of two systems play the same roles.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line | Meaning |
|---|---|
| `column before as Before` | One side of the comparison. |
| `[color: blue]` | Color the side you want to stand out. |
| `row Fields to fill: 12, 4` | What to compare, and the two values. |
| `compare <title> [shape: side]` | Sets two options side by side. |

## Attributes

| On | Optional attributes | Use |
| --- | --- | --- |
| Header | `shape: side` | Puts the two options beside one another. |
| Column | `main`, `color`, `icon`, `note` | Gives an option emphasis, color, icon, or a brief caption. |

## Requirements and limits

Exactly two columns are required. Write two nonempty values per row. Values may use different units or contain words; only comparable numeric values get a size comparison. If you omit explicit steps, put the rows after the columns. Inside an explicit step, `say` is optional.

## How to write it well

- Write exactly two `column` lines and color the one you want to stand out.
- Each `row` takes one value per column. Wrap a value that contains `,` in `"`.
- When both values of a row are numbers with the same unit, small bars show their sizes.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
compare Order page
column before as Before
column after as After [color: blue]
step Compare
  row Fields to fill: 12, 4
  row Time to finish: 5 min, 1 min
```

## Example

```dragon
// The order page's numbers before and after a fix
compare The order page before and after
column before as Before
column after as After [color: blue]
about Fields to fill: The address now fills in from the postcode.
about Time to finish: The average time of 100 testers.
about Gave up: Shoppers who filled the cart but did not buy.
about Questions: Requests a month asking how the page works.
step Before and after
  row Fields to fill: 12, 4
  row Time to finish: 5 min, 1 min
  row Gave up: 40%, 15%
  row Questions: 38, 9
```

## The same diagram in JSON

This short JSON draws the [compare example in the cheatsheet](../cheatsheet.md#compare).

```json
{
  "kind": "compare",
  "title": "Order page",
  "steps": [
    {
      "title": "Compare",
      "say": "Compare",
      "rows": [
        {
          "name": "Fields to fill",
          "values": [
            "12",
            "4"
          ]
        },
        {
          "name": "Time to finish",
          "values": [
            "5 min",
            "1 min"
          ]
        }
      ]
    }
  ],
  "columns": [
    {
      "id": "before",
      "name": "Before"
    },
    {
      "id": "after",
      "name": "After",
      "color": "blue"
    }
  ]
}
```
