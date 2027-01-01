# chart

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

Comparing the size of a few items and how it changes: market shares by year, requests by channel by month, the split of a budget, votes per option, daily sales over a week.
`[shape: donut]` draws each item's share of the step's total as the angle of an arc. `[shape: bar]` draws each item's amount as the length of a horizontal bar.
`[shape: column]` uses the same item and value lines as `bar`. It draws vertical bars in the default handwritten look. The optional classic design draws horizontal bars.
`[shape: funnel]` draws stages whose count shrinks from the top, such as visitors on the way to a purchase or new users on the way to their first action.
`[shape: dots]` counts each item in dots, such as how many of 1,000 people use each device.
`[shape: line]` draws how amounts change over time as lines, such as daily sales of a shop over a week, with one line per item and one point per step.
`[shape: waterfall]` draws an opening amount, signed changes, and a closing total. Declare the closing total last so that its bar starts from zero.
Use a donut when the parts make up one whole, bars when the amounts matter on their own, a funnel when each item is a stage that the one below it comes out of, dots when a count of people or things should read as that many of them, and a line chart when the steps are points in time and the trend between them matters.

## Lines

| Line | Where | Meaning |
|---|---|---|
| `chart <title> [shape: donut]`, `chart <title> [shape: bar]`, `chart <title> [shape: column]`, `chart <title> [shape: funnel]`, `chart <title> [shape: dots]`, `chart <title> [shape: line]`, or `chart <title> [shape: waterfall]` | First line | The kind, the title and the shape. The shape is required and stays the same through the steps |
| `chart <title> [shape: dots, unit: <count>]` | First line | How many each dot stands for, a number above 0. Only with `[shape: dots]`. Without it the diagram picks 1, 2 or 5 times a power of 10 so that the dots come to about 100 |
| `item <id> as <name> [color: <color>]` | Before the first step | An item. Arcs go clockwise from 12 o'clock and bars stack from the top, in the order declared. Without `color`, items get colors in that order. From 1 to 8 items |
| `set <id>: <value>` | In a step | The value of an item, a number without a unit. Only a waterfall accepts negative values. An item without `set` keeps its previous value |
| `[unit: <label>]` | First line | Appends a unit to amounts in bars, funnels, line charts and waterfalls, such as `320 kg`. Donuts show `%` and also show the amount when a unit is supplied |
| `set none: <value>` | In a step | The count in none of the items. Donuts, bars and dots take it, and a funnel and a line chart refuse it. Outside a funnel and a line chart `none` cannot be an item id |

- A chart takes only `item`, `step`, `say`, `code`, `source` and `set` lines. It takes no `box`, `group`, `strip` or line.
- A donut shows the step title in the middle of the ring and rounded percentages in the legend. Bars show each value at the end of the bar, and the largest value over all steps gets the longest bar.
- Going to the next step moves the arcs and bars from the previous values to the new ones. An item with no value yet shows no arc or bar.
- A funnel stacks the stages from the top in the order declared. Each bar's length shows its value compared with the first stage. The figure shows how many left and how many continued from one stage to the next. A row at the bottom gives the share of the first stage that reached the last one. The player shows the step title.
- In a funnel, a value larger than the stage above and a stage that never gets a value are errors when the notation is read. Declare the stages in the order they shrink, and give each stage its own step so that the bars appear one by one.
- Dots start as empty dots in the box of the whole, which shows the total and how many each dot stands for. In the step that sets an item, that many dots move from the box to the item's cluster, and each cluster shows its name and its exact count. Write `unit-label: people` to append a unit to the numbers on a dots chart. The dots of `set none` turn grey and stay in the box. A step with more than 200 dots is an error when the notation is read, so raise `unit` when the counts are large.
- A donut draws `set none` as a grey arc after the items, and bars draw it as a grey bar after them.
- In a still handwritten line chart, one ink line connects the values for each item. The item colors distinguish the points, fills, and end labels. The classic design uses colored lines and a legend. Keep step titles short so they fit along the time axis.
- A line chart needs at least two steps. An item that never gets a value and `set none` are errors when the notation is read. On a page that holds the diagram still (`data-still` or `figure: true`), every line is drawn in full, the chart title shows at the top, and the step titles stay on the time axis.
- In `item` and `set`, the id is the same in both lines. Write numbers without commas or units (`1200`, not `1,200` or `1200 yen`), and put the unit in the title or the `say` line.

## Line and fill options

On a `[shape: line]` header, use `curve: smooth|straight|steps`, `tag: box|icon|legend`, `back: strips|sheet`, and `axis: on|off|zero`. The defaults are straight lines, a sheet with an axis, and end labels when comparing multiple items.

When all values are positive and the smallest is at least 75% of the largest, a line chart without bars starts just below the smallest value. Use `axis: zero` to start at zero.

