# steps

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

A procedure with one path and no branches: how to return a parcel, how to apply, how to brew coffee.
Pick `flow` when it branches on a question, `cycle` when it goes around again, and `state` when one thing changes status.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line | Meaning |
|---|---|
| `box apply as Request a return [note: on the order page, icon: clipboard-list]` | One stage, with a name and a short note. |
| `[color: blue]` | Color the last box to show where the path ends. |
| `step Get ready` | A group of stages. |
| `apply -> pack` | Goes on to the next stage. |

## Attributes

| On | Optional attributes | Use |
| --- | --- | --- |
| Box | `note`, `icon`, `color` | Add the action detail, show an icon, or show the outcome. |

## Requirements and limits

Use one box per action, in order. Links and explicit steps are optional; an explicit step can name a phase without `say`. Split a long procedure into phases.

## How to write it well

Use `color: blue` for a successful finish, `color: rose` for a stopped finish, and `color: amber` for waiting. Green marks the focus.

- Write 3 to 7 boxes, each a short verb phrase, with the detail in `note`.
- Color the last box so readers see where the path ends.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
steps Return a parcel
box ask as Ask online
box pack as Box it
box send as Hand it over
box paid as Get the money back [color: blue]
step Go
  ask -> pack
  pack -> send
  send -> paid
```

## Example

```dragon
// The steps from returning shoes to getting the money back
steps Return shoes and get your money back
box apply as Request a return [note: on the order page, icon: clipboard-list]
box pack as Pack the box [note: use the original box, icon: package]
box label as Attach the label [note: sent by email, icon: tag]
box send as Hand it over [note: at a store or by pickup, icon: truck]
box refund as Get the refund [note: to your card in 3 days, icon: hand-coins, color: blue]
about apply: Press Return on the order page and pick a reason. Apply within 14 days of delivery.
about pack: Put in the shoes and all the paper that came with them. Any box of a similar size will do.
about label: Print the label that arrives by email and stick it on top of the box.
about send: Take it to a nearby store or have it picked up. Keep the receipt until the refund arrives.
about refund: The money goes back to the same card within 3 days of the shoes reaching the shop.
step Get ready
  say Apply, pack the box, and attach the label.
  apply -> pack
  pack -> label
step Send
  say Hand over the parcel and the money comes back.
  label -> send
  send -> refund
```

## The same diagram in JSON

This short JSON draws the [steps example in the cheatsheet](../cheatsheet.md#steps).

```json
{
  "kind": "steps",
  "title": "Return a parcel",
  "boxes": [
    {
      "id": "ask",
      "name": "Ask online"
    },
    {
      "id": "pack",
      "name": "Box it"
    },
    {
      "id": "send",
      "name": "Hand it over"
    },
    {
      "id": "paid",
      "name": "Get the money back",
      "color": "blue"
    }
  ],
  "steps": [
    {
      "title": "Go",
      "say": "Ask online → Box it\nBox it → Hand it over\nHand it over → Get the money back",
      "lines": [
        {
          "from": "ask",
          "to": "pack"
        },
        {
          "from": "pack",
          "to": "send"
        },
        {
          "from": "send",
          "to": "paid"
        }
      ]
    }
  ]
}
```
