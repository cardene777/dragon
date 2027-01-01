# dragon

> Animated diagrams that people and AI write in a plain notation.

[日本語](README.ja.md)

<p>
<a href="CHANGELOG.md"><img src="docs/readme/badges/npm.svg" alt="npm version"></a>
<a href="LICENSE"><img src="docs/readme/badges/license.svg" alt="license MIT"></a>
<a href="https://cardene777.github.io/dragon/"><img src="docs/readme/badges/catalog.svg" alt="catalog"></a>
</p>

<picture>
<source media="(prefers-color-scheme: dark)" srcset="docs/readme/hero-dark.png">
<img src="docs/readme/hero.png" alt="Six example diagrams in two rows: architecture, flow, sequence, donut chart, tree, and Gantt chart">
</picture>

On a page the diagram opens still, and selecting an item highlights its connections in order.
Videos and GIFs play one step at a time.
A tree diagram shows how an organization, a site map, or a Merkle tree branches from parent to child.

dragon turns a short text file into a diagram that plays one step at a time.
It draws boxes, the lines between them, and what travels along those lines.
Each step moves the story forward.
People and AI write the same dragon notation, and the notation converts to and from a JSON source.
The same source plays on a web page and exports to MP4, GIF, HTML, PNG, and SVG.

The catalog at <https://cardene777.github.io/dragon/> shows every kind of diagram, with an editor that plays what you type.

## Why dragon

| | mermaid | dragon |
|---|---|---|
| What you get | A still picture | A diagram that plays step by step. Lines light up, chips travel, and values change |
| Look | A theme picked per diagram | One table of colors, sizes, and spacing that every kind reads |
| Export | SVG, PNG, and PDF through mermaid-cli | MP4, GIF, HTML, and PNG through `dragon export` |
| Writing with AI | Parse errors when the diagram renders | `dragon check` points to the line and column, and a skill teaches the notation to AI agents |
| On GitHub | Drawn from a `mermaid` code block | Shown as an exported picture, and plays on any page with one script line |

## The idea

dragon builds diagrams out of blocks, the way Lego builds models out of bricks.
Every kind of diagram is assembled from blocks of fixed shapes, so all of them share one look.

| Block | What it is | Examples |
|---|---|---|
| Core blocks | Blocks that two or more diagram kinds share | box (`box`), step (`step`), color, icon |
| Kind blocks | Blocks that only one diagram kind uses | the lifeline of a sequence diagram, the group of an architecture diagram (`group`) |
| Connector blocks | Blocks that join two blocks | the edge (`->`), the merge of a Git branch diagram |

A diagram is blocks put together.
A diagram kind only decides how its blocks are laid out and which connections it accepts.
Colors, text sizes, and spacing live in one table that every block reads, so every diagram looks consistent.