On an `item` line in a line chart, use `draw: area|line|ribbon|bar`, `mark: circle|box|text|dot|none`, or an icon such as `icon: tabler:shoe`. The classic design accepts these settings and keeps its existing chart appearance.

Donut, line, horizontal bar, column, funnel, and waterfall charts accept `pattern: stripes|dots|grid|lines|none` on the header and on individual `item` lines. An item setting overrides the header setting. Dot charts do not take fill patterns.

Use `form: rows|line|arrows` on a waterfall header. The handwritten chart defaults to rows with change and running total columns. The line form uses rows when the labels do not fit. Waterfalls support up to ten items, and an item can carry an `icon`.

Use `mark: circle|person` on a dot chart header. The handwritten chart defaults to circles and shows the share next to the count. When a color repeats, the chart uses squares or hollow people to distinguish it.

A handwritten `[shape: funnel]` centers the bars and joins the stages with tapered bands. Use `[shape: funnel, align: left]` for left-aligned bars with a dashed outline around the amount lost at each stage. Explicit `align: center` gives the default arrangement. The classic design retains its existing layout.

## Donut details and comparisons

Use `item <id> as <name> [in: <parent>]` for a part of a previously declared item. A parent can have one level of parts. Write the `set` values for the parts, and the parent takes their sum. The handwritten donut places the parents in an inner ring and their parts in the outer ring. The classic design shows the parts in a single ring.

A handwritten donut without nested items uses two or three concentric rings to compare two or three recorded steps. With four or more recorded steps it shows the latest values in one ring.

## How to write it well

- Keep it to the few items that tell the story. Merge the small ones into one item such as `other`.
- Give each step one point in `say`, such as which item grew or which gap closed.
- Keep the step titles of a donut short. A title that does not fit on one line inside the ring wraps onto two lines after a space, a comma, or a particle, and gets smaller only when two lines still do not fit. About 12 Japanese characters or 22 Latin letters fit; a longer one runs over the arcs, and `dragon check --layout` reports it as `title-outside-ring`.
- Write every value in the first step, then only the values that change in later steps.

## Example

```dragon
chart Smartphone OS share [shape: donut]

item ios as iOS [color: blue]
item android as Android [color: green]
item other as Other [color: slate]

step 2018
  say iOS holds 70 percent and Android just under 30.
  set ios: 70
  set android: 29
  set other: 1

step 2024
  say Android grows to almost 40 percent, and the gap narrows.
  set ios: 60
  set android: 39
```

```dragon
chart People on the way to buying [shape: funnel]

item visit as Visited the shop [color: blue]
item view as Viewed a product [color: violet]
item buy as Bought [color: green]

step Visit
  say 10,000 people visited the shop site.
  set visit: 10000

step View a product
  say 4,200 people went on to a product page, and 5,800 left without seeing one.
  set view: 4200

step Buy
  say 380 people bought.
  set buy: 380

step Look back
  say Of the 10,000 visitors, 3.8% bought in the end.
```

```dragon
chart Devices of 1,000 people [shape: dots, unit: 10]

item i as iPhone
item a as Android
item w as Windows
item m as Mac

step iPhone
  say 412 people use an iPhone most, which makes 41 dots.
  set i: 412

step Android
  say 287 people use Android, the second most after iPhone.
  set a: 287

step Windows and Mac
  say 158 people use a Windows computer and 93 use a Mac.
  set w: 158
  set m: 93

step None of them
  say The 50 people who use none of them stay grey in the box of the whole.
  set none: 50
```

```dragon
chart A bakery's sales over one week (yen) [shape: line]

item shop as Counter [color: amber]
item online as Online [color: blue]

step Mon
  say The week starts with 42,000 yen at the counter and 12,000 yen online.
  set shop: 42000
  set online: 12000

step Tue
  say On a rainy Tuesday the counter drops to 38,000 yen, and online grows to 15,000 yen.
  set shop: 38000
  set online: 15000

step Wed
  say The counter comes back to 45,000 yen.
  set shop: 45000
```

```dragon
chart Support requests by channel [shape: bar]

item mail as Email [color: blue]
item chat as Chat [color: green]
item phone as Phone [color: amber]

step April
  say Most requests come by email.
  set mail: 120
  set phone: 64

step May
  say Chat opens, and phone requests drop.
  set mail: 104
  set chat: 38
  set phone: 58
```

Use `unit` to label values on a vertical column chart, for example `[shape: column, unit: cups]`.

## The same diagram in JSON

This short JSON draws the [chart example in the cheatsheet](../cheatsheet.md#chart).

```json
{
  "kind": "chart",
  "title": "Share by OS",
  "steps": [
    {
      "title": "2024",
      "say": "Android has the larger share.",
      "set": {
        "ios": 40,
        "android": 58
      }
    }
  ],
  "shape": "bar",
  "unit": "%",
  "items": [
    {
      "id": "ios",
      "name": "iOS"
    },
    {
      "id": "android",
      "name": "Android"
    }
  ]
}
```
