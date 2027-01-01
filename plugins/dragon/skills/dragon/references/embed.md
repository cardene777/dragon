# Embedding a diagram with the bar

Use this when the destination wants the diagram with its bar: Code, Editor, Copy, Export and expand.
There are five ways. Pick the first one the destination supports.

| Destination | Way |
|---|---|
| An HTML page or docs site that runs scripts | One script line, with `data-header` on the block |
| An app built with a bundler (Vite, Next.js) | The SDK function `mountDragon` |
| A framework app (React and others) or HTML you write by hand | The Web Component `<dragon-diagram>` |
| A page that cannot run the package (a CMS, a notes service) | An iframe of the gallery's embed page |
| An offline HTML page | The HTML form with `standalone/dragon.js` |

All five draw the same diagram from the same source. Check the notation with `dragon check` before embedding.

## One script line

Add `data-header` to the `<pre class="dragon">` block. Blocks without it stay plain diagrams. Pin the version to `<major>.<minor>` of the installed package.

```html
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@0.97/dist/cdn/dragon.js"
></script>

<pre class="dragon" data-header>
sequence Take an order
box shop as Shop
box api as Order API
step Place the order
  shop -> api: Send the order
</pre>
```

## A still figure on a report or explainer page

When the page should show the last step in one picture, such as a chart in a report or a flow in an explainer, add `data-still` to the block instead of `data-header`.
The block becomes an SVG of the last step with no player: no buttons, step numbers, step captions, or progress bar.
A chart shows its values and the diagram title, a flow draws every passed line solid, the fonts fall back to sans-serif, the palette defaults to `clear`, and the colors turn dark with the page's `data-theme="dark"` or the device's dark scheme.
To draw the still in another palette, name it with `data-palette`, as in `<pre class="dragon" data-still data-palette="paper">`. A name that is not a palette draws in `clear`, and a guide page names `paper` for the map at the head of each topic.

```html
<pre class="dragon" data-still>
chart Sales by product in thousands of yen [shape: bar]
item croissant as Croissant
item melon as Melon bun
step This week
  set croissant: 129
  set melon: 82
</pre>
```

Run `dragon embed page.html` to make a file that reads nothing from outside and contains its handwritten typeface. A `data-header` block keeps its bar, and the bar's Export menu saves the same seven formats as the jsDelivr page (PNG, SVG, HTML, GIF, MP4, notation, and JSON) without reading anything from outside. When every block is still, it draws them as SVGs and adds no script. From the package, `renderDiagram(diagram, { figure: true })` returns the same SVG.

Run `dragon redraw order.html --out refreshed` to redraw an exported HTML diagram or update the dragon CDN version in a page that loads it. For a file made with `dragon embed`, run `dragon embed` again on the original HTML.

Set `--dragon-figure-background` on the figure or an ancestor, for example `.card { --dragon-figure-background: var(--surface); }`, to paint the figure background, the line outlines, and the label plates with the page's color on light and dark pages. A donut wraps a middle name that does not fit the ring onto two lines, and a step band (`cycle` with `[shape: band]`) writes the step names inside the chevrons.

## A figure with details

An interactive `architecture` or `cycle` embed opens on the still overview. Select a box, line, or group in the diagram to trace its related lines in order and open its details. Use `menu: auto`, `menu: right`, `menu: below`, or `menu: inside` on a line before the steps. Auto puts the details to the right when the figure and menu fit, or below otherwise. An explicit `mountDiagram(host, diagram, { menu: "below" })` takes precedence. Write descriptions using `about <id>: <text>` or `about a->b: <text>` before the first `step`.

Playback buttons are hidden by default. Set `data-controls="single"` or `data-controls="full"` on the embedded block, or pass `controls: "single"` or `controls: "full"` to the player. The arrow keys step through the figure when these buttons are enabled. In an enabled player, selecting an item pauses playback and closing the details returns to the same step and time.

## A figure paused on one step

