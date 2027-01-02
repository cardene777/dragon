---
name: dragon
description: Draw diagrams that play step by step in the dragon notation (@cardenelabs/dragon), and build one HTML page that answers a topic's questions with several diagrams. Use when the user asks for a diagram, a flow, a sequence diagram, an architecture or system diagram, a state machine, a git history (merge, rebase), a timeline, a tree such as a Merkle tree, a pipeline or token flow between contracts, a lineup of queues or bids, cases checked against rules, an explainer page or report made of several diagrams, or an interactive diagram readers can try, when the user wants to define blocks of their own or add one to dragon's shared block collection with a pull request, or when the user mentions dragon or `.dragon` files.
---

# dragon

dragon (`@cardenelabs/dragon`) draws diagrams from notation or short JSON and can play them one step at a time. Read only the references the task needs. Use each kind's examples to choose field names.

| Notation | Short JSON |
|---|---|
| `word id as name [attributes]` | Plural array such as `boxes`, `items`, or `terms`. Use the same attribute names inside each object. |
| `word id: value` | A map from ids to values under the word, such as `"set": { "count": 40 }`. |
| `a -> b: text [attributes]` | A `lines` entry with `from`, `to`, `text`, and any attributes. |
| `word value` | A field such as `now`, `code`, `range`, or `scale`. |
| Head-line `[attributes]` | Top-level fields such as `"shape": "bar"` or `"unit": "%"`. |

Rows can contain numbers, strings, or booleans. For named items, a string supplies both the name and the id; either field can fill in for the other. When all content belongs to one step, place its fields at the top level and omit `steps`. When `steps` is present, a flow's top-level `lines` are unused paths. A step can omit `say`. Run `dragon schema <kind>` for the fields and `dragon check <file.json>` to locate errors by JSON path.

## 1. Check the setup

```sh
dragon --version
# without a global install
npx @cardenelabs/dragon --version
```

- This plugin has the same version as the npm package `@cardenelabs/dragon`. The plugin version is the `version` field of `.claude-plugin/plugin.json`, two directories above this skill's directory.
- If the command is missing, prints an older version than the plugin, or does not know `dragon check`, follow [setup](references/setup.md) first.
- Take version numbers from the command or the manifest. Never write one from memory.

## 2. Pick the kind

1. Read [cheatsheet](references/cheatsheet.md) first. It has the smallest form of every kind and part on one page.
2. Split the topic into the questions a reader asks: how it works, what passes and what is blocked, what differs between cases, how one case goes, how much.
3. Look up each question's type in [plan](references/plan.md), and pick 2 to 4 figures for each question with the parts that help: `[note: pop]` cards, scenes, decision tables, gauges. When the user asks for one diagram, the plan is that one figure.
4. Write the plan down before the first figure: each question, and one line per figure saying what it shows. The plan changes with the topic, so do not reach for the same kinds every time.
5. Write the figures one at a time (steps 3 to 6). Open the kind’s reference when the cheatsheet is not enough.

| Group | Kind | Question |
| --- | --- | --- |
| Structure | [`architecture`](references/kinds/architecture.md) | Which parts make up the system, and what passes between them? |
| | [`pipe`](references/kinds/pipe.md) | Where does money or another balance flow, and which calls cause it? |
| | [`layers`](references/kinds/layers.md) | What does each layer rely on below it? |
| Process | [`flow`](references/kinds/flow.md) | Which path does a decision lead to? |
| | [`sequence`](references/kinds/sequence.md) | Who sends what to whom, and in what order? |
| | [`state`](references/kinds/state.md) | Which events move something from one state to another? |
| | [`steps`](references/kinds/steps.md) | What should I do first, next, and last? |
| | [`cycle`](references/kinds/cycle.md) | Which steps repeat, and where does the next round begin? |
| | [`git`](references/kinds/git.md) | How do commits and branches diverge, merge, or move? |
| Relations | [`er`](references/kinds/er.md) | Which tables and fields refer to one another? |
| | [`mind`](references/kinds/mind.md) | Which ideas grow out of a main idea? |
| | [`tree`](references/kinds/tree.md) | Which children belong to each parent? |
| | [`match`](references/kinds/match.md) | Which items on one side match which items on the other? |
| | [`net`](references/kinds/net.md) | What is connected, and how strong are the connections? |
| Time and numbers | [`chart`](references/kinds/chart.md) | How do the values compare, change, or divide the whole? |
| | [`time`](references/kinds/time.md) | When did events happen, and how far apart were they? |
| | [`plan`](references/kinds/plan.md) | When does each task start and finish, and what does it depend on? |
| | [`sankey`](references/kinds/sankey.md) | How much moves from each source to each destination? |
| | [`sum`](references/kinds/sum.md) | Which amounts and operations produce the result? |
| | [`scale`](references/kinds/scale.md) | Where does a value sit against its target or range? |
| | [`heat`](references/kinds/heat.md) | Where or when is there more of something? |
| | [`stat`](references/kinds/stat.md) | Which key numbers should the reader see first? |
| Comparison | [`judge`](references/kinds/judge.md) | Which cases meet each rule, and what is the result? |
| | [`matrix`](references/kinds/matrix.md) | Where do items sit against two measures? |
| | [`compare`](references/kinds/compare.md) | What changed or differs between two options, row by row? |
| | [`table`](references/kinds/table.md) | How do several candidates compare across the same rows? |
| | [`venn`](references/kinds/venn.md) | Which items belong to each set and to their overlaps? |
| | [`pairs`](references/kinds/pairs.md) | Which parts correspond, and what differs between them? |
| Parts and roles | [`lineup`](references/kinds/lineup.md) | What sits in each lane or layer, and how does it move? |
| | [`cards`](references/kinds/cards.md) | Who holds each card before and after a handoff? |
| | [`nest`](references/kinds/nest.md) | Which smaller scopes belong inside which larger ones? |
| | [`parts`](references/kinds/parts.md) | What does each part of a code, term, or label mean? |
| | [`stock`](references/kinds/stock.md) | What is available, what was used, and what remains? |
| | [`try`](references/kinds/try.md) | What happens when a reader changes an input and tries it? |
| | [`checkout`](references/kinds/checkout.md) | How does a purchase move from selection to payment and receipt? |

