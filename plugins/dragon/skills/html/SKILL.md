---
name: html
description: Write diagrams and whole explainer pages in plain HTML with dragon's `<dg-…>` elements (@cardenelabs/dragon), without learning the dragon notation. One script line draws them. Use when the user wants a diagram inside an HTML page, a report or article written as one HTML file, a diagram made only with HTML tags, or a page that works offline.
---

# Draw with HTML only

Each part of a diagram is one element. One script line turns the elements into a diagram that plays step by step.

## 1. Start from a page

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>Take an order</title>
  </head>
  <body>
    <h1>Take an order</h1>

    <dg-sequence title="Take an order">
      <dg-box id="shop" icon="store">Shop</dg-box>
      <dg-box id="api" color="blue">Order API</dg-box>

      <dg-step title="Place the order">
        <dg-body>The shop sends the order to the API.</dg-body>
        <dg-edge from="shop" to="api">Send the order</dg-edge>
      </dg-step>
    </dg-sequence>

    <script
      type="module"
      src="https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@<major>.<minor>/dist/cdn/dragon.js"
    ></script>
  </body>
</html>
```

- Put the version of `dragon --version`, or of the newest release, in `<major>.<minor>`, such as `0.97`. Never write one from memory.
- Write `lang` on `<html>`. It picks the language of the buttons and the error messages.
- One script line draws every diagram on the page.

## 2. Pick the kind and copy its smallest form

The outer element is `<dg-<kind>>`. Pick the kind by the reader's question in the [dragon skill](../dragon/SKILL.md), then copy its block from [the smallest form of every kind](references/kinds.md) and change it.

| Element                                                               | What it is                                                     |
| --------------------------------------------------------------------- | -------------------------------------------------------------- |
| `<dg-box id="shop">Shop</dg-box>`                                     | A box. The text is the name, and `id` is how lines point to it |
| `sub="opens at 9"`                                                    | The small caption under the name                               |
| `color="blue"`                                                        | `blue`, `amber`, `green`, `violet`, `rose`, `slate`, or `coin` |
| `icon="store"`                                                        | An icon name                                                   |
| `<dg-group id="cloud">Cloud</dg-group>` and `region="cloud"` on a box | A frame and the boxes inside it                                |
| `<dg-step title="Pay">`                                               | One step. What happens in it goes inside, in order             |
| `<dg-body>`                                                           | The explanation of the step                                    |
| `<dg-edge from="a" to="b">text</dg-edge>`                             | A line from one box to another                                 |

Kinds without an order, such as `layers`, `table`, or `stat`, still hold their rows in one `<dg-step>` in this form. The reference shows each of them.

When you need an attribute the reference does not show, write the line in the notation and run `dragon convert line.dragon` to see its HTML.

Rules that differ from ordinary HTML:

- Close every element with its own end tag. `<dg-box/>` leaves the element open.
- Write `<` in text as `&lt;` and `&` as `&amp;`.
- Ids are short ASCII words, and every `from` and `to` names an id on the same diagram.

## 3. Choose how it sits on the page

| Want                                              | Write                                                          |
| ------------------------------------------------- | -------------------------------------------------------------- |
| A bar with Code, Editor, Copy, Export, and expand | `data-header` on the outer element                             |
| The last step as one still picture                | `data-still` on the outer element                              |
| The diagram paused on one step                    | `data-step="2"` on the outer element                           |
| The figure in the page's own background color     | `--dragon-figure-background: var(--surface)` in the page's CSS |

[Embedding](../dragon/references/embed.md) has the rest, such as an SDK and a Web Component.

## 4. Write a whole page

For a page that answers questions, wrap it in `<dragon-page layout="guide">`. Each `<h2>` is a topic, each `<h3>` is a question, the `<blockquote>` after it is the short answer, and a `<details>` is a question the reader opens.

```html
<dragon-page title="How an order arrives" layout="guide">
  <section>
    <h2>Take the order</h2>
    <section>
      <h3>Which orders does the shop take?</h3>
      <blockquote>
        <p>Only orders for items in stock.</p>
      </blockquote>
      <dg-sequence title="Take an order">
        <dg-box id="shop">Shop</dg-box>
        <dg-box id="stock">Stock</dg-box>
        <dg-step title="Look up the stock">
          <dg-body>The shop asks whether the item is there.</dg-body>
          <dg-edge from="shop" to="stock">Is it there?</dg-edge>
        </dg-step>
      </dg-sequence>
    </section>
  </section>
</dragon-page>
```

To get the page with its menu and search, run `dragon convert page.html --out page.md` and `dragon export page.md`. The layout and its front matter are in [page](../dragon/references/page.md).

## 5. Check it

```sh
dragon check page.html
dragon check --layout page.html
```

Each error names the HTML line and the element. Fix the first one and run it again until nothing is left. Then open the page and look at every diagram at a wide width and at 390px.

## 6. Hand it over

| Want                                  | Command                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------- |
| One file that opens without a network | `dragon embed page.html`                                                                    |
| The notation, to edit as text         | `dragon convert page.html`                                                                  |
| JSON                                  | `dragon convert page.html --to json`                                                        |
| PNG, SVG, GIF, or MP4                 | `dragon convert page.html --out page.dragon`, then `dragon export page.dragon --format png` |
