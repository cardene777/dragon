# Cheatsheet

The smallest form of every kind and every part, on one page.
Read this page first, and plan the figures with it ([plan](plan.md)).
Open a kind's own file under `kinds/` only when a figure needs more than this page shows.
Shared syntax: [notation](notation.md). Workflow: [SKILL.md](../SKILL.md).

In diagrams that support clickable details, write `about <id>: <text>` for a box or a group, or `about a->b: <text>` for a line. Write it before the first `step`. Click that part in HTML to open its details.

You can write a diagram as dragon notation or as short JSON. Use the examples for each kind to choose the field names.

Run `dragon redraw order.html --out refreshed` to redraw a saved HTML diagram with the installed version and keep the original. See [embedding and HTML](embed.md) for pages that load dragon from the CDN.

| Notation | Short JSON |
| --- | --- |
| `word id as name [attributes]` | Plural array such as `boxes`, `items`, or `terms`. Use the same attribute names inside each object. |
| `word id: value` | A map from ids to values under the word, such as `"set": { "count": 40 }`. |
| `a -> b: text [attributes]` | A `lines` entry with `from`, `to`, `text`, and any attributes. |
| `word value` | A field such as `now`, `code`, `range`, or `scale`. |
| Head-line `[attributes]` | Top-level fields such as `"shape": "bar"` or `"unit": "%"`. |

Rows can contain numbers, strings, or booleans. For named items, a string supplies both the name and the id; either field can fill in for the other. When all content belongs to one step, place its fields at the top level and omit `steps`. When `steps` is present, a flow's top-level `lines` are unused paths. A step can omit `say`. Run `dragon schema <kind>` for the fields and `dragon check <file.json>` to locate errors by JSON path.

## The same diagram in three forms

```dragon
sequence Ping
box a as A
box b as B
step Send
  a -> b: ping
```

```json
{
  "kind": "sequence",
  "title": "Ping",
  "boxes": [
    { "id": "a", "name": "A" },
    { "id": "b", "name": "B" }
  ],
  "steps": [{ "title": "Send", "lines": [{ "from": "a", "to": "b", "text": "ping" }] }]
}
```

```html
<dg-sequence title="Ping">
  <dg-box id="a">A</dg-box>
  <dg-box id="b">B</dg-box>
  <dg-step title="Send">
    <dg-body>ping</dg-body>
    <dg-edge from="a" to="b">ping</dg-edge>
  </dg-step>
</dg-sequence>
```

## Kinds

The first word of a diagram is its kind.

In `flow`, `state`, and `steps`, use `color: blue` for a successful finish, `color: rose` for a stopped finish, and `color: amber` for waiting. Green marks the focus.

| Group | Kind | Question |
|---|---|---|
| Structure | [`architecture`](kinds/architecture.md) | Which parts make up the system, and what passes between them? |
| | [`pipe`](kinds/pipe.md) | Where does money or another balance flow, and which calls cause it? |
| | [`layers`](kinds/layers.md) | What does each layer rely on below it? |
| Process | [`flow`](kinds/flow.md) | Which path does a decision lead to? |
| | [`sequence`](kinds/sequence.md) | Who sends what to whom, and in what order? |
| | [`state`](kinds/state.md) | Which events move something from one state to another? |
| | [`steps`](kinds/steps.md) | What should I do first, next, and last? |
| | [`cycle`](kinds/cycle.md) | Which steps repeat, and where does the next round begin? |
| | [`git`](kinds/git.md) | How do commits and branches diverge, merge, or move? |
| Relations | [`er`](kinds/er.md) | Which tables and fields refer to one another? |
| | [`mind`](kinds/mind.md) | Which ideas grow out of a main idea? |
| | [`tree`](kinds/tree.md) | What branches from parent to child, such as an organization, site map, or Merkle tree? |
| | [`match`](kinds/match.md) | Which items on one side match which items on the other? |
| | [`net`](kinds/net.md) | What is connected, and how strong are the connections? |
| Time and numbers | [`chart`](kinds/chart.md) | How do the values compare, change, or divide the whole? |
| | [`time`](kinds/time.md) | When did events happen, and how far apart were they? |
| | [`plan`](kinds/plan.md) | When does each task start and finish, and what does it depend on? |
| | [`sankey`](kinds/sankey.md) | How much moves from each source to each destination? |
| | [`sum`](kinds/sum.md) | Which amounts and operations produce the result? |
| | [`scale`](kinds/scale.md) | Where does a value sit against its target or range? |
| | [`heat`](kinds/heat.md) | Where or when is there more of something? |
| | [`stat`](kinds/stat.md) | Which key numbers should the reader see first? |
| Comparison | [`judge`](kinds/judge.md) | Which cases meet each rule, and what is the result? |
| | [`matrix`](kinds/matrix.md) | Where do items sit against two measures? |
| | [`compare`](kinds/compare.md) | What changed or differs between two options, row by row? |
| | [`table`](kinds/table.md) | How do several candidates compare across the same rows? |
| | [`venn`](kinds/venn.md) | Which items belong to each set and to their overlaps? |
| | [`pairs`](kinds/pairs.md) | Which parts correspond, and what differs between them? |
| Parts and roles | [`lineup`](kinds/lineup.md) | What sits in each lane or layer, and how does it move? |
| | [`cards`](kinds/cards.md) | Who holds each card before and after a handoff? |
| | [`nest`](kinds/nest.md) | Which smaller scopes belong inside which larger ones? |
| | [`parts`](kinds/parts.md) | What does each part of a code, term, or label mean? |
| | [`stock`](kinds/stock.md) | What is available, what was used, and what remains? |
| | [`try`](kinds/try.md) | What happens when a reader changes an input and tries it? |
| | [`checkout`](kinds/checkout.md) | How does a purchase move from selection to payment and receipt? |

