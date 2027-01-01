# heat

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

Where a count is high across two sets of categories: orders by weekday and hour, errors by service and region.
Pick `chart` when there is only one set of categories, and `table` when the cells are words.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line | Meaning |
|---|---|
| `column mon as Mon` | One column. |
| `row morning as Morning` | One row. |
| `set morning.mon: 8` | Puts a number at `row.column`. More means deeper color. |

## Attributes

The grid works without styling attributes. Use `about` to explain a labeled row or column.

## Requirements and limits

Declare the columns and rows before setting values. Use declared IDs in `set <row>.<column>: <number>`. A step and `say` are optional. Short headings and a small grid keep the values legible.

## How to write it well

- Declare every `column`, then every `row`, then one `set <row>.<column>: <number>` per cell.
- Write plain numbers without units.
- Say in `say` which cell stands out. The largest one gets a border.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
heat Orders by day
column sat as Sat
column sun as Sun
row noon as Noon
row night as Night
step Count
  set noon.sat: 31
  set noon.sun: 28
  set night.sat: 57
  set night.sun: 41
```

## Example

```dragon
// When orders come in, shown by depth of color
heat When orders come in
column mon as Mon
column tue as Tue
column wed as Wed
column thu as Thu
column fri as Fri
column sat as Sat
column sun as Sun
row morning as Morning
row noon as Noon
row evening as Evening
row night as Night
about night: Many people look after work or school.
about sat: Busy from noon until night.
about morning: Some people look on the train.
step Count
  say Saturday night is the busiest.
  set morning.mon: 8
  set morning.tue: 7
  set morning.wed: 9
  set morning.thu: 7
  set morning.fri: 11
  set morning.sat: 19
  set morning.sun: 20
  set noon.mon: 13
  set noon.tue: 10
  set noon.wed: 14
  set noon.thu: 16
  set noon.fri: 17
  set noon.sat: 31
  set noon.sun: 28
  set evening.mon: 20
  set evening.tue: 19
  set evening.wed: 17
  set evening.thu: 23
  set evening.fri: 25
  set evening.sat: 37
  set evening.sun: 30
  set night.mon: 32
  set night.tue: 30
  set night.wed: 33
  set night.thu: 31
  set night.fri: 37
  set night.sat: 57
  set night.sun: 41
```

## The same diagram in JSON

This short JSON draws the [heat example in the cheatsheet](../cheatsheet.md#heat).

```json
{
  "kind": "heat",
  "title": "Orders by day",
  "steps": [
    {
      "title": "Count",
      "say": "Count",
      "set": {
        "noon.sat": 31,
        "noon.sun": 28,
        "night.sat": 57,
        "night.sun": 41
      }
    }
  ],
  "columns": [
    {
      "id": "sat",
      "name": "Sat"
    },
    {
      "id": "sun",
      "name": "Sun"
    }
  ],
  "rows": [
    {
      "id": "noon",
      "name": "Noon"
    },
    {
      "id": "night",
      "name": "Night"
    }
  ]
}
```
