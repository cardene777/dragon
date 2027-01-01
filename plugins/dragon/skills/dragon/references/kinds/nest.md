# nest

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

Scopes inside scopes, where the inner one follows the outer one's rule or has its own: shipping zones, permission scopes, network boundaries.
Pick `layers` when one thing rests on another, and `tree` when a parent has several children.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line | Meaning |
|---|---|
| `box world as Overseas [amount: $28, icon: globe]` | The outermost scope. |
| `[in: world]` | Puts it inside that scope. |
| `[color: blue]` | Color the scope you want to stand out. |
| `about world: Sent by air. Takes 7 to 10 days.` | The text shown when the scope is pressed. |

## Attributes

| On | Optional attributes | Use |
| --- | --- | --- |
| Box | `in`, `amount`, `color`, `icon`, `note` | Sets a parent, labels an amount, or describes a scope. |

## Requirements and limits

Declare scopes with `box`. Leave out `in` for an outer scope. A child names an existing parent and cannot contain itself. A step and `say` are optional. Keep the nesting shallow when several siblings have long names.

## How to write it well

- Write the outermost box first, and `[in: <id>]` on every box inside it.
- `amount` shows a value at the right end of each scope.
- Color the innermost scope, or the one the text is about.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
nest Shipping zones
box world as World [amount: $28]
box home as Country [in: world, amount: $8]
box city as City [in: home, amount: $0, color: blue]
```

## Example

```dragon
// Shipping zones nested from the widest to the smallest
nest Where the shipping fee changes
box world as Overseas [amount: $28, icon: globe]
box jp as Japan [in: world, amount: $8, icon: map]
box kanto as Kanto [in: jp, amount: $5, icon: map]
box tokyo as Central Tokyo [in: kanto, amount: $0, color: blue, icon: building-2]
about world: Sent by air. Takes 7 to 10 days.
about jp: Okinawa and remote islands cost $6 more.
about kanto: Tokyo and the six prefectures around it.
about tokyo: The warehouse is here, so the shop pays the fee.
```

## The same diagram in JSON

This short JSON draws the [nest example in the cheatsheet](../cheatsheet.md#nest).

```json
{
  "kind": "nest",
  "title": "Shipping zones",
  "boxes": [
    {
      "id": "world",
      "name": "World",
      "amount": "$28"
    },
    {
      "id": "home",
      "name": "Country",
      "amount": "$8",
      "in": "world"
    },
    {
      "id": "city",
      "name": "City",
      "amount": "$0",
      "color": "blue",
      "in": "home"
    }
  ]
}
```
