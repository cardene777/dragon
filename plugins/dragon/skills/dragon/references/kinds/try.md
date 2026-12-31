# try

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

A model the reader drives: they type values, send them, and press buttons to see what happens. A transaction crossing a network into a mempool and a block, a priority queue, a chain of blocks whose hashes break when edited, a vote log.
The player stops at the first step and waits. Each send, press or edit by the reader adds one step and plays it. Images, videos and print show the author's example steps instead.

Pick `lineup` instead when the reader only watches.

## Parts (before the first step, stacked top to bottom in the order written)

| Line | Meaning |
|---|---|
| `route <name>: <node> - <node> - ..., ... [from: <node>, to: <node>]` | A network. A sent chip takes the path with the fewest nodes from `from` to `to` |
| `queue <name> [order: <field>]` | A waiting line, sorted from the highest value of the `order` field |
| `chain <name> [edit: <field>]` | A chain of blocks. Each block holds the previous block's `hash` as `prev`. With `edit`, the reader can change that field of a chip inside a block |
| `log <name> [all: <field> = <value>, yes: <mark>, no: <mark>]` | Numbered records with no `prev` or `hash`. With `all`, a record shows `yes` when every chip has that value, `no` otherwise |
| `ask <field>, <field>, ... [into: <queue or field>, via: <route>]` | The input strip. The first field's value names the chip. With `into` naming a field, the chip enters the queue named by that field's value |
| `choose <field>: <value>, <value>, ...` | Turns a field into a choice instead of typing |
| `press <name> [from: <queue>, into: <chain or log>, take: <count>, at: <part>]` | A button that moves the top `take` chips into a new block or record. `from: "<queue>, <queue>"` gathers the top `take` chips of each queue into one, and `take: "1, 2"` takes a different count from each queue, in the order of `from`. `at` places it on a part; without it, it sits in the input strip |
| `side <part>, <part>, ...` | Puts route, queue, chain and log parts on one row when the frame is wide enough |
| `check <node>: <field> <op> <value> [no: <error>, retry, into: <log>]` | A gate on a node of the shortest path of the `ask` line's `via` route. A sent chip stops at the first gate it fails (gates of a node in the written order), enters no queue, and adds a record with the node, the error and `retry` to the `into` log, which has no `all`. A number value compares numbers, other values only `==` and `!=` |
| `item <name> [<field>: <value>, ...]` | A chip declared up front |

## Lines in a step (the author's example)

| Line | Meaning |
|---|---|
| `line <part>: <chip>, <chip>, ...` | Sets a queue's contents, or adds a block or record holding those chips |
| `ask <value>, <value>, ...` | Sends a chip, as the reader would |
| `press <name>` | Presses a button |
| `item <name> [<field>: <value>]` | Changes a field of a chip already inside a block |

## Stage (pick values, press, read the answer)

A stage has no part lines. The reader picks values in drop-downs and presses one button. Only the lines whose `when` holds for the picks play as steps, and a one-line answer comes last. Pick a stage when the point is "what changes if I choose this instead": who receives a message, which node keeps a row, whether a threshold is met.

| Line | Meaning |
|---|---|
| `choose <field>: <value> as <label>, <value> [not: <field>, start: <value>]` | A drop-down. `not` keeps two fields apart, `start` is the first pick |
| `press <text> [keep]` | The button. `keep` stacks ledger rows on each press and adds a Reset button |
| `wait <guide>` | Shown in the answer area before the first press |
| `group <band>` ... `end` with `box <id> as <name> [over: <text>, note: <text>, for: <value>, rows: <count>]` | Boxes side by side in a band. `for` ties the box to a picked value, `rows` keeps that many ledger rows and folds older ones |
| `name <id>: <name>` | Renames a box |
| `<id> -> <id>, <id>: <card>` / `row <id>, <id>: <text>` / `note <id>, <id>: <status> [color: <color>]` | Under a step: a card runs between boxes, a ledger row is added, a status is set |
| `answer <text> [tone: warn]` + indented `say <reason>` | The answer after the last step. `tone: warn` shows it in amber |

Every line can carry `[when: <field> = <value> | <value>, <field> != <value>]`. In text, `{field}` becomes the picked label. In an id position, `{field}` becomes the box whose `for` is the pick, and `{others}` the boxes whose `for` nobody picked.
Write one script for all picks and let `when` drop the lines that do not apply, rather than one step list per pick.

