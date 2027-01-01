# plan

Shared syntax: [notation](../notation.md). Workflow: [SKILL.md](../../SKILL.md).

## When to use

Tasks laid out over dates, and where things stand today: a product launch, a move, a release.
Pick `time` when the scale is hours, seconds, slots, or day numbers instead of calendar dates.

## Lines

Add the declarations first, then the lines that fill the figure.

| Line | Meaning |
|---|---|
| `scale 2027-01-01 2027-06-30` | The dates at the left and right edges. |
| `task design as Design 2027-01-10 2027-02-10` | One task, with its start and end dates. |
| `point ok as Go decision at 2027-04-05` | A milestone on a single day. |
| `now -> 2027-04-28` | The line for today. |
| `about design: Under 200 grams, in three colors.` | The text shown when the task is pressed. |

## Attributes

| On | Optional attributes | Use |
| --- | --- | --- |
| Task or milestone | `color` | An optional accent for a bar or milestone. |

## Requirements and limits

Write `scale YYYY-MM-DD YYYY-MM-DD` first. Write `task <id> as <name> <start> <end>` or `point <id> as <name> at <date>`. Both ends of the scale and of a task are inclusive. Dates must exist and fall inside the scale; a task can start and end on the same day. The scale needs at least two dates. A `step` and `say` are optional.

## How to write it well

- Write dates as `2027-01-10`. The `scale` line sets the left and right edges.
- `now -> <date>` splits the tasks into done, running, and planned.
- Use `point <id> as <name> at <date>` for a day that matters on its own.
- Write `about <id>: <text>` before the first `step` for what opens when a reader presses that part.

## Smallest form

```dragon
plan Launch
scale 2027-01-01 2027-03-31
task design as Design 2027-01-05 2027-01-31
task build as Build 2027-02-01 2027-03-10
point open as Open at 2027-03-20 [color: blue]
step Today
  now -> 2027-02-10
```

## Example

```dragon
// The dates until a new shoe goes on sale
plan Until the new running shoes go on sale
scale 2027-01-01 2027-06-30
task design as Design 2027-01-10 2027-02-10
task sample as Make samples 2027-02-05 2027-03-10
task test as Try on by 20 people 2027-03-10 2027-04-05
task make as Factory run 2027-04-05 2027-05-25
task photo as Photos 2027-04-20 2027-05-05
task page as Build the page 2027-05-01 2027-06-05
point ok as Go decision at 2027-04-05
point open as On sale at 2027-06-15 [color: blue]
about design: Under 200 grams, in three colors.
about sample: The factory makes 10 pairs. Measure the firmness and the weight.
about test: Runners and walkers wear them for two weeks each and report sore spots.
about make: 600 pairs at first. Last year's sales decide how many per size.
about photo: Shots of each color, worn and from below.
about page: Photos, a size chart, and comments from the testers.
about ok: The day to decide, based on the test.
about open: The page opens at 10 in the morning.
step Today
  say The factory run is under way.
  now -> 2027-04-28
```

Write the `now` date as `YYYY-MM-DD`. In short JSON, for example, use `"now": "2027-04-28"`.

## The same diagram in JSON

This short JSON draws the [plan example in the cheatsheet](../cheatsheet.md#plan).

```json
{
  "kind": "plan",
  "title": "Launch",
  "scale": {
    "from": "2027-01-01",
    "to": "2027-03-31"
  },
  "tasks": [
    {
      "id": "design",
      "name": "Design",
      "from": "2027-01-05",
      "to": "2027-01-31"
    },
    {
      "id": "build",
      "name": "Build",
      "from": "2027-02-01",
      "to": "2027-03-10"
    }
  ],
  "points": [
    {
      "id": "open",
      "at": "2027-03-20",
      "name": "Open",
      "color": "blue"
    }
  ],
  "steps": [
    {
      "title": "Today",
      "say": "Today",
      "now": "2027-02-10"
    }
  ]
}
```
