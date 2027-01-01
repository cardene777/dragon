# stock

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

A set of things that never change, where an event uses whole things up and makes new ones: unspent transaction outputs (UTXO), lots on a warehouse shelf, the active contracts of a Daml ledger, single-use coupons.
The figure shows which things are in the pool at each step, which event used them, and which new things took their places.

Pick `cards` instead when an owner's balance is rewritten in place, `lineup` when items wait in a queue and move between lanes, and `judge` when cases are only checked against rules without anything being used.

## Looks

| First line                     | Look                                                                                                                                                            |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `stock <title>`                | A pool with a mouth on its left edge. Each event is a gate in front of the mouth, and used things drop into a tray under the gates                              |
| `stock <title> [look: zones]`  | Two areas, unused on top and used below, with each event as a bridge across the border                                                                          |
| `stock <title> [shape: chain]` | Events as tags from left to right, and each thing as a line from the event that made it to the event that used it. Lines nobody used stay open at the right end |

A figure with no `pool` line draws each event as a frame that holds its inputs on the left and the things it made on the right.
On a narrow page the parts are stacked from top to bottom and the pool goes last. A chain runs from top to bottom.

## Lines before the first step

Write them in this order. Lines of the same word keep the order you wrote.

| Line                                                                                       | Meaning                                                                       |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `queue <id> as <name>`                                                                     | An order band at the top. At most one                                         |
| `table <id> as <name> [key: <key column>, value: <value column>]`                          | A two-column table that is rewritten in place. At most one                    |
| `  row <id> as <name>: <value>`                                                            | A table row, indented under `table`                                           |
| `pool <id> as <name> [note: <note>]`                                                       | The pool. At most one                                                         |
| `rule <id> as <name>`                                                                      | A rule. Rules are numbered from 1 in the order written                        |
| `item <id> as <name> in <pool> [amount: <number> <unit>, lock: <condition>, note: <note>]` | A thing. Leave out `in` for a thing outside the pool. Every field is optional |
| `event <id> as <name> [note: <note>, from: earlier]`                                       | An event. `from: earlier` marks an event whose earlier history is left out    |

## Lines inside a step

| Line                                                                        | What happens                                                                                                                |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `input <id> of <event> -> <thing> [proof: <proof>]`                         | An input appears inside the event and a line points at the thing                                                            |
| `point <event>: <thing>, <thing>`                                           | A line from the event points at the things. Nothing changes, and the line stays in later steps                              |
| `unlock <input>`                                                            | The input's proof meets the condition of the thing it points at, and the line turns green                                   |
| `use <event>: <thing>, <thing>`                                             | The things slide out through the gate into the tray and are struck through                                                  |
| `make <event>: <id> as <name> [amount: <number> <unit>, lock: <condition>]` | A new thing comes out of the gate into a free place in the pool                                                             |
| `check <event>`                                                             | The gate checks the rules from the top. Every rule without a `fail` gets ✓                                                  |
| `fail <rule>: <value> [stop]`                                               | Written after `check`. That rule gets ✕ with the value. Rules after a `[stop]` get "—"                                      |
| `refuse <event>: <reason>`                                                  | The event gets a refusal tag and the pool does not change. Lines from the event to used things turn red                     |
| `line <queue>: <event>, <event>`                                            | Puts the events in the order band in this order                                                                             |
| `pick <thing or row>, <thing or row> [sum: <name>]`                         | Marks things and rows and fades the rest. With `sum`, a tag shows the total of the marked things' amounts                   |
| `pick unused [sum: <name>]`                                                 | Marks every thing nobody has used yet                                                                                       |
| `diff <event>: <name>`                                                      | A tag under the event shows the amounts of the inputs minus the amounts of the things it made                               |
| `set <row>: <value> [by: <event>]`                                          | Rewrites the row in place, with the old value struck through in that step. `by` draws a thin line from the event to the row |
| `note <pool or table>: <text>`                                              | Rewrites the note of the pool or the table                                                                                  |

## How to write it well

- Give every thing an `amount` with the same unit when the figure adds them up. Sums and differences are exact for decimals, so `0.6 BTC` and `0.19 BTC` add up to `0.79 BTC`.
- A thing used once cannot be used again. A second `use` of the same thing, in a later step or in the same line, is refused with the line number of the first `use`.
- A `use`, `input`, `point` or `pick` that names a thing no `item` or `make` line declared is refused with the line and column of the name.
- Things nobody uses keep their place in every step, and a new thing takes the place a used thing left, so a reader can follow which thing replaced which.
- Keep names short (`a1f3:0`, `Lot L-101`), since they sit on cards. Put the owner or the expiry in `lock`.

## Examples

```dragon
stock A transaction changes the UTXO set

pool utxo as UTXO set [note: The ledger as it stands]

item a as a1f3:0 in utxo [amount: 0.5 BTC, lock: Alice's key]
item b as c9d2:1 in utxo [amount: 0.3 BTC, lock: Alice's key]
item c as 9e41:0 in utxo [amount: 0.4 BTC, lock: Carol's key]

event tx as Tx b7c2

step The set now
  say The three outputs in the set are the state of the ledger.

step Spend the inputs
  say Tx b7c2 spends both of Alice's outputs whole.
  use tx: a, b

step Add the new outputs
  say Tx b7c2 creates an output for Bob and a change output for Alice.
  make tx: d as b7c2:0 [amount: 0.6 BTC, lock: Bob's key]
  make tx: e as b7c2:1 [amount: 0.19 BTC, lock: Alice's key]

step Count what Alice holds
  say Alice holds the sum of the outputs her key can spend.
  pick e [sum: Outputs Alice's key can spend]
```