```dragon
try Who sees the transfer

choose system: canton as Canton Network, eth as Ethereum
choose sender: Alice, Bob, Carol
choose receiver: Bob, Carol, Alice [not: sender, start: Carol]
press Send [keep]
wait Pick the values and press Send

group Nodes
  box A as Node A [for: Alice, rows: 4]
  box B as Node B [for: Bob, rows: 4]
  box C as Node C [for: Carol, rows: 4]
end

step The receivers add a row
  row {sender}, {receiver}: {sender}→{receiver} 100 USD [when: system = canton]
  row A, B, C: {sender}→{receiver} 100 USD [when: system = eth]
  note {others}: nothing arrives [color: slate, when: system = canton]

answer {others} never sees the transfer [when: system = canton]
answer Every node keeps the transfer [tone: warn, when: system = eth]
```

## Inspect scene (open, run the checks, reply)

An inspect scene is a stage where one box opens what arrives, runs checks in order, and replies. Pick it when the point is "which check catches which problem": what a node verifies, which gate a request fails, what a reviewer rejects.

- Write `box` lines outside any band (no `group`), and no `step` lines
- `inspect <id>: <item> [from: <id>, to: <id>, key: <key>, ok: <reply>, ng: <reply>, look: circuit | paper | iso]` opens the scene, and `end` closes it
- Each indented `test <name>: <description> [fail: <field> = <value>, why: <reason>]` is one check. A check fails only when its `fail` condition holds
- Write one `choose` field whose values are the problems (plus one with no problem), and one `answer` per value
- `look` sets the first look. Leave it out for `circuit`. The reader can switch looks under the figure

```dragon
try Which check finds what

choose Problem: none as No problem, used as Input contract already spent [start: used]
press Check

box Sequencer [note: Carries it encrypted]
box B as Node B [note: Hosts Bob]
box Mediator [note: Collects replies]

inspect B: View [from: Sequencer, to: Mediator, key: B's private key, ok: Approve, ng: Reject]
  test conformance: Re-runs the Daml logic and compares the result
  test consistency: Checks that the input contracts are still active [fail: Problem = used, why: An input contract is already spent]
end

answer Every check passes and the node returns Approve [when: Problem = none]
answer The consistency check fails and the node returns Reject [tone: warn, when: Problem = used]
```

## How to write it well

- Start with a filled state (a couple of blocks, a few waiting chips) so the reader has something to change.
- Keep fields few (2 to 4) and values short. The first `ask` field is the chip's name.
- Write 2 to 4 example steps that show each control once: a send, a press, an edit.
- Use `choose` for fields with a fixed set of values so the reader cannot type a wrong one.

## Example

```dragon
try Edit a block and break the chain

queue Pending [order: Fee]
chain Ledger [edit: Amount]
ask Payer, Amount, Fee [into: Pending]
press Seal [from: Pending, into: Ledger, take: 2]

item p1 [Amount: 30, Fee: 4]
item p2 [Amount: 12, Fee: 6]
item p3 [Amount: 8, Fee: 2]

step Payments wait
  say One block is already sealed. Two payments wait in line, the higher fee first.
  line Ledger: p1
  line Pending: p2, p3

step You add a payment
  say Your payment joins the line by its fee.
  ask you, 50, 9

step Seal a block
  say The two highest fees go into block 2, which stores block 1's hash as prev.
  press Seal

step Change an old payment
  say Raising the amount in block 1 changes its hash, so block 2's prev no longer matches.
  item p1 [Amount: 300]
```

## The same diagram in JSON

This short JSON draws the [try example in the cheatsheet](../cheatsheet.md#try).

```json
{
  "kind": "try",
  "title": "Add to a queue",
  "items": [
    {
      "id": "p1",
      "values": {
        "Fee": "4"
      }
    }
  ],
  "parts": [
    {
      "type": "queue",
      "id": "Pending",
      "order": "Fee"
    },
    {
      "type": "ask",
      "id": "ask",
      "fields": [
        "Payer",
        "Fee"
      ],
      "into": "Pending"
    }
  ],
  "steps": [
    {
      "title": "Wait",
      "say": "One payment waits.",
      "line": {
        "Pending": [
          "p1"
        ]
      }
    },
    {
      "title": "You add one",
      "say": "Your payment joins the line by its fee.",
      "lines": [
        {
          "ask": [
            "you",
            "9"
          ]
        }
      ]
    }
  ]
}
```
