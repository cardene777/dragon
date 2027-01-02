# architecture

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

The parts of a system, where they live, and what flows between them: services in a cloud, contracts on two chains, a client and its backend, a data pipeline across teams.
Groups draw the places (a chain, a cloud, a device). Steps follow one message, request or token as it moves.

Write `about <id>: <text>` for a box or a group, and `about a->b: <text>` for a line, before the first `step`. In HTML, click a box, a group, or a line to see its description. A box or line also shows the progress of the values written with `strip` and `set`.

Pick `sequence` instead when the order of messages between a few parties is the point, and `pipe` when balances inside one transaction are the point.

## Lines

| Line | Meaning |
|---|---|
| `group <id> as <name> [note: ..., color: ..., icon: ...]` ... `end` | A place. The `box` lines in between sit inside it |
| `group <id>` ... `end` | Opens the same group again to add boxes later. Write the name and attributes only the first time |
| `box <id> as <name> [note: ..., icon: ...]` | A part. Boxes outside any group are allowed, and are drawn between the groups they are written between |
| `<from> -> <to>: <label> [main]` | A link between parts. The optional `[main]` thickens the line and the outlines of both endpoint boxes |
| `act <id>: <action>` | Work done inside a part |
| `note <id>: <text>` | Rewrites the caption under a part from this step on |
| `code <command>` | The call shown for the step |
| `strip <title>: <field>, ...` and `set <field>: <value>` | Fields of the message or state that change over the steps |

Boxes inside a `group` can be placed with `row`. The enclosure grows around its boxes.
A line joins two boxes and cannot end on a `group`. Draw it to the box inside the group that takes part. For traffic both ways, write one line in each direction.

## How to write it well

- Omit `shape` for a left-to-right grid. Use `[shape: layers]` for full-width stacked groups or `[shape: rooms]` for rooms with doorways at group crossings.
- In the handwritten design, `strip` and `set` put the fields changed in each step on a receipt attached to a box. The last forward link in the step selects the box. In a request and reply pair, the request selects it. With no link, the receipt follows the last `act` or the preceding step’s box. A still picture shows the final step’s receipt.
- Put `[main]` on a box to give it a green face. Use it on a line to emphasize a path by stroke weight. The last destination does not get a green face by default.
- Group names, icons, and short notes share a line. Matching labels on links that converge, and unlabeled links that fan out through the same corridor, can share a trunk.

- Give each group a `color` and each box an `icon` that names its role.
- When the diagram uses a cloud provider's icons, use the latest icons and names from the provider. Turn a colored SVG icon into a block definition with `dragon icon <file.svg>` (it prints `view` and `paint` lines from `blocks 1` to `end`), put the definition at the head of the diagram, and write `icon: +<name>` on the box. The icon keeps its own colors. Gradients, patterns, images, text, transforms and strokes are refused, so turn those into flat filled shapes first.
- Do not abbreviate a box name the first time it appears. Spell it out and use the short name only after that.
- Order groups in the direction things flow, and boxes inside a group in the order they are used.
- Lines can be written without a label when the step's `say` explains them.
- Show money or tokens with `[carry: coin]`, and amounts with `note <id>: -100 USDC`.
- When the whole diagram would make text too small, dragon switches to the `follow` view by itself. Write `[view: ...]` on the head line only to force one.

## Example

```dragon
architecture Upload a photo and make a thumbnail

group client as Phone [note: the user's device, color: slate, icon: user]
  box app as Photo app [note: picks the photo, icon: app]
end

group cloud as Cloud [note: our service, color: blue, icon: cloud]
  box api as Upload API [note: checks the file, icon: server]
  box store as Storage [note: keeps originals, icon: db]
  box worker as Thumbnail worker [note: resizes, icon: exe]
end

strip Photo: Size, Thumbnail

step Upload
  say The app sends the photo to the upload API, which checks its type and size.
  code PUT /photos/123
  app -> api: upload
  act api: check type and size
  set Size: 3.2 MB

step Store and queue
  say The API stores the original and asks the worker to make a thumbnail.
  api -> store: save original
  api -> worker: make thumbnail

step Make the thumbnail
  say The worker reads the original, resizes it, and stores the result next to it.
  store -> worker: original
  act worker: resize to 256 px
  worker -> store: thumbnail
  set Thumbnail: ready
```

## The same diagram in JSON

This short JSON draws the [architecture example in the cheatsheet](../cheatsheet.md#architecture).

```json
{
  "kind": "architecture",
  "title": "Upload a photo",
  "boxes": [
    {
      "id": "app",
      "name": "Photo app"
    }
  ],
  "groups": [
    {
      "id": "cloud",
      "name": "Cloud",
      "color": "blue",
      "boxes": [
        {
          "id": "api",
          "name": "Upload API",
          "note": "checks the file"
        },
        {
          "id": "store",
          "name": "Storage"
        }
      ]
    }
  ],
  "steps": [
    {
      "title": "Upload",
      "say": "The app sends the photo, and the API checks it and stores it.",
      "lines": [
        {
          "from": "app",
          "to": "api",
          "text": "upload",
          "main": true
        },
        {
          "from": "api",
          "to": "store",
          "text": "save"
        }
      ]
    }
  ]
}
```
