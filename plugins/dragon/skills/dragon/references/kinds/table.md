# table

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

Several candidates compared on the same points: plans, delivery options, libraries.
Pick `compare` for exactly two, and `judge` when each row is a rule that passes or blocks.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line                                           | Meaning                                          |
| ---------------------------------------------- | ------------------------------------------------ |
| `column mail as Standard [icon: mail]`         | One candidate.                                   |
| `[main]`                                       | The recommended one. Its column turns green.     |
| `row Arrives in: 3 days, 1 day, 2 days, Today` | What to compare, and a value for each candidate. |
| `row Tracking: No, Yes, Yes, No`               | `Yes` and `No` become marks.                     |

## Attributes

| On     | Optional attributes             | Use                             |
| ------ | ------------------------------- | ------------------------------- |
| Column | `main`, `color`, `icon`, `note` | Marks or describes a candidate. |

## Requirements and limits

Declare at least two columns and one nonempty value per column in each row. Five columns and seven rows is a readability guideline. If you omit explicit steps, put the `row` lines directly after the declarations. If you write a step, put its rows inside it. The step does not need `say`.

## How to write it well

- Mark the one you recommend with `[main]`.
- `Yes` and `No` are drawn as marks.
- Keep it to 5 columns and about 7 rows, with values of a few words.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
table Ways to ship
column mail as Mail
column fast as Express [main]
column shop as Pick up
step Compare
  row Arrives in: 3 days, 1 day, Today
  row Fee: $5, $9, $0
  row Tracking: No, Yes, No
```

## Example

```dragon
// Four ways to ship shoes, compared row by row
table Ways to ship the shoes
column mail as Standard [icon: mail]
column fast as Express [main, icon: bolt]
column parcel as Courier [icon: truck]
column shop as Store pickup [icon: tabler:building-store]
about mail: Goes in the mailbox. For people who are not in a hurry.
about fast: The quickest. Many people pick it for gifts.
about parcel: Handed over in person. You can pick the time.
about shop: Collect at the store by the station and try them on there.
about Tracking: Whether you can see where the parcel is.
step Compare
  row Arrives in: 3 days, 1 day, 2 days, Today
  row Fee: $5, $9, $8, $0
  row Tracking: No, Yes, Yes, No
  row Pick the time: No, No, Yes, Yes
  row In person: No, Yes, Yes, Yes
```

## The same diagram in JSON

For a table with one step, put the rows at the top level and omit `steps`.

```json
{
  "kind": "table",
  "title": "Delivery",
  "columns": ["Mail", "Pick up"],
  "rows": [{ "name": "Tracking", "values": [true, false] }]
}
```

This short JSON draws the [table example in the cheatsheet](../cheatsheet.md#table).

```json
{
  "kind": "table",
  "title": "Ways to ship",
  "steps": [
    {
      "title": "Compare",
      "say": "Compare",
      "rows": [
        {
          "name": "Arrives in",
          "values": ["3 days", "1 day", "Today"]
        },
        {
          "name": "Fee",
          "values": ["$5", "$9", "$0"]
        },
        {
          "name": "Tracking",
          "values": ["No", "Yes", "No"]
        }
      ]
    }
  ],
  "columns": [
    {
      "id": "mail",
      "name": "Mail"
    },
    {
      "id": "fast",
      "name": "Express",
      "main": true
    },
    {
      "id": "shop",
      "name": "Pick up"
    }
  ]
}
```