When the page should open a diagram on one step, add `data-step` with the step number, counting from 1 as the step bar does.
The block does not play when it is placed and waits on the still of that step, and readers can play or step through it when playback controls are enabled.
Sequence, architecture, state, and flowcharts keep the labels of earlier lines in faint gray, so the flow up to that step reads in one picture.
A number larger than the step count pauses on the last step, and a value that is not a whole number from 1 turns the block into an error message.

```html
<pre class="dragon" data-step="2">
sequence Order
box shop as Shop
box bank as Bank
step Ask
  shop -> bank: payment
step Pay
  bank -> shop: paid
step Close
  shop -> bank: closed
</pre>
```

## Write the diagram and the page in HTML

When a report is one HTML file, write its diagrams in HTML too. Each notation line becomes one element: the diagram is `<dg-<kind>>` (`<dg-sequence>`, `<dg-flow>`), a declaration line is the element named after its block (`<dg-box>`, `<dg-choice>`), a step is `<dg-step>`, its `say` line is `<dg-body>`, and a line inside a step is `<dg-edge>`.
The element and attribute names follow the versioned source model. Short JSON uses the names from the notation, such as `lines` for the edges of a step. Run `dragon convert diagram.dragon` to see the HTML form.
Words and numbers are attributes, a box name or a line label is the element text, and a field that holds one small object is a hyphenated attribute (`carry-kind="coin"`).
Close every element with its end tag. HTML does not close `<dg-box/>`.

```html
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@0.97/dist/cdn/dragon.js"
></script>

<dg-sequence title="Take an order">
  <dg-box id="shop">Shop</dg-box>
  <dg-box id="api">Order API</dg-box>

  <dg-step title="Place the order">
    <dg-body>The shop sends the order to the API.</dg-body>
    <dg-edge from="shop" to="api">Send the order</dg-edge>
  </dg-step>
</dg-sequence>
```

The same script line draws a `<dg-...>` diagram where it stands, with the same bar and steps as a `<pre class="dragon">` block, which still works.

For a page that requests nothing from outside, copy `dist/standalone/` from the npm package or `dragon-standalone-<version>.zip` from the GitHub Release beside the page.
The script loads the adjacent stylesheet and bundled fonts automatically, including on `file:` pages.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Take an order</title>
  </head>
  <body>
    <dg-sequence title="Take an order" data-header>
      <dg-box id="shop">Shop</dg-box>
      <dg-box id="api">Order API</dg-box>
      <dg-step title="Place the order">
        <dg-body>Send the order</dg-body>
        <dg-edge from="shop" to="api">Send the order</dg-edge>
      </dg-step>
    </dg-sequence>
    <script src="standalone/dragon.js"></script>
  </body>
</html>
```

A Markdown page for `dragon export` converts to one HTML page in `<dragon-page>`: the front matter becomes its attributes, `##` and `###` become `<section>` with the heading, a quote becomes `<blockquote>`, `<details>` stays `<details>`, a glossary link becomes `<a>`, and a `dragon` fence becomes the HTML form of the diagram.

```html
<dragon-page title="How an order arrives" layout="guide">
  <section>
    <h2>Take the order</h2>
    <section>
      <h3>Which orders does the shop take?</h3>
      <blockquote>
        <p>Only orders for items in stock. See <a href="glossary.md#order">order</a>.</p>
      </blockquote>
    </section>
  </section>
</dragon-page>
```

| Command | What it does |
|---|---|
| `dragon convert diagram.dragon` | Prints the HTML form of the diagram |
| `dragon convert page.md` | Prints the `<dragon-page>` HTML page |
| `dragon convert page.html` | Prints the notation of the first `<dg-...>` diagram, or the Markdown page of a `<dragon-page>` |
| `dragon check page.html` | Checks every `<dg-...>` diagram and `<pre class="dragon">` block, and names the HTML line and element of each error |

