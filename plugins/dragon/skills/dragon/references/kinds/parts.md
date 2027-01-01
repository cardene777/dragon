# parts

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

What each part of a code, an address, or a line of text means: an order number, an IP address, a URL.
Pick `nest` when the parts are scopes rather than characters.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line | Meaning |
|---|---|
| `code RN-240-W-26` | The code or sentence to split. |
| `part 1-2 as Type: Running [icon: tag]` | The position and the meaning, such as characters 4 to 6. |

## Attributes

| On | Optional attributes | Use |
| --- | --- | --- |
| Part | `icon`, `color` | Adds an icon or an accent to a marked range. |

## Requirements and limits

Write one `code` line and a `part` for each range you want to explain. Positions begin at 1 and the last position is included. Use ranges within the source text. A step and `say` are optional.

## How to write it well

- `code <text>` holds the whole thing. `part <from>-<to>` counts characters from 1, including dashes and dots.
- Leave separators out of every part.
- Give each part a name and what this value means: `part 4-6 as Size: 24 cm`.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
parts Reading a tag
code RN-240-W
step Split
  part 1-2 as Type: running
  part 4-6 as Size: 24 cm
  part 8-8 as Color: white
```

## Example

```dragon
// Read the number on a shoe tag, part by part
parts How to read a shoe tag
code RN-240-W-26
about Type: RN is running, WK is walking, and KD is kids.
about Size: The length in millimeters. 240 is 24 cm.
about Color: The first letter. W is white, B is black, and N is navy.
about Year: The last two digits. 26 means 2026.
step Split
  part 1-2 as Type: Running [icon: tag]
  part 4-6 as Size: 24 cm [icon: layers]
  part 8-8 as Color: White [icon: image]
  part 10-11 as Year: 2026 [icon: calendar]
```

## The same diagram in JSON

This short JSON draws the [parts example in the cheatsheet](../cheatsheet.md#parts).

```json
{
  "kind": "parts",
  "title": "Reading a tag",
  "steps": [
    {
      "title": "Split",
      "say": "Split",
      "parts": [
        {
          "from": 1,
          "to": 2,
          "name": "Type",
          "value": "running"
        },
        {
          "from": 4,
          "to": 6,
          "name": "Size",
          "value": "24 cm"
        },
        {
          "from": 8,
          "to": 8,
          "name": "Color",
          "value": "white"
        }
      ]
    }
  ],
  "code": "RN-240-W"
}
```