### architecture

Omit shape for left-to-right placement. Use `[shape: layers]` to stack groups or `[shape: rooms]` for room walls with doorways. Add `[main]` to a line to emphasize it and its two box outlines.
`strip` and `set` attach a receipt showing the changed fields to the receiving box in the handwritten design.

```dragon
architecture Upload a photo

box app as Photo app
group cloud as Cloud [color: blue]
  box api as Upload API [note: checks the file]
  box store as Storage
end

step Upload
  say The app sends the photo, and the API checks it and stores it.
  app -> api: upload [main]
  api -> store: save
```

### sequence

```dragon
sequence Sign in

box browser as Browser
box app as App server

step Ask
  say The browser sends the ID and the password, and the server answers.
  browser -> app: POST /login
  app -> browser: 200 OK
```

### state

```dragon
state A support ticket

box open as Open
box done as Done [color: blue]

step Open it
  say A report opens the ticket.
  start -> open: Report

step Close it
  say The fix closes the ticket.
  open -> done: Fix
  done -> finish
```

### flow

`choice` is a yes/no diamond. A line written before the first `step` is a dotted path not taken.

```dragon
flow Check a password

box input as Input
choice pw as Password correct?
box done as Signed in [color: blue]
box err as Show an error [color: rose]

pw -> err: No

step Enter
  say The user enters a password.
  start -> input
  input -> pw: Send

step Sign in
  say The password is correct, so the user is signed in.
  pw -> done: Yes
  done -> finish
```

### judge

`fail` names the rules a case breaks. Every other cell gets ✓. `[stop]` leaves the later columns unchecked.

```dragon
judge Which sign-ups to refuse

rule mail as Email [value: has @]
rule pw as Password [value: 8 or more]

case Ann [note: all filled in]
case Ben [note: short password]
  fail pw: 5
case Cal [note: no email]
  fail mail: empty [stop]
```

### time

```dragon
time Retry with back-off

scale min 1min 8
row attempt as Attempts [color: blue]
point first at 0
point last at 3

step Fail
  say The first try fails at minute 0.
  now -> 0
  note first: Failed [color: rose]

step Retry
  say The retry waits three minutes and goes through.
  now -> 3
  span 0-3: wait [color: amber]
  note last: Delivered [color: green]
```

### cycle

Use `[shape: groups]` for panels, `[shape: ring]` for a ring, or `[shape: center]` to feature the current task in a card. With no shape, two to five stages with at least five boxes and at least two tasks in one stage use panels. A return such as `sell -> shelf: Out of stock` keeps the ring. Lines going forward must go to the next box.

In the handwritten look, an arrow draws itself unless it carries something. Use `[carry: package]` on the first line for a shared icon or on an individual edge to override it. Use `from` for the source box icon and `none` to draw an arrow with no cargo. On returns, write any carry on the edge itself.

```dragon
cycle The weekly review

box plan as Decide
box work as Do
box look as Look back

step Do
  say Work on what was decided.
  plan -> work

step Look back
  say Look back, and take what is left to the next plan.
  work -> look
  look -> plan
```

### lineup

