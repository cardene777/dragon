# Notation shared by every kind

This file covers the syntax every kind shares. The lines that only one kind takes are in that kind's file under `references/kinds/`.
The smallest form of every kind and part, on one page, is in [cheatsheet](cheatsheet.md). Read it first when you plan the figures.
Back to the workflow: [SKILL.md](../SKILL.md).

## Describing a part

See [Text that opens on press](#text-that-opens-on-press) for `about`, `info`, and where the panel opens.

## The four rules

1. The first English word of a line decides what the line is. Only arrow lines start with a box id (`a -> b`).
2. A colon separates a key from its value. Attributes go in `[ ]` at the end of the line, separated by `,`.
3. Names and text with spaces go at the end of the line or before `[`. Quote attributes containing a separator or `]`, and names containing `[`. A comma between a digit and exactly three digits is part of the attribute value. In rows of values, a comma followed by a space takes priority when it gives the declared number of columns.
4. The only nesting is `group ... end` (and `block ... end` in definitions). A step runs until the next `step`. Indentation is for reading, except that lines continuing a `say` must be indented deeper than `say`.

## Order of a file

| Part | Lines | Where |
|---|---|---|
| Head | `<kind> <title> [view: fixed]` | First line. Comments may come before it |
| Block definitions | `blocks 1`, `block +name ... end` | Right after the head, only when you add blocks ([blocks](blocks.md)) |
| Declarations | `box`, `group ... end`, `strip`, and the kind's own declarations | Before the first `step` |
| Steps | `step`, `say`, `code`, `source`, and what happens | From the first `step` to the end |

Lines starting with `//` and blank lines are not read.

## Head line

`<kind> <title>`. The 35 kinds are `architecture`, `pipe`, `layers`, `flow`, `sequence`, `state`, `steps`, `cycle`, `git`, `er`, `mind`, `tree`, `match`, `net`, `chart`, `time`, `plan`, `sankey`, `sum`, `scale`, `heat`, `stat`, `judge`, `matrix`, `compare`, `table`, `venn`, `pairs`, `lineup`, `cards`, `nest`, `parts`, `stock`, `try`, `checkout`.

- Only `sequence`, `architecture` and `state` can leave out the title. Write a title anyway unless it is a short-form draft.
- `chart` needs its shape on the head line: `chart <title> [shape: donut]`, `chart <title> [shape: bar]`, `chart <title> [shape: funnel]`, `chart <title> [shape: dots]`, `chart <title> [shape: column]`, `chart <title> [shape: waterfall]` or `chart <title> [shape: line]`. `lineup` can take `[shape: layers]` to draw its boxes as stacked layers, `[shape: stairs]` to set those layers as stairs with a scale of the time spent from the `[time: <length>]` of each box, or `[shape: stations]` to lay its lanes out as stops on one line ([lineup](kinds/lineup.md)), `venn` can take `[shape: dots]` to count with dots ([venn](kinds/venn.md)), `matrix` can take `[shape: scatter]` to plot scored items as dots, with `table: none` to leave out its table ([matrix](kinds/matrix.md)), and `cycle` can take `[shape: clock]` to set its steps on a clock dial by their `[time: <length>]`, with `turn: left` to turn it counterclockwise, or `[shape: band]` to run its steps left to right on a band per round ([cycle](kinds/cycle.md)), and `sankey` can take `[shape: rows]` to stack one full-width bar per step, split into the sections the lines so far have cut, or `[shape: treemap]` to cut one square of the whole into areas by amount ([sankey](kinds/sankey.md)), and `sequence` can take `[shape: pipe]` to draw its lifelines as pipes with the parts of the money flow ([sequence](kinds/sequence.md)). The supported `shape` values depend on the diagram kind, `chart` takes `unit` for values, and `venn` takes `unit` with `[shape: dots]` ([chart](kinds/chart.md)), only `matrix` with `[shape: scatter]` takes `table`, and only `cycle` with `[shape: clock]` takes `turn`.

For example, this heading labels vertical bars in yen.

```text
chart Sales [shape: column, unit: 円]
```

- `[view: fixed]` keeps the whole diagram still and moves only what is inside. `[view: follow]` moves the frame to where things happen and shows a small overview. Leave it out and dragon picks by text size.

## Boxes and groups

```text
box <id> as <name> [note: <caption>, color: <role>, icon: <icon>, link: <URL>, main]
group <id> as <name> [note: <note>, color: <role>, icon: <icon>]
  box ...
end
```

- An id has no spaces and none of `[ ] = :`. Keep ids short ASCII words (`api`, `srcPool`).
- Without `as <name>`, the id is the name.
- `[main]` highlights that box in the handwritten design. In an architecture diagram, highlight a box by writing the flag. Other diagrams that infer a highlight use the box reached by the last arrow. Colors still describe roles.
- `group` creates an enclosure in `architecture`, a column in `match`, a color group in `net`, or a band of boxes in a `try` stage. See each kind’s reference for its group attributes. To add boxes to an enclosure again later, open `group <id>` with the id only.
- `link` makes the box a link. Write a path starting with `/` or a URL starting with `http://` or `https://`.

## Lines

For `architecture`, leave the shape off for a left-to-right grid, or write `[shape: layers]` or `[shape: rooms]` on the head line. Write `[main]` on a link to thicken the link and its two box outlines. See [architecture](kinds/architecture.md).

```text
<from> -> <to>: <label> [carry: coin, tag: <text>, side: below, op: <number>]
```

- The label is optional. A label may contain `,`; it ends at `[` or the end of the line.
- A label made of words is drawn in the text font. A label with a code sign (`()`, `_`, `/`, `0x`, or a capital inside a word such as `sendRawTransaction`) or one that starts with a digit is drawn in the monospace font. To draw a command with no sign in the monospace font, wrap the whole label in backticks (`` `git rebase main` ``); the backticks are not drawn.
- `carry` selects what travels. Use any name accepted by `icon:`, including `mail`, `package`, `tabler:…` and `+custom`, or use `from` for the source box's icon, `coin` for money, and `none` for nothing. Set a default on the diagram's first line and override it on individual lines. A cycle return line carries only the value written on that line.
- The handwritten look draws the shaft and arrowhead when nothing is carried. The classic look keeps its original default carrier.
- `tag` writes a short value on a tag that travels along the line.
- `side` is `above`, `below`, `left` or `right`. Write it only when the automatic label place overlaps something, for example `[side: below]` on replies in a sequence diagram.
- `op` is the number of the operation that raised the line. Only lines of a `sequence` diagram take it, and the drawn line carries `data-op="<step>/<number>"`.
- In a `cycle`, use `shape: ring` to keep the ring, `shape: groups` to group boxes by stage, or `shape: center` to show the current task in a card. An earlier box can be reached by a return line, such as `sell -> shelf: Out of stock`. See [cycle](kinds/cycle.md) for the default layout and restrictions.
- `git`, `tree`, `time` and `pipe` give `->` their own meaning. Read the kind file.

## Steps

```text
step <title>
  say <one or two sentences>
  code <command shown for this step>
  source <name> [url: <URL>]
  <lines and actions that happen in this step>
```

- Write `say` for a step you want to narrate. Some kinds require it. `sequence`, `architecture` and `state` can use line labels instead. Static kinds such as `table`, `compare`, `layers` and `plan` can omit `say` and can have no explicit `step`. Check the kind’s reference for which lines go inside a step.
- For a longer body, write `say` alone and continue on lines indented deeper.
- `code` shows one command or call for the step. At most one per step.
- `source` lists a reference for the step. A step can have several. They appear as links in the step list that screen readers read.
- `act <id>: <action>` shows work done inside a box without a line.
- `note <id>: <text>` rewrites the caption under a box from this step on.

## Strip

```text
strip <title>: <field>, <field>, <field>
```

Declare a strip before the first step to show values that change over the steps. Inside a step, `set <field>: <value>` fills a field and `set <field> [tag: <text>]` adds a tag to it.
A strip can be declared in the kinds listed in the table below. In `chart`, `set <id>: <value>` is the value of an item instead.
In a handwritten `architecture` diagram, the same lines show changed fields on a receipt attached to the receiving box. See [architecture](kinds/architecture.md).
A strip value picks its font by the same rule as a line label. A value made of words, such as `refunded`, is drawn in the text font. A value with a code sign, one that starts with a digit, a word mixing lowercase letters and digits such as a hash (`8b04f71`, `tx3`), a value cut short with `…`, a version starting with `v` (`v2.4.0`), and a path with `/` between a letter and a digit (`m/44'/60'`) are drawn in the monospace font. To draw a name with no sign, such as a branch name, in the monospace font, wrap the whole value in backticks (`` set HEAD: `main` ``); the backticks are not drawn.

Use `about <id>: <text>` for a table row or chart series as well as a box or line.

## Attribute values

| Key | Values |
|---|---|
| `color` | `blue`, `amber`, `green`, `violet`, `rose`, `slate`, `coin` |
| `icon` | `app`, `block`, `bolt`, `box`, `branch`, `card`, `cart`, `chain`, `check`, `clock`, `cloud`, `code`, `db`, `doc`, `env`, `exe`, `flag`, `globe`, `idx`, `key`, `layers`, `lock`, `net`, `off`, `on`, `paint`, `pool`, `refresh`, `router`, `server`, `shield`, `sign`, `tree`, `truck`, `undo`, `user`, `x`, `yen`, a `+name` icon block, or `tabler:<name>` for a Tabler outline icon (for example `tabler:building-bridge-2`) |
| `carry` | `coin`, `none`, `from`, or any name accepted by `icon:` |
| `side` | `above`, `below`, `left`, `right` |
| `op` on a `sequence` line | a number |
| `view` | `fixed`, `follow` |
| `shape` on the `chart` head line | `donut`, `bar`, `column`, `funnel`, `dots`, `line`, `waterfall` |
| `shape` on the `lineup` head line | `layers`, `stations` or `stairs` |
| `shape` on the `venn` head line | `dots` |
| `shape` on the `matrix` head line | `scatter` |
| `shape` on the `cycle` head line | `ring`, `groups`, `center`, `clock`, `band` |
| `shape` on the `compare` head line | `side` |
| `shape` on the `architecture` head line | `layers`, `rooms` |
| `shape` on the `sequence` head line | `pipe` |
| `turn` on the `cycle` head line | `left` |
| `time` on a `cycle` box | a number other than 0 and `ms`, `s`, `min`, `h` or `d` |
| `time` on a `lineup` box with `[shape: stairs]` | a number of 0 or more and `ms`, `s`, `min`, `h` or `d` |
| `table` on the `matrix` head line | `none` |
| `reverse` on `axis` lines | `yes` |

Pick colors by meaning and keep them consistent in one diagram: for example `slate` for people and clients, `blue` for your system, `green` for focus, `rose` for failure, `amber` for waiting or money.
`lineup` takes no icons.
`tabler:<name>` works on box and group lines only, and the name must be one of the Tabler outline icons; `dragon check` names the closest one when it is not.

Wrap a value that contains `,` or `]` in `"`, and write `"` and `\` inside it as `\"` and `\\`.

In a Flowchart, State diagram, or Step diagram, use `color: blue` for a successful finish, `color: rose` for a stopped finish, and `color: amber` for waiting. Green marks the focus.

## Which line works in which kind

| Line or attribute | Kinds |
|---|---|
| `step`, `say`, `code`, `source` | all |
| `gist` | `pipe` |
| `box` | all except `try` (which declares its own parts), `chart` (which declares items), `er` (which declares tables), `mind` (which writes ideas) and `venn` (which declares sets) |
| `note` on boxes | all except `pipe`, `try`, `chart`, `er`, `mind`, `venn` and `sankey` (in `cards` it is the caption next to the column name) |
| `act`, `link`, `carry`, `->` lines between boxes | `architecture`, `flow`, `git`, `sequence`, `state`, `time`, `tree` |
| `link`, `carry`, `->` lines to the next step on the ring (no `act`) | `cycle` |
| `->` lines with the amount as the label (no `act`, `link`, `carry`, `tag` or `side`) | `sankey` |
| `item <id> as <name> in <column>, <column>`, `item <id> in <column>` to move, `delete <card>`, `refuse <card or column>: <reason>`, `mark` on boxes and cards, `->` calls from a column to a card (no `act`, `link`, `carry`, `tag` or `side`) | `cards` |
| `icon` | all except `lineup`, `try`, `chart`, `mind`, `venn`, `matrix`, `sankey` and `cards` |
| `color` on boxes | all except `pipe`, `try`, `chart`, `er`, `mind`, `venn`, `matrix` and `cards` |
| `strip` and `set` | Every kind except `try`, `pipe`, `chart`, `mind`, `er`, `matrix`, `venn`, `sankey` and `cards` |
| `choice` | `flow` |
| `idea` (with its own `color`) | `mind` |
| `axis`, `item`, `line <area>: <item>`, `line: <item>` (exactly four `box` lines as the areas) | `matrix` |
| `table`, `field`, `pick`, `set <table>.<field>`, `note <table>.<field>`, `carry` and `->` lines between linked fields | `er` |
| `item`, `set <id>: <count>`, `set <id> & <id>: <count>` and `set none: <count>` | `venn` |
| `group ... end` | `architecture`, `match`, `net`, `try` (stage) |

## The short form

Only `sequence`, `architecture` and `state` take the short form.

- The head line may be the kind word alone. The title becomes the kind word.
- With no `box` line, each name on a line becomes a box, in the order it first appears.
- With no `step` line, each line becomes one step, lit in the order written.
- A step without `say` uses the line label as its body. A line without a label uses the box names joined by an arrow.
- Once you write one `box` or `step` line, the full rules apply again: every id must be declared, and every line must sit under a step.

```dragon
state

start -> draft: create
draft -> review: submit
review -> published: approve
published -> finish
```

When a short-form diagram has two names that differ by one character, `dragon check` prints a `warning` and still draws two boxes. Fix it when it is a typo.

## A complete example

```dragon
architecture Send orders to the warehouse

group shop as Shop [note: takes orders, color: blue, icon: cart]
  box intake as Intake [note: takes the order, icon: app]
end

group warehouse as Warehouse [note: ships the goods, color: green, icon: box]
  box shipping as Shipping [note: ships the goods, icon: truck]
end

strip Order: Number, State

step Take the order
  say Intake checks the cart and gives the order a number.
  code POST /orders
  act intake: check the cart
  set Number: #42
  set State: taken

step Pass to shipping
  say
    Intake passes two order numbers to shipping in one message.
    Shipping sends the goods in the order the numbers arrive.
  intake -> shipping: OK to ship [tag: "#42, #43"]
  note shipping: 2 orders waiting
  set State: shipping
```

## Placing boxes

dragon places boxes and routes lines by itself. Write a diagram without any of these lines first, look at it, and add only what you want to change.

```dragon
architecture Take an order for shoes

box app as Order page [icon: smartphone]
box desk as Order desk [main, icon: server, size: 200x110]
box ware as Warehouse [icon: package]
box card as Card company [icon: credit-card]
box home as Customer [icon: map]

row app, desk, ware
row card, -, home
gap across 130, down 90

step Order
  say The order reaches the desk from the page.
  app -> desk: place an order
step Pay
  say The desk charges the card.
  desk -> card: charge [out: bottom, in: right]
step Ship
  say The warehouse boxes the shoes and ships them.
  desk -> ware: ask for shoes
  ware -> home: ship the shoes
```

| Write | Get |
|---|---|
| `row app, desk, ware` | One row of boxes. `-` leaves a gap. |
| `gap across 130, down 90` | The minimum space between boxes. |
| `[size: 200x110]` | The width and height of a box. |
| `desk -> card: charge [out: bottom, in: right]` | The side a line leaves from and the side it enters. |
| `[move: down 60]` | Moves only this box down by 60. `up`, `left`, and `right` work too. |
| `[pad: 40]` | The padding inside a region, on its `group` line. |
| `[via: left ware]` | Runs the line past the left of the named box. |
| `[side: above]` | The side of the line its name sits on. |
| `[along: 20%]` | Puts the name 20% of the way along the line. |

Write the same id in neighbouring cells of `row` to stretch a box over them (`row api, api, api`). When boxes or line names overlap because of these settings, `dragon check --layout` names the setting and a value that fits.

## Text that opens on press

Write `about` and `info` before the first `step`. In HTML, press a part to read its description and see its connections. The description stays with the source when you convert between notation and JSON.

```dragon
architecture How an order reaches the warehouse

box app as Order page [main, icon: smartphone]
box ware as Warehouse [icon: package]
box home as Customer [icon: tabler:home]

about app: The page where people pick shoes and press the order button.
info app Built with: Next.js, React
info app When it stops: New orders pause and a notice page appears.
about ware: Boxes the shoes and ships them the same day.
about app->ware: Passes the order number and the shoe size.
menu: below

step Tell
  app -> ware: new order
step Deliver
  ware -> home: ship the shoes
```

| Write | Get |
|---|---|
| `about app: The page where people pick shoes and press the order button.` | The text shown as the role when pressed. |
| `info app Built with: Next.js, React` | Adds a named entry. Values separated by `,` become tags. |
| `about app->ware: Passes the order number and the shoe size.` | Describes a line. Join the two ids with `->`. |
| `menu: below` | Opens below the diagram. |
| `menu: right` | Opens to the right of the diagram. |
| `menu: inside` | Opens over the diagram. |
| `menu: auto` | Opens to the right if it fits, and below otherwise. This is the default. |

Keep the diagram itself short, and put reasons, numbers, and exceptions here. Break the text into sentences. Each one is shown on its own line.

## Short JSON

When a program or a model produces the diagram, short JSON is easier to get right than the notation. Leave out `version`. Run `dragon schema <kind>` for every field that kind takes.

```json
{
  "kind": "architecture",
  "title": "How the shoes arrive",
  "boxes": [
    { "id": "app", "name": "Order page", "icon": "smartphone", "main": true },
    { "id": "ware", "name": "Warehouse", "icon": "package" },
    { "id": "home", "name": "Customer", "icon": "tabler:home" }
  ],
  "steps": [
    { "title": "Tell", "lines": [{ "from": "app", "to": "ware", "text": "new order" }] },
    { "title": "Deliver", "lines": [{ "from": "ware", "to": "home", "text": "ship the shoes" }] }
  ]
}
```

## Errors and warnings

Every error names a line and a column, and the message says what to write instead.
Examples of what the parser says.

```text
A line cannot start with foo. Start a line with group / end / box / ... or <id> -> <id>
Write group, box, strip, branch, scale, period, row, task, point and zoom before the first step
No box named c is declared
Step "A" needs a body (a say line)
There is no icon named serverr. The closest is server
color is one of blue / amber / green / violet / rose / slate / coin
```

The old notation (lines starting with `#` or `region`, or a Japanese kind word) is not read. The error shows the new form of that line.
