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
| `queue <name> [order: <field>, most: <count>]` | A waiting line, sorted from the highest value of the `order` field. `most` sets its capacity and height |
| `chain <name> [edit: <field>]` | A chain of blocks. Each block holds the previous block's `hash` as `prev`. With `edit`, the reader can change that field of a chip inside a block |
| `log <name> [all: <field> = <value>, yes: <mark>, no: <mark>]` | Numbered records with no `prev` or `hash`. With `all`, a record shows `yes` when every chip has that value, `no` otherwise |
| `ask <field>, <field>, ... [into: <queue or field>, via: <route>]` | The input strip. The first field's value names the chip. With `into` naming a field, the chip enters the queue named by that field's value |
| `choose <field>: <value>, <value>, ...` | Turns a field into a dropdown instead of a text box |
| `press <name> [from: <queue>, into: <chain or log>, take: <count>, add: <amount>, at: <part>]` | A button that moves the top `take` chips into a new block or record. `at` places it on a part; without it, it sits in the input strip |
| `side <part>, <part>, ...` | Puts route, queue, chain and log parts on one row when the frame is wide enough |
| `check <node>: <field> <op> <value> [no: <error>, retry, into: <log>]` | A gate on a node of the shortest path of the `ask` line's `via` route. A sent chip stops at the first gate it fails (gates of a node in the written order), enters no queue, and adds a record with the node, the error and `retry` to the `into` log, which has no `all`. A number value compares numbers, other values only `==` and `!=` |
| `shift <name> [from: <state>, into: <log>]` | A state. Write the states with `box` lines and the paths with `<state> -> <state>: <event>` lines. Name it in the `into` of `ask`, and a sent chip moves the state along the path named by its second field. A chip with no path adds a refused record to the `into` log |
| `tick <name> [count: <ticks>, unit: <unit>, from: <first amount>, gain: <amount per tick>, most: <upper limit>, no: <error>, into: <log>]` | A time axis with an amount. A `press` naming it without `from` moves time by `take` ticks and fills the amount. `add: <amount>` on a `press` adds that amount. Name it in the `into` of `ask`, and the second field is taken as a cost. A chip that costs too much adds a refused record to the `into` log |
| `hash <name> [into: <log>]` | A tree of SHA-256 hashes, built with `node <parent> of <child>, <child>` lines. The second field of the `item` with a leaf's name is its contents. Name it in the `into` of `ask`, and a sent chip rewrites that leaf and recomputes the hashes up to the root. A root that no longer matches adds a record to the `into` log |
| `item <name> [<field>: <value>, ...]` | A chip declared up front |

## Lines in a step (the author's example)

| Line | Meaning |
|---|---|
| `line <part>: <chip>, <chip>, ...` | Sets a queue's contents, or adds a block or record holding those chips |
| `ask <value>, <value>, ...` | Sends a chip, as the reader would |
| `press <name>` | Presses a button |
| `item <name> [<field>: <value>]` | Changes a field of a chip already inside a block |

## How to write it well

- Set `most` on a queue that holds only a few chips, so it does not leave a tall empty box.
- Start with a filled state (a couple of blocks, a few waiting chips) so the reader has something to change.
- Keep fields few (2 to 4) and values short. The first `ask` field is the chip's name.
- Write 2 to 4 example steps that show each control once: a send, a press, an edit.
- Give every `ask` field a `choose` line so the reader picks values from a dropdown. A field without one is a text box.

## Example

```dragon
try Edit a block and break the chain

queue Pending [order: Fee]
chain Ledger [edit: Amount]
ask Payer, Amount, Fee [into: Pending]
choose Payer: you, Dan
choose Amount: 8, 12, 30, 50, 300
choose Fee: 2, 4, 6, 9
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
