# layers

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

Something built in layers, each one held up by the one below: a web app from the page down to the machine, a network stack, a company from the shop floor to the office.
Pick `nest` when a wide scope contains a narrow one, and `architecture` when things flow between parts.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line | Meaning |
|---|---|
| `box look as Look [note: photos and buttons, icon: image]` | One layer. Layers stack from the top in the order written. |
| `[color: green]` | A color makes that layer stand out. |
| `about look: The part customers see and touch. Swapping a photo changes nothing below it.` | The text shown when the layer is pressed. |
| `info look Tech: Next.js, React` | Adds entries such as the technology or the data. |

## Attributes

| On | Optional attributes | Use |
| --- | --- | --- |
| Box | `note`, `icon`, `color` | Add a short caption, an icon, or an accent. |

## Requirements and limits

Write at least one `box`. A `step` and `say` are optional. For readability, show three to six layers. Write `about` or `info` before any step.

## How to write it well

- Write 3 to 6 layers, from the one people see down to the one they never see.
- Color one layer, the one the text is about.
- Put technology names in `info <id> Built with: A, B`. Known names get their logo.
- It needs no `step`. Add one only to say something about the whole.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
layers A web app
box page as Page [note: what people see]
box api as API [note: rules and checks, color: green]
box db as Database [note: what is kept]
```

## Example

```dragon
// What holds up the shoe shop's page, stacked from top to bottom
layers What holds up the shoe shop's page
box look as Look [note: photos and buttons, icon: image]
box cart as Orders [note: cart and payment, color: green, icon: shopping-cart]
box data as Product data [note: name price and stock, icon: database]
box machine as Servers [note: rented machines, icon: server]
box power as Power and network [note: run by the hosting company, icon: globe]
about look: The part customers see and touch. Swapping a photo changes nothing below it.
about cart: Remembers the shoes in the cart and works out the price. The look calls it, and it reads the data.
about data: Kept in one place, so the shop and the warehouse see the same number.
about machine: More machines start on their own on busy evenings.
about power: If one building stops, the other keeps going.

info look Tech: Next.js, React
info look Passes on: Tells the orders layer which button was pressed.
info look If it stops: The page does not open. Pages opened before are shown from a copy.
info cart Tech: Node.js, Stripe
info cart Data: cart, price, payment receipts
info cart If it stops: Only orders stop. The page can still be read.
info data Tech: PostgreSQL
info data Data: shoe names, prices, stock
info data If it stops: Switches to the copy. Orders wait about 30 seconds.
info machine Tech: Docker, Kubernetes
info machine If it stops: Drops the stopped machine and goes on with the rest.
info power Tech: Amazon Web Services
info power If it stops: Switches to machines in another building.
```

## The same diagram in JSON

This short JSON draws the [layers example in the cheatsheet](../cheatsheet.md#layers).

```json
{
  "kind": "layers",
  "title": "A web app",
  "boxes": [
    {
      "id": "page",
      "name": "Page",
      "note": "what people see"
    },
    {
      "id": "api",
      "name": "API",
      "color": "green",
      "note": "rules and checks"
    },
    {
      "id": "db",
      "name": "Database",
      "note": "what is kept"
    }
  ]
}
```