When no kind fits, describe what the figure must show. Combine kinds or write it in the closest kind and add blocks (step 8). Run `dragon check` and `dragon check --layout`, then use `dragon export` and show what could not be drawn, so the user decides whether to open an issue for a new kind.
Mermaid syntax (`graph TD`, `participant`, `-->|text|`) is not dragon notation. Do not convert it line by line. The [convert skill](../convert/SKILL.md) rewrites Mermaid, HTML, and pictures of diagrams.

## 3. Write the diagram

- Write explanations with `step` and `say`. Group actions the reader should notice together (a call and its check, a transfer and its event) into one step.
- `say` is one or two sentences that tell what happens and why it matters. Do not repeat the line label.
- `step <title>` names the action in a few words.
- Keep a diagram to about 3 to 12 steps. Split a longer story into two diagrams.
- Declare every box: `box <id> as <name> [note: <caption>]`. Keep ids short ASCII words and put the shown text in the name.
- Write `about <id>: <text>` before the first step for the explanation that opens when a reader presses that item.
- Use `row`, `gap`, `size`, `via` and the other [placement options](references/notation.md) when automatic placement needs adjustment.

```dragon
sequence Fetch the order list
box browser as Browser [note: opens the order screen, icon: globe]
box api as API server [note: returns the list, color: blue, icon: server]
box db as Order DB [color: violet, icon: db]
step Ask for the list
  say The browser asks the API server for the user's orders.
  browser -> api: GET /orders
step Read and return
  say The API server reads the rows and returns them as JSON with 200 OK.
  api -> db: SELECT orders
  db -> api: 12 rows [side: below]
  api -> browser: 200 OK [side: below]
```

For a small diagram with one line per step or a quick draft, the short form works only for `sequence`, `architecture` and `state`: no `box`, `step` or `say` lines, and each `a -> b: text` line becomes a box pair and one step.

```dragon
sequence
browser -> app: GET /login
app -> browser: Return the sign-in page
```

## 4. Write the text in the user's language

Write the text inside the diagram (title, box names, labels, notes, strip fields, `say`) in the same language as the request. The notation keywords stay English: kind words, `box`, `as`, `step`, `say`, attribute keys such as `note:`, color roles and icon names.

```dragon
sequence ログインを頼む
box browser as ブラウザ [note: 利用者が操作する, color: slate]
box app as アプリ [note: ログインを求める, color: blue]
step ログインを押す
  say 利用者がアプリのログインのボタンを押す。
  browser -> app: GET /login
```

## 5. Check and fix

```sh
dragon check order.dragon
dragon check README.md docs/flow.md
cat order.dragon | dragon check -
dragon check --json order.dragon
```

