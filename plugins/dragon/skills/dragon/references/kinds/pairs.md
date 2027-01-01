# pairs

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

Two systems whose parts play the same roles: UTXO and Daml, SQL and NoSQL, REST and GraphQL, Git and Subversion.
The parts of each system stand in a column, each step joins one pair that plays the same role, and the last steps list where the two systems differ.

Pick `architecture` instead when the parts send things to each other, and `judge` when cases are checked against rules.

## Looks

| First line                     | Look                                                                                                                       |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `pairs <title>`                | The two columns joined by plain lines with a small circle at each end. What the pair shares sits on the middle of the line |
| `pairs <title> [look: middle]` | A middle column between the two columns, and what the pair shares sits in it at the height of the pair                     |

On a narrow page the left column goes on top and the right column below. Each pair line runs down a lane on the right, and what the pair shares sits under the right part.

## Lines

| Line                                                           | Meaning                                                                                                                   |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `side <id> as <name>`                                          | A column. Write exactly two. The first is the left column                                                                 |
| `part <id> as <name> in <side> [note: <note>, icon: <icon>]` | A part. Parts stand in their column in the order written |
| `pair <left part> = <right part>: <text>`                      | Inside a step. The two parts turn solid, and the line and the shared text appear                                          |
| `example <part>: <before> -> <after>`                          | Inside a step. A pair of example tags appears beside the part, or under it when the figure would be wider than 720px. The before tag is struck through and the after tag appears |
| `differ <name> [left: <text>, right: <text>, of: <left part>]` | Inside a step. A band under the rows shows the left text, "≠" and the right text, and the pair of `of` lights up          |

## How to write it well

- Write the parts of both columns in the same order as the pairs, so each pair sits on one row.
- Keep the shared text short. It names what the two parts have in common, not what each one does.
- Use `differ` at the end for what does not match. `of` names the left part of the pair the difference is about.
- A figure with fewer or more than two `side` lines is refused, and so is a `pair`, `example` or `of` that names an undeclared part.

## Examples

```dragon
pairs SQL and NoSQL terms

side sql as SQL
side nosql as NoSQL

part table as Table in sql
part row as Row in sql
part column as Column in sql [note: Fixed type]
part collection as Collection in nosql
part document as Document in nosql
part field as Field in nosql [note: Type per document]

step Table and collection
  say Both gather records of the same kind.
  pair table = collection: A set of records of one kind

step Row and document
  say Both are one record.
  pair row = document: One record
  example document: A flat row -> A nested document

step Column and field
  say Both are one value inside a record.
  pair column = field: One value in a record

step Difference The shape rules
  say SQL fixes the column shapes, and each NoSQL document can have its own fields.
  differ The shape rules [left: Column shapes are fixed with the table, right: Each document can have its own fields, of: column]
```

The same pairs with the shared text in a middle column:

```dragon
pairs Git and Subversion commands [look: middle]

side git as Git
side svn as Subversion

part clone as git clone in git
part pull as git pull in git
part checkout as svn checkout in svn
part update as svn update in svn

step Get a local copy
  say Both bring a repository to your machine.
  pair clone = checkout: Sets up a local working copy

step Take in other changes
  say Both bring in what other people recorded.
  pair pull = update: Takes in other people's changes
```

## The same diagram in JSON

This short JSON draws the [pairs example in the cheatsheet](../cheatsheet.md#pairs).

```json
{
  "kind": "pairs",
  "title": "SQL and NoSQL terms",
  "steps": [
    {
      "title": "Table and collection",
      "say": "Both gather records of the same kind.",
      "lines": [
        {
          "pair": "table",
          "right": "collection",
          "text": "A set of records of one kind"
        }
      ]
    }
  ],
  "sides": [
    {
      "id": "sql",
      "name": "SQL"
    },
    {
      "id": "nosql",
      "name": "NoSQL"
    }
  ],
  "parts": [
    {
      "id": "table",
      "name": "Table",
      "side": "sql"
    },
    {
      "id": "collection",
      "name": "Collection",
      "side": "nosql"
    }
  ]
}
```
