# net

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

How things are connected and how strongly, with no order or direction to it: items bought together, people who work together, topics that come up together.
Pick `architecture` when something flows along the lines, and `mind` when everything spreads from one idea.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line | Meaning |
|---|---|
| `box shoe as Running shoes [main, icon: tabler:shoe, note: 320 pairs a month]` | A thing to connect. The one marked `main` goes in the middle. |
| `shoe -> sock: 96` | A name that starts with a number gets a mark showing how high it is. |
| `group care as Care … end` | Boxes inside share a color, with a key at the top right. |

## Attributes

| On | Optional attributes | Use |
| --- | --- | --- |
| Box | `main`, `note`, `icon`, `color` | Marks the center or describes a node. |
| Group | `color` | Applies a common category color. |

## Requirements and limits

Write each relation once as `a -> b`. The handwritten network draws lines without arrowheads. The order of the two IDs does not assert a direction. Self-links are refused. Around ten nodes is a practical limit for one figure. A step and `say` are optional.

## How to write it well

- Mark the center with `[main]`.
- Start each line name with a number (`96 times`). When every line has one, a small gauge shows how it compares with the largest.
- Keep it to about 10 boxes. Wrap related boxes in `group <id> as <name>` and `end` to color them together.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
net Bought together
box shoe as Shoes [main]
box sock as Socks
box lace as Laces
step Count
  shoe -> sock: 96 times
  shoe -> lace: 31 times
```

## Example

```dragon
// Things bought together, joined by how often it happens
net What sells together with shoes
box shoe as Running shoes [main, icon: tabler:shoe, note: 320 pairs a month]
box sock as Socks [icon: tabler:sock]
box sole as Insoles [icon: layers]
box lace as Laces [icon: tabler:needle-thread]
box spray as Rain spray [icon: tabler:umbrella]
box brush as Cleaning kit [icon: tabler:brush]
box bag as Shoe bag [icon: package]
about shoe: 320 pairs sold in a month. Half of the buyers add something else.
about sock: The most common extra. The three-pair pack sells well.
about sole: Bought when the size is slightly off.
about lace: Bought to change the color.
about spray: Sells more in rainy June.
about brush: Often bought with the rain spray.
about bag: Bought for travel and sports clubs.
step Count what sells together
  say Count the pairs in one month of orders.
  shoe -> sock: 96
  shoe -> sole: 58
  shoe -> lace: 31
  shoe -> spray: 44
  spray -> brush: 27
  shoe -> bag: 18
```

## The same diagram in JSON

This short JSON draws the [net example in the cheatsheet](../cheatsheet.md#net).

```json
{
  "kind": "net",
  "title": "Bought together",
  "boxes": [
    {
      "id": "shoe",
      "name": "Shoes",
      "main": true
    },
    {
      "id": "sock",
      "name": "Socks"
    },
    {
      "id": "lace",
      "name": "Laces"
    }
  ],
  "steps": [
    {
      "title": "Count",
      "say": "96 times\n31 times",
      "lines": [
        {
          "from": "shoe",
          "to": "sock",
          "text": "96 times"
        },
        {
          "from": "shoe",
          "to": "lace",
          "text": "31 times"
        }
      ]
    }
  ]
}
```