Add `--out <file>` to write a file instead. Converting back gives tidied notation with the same source JSON; blank lines and indentation are not kept.
From the package, `notationToHtml`, `htmlToNotation`, `markdownToHtml`, and `htmlToMarkdown` do the same.

## Find the box that was pressed

Every drawn box and group carries its notation id in `data-node`.
For example, `box api as API server` draws an element with `data-node="api"`.
To show something when a box is pressed, read the id from the pressed element with `closest('[data-node]')`.
A box inside a group returns the box, not the group, and lines and labels carry no id.

```html
<script>
  document.addEventListener("click", (event) => {
    const node = event.target.closest("[data-node]");
    if (node) showNote(node.getAttribute("data-node"));
  });
</script>
```

## The SDK function

`mountDiagram` and `mountDragon` fill in technology logos as they load. Await `loadInfoLogos(diagram)` before a synchronous `renderDiagram` call to include the logos.

```ts
import { mountDragon } from "@cardenelabs/dragon/embed";

const source = await (await fetch("order.dragon")).text();
const host = document.getElementById("figure");
if (host === null) throw new Error("#figure not found");
const embed = mountDragon(host, source, {
  lang: "en",
  look: { colors: { accent: "#2563eb" }, radius: "6px", frame: { border: "1px solid #e5e7eb" } },
  buttons: [
    "code",
    "copy",
    "export",
    { id: "log", label: "Log", onClick: (placed) => console.log(placed.source) },
  ],
});
host.addEventListener("dragon-export", (event) => console.log(event.detail.format));
```

Settings, all optional:

| Setting | What it does |
|---|---|
| `look` | Fits the bar and frame to the page: `colors`, `font`, `fontSize`, `radius`, `height`, `frame` (`border`, `background`) |
| `buttons` | The bar buttons in order (`code`, `editor`, `copy`, `export`, `expand`). Left-out built-ins are dropped. An object `{ id, label, icon, onClick }` adds a button; `onClick` receives the placed diagram |
| `header` | `false` puts only the diagram. The returned object still has `export`, `openEditor` and `copy` |
| `lang` | `ja` or `en` for the bar. Without it, the nearest `lang` attribute above the element, then English |
| `nonce` | Put on the style element made for browsers without `adoptedStyleSheets` |

The element sends four events with `bubbles` and `composed`:

| Event | `detail` |
|---|---|
| `dragon-render` | `{ ok, errors? }` drawn or not |
| `dragon-step` | `{ step }` the step changed (from 0) |
| `dragon-export` | `{ format }` exported |
| `dragon-share` | `{ via, kind? }` copied (`via: "copy"`, with `kind`) or opened the editor (`via: "editor"`) |

## The Web Component

`defineDragonElement()` registers `<dragon-diagram>`. The text inside is the notation. `header="false"` drops the bar, `nonce` passes the setting, and the bar follows the nearest `lang` attribute. The same four events reach the page.

```html
<script type="module">
  import { defineDragonElement } from "@cardenelabs/dragon/embed";
  defineDragonElement();
</script>

<dragon-diagram>
  sequence Take an order box shop as Shop box api as Order API step Place the order shop -> api:
  Send the order
</dragon-diagram>
```

## An iframe

`embedUrl(source, { lang })` from `@cardenelabs/dragon` returns the gallery's embed page URL with the notation after `#`, which is not sent to any server. The page posts the four events as `{ source: "dragon", type, detail }`. Allow `clipboard-write` for the Copy button.

```html
<iframe
  id="figure"
  title="Take an order"
  allow="clipboard-write"
  style="width: 100%; height: 560px; border: 0"
></iframe>

<script type="module">
  import { embedUrl } from "@cardenelabs/dragon";

  const source = await (await fetch("order.dragon")).text();
  const frame = document.getElementById("figure");
  frame.src = await embedUrl(source, { lang: "en" });
  addEventListener("message", (event) => {
    if (event.source !== frame.contentWindow || event.data?.source !== "dragon") return;
    console.log(event.data.type, event.data.detail);
  });
</script>
```