The same pool as two areas with `[look: zones]`:

```dragon
stock The Daml active contract set changes [look: zones]

pool acs as Active contract set

item iou1 as Iou#1 in acs [amount: 100 USD, lock: Owner Alice]
item iou2 as Iou#2 in acs [amount: 40 USD, lock: Owner Carol]

event transfer as Exercise Transfer

step The choice archives a contract
  say Exercising Transfer archives Iou#1.
  use transfer: iou1

step A new contract is created
  say The same transaction creates Iou#3 for Bob.
  make transfer: iou3 as Iou#3 [amount: 100 USD, lock: Owner Bob]
```

Events checked against rules in order, with `[stop]` and a refusal:

```dragon
stock A coupon that works once

queue order as Order queue

pool valid as Usable coupons

rule r1 as The coupon is still usable
rule r2 as The coupon has not expired

item c1 as SPRING10 in valid [amount: 10 USD]

event o1 as Order 18
event o2 as Order 19

step Two orders arrive
  say Both orders point at the same coupon.
  point o1: c1
  point o2: c1
  line order: o1, o2

step Check order 18
  say Order 18 passes both rules and uses the coupon.
  check o1
  use o1: c1

step Check order 19
  say The coupon is gone, so order 19 stops at the first rule.
  check o2
  fail r1: SPRING10 is used [stop]
  refuse o2: Used twice
```

A chain with `[shape: chain]`. `pick unused` marks the open ends and the same things in the pool:

```dragon
stock Outputs chain transactions together [shape: chain]

pool utxo as UTXO set

event g as Tx a1f3 [from: earlier]
event t1 as Tx b7c2

step An earlier transaction creates outputs
  say Tx a1f3 creates two outputs.
  make g: o1 as a1f3:0 [amount: 0.5 BTC]
  make g: o2 as a1f3:1 [amount: 0.3 BTC]

step Tx b7c2 spends both
  say Tx b7c2 spends both and creates two new outputs.
  use t1: o1, o2
  make t1: o3 as b7c2:0 [amount: 0.6 BTC]
  make t1: o4 as b7c2:1 [amount: 0.19 BTC]

step The open ends are the set
  say The outputs nobody spent are the set.
  pick unused
```

Without a pool, each event is a frame with its inputs and outputs, and `diff` shows the fee:

```dragon
stock The parts of tx b7c2

item a as a1f3:0 [amount: 0.5 BTC, lock: Alice's key]
item b as c9d2:1 [amount: 0.3 BTC, lock: Alice's key]

event tx as Tx b7c2

step Inputs point at outputs
  say Each input points at the output it spends.
  input in0 of tx -> a [proof: Alice's signature]
  input in1 of tx -> b [proof: Alice's signature]

step The proofs meet the conditions
  say Each signature meets the condition of its output.
  unlock in0
  unlock in1

step New outputs
  say The transaction creates two outputs.
  make tx: c as b7c2:0 [amount: 0.6 BTC, lock: Bob's key]
  make tx: d as b7c2:1 [amount: 0.19 BTC, lock: Alice's key]

step The difference is the fee
  say The inputs minus the outputs is the fee.
  diff tx: Fee
```

A table rewritten in place next to a pool:

```dragon
stock The same payment in two ledgers

table acct as Balances [key: Owner, value: Balance]
  row alice as Alice: 0.8 BTC
  row bob as Bob: 0 BTC

pool bag as Unspent outputs

item o1 as Alice's output in bag [amount: 0.5 BTC]
item o2 as Alice's output in bag [amount: 0.3 BTC]

event pay as Alice pays Bob

step Rewrite the balances
  say The table changes the numbers in place.
  set alice: 0.2 BTC [by: pay]
  set bob: 0.6 BTC [by: pay]

step Use up and make
  say The pool uses whole outputs and makes new ones.
  use pay: o1, o2
  make pay: o3 as Bob's output [amount: 0.6 BTC]
  make pay: o4 as Alice's change [amount: 0.2 BTC]
```

## The same diagram in JSON

This short JSON draws the [stock example in the cheatsheet](../cheatsheet.md#stock).

```json
{
  "kind": "stock",
  "title": "A transaction changes the pool",
  "steps": [
    {
      "title": "Spend and make",
      "say": "The transaction uses both outputs and makes a new one.",
      "lines": [
        {
          "use": "tx",
          "items": [
            "a",
            "b"
          ]
        },
        {
          "make": "tx",
          "id": "c",
          "name": "b7c2:0",
          "amount": "0.8 BTC"
        }
      ]
    }
  ],
  "pools": [
    {
      "id": "utxo",
      "name": "UTXO set"
    }
  ],
  "items": [
    {
      "id": "a",
      "name": "a1f3:0",
      "in": "utxo",
      "amount": "0.5 BTC"
    },
    {
      "id": "b",
      "name": "c9d2:1",
      "in": "utxo",
      "amount": "0.3 BTC"
    }
  ],
  "events": [
    {
      "id": "tx",
      "name": "Tx b7c2"
    }
  ]
}
```