```dragon
lineup A queue

box wait as Waiting
box done as Done [color: blue]

item a, b

step Line up
  say Two jobs wait.
  line wait: a, b

step Serve
  say The first job is done.
  line wait: b
  line done: a
```

### cards

```dragon
cards Hand over a ticket

box ann as Ann
box ben as Ben

item t1 as Ticket #1 in ann [amount: 1 seat]

step Hand it over
  say Ann gives her ticket to Ben.
  ann -> t1: Give
  item t1 in ben
```

### stock

```dragon
stock A transaction changes the pool

pool utxo as UTXO set

item a as a1f3:0 in utxo [amount: 0.5 BTC]
item b as c9d2:1 in utxo [amount: 0.3 BTC]

event tx as Tx b7c2

step Spend and make
  say The transaction uses both outputs and makes a new one.
  use tx: a, b
  make tx: c as b7c2:0 [amount: 0.8 BTC]
```

### pairs

```dragon
pairs SQL and NoSQL terms

side sql as SQL
side nosql as NoSQL

part table as Table in sql
part collection as Collection in nosql

step Table and collection
  say Both gather records of the same kind.
  pair table = collection: A set of records of one kind
```

### pipe

```dragon
pipe Pay a shop

box alice as Alice
box shop as Shop
box usdc as USDC

hold alice: 100 USDC
hold shop: 0 USDC

step Pay
  say Alice asks USDC to send 30 to the shop.
  alice -> usdc: transfer shop 30
  move usdc: 30 alice -> shop
  return usdc: true
```

### git

```dragon
git Merge a feature

branch main
branch feature

step Work on a branch
  say feature is cut from A and gets commit B.
  commit A on main
  feature from A
  commit B on feature

step Merge
  say main takes feature with a merge commit.
  commit M on main merge feature
```

### tree

```dragon
tree Hash two files

step Hash
  say Each file is hashed into a leaf.
  leaf a [hash: 3fa0]
  leaf b [hash: 8b04]

step Join
  say The two leaves join into the root.
  node root of a, b [hash: 7a21]
```

### er

```dragon
er The customer of an order

table users as Customers
  field id: U-7 [key]
  field name: Tanaka

table orders as Orders
  field id: O-41 [key]
  field user_id: U-7 [ref: users.id]

step Follow the key
  say The order points at its customer by user_id.
  pick orders.id
  orders.user_id -> users.id [tag: U-7]
```

### mind

```dragon
mind Features of a budget app

step The topic
  say The app is the topic in the middle.
  idea app as Budget app

step Input
  say Ways to log money grow out of it.
  idea input as Input of app
  idea scan as Scan receipts of input
```

### chart

The head line needs a shape: `donut`, `bar`, `column`, `funnel`, `waterfall`, `dots` or `line`.

A line chart uses a closer scale when its positive values are close together. Set `axis: zero` to start at zero.

```dragon
chart Share by OS [shape: bar, unit: %]

item ios as iOS
item android as Android

step 2024
  say Android has the larger share.
  set ios: 40
  set android: 58
```

### sankey

```dragon
sankey Where the pocket money goes

box pay as Pocket money
box food as Food
box save as Savings

step Split it
  say Most goes to food, and the rest is saved.
  pay -> food: 70
  pay -> save: 30
```

### matrix

The four boxes fill the areas in the order written.

```dragon
matrix Sort tasks

axis Urgency [from: low, to: high]
axis Importance [from: low, to: high]

box plan as Schedule it
box now as Do it now
box drop as Drop it
box ask as Hand it off

item report as Report due tomorrow
item feed as Social feed

step Sort
  say The report is urgent and important. The feed is neither.
  line now: report
  line drop: feed
```

### venn

```dragon
venn Morning and night runners

item morning as Run in the morning
item night as Run at night

step Count
  say 30 run in the morning, 20 at night, and 5 at both times.
  set morning: 30
  set night: 20
  set morning & night: 5
```

### try

```dragon
try Add to a queue

queue Pending [order: Fee]
ask Payer, Fee [into: Pending]

item p1 [Fee: 4]

step Wait
  say One payment waits.
  line Pending: p1

step You add one
  say Your payment joins the line by its fee.
  ask you, 9
```

### checkout

