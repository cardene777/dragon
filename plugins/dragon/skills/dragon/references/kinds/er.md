# er

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

How one value goes through rows of several tables that point at each other by keys: an order total gathered from order lines, a library loan, an NFT sale, a token transfer.
Each table is a box of fields, a field with `ref` links to a field of another table, and the steps follow which row is looked up and which value is rewritten.

Pick `pipe` instead when the story is calls between contracts inside one transaction, and `architecture` when the parts are services rather than tables.

## Lines

| Line | Meaning |
|---|---|
| `er <title>` | The first line. A ER diagram |
| `table <id> as <name> [color: ..., icon: ...]` | A table declared before the first `step`. In a hand-drawn diagram whose steps contain only links, related tables are arranged in up to three columns. The id cannot contain a dot |
| `field <name>: <value> [key, ref: <table>.<field>]` | A field of the table above it. `key` marks a primary key and `ref` links it to another field. The linking field represents many rows unless it is the table's sole primary key |
| `about <table>.<field>: <text>` | A field description written before the first `step`. It appears in the table's field list and when the reader selects the field |
| `pick <table>.<field>` | Lights that row and its table frame in the step. The frame keeps a thin color in later steps |
| `<table>.<field> -> <table>.<field> [tag: <value>]` | Runs a value chip along the line between two linked fields. The chip stops halfway. Either direction works |
| `set <table>.<field>: <value>` | Rewrites the value of a field from that step on, in the table color |
| `note <table>.<field>: <text>` | Shows a formula card under the table from that step on. Cards on the same table stack downward |

## How to write it well

- Declare the tables in the order the value travels, so most links join neighboring tables. A link between tables that are not next to each other runs under the tables.
- Give every field a real sample value, and give the key field the value the other tables point at.
- Write `[key]` before `ref` when a field has both: `[key, ref: <table>.<field>]`.
- A line between fields that are not linked by `ref`, a line with a `: <label>`, and a `ref` to a missing table or field are refused. `box`, `group`, `act` and `strip` lines are refused too.
- Pick one row per step where you can. The step number sits at the right of the header of the table that step picks a row from.
- Put the arithmetic on a `note` card and the result in a `set` in the same step, so the reader sees how the value came out.

## Example

```dragon
er Look up the customer of an order

table users as Customers
  field id: U-7 [key]
  field name: Tanaka
  field orders: 2

table orders as Orders
  field id: O-41 [key]
  field user_id: U-7 [ref: users.id]
  field amount: $12

step Look up the order
  say Look up the row of order O-41.
  pick orders.id

step Follow the customer
  say Follow the user_id along the link and look up Tanaka, customer U-7.
  orders.user_id -> users.id [tag: U-7]
  pick users.id

step Count the order
  say Add one to the orders Tanaka has.
  note users.orders: 2 + 1 = 3
  set users.orders: 3
  pick users.orders
```

A `ref` can point to a table declared later in the same diagram.

## The same diagram in JSON

This short JSON draws the [er example in the cheatsheet](../cheatsheet.md#er).

```json
{
  "kind": "er",
  "title": "The customer of an order",
  "tables": [
    {
      "id": "users",
      "name": "Customers",
      "fields": [
        {
          "name": "id",
          "value": "U-7",
          "key": true
        },
        {
          "name": "name",
          "value": "Tanaka"
        }
      ]
    },
    {
      "id": "orders",
      "name": "Orders",
      "fields": [
        {
          "name": "id",
          "value": "O-41",
          "key": true
        },
        {
          "name": "user_id",
          "value": "U-7",
          "ref": "users.id"
        }
      ]
    }
  ],
  "steps": [
    {
      "title": "Follow the key",
      "say": "The order points at its customer by user_id.",
      "lines": [
        {
          "pick": "orders.id"
        },
        {
          "from": "orders.user_id",
          "to": "users.id",
          "tag": "U-7"
        }
      ]
    }
  ]
}
```