You can also add your own blocks in your own project.
Start from a box, a line, or an icon, change its shape and color role, and write it as plain data ([Add your own blocks](https://github.com/cardene777/dragon/blob/main/packages/dragon/README.md#add-your-own-blocks)).
To add a diagram kind or a new base block, open a pull request to this repository or work in a fork.

dragon also aims to be as easy as mermaid to write, and to show the diagram right away.

- Short to write. The diagram kind and one `A -> B: name` line make a diagram, and the names on the lines become boxes.
- One script line. Add one script line and the notation to a page, and the notation becomes a diagram that plays.
- Fast for AI to write. AI writes the same notation as people and fixes the line and column that the parser's error messages point to. JSON stays as the source and converts to and from the notation.
- Light and fast. A page loads only the blocks its diagrams use.

The notation is modeled on mermaid, but it is not compatible with mermaid.
It drops hard-to-read forms such as `-->|text|`, and the first English word of each line says what the line is.

## Install

```sh
npm install @cardenelabs/dragon
```

## Write diagrams with AI

The dragon skill teaches an AI agent to write diagrams in the dragon notation.
The agent checks each diagram with `dragon check` and fixes it until it reads.
In Claude Code, add this repository as a plugin marketplace and install the plugin.

```text
/plugin marketplace add cardene777/dragon
/plugin install dragon@dragon
```

The plugin has three skills.

| Skill | What it does |
|---|---|
| `dragon` | Draws a diagram or a page of diagrams from your words |
| `convert` | Rewrites Mermaid, HTML, or a picture as notation, and turns notation into HTML, JSON, an image, or a video |
| `html` | Writes diagrams and pages with HTML tags only |

For another AI agent, copy the three directories in `plugins/dragon/skills` of this repository to where that agent reads skills.
The agent starts from `SKILL.md` and reads only the reference file for the kind of diagram it draws.
The plugin version matches the npm version of `@cardenelabs/dragon`, and the skill checks the installed version with `dragon --version`.

## A first diagram

```dragon
sequence

browser -> app: GET /login
app -> browser: Return the sign-in page
```

The diagram kind and lines that join boxes with `->` are enough to make a diagram.
The names on the lines become boxes, and each line becomes one step, lit in the order written.
Add `box` and `step` lines when a box needs a display name or a caption, or a step needs a title and a body.

```dragon
sequence Ask to sign in

box browser as User's browser [note: operated by the user, color: slate]
box app as App [note: asks for sign-in, color: blue]

step Press sign in
  say The user presses the app's sign-in button.
  browser -> app: GET /login
```

Paste it into the editor on the catalog to watch it play.
To show it on your own page, put one script line on the page and the notation in a `<pre class="dragon">` block.
The block turns into a diagram that plays (see [Show it with one script line](packages/dragon/README.md#show-it-with-one-script-line)).
To draw it from code, parse it with `parseNotation` and pass the result to `mountDiagram` (see [Put it on a page](packages/dragon/README.md#put-it-on-a-page)).

## Diagram kinds

### Structure

| Kind | What it shows |
|---|---|
| [Architecture diagram](packages/dragon/examples/quick-start.en.md#architecture-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/architecture-dark.png"><img src="docs/readme/kinds/architecture.png" alt="Architecture diagram" width="260"></picture> | Shows the parts of a system and what flows between them. |
| [Money flow](packages/dragon/examples/quick-start.en.md#money-flow)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/pipe-dark.png"><img src="docs/readme/kinds/pipe.png" alt="Money flow" width="260"></picture> | Shows how much money or how many tokens move, from where to where. |
| [Layer diagram](packages/dragon/examples/quick-start.en.md#layer-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/layers-dark.png"><img src="docs/readme/kinds/layers.png" alt="Layer diagram" width="260"></picture> | Stacks the layers of a system, each held up by the one below. |

### Process

| Kind | What it shows |
|---|---|
| [Flowchart](packages/dragon/examples/quick-start.en.md#flowchart)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/flow-dark.png"><img src="docs/readme/kinds/flow.png" alt="Flowchart" width="260"></picture> | Shows a procedure that branches on questions and answers. |
| [Sequence diagram](packages/dragon/examples/quick-start.en.md#sequence-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/sequence-dark.png"><img src="docs/readme/kinds/sequence.png" alt="Sequence diagram" width="260"></picture> | Shows who asks whom for what, and what comes back, from top to bottom. |
| [State diagram](packages/dragon/examples/quick-start.en.md#state-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/state-dark.png"><img src="docs/readme/kinds/state.png" alt="State diagram" width="260"></picture> | Shows which states one thing moves through. |
| [Step diagram](packages/dragon/examples/quick-start.en.md#step-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/steps-dark.png"><img src="docs/readme/kinds/steps.png" alt="Step diagram" width="260"></picture> | Shows a procedure as one path from start to finish. |
| [Cycle diagram](packages/dragon/examples/quick-start.en.md#cycle-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/cycle-dark.png"><img src="docs/readme/kinds/cycle.png" alt="Cycle diagram" width="260"></picture> | Shows work or seasons that repeat, as a loop. |
| [Git branch diagram](packages/dragon/examples/quick-start.en.md#git-branch-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/git-dark.png"><img src="docs/readme/kinds/git.png" alt="Git branch diagram" width="260"></picture> | Shows the commits on each branch and the order they are merged. |

### Relations

| Kind | What it shows |
|---|---|
| [ER diagram](packages/dragon/examples/quick-start.en.md#er-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/er-dark.png"><img src="docs/readme/kinds/er.png" alt="ER diagram" width="260"></picture> | Shows which columns join one table to another. |
| [Mind map](packages/dragon/examples/quick-start.en.md#mind-map)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/mind-dark.png"><img src="docs/readme/kinds/mind.png" alt="Mind map" width="260"></picture> | Spreads ideas out as branches from one word. |
| [Tree diagram](packages/dragon/examples/quick-start.en.md#tree-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/tree-dark.png"><img src="docs/readme/kinds/tree.png" alt="Tree diagram" width="260"></picture> | Shows things that branch from parent to child, from top to bottom. |
| [Mapping diagram](packages/dragon/examples/quick-start.en.md#mapping-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/match-dark.png"><img src="docs/readme/kinds/match.png" alt="Mapping diagram" width="260"></picture> | Joins each thing on the left to its match on the right. |
| [Network diagram](packages/dragon/examples/quick-start.en.md#network-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/net-dark.png"><img src="docs/readme/kinds/net.png" alt="Network diagram" width="260"></picture> | Shows how things are connected and how strongly. |

### Time and numbers

| Kind | What it shows |
|---|---|
| [Chart](packages/dragon/examples/quick-start.en.md#chart)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/chart-dark.png"><img src="docs/readme/kinds/chart.png" alt="Chart" width="260"></picture> | Compares numbers with bars, lines, donuts, funnels, waterfalls, or dots. |
| [Timeline](packages/dragon/examples/quick-start.en.md#timeline)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/time-dark.png"><img src="docs/readme/kinds/time.png" alt="Timeline" width="260"></picture> | Places what happened when along a line of time. |
| [Gantt chart](packages/dragon/examples/quick-start.en.md#gantt-chart)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/plan-dark.png"><img src="docs/readme/kinds/plan.png" alt="Gantt chart" width="260"></picture> | Lays out when each task starts and ends over the dates. |
| [Sankey diagram](packages/dragon/examples/quick-start.en.md#sankey-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/sankey-dark.png"><img src="docs/readme/kinds/sankey.png" alt="Sankey diagram" width="260"></picture> | Shows how a whole splits and where each share goes. |
| [Formula](packages/dragon/examples/quick-start.en.md#formula)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/sum-dark.png"><img src="docs/readme/kinds/sum.png" alt="Formula" width="260"></picture> | Lines up what is added and taken away, up to the answer. |
| [Gauge](packages/dragon/examples/quick-start.en.md#gauge)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/scale-dark.png"><img src="docs/readme/kinds/scale.png" alt="Gauge" width="260"></picture> | Shows on a scale whether the current value is too low or just right. |
| [Heat map](packages/dragon/examples/quick-start.en.md#heat-map)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/heat-dark.png"><img src="docs/readme/kinds/heat.png" alt="Heat map" width="260"></picture> | Shows busy times and places, with deeper color where there is more. |
| [Key figures](packages/dragon/examples/quick-start.en.md#key-figures)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/stat-dark.png"><img src="docs/readme/kinds/stat.png" alt="Key figures" width="260"></picture> | Puts the numbers that matter on large cards. |

### Comparison

| Kind | What it shows |
|---|---|
| [Decision table](packages/dragon/examples/quick-start.en.md#decision-table)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/judge-dark.png"><img src="docs/readme/kinds/judge.png" alt="Decision table" width="260"></picture> | Checks the conditions one by one and decides pass or fail. |
| [Quadrant matrix](packages/dragon/examples/quick-start.en.md#quadrant-matrix)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/matrix-dark.png"><img src="docs/readme/kinds/matrix.png" alt="Quadrant matrix" width="260"></picture> | Sorts things by two axes and shows where each one falls. |
| [Before and after](packages/dragon/examples/quick-start.en.md#before-and-after)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/compare-dark.png"><img src="docs/readme/kinds/compare.png" alt="Before and after" width="260"></picture> | Compares before and after, or two options, row by row. |
| [Comparison table](packages/dragon/examples/quick-start.en.md#comparison-table)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/table-dark.png"><img src="docs/readme/kinds/table.png" alt="Comparison table" width="260"></picture> | Puts the candidates in columns and compares them row by row. |
| [Venn diagram](packages/dragon/examples/quick-start.en.md#venn-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/venn-dark.png"><img src="docs/readme/kinds/venn.png" alt="Venn diagram" width="260"></picture> | Shows how groups overlap and how many are in each part. |
| [Contrast diagram](packages/dragon/examples/quick-start.en.md#contrast-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/pairs-dark.png"><img src="docs/readme/kinds/pairs.png" alt="Contrast diagram" width="260"></picture> | Lines up the parts of two systems one to one. |

### Parts and roles

| Kind | What it shows |
|---|---|
| [Assignment board](packages/dragon/examples/quick-start.en.md#assignment-board)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/lineup-dark.png"><img src="docs/readme/kinds/lineup.png" alt="Assignment board" width="260"></picture> | Shows in lanes who handles what and how far it has moved. |
| [Handover diagram](packages/dragon/examples/quick-start.en.md#handover-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/cards-dark.png"><img src="docs/readme/kinds/cards.png" alt="Handover diagram" width="260"></picture> | Shows cards or tickets passing from hand to hand. |
| [Nested diagram](packages/dragon/examples/quick-start.en.md#nested-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/nest-dark.png"><img src="docs/readme/kinds/nest.png" alt="Nested diagram" width="260"></picture> | Shows smaller scopes inside larger ones. |
| [Breakdown](packages/dragon/examples/quick-start.en.md#breakdown)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/parts-dark.png"><img src="docs/readme/kinds/parts.png" alt="Breakdown" width="260"></picture> | Splits a code or a sentence and shows what each part means. |
| [Allocation diagram](packages/dragon/examples/quick-start.en.md#allocation-diagram)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/stock-dark.png"><img src="docs/readme/kinds/stock.png" alt="Allocation diagram" width="260"></picture> | Shows how much of what you have goes to whom. |
| [Simulation](packages/dragon/examples/quick-start.en.md#simulation)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/try-dark.png"><img src="docs/readme/kinds/try.png" alt="Simulation" width="260"></picture> | Type a value, press a button, and see how the result changes. |
| [Checkout trial](packages/dragon/examples/quick-start.en.md#checkout-trial)<br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/kinds/checkout-dark.png"><img src="docs/readme/kinds/checkout.png" alt="Checkout trial" width="260"></picture> | Change the quantity and the delivery, and try the payment to the end. |


## What it does

| Part | What it is |
|---|---|
| Source | JSON with a skeleton of kind, title, and steps, and a field for each block name (`blocks`). It carries a format version, and older versions are converted when read |
| Notation | The dragon notation. The first English word of each line decides its kind. It converts to and from JSON, and names and text can be in any language |
| Renderer | Draws the source on a page and plays it one step at a time |
| Diagram kinds | 35 kinds, grouped in the list above. |
| Export | The `dragon export` command writes MP4, GIF, HTML, PNG, and SVG from the same source |
| HTML form | A diagram can also be written in HTML, one element per notation line, such as `<dg-sequence>` and `<dg-box>`. The `dragon convert` command turns notation and Markdown pages into HTML and back |

## Notation

Every line follows these four rules.

1. The first English word of a line decides its kind. Only arrow lines start with a box id
2. A colon separates a key from its value, and attributes go inside `[ ]`, separated by `,`
3. Names and text with spaces go at the end of the line or before `[`. Wrap only values that contain `,` or `]` and names that contain `[` in `"`
4. The only nesting is `group … end` and the scene's `scene … end`. A step runs until the next `step`, and indentation is for reading. Only the lines that continue a `say` must be indented deeper than `say`

The [notation guide](packages/dragon/examples/quick-start.en.md) has every line form, and a section for each kind of diagram.
A simulation with `[shape: scenes]` on its first line lets the reader pick a scene.
It then draws only that scene's exchanges in order and shows its answer ([how to write it](packages/dragon/examples/quick-start.en.md#scenes-look-of-a-simulation)).
A full example of each kind is in [`packages/dragon/examples`](packages/dragon/examples).

### Layout and details on press

Layout is automatic. Use `row` and `gap` to set the order and spacing of boxes.
Use `about` and `info` to add information that opens when a reader presses a part.

```dragon
architecture Deliver an order
box app as Order page
box ware as Warehouse
row app, ware
gap across 110
about ware: Prepares the goods for each order.
info ware Built with: PostgreSQL
step Send the order
  app -> ware: order
```

### Short JSON

Leave out `version` and write the boxes and the lines in each step.

```json
{
  "kind": "architecture",
  "title": "Deliver an order",
  "boxes": [{"id": "app", "name": "Order page"}, {"id": "ware", "name": "Warehouse"}],
  "steps": [{"title": "Send the order", "lines": [{"from": "app", "to": "ware", "text": "order"}]}]
}
```


## Documentation

| Read | For |
|---|---|
| [`packages/dragon/README.md`](packages/dragon/README.md) | Putting a diagram on a page, writing it in HTML, embedding it in other tools, loading diagram kinds on demand, adding your own blocks, and exporting |
| [Notation guide](packages/dragon/examples/quick-start.en.md) | Every line form, attribute, and diagram kind |
| [`CHANGELOG.md`](CHANGELOG.md) | What changed in each version, and how to rewrite diagrams written for older versions |

## Contributing

Issues and pull requests are welcome.
See [`CONTRIBUTING.md`](CONTRIBUTING.md) for how to build, test, and send a change.

## License

MIT