```dragon
checkout acp as "Approve a purchase" [version: 1, note: "Change the delivery, then approve the latest quote."]
party buyer as "You" [role: buyer, note: "Purchase decision", icon: user]
party agent as "Agent" [role: agent, note: "Connect information", icon: agent]
party seller as "Merchant" [role: seller, note: "Terms and orders", icon: shop]
party processor as "Payment provider" [role: payment, note: "Process payment", icon: card]
flow orders as "Order flow" [buyer: buyer, agent: agent, seller: seller, payment: processor, wire: horizontal, carry: message]
product shoes as "Running shoes" [price: 18000, min: 1, max: 3, initial: 1, unit: items, merchant: "Example shop", art: shoe]
delivery shipping as "Delivery" [initial: standard]
option standard as "Standard" [for: shipping, fee: 1000, note: "Lower delivery fee", icon: truck]
option pickup as "Pickup" [for: shipping, fee: 0, note: "No delivery", icon: bag]
budget spending as "Budget" [min: 15000, max: 60000, step: 500, initial: 20000]
total quote as "Merchant total" [product: shoes, delivery: shipping, rule: price * quantity + fee]
approval consent as "Approve latest terms" [total: quote, invalidates: "quantity, delivery"]
payment delegated as "Payment for this purchase" [approval: consent, limit: approved-total]
order result as "Order" [payment: delegated, policy: once]
scenario normal as "Normal purchase" [outcome: normal]
scenario declined as "Payment declined" [outcome: decline]
scenario missing as "Lost response" [outcome: lost]
```

### layers

Something built in layers, each one held up by the one below: a web app from the page down to the machine, a network stack, a company from the shop floor to the office.
Pick `nest` when a wide scope contains a narrow one, and `architecture` when things flow between parts.

```dragon
layers A web app
box page as Page [note: what people see]
box api as API [note: rules and checks, color: green]
box db as Database [note: what is kept]
```

### match

Which thing on the left goes with which thing on the right: questions and the team that answers them, dishes and drinks, fields in two systems.
Pick `pairs` when every part has exactly one partner and the point is how they differ, and `net` when there are no two sides.

```dragon
match Who answers what
group asks as Questions
  box late as Not here yet
  box size as Wrong size
end
group teams as Teams
  box ship as Delivery
  box back as Returns
end
step Sort
  late -> ship
  size -> back
```

### net

How things are connected and how strongly, with no order or direction to it: items bought together, people who work together, topics that come up together.
Pick `architecture` when something flows along the lines, and `mind` when everything spreads from one idea.

```dragon
net Bought together
box shoe as Shoes [main]
box sock as Socks
box lace as Laces
step Count
  shoe -> sock: 96 times
  shoe -> lace: 31 times
```

### steps

A procedure with one path and no branches: how to return a parcel, how to apply, how to brew coffee.
Pick `flow` when it branches on a question, `cycle` when it goes around again, and `state` when one thing changes status.

```dragon
steps Return a parcel
box ask as Ask online
box pack as Box it
box send as Hand it over
box paid as Get the money back [color: blue]
step Go
  ask -> pack
  pack -> send
  send -> paid
```

### plan

Tasks laid out over dates, and where things stand today: a product launch, a move, a release.
Pick `time` when the scale is hours, seconds, slots, or day numbers instead of calendar dates.

```dragon
plan Launch
scale 2027-01-01 2027-03-31
task design as Design 2027-01-05 2027-01-31
task build as Build 2027-02-01 2027-03-10
point open as Open at 2027-03-20 [color: blue]
step Today
  now -> 2027-02-10
```

### sum

How an amount is worked out: a price with shipping and a discount, a bill, a score.
Pick `chart` with `[shape: waterfall]` when the sizes of the changes matter more than the formula.

```dragon
sum What you pay
step Add up
  term shoes as Shoes: $85
  term ship as Shipping: $8 [op: +]
  term off as Discount: $5 [op: −]
  term total as You pay: $88 [op: =, main]
```

### scale

Whether one value is too low, right, or too high: stock on hand, hours of sleep, a temperature.
Pick `stat` for several numbers at once, and `chart` when it changes over time.

```dragon
scale Shoes in stock [unit: pairs]
range 0 100
band Too few: 0 20 [color: rose]
band Right: 20 70 [color: green]
band Too many: 70 100 [color: amber]
step Now
  set now: 12
```

### heat

Where a count is high across two sets of categories: orders by weekday and hour, errors by service and region.
Pick `chart` when there is only one set of categories, and `table` when the cells are words.

```dragon
heat Orders by day
column sat as Sat
column sun as Sun
row noon as Noon
row night as Night
step Count
  set noon.sat: 31
  set noon.sun: 28
  set night.sat: 57
  set night.sun: 41
```

### stat

The few numbers that matter, large: last month's shop, a status page, a report's first figure.
Pick `chart` when the comparison between items is the point.