- It takes `.dragon` files, `.md` and `.markdown` files (only the ` ```dragon ` fences are checked, and the line numbers point into the original file), or `-` for stdin.
- Each problem is one line on stdout: `<file>:<line>:<column> error <message>` or `<file>:<line>:<column> warning <message>`.
- `--json` prints an array of `{ file, line, column, severity, message }`. `--lang ja|en` picks the message language (default `en`).
- Exit code: `0` when there is no error (warnings allowed), `1` when there is an error, `2` for a usage error (no file, a missing file, an unsupported extension).

1. Read the first `error` line. Go to that line and column and fix what the message says.
2. Re-run `dragon check`. One fix can clear several lines, so do not batch blind edits.
3. When only `warning` lines are left, read them. A warning about two similar box names (`apq differs from app by one character`) means two boxes will be drawn. Fix it when it is a typo. Keep it when the two boxes are really different.
4. Stop when the command exits `0` and every warning is understood.

In code, `parseNotation(text, { lang: "en" })` returns the same problems: `errors` (each with `line`, `column`, `message`) and `notices` for the warnings.

## 6. Check the layout and look at it

Once the notation passes, check for overlapping numbers, close parallel lines, and labels that stick out. Look at the result at widths of 728px and 390px.

```sh
dragon check --layout order.dragon
dragon export order.dragon --format html --out shots
npx playwright-core screenshot --viewport-size 728,900 --full-page shots/order.html shots/order-728.png
npx playwright-core screenshot --viewport-size 390,900 --full-page shots/order.html shots/order-390.png
```

1. Each break is a `warning` line that names the step and the two parts, for example `order.dragon:18:1 warning Step 3: Step number 2 and step number 3 are too close`.
2. Fix what the notation can fix (reorder the boxes, shorten names, use a plain box), one break at a time, and run `dragon check --layout` again. [layout](references/layout.md) lists the kinds and the fixes.
3. Look at both screenshots, which show the player as a reader sees it on a wide screen and on a phone. Fix breaks, text that sticks out of its box, and thin explanations (a `say` that repeats the line label, a figure that answers no question of the plan) before you hand them over. Take the narrow picture from the HTML: the PNG export is the same picture at any `--width`.
4. Report every break left in your reply by its step number and the parts it names. Do not say the diagram has no breaks unless the command printed none.
5. Attach the step where a break shows: `dragon export order.dragon --format png --step 3`. Exporting and screenshots need Chromium (`playwright-core`, see [setup](references/setup.md)); when it is not installed, report in words only.

## 7. Show it

When the plan has several figures, put them on one HTML page. Use Markdown with `layout: guide`, one `###` per question and `####` for its parts in the side menu. Run `dragon export page.md` to write `page.html`. Check with `dragon check --layout page.md` and take screenshots at 728px and 390px. See [page](references/page.md).

| Destination | How |
|---|---|
| A docs site or HTML page that runs scripts | One `<script type="module">` line, plus a `<pre class="dragon">` block or a Markdown ` ```dragon ` fence |
| A GitHub README or anywhere scripts do not run | Keep the notation in a `.dragon` file, export an image with `dragon export <file> --format gif` (or `png`), and embed the image |
| An app | `npm install @cardenelabs/dragon`, then `parseNotation` and `renderDiagram`, or the player `mountDiagram` |
| A tool or page that wants the diagram with its bar (Code, Editor, Copy, Export) | One of four ways: `data-header` on the script block, `mountDragon`, `<dragon-diagram>`, or an iframe from `embedUrl`. See [embed](references/embed.md) |
| A report or explainer page that shows the last step as one picture | `data-still` on the `<pre class="dragon">` block, then `dragon embed page.html`, which draws it as an SVG with no player. See [embed](references/embed.md) |
| A file that opens offline | `dragon embed page.html` |
| A report written as one HTML file | Write the diagrams as `<dg-<kind>>` elements and the page as `<dragon-page>`, or turn notation and Markdown into them with `dragon convert`. See the [html skill](../html/SKILL.md) |
| Many diagrams split into pages and tabs rather than questions | Write it in Markdown (`#` title, `##` groups, `###` items, `####` tabs) with `layout: sidebar` or `layout: tabs` at the top, and run `dragon export notes.md`. See the package README |

Keep the `.dragon` file next to any exported image so the diagram can be edited and exported again.

## 8. When no block fits

If the explanation needs another box, line or icon, see [blocks](references/blocks.md) to define, use, or share a block, or to ask for a new diagram kind.

## Contents other skills follow

In `musubi.json`, `notation`, `cheatsheet`, `plan`, `page`, `embed`, `layout`, `blocks`, and `setup` point to the linked references. The examples are `example-library-loans` and `example-support-desk`. The kind entries point to step 2: `architecture`, `cards`, `chart`, `checkout`, `cycle`, `er`, `flow`, `git`, `judge`, `lineup`, `matrix`, `mind`, `pairs`, `pipe`, `sankey`, `sequence`, `state`, `stock`, `time`, `tree`, `try`, `venn`, `compare`, `heat`, `layers`, `match`, `nest`, `net`, `parts`, `kind-plan`, `scale`, `stat`, `steps`, `sum`, `table`.

## Common mistakes

- Declarations (`box`, `group`, `strip`, `branch`, `scale`, `row`, `item`, `hold`, ...) after the first `step`. Write them before it.
- Lines, `act`, `note` or `set` before the first `step` in a diagram that has steps. Only state and flowcharts take lines there, as dotted paths not taken.
- An id on a line that no `box` line declares, in a diagram that declares boxes.
- An arrow other than `->`. `=>`, `-->` and `->>` make the line unreadable.
- An attribute value with `,` or `]` not wrapped in `"`. Write `[tag: "#42, #43"]`.
- Leaving out `say` where the kind needs a step body. Static figures such as `table` can omit `say` and `step`.
- Lines that continue a `say` not indented deeper than `say`.
- A color role or icon name that does not exist. See the tables in [notation](references/notation.md).