```dragon
stat Last month
step Sum up
  metric sales as Sales: $72,800 [main, note: 20% more, past: 480 562 607 728]
  metric back as Returns: 41 [note: 6 fewer]
```

### compare

Two states of one thing or two options, line by line: before and after a redesign, rent or buy.
Pick `table` for three or more candidates, and `pairs` when parts of two systems play the same roles.

```dragon
compare Order page
column before as Before
column after as After [color: blue]
step Compare
  row Fields to fill: 12, 4
  row Time to finish: 5 min, 1 min
```

### table

Several candidates compared on the same points: plans, delivery options, libraries.
Pick `compare` for exactly two, and `judge` when each row is a rule that passes or blocks.

```dragon
table Ways to ship
column mail as Mail
column fast as Express [main]
column shop as Pick up
step Compare
  row Arrives in: 3 days, 1 day, Today
  row Fee: $5, $9, $0
  row Tracking: No, Yes, No
```

### nest

Scopes inside scopes, where the inner one follows the outer one's rule or has its own: shipping zones, permission scopes, network boundaries.
Pick `layers` when one thing rests on another, and `tree` when a parent has several children.

```dragon
nest Shipping zones
box world as World [amount: $28]
box home as Country [in: world, amount: $8]
box city as City [in: home, amount: $0, color: blue]
```

### parts

What each part of a code, an address, or a line of text means: an order number, an IP address, a URL.
Pick `nest` when the parts are scopes rather than characters.

```dragon
parts Reading a tag
code RN-240-W
step Split
  part 1-2 as Type: running
  part 4-6 as Size: 24 cm
  part 8-8 as Color: white
```

## Parts

Parts go inside a diagram of a kind above.

| Part | What it adds | Kinds that take it |
|---|---|---|
| Note card `[note: pop]` | Long box notes move to a card that opens on a click, so the boxes stay small | `sequence`, `architecture`, `state`, `git`, `time`, `tree`, `flow`, and `lineup` where only gauges get cards |
| Scene `scene ... end` | Up to three cases that share the first steps and then split, shown together or one at a time | `flow`, `lineup` |
| Decision table | Cases checked rule by rule, each getting a verdict | The `judge` kind above |
| Gauge `gauge` and `set` | An amount against a limit, as a bar that moves step by step | `flow`, `lineup` |
| Your own block | A box, line or icon that no kind has | Any kind ([blocks](blocks.md)) |

### Note cards

`[note: pop]` on the first line. `example:` on a box adds a gray band at the bottom of its card.

```dragon
architecture Take an order [note: pop]

box shop as Shop [note: Takes the order and checks the stock before it asks the warehouse, example: Three orders go out together]
box store as Warehouse [note: Keeps the goods and ships them]

step Ask
  say The shop asks the warehouse to ship.
  shop -> store: ship
```

### Scenes

Write the shared steps once, then each case's own steps between `scene <name>` and `end`.
`stop <reason>` ends a scene. `[scenes: stack]` shows the scenes together, and `[scenes: pick]` follows the one picked.

```dragon
flow Two outcomes of a transfer [scenes: stack]

box ask as Ask to transfer
box look as Check the payee
box send as Send
box back as Send back

step Ask
  say A user asks to transfer money. Both scenes share this step.
  start -> ask
  ask -> look: payee

scene Payee is right
  step Send
    say The payee is registered, so the money is sent.
    look -> send: right
end

scene Payee is wrong
  step Send back
    say The payee is not registered, so the transfer is sent back.
    look -> back: wrong
    stop The payee is not registered
end
```

### Gauges

`gauge` before the first `step`, under its `on` box. `set <gauge>: <total>` in a step moves the bar.
`set <gauge>: <confirmed> [hold: <held>]` paints the held amount in a pale shade after the confirmed one and lists both under the bar. A `set` without `hold` clears it.
With `[note: pop]` on the first line of a flow or an assignment board, clicking a gauge opens a card that lists each step's change and value, up to the step on screen.
A total over `limit` grows in red and shows the `over` text.

```dragon
flow Stop at the daily budget

box agent as Agent
box check as Budget check
box pay as Payment

gauge budget as Daily budget [on: check, limit: 100, unit: USD, over: Stopped]

step Pay 60
  say The first payment uses 60 of the 100 budget.
  agent -> check: 60 USD
  check -> pay: Pay
  set budget: 60

step Stop at 120
  say The next payment would make 120, so it stops.
  agent -> check: 60 USD
  set budget: 120
```
