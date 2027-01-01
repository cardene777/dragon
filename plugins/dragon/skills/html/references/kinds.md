# The smallest HTML form of every kind

Copy the block of the kind you need and change the names. Every element closes with its own end tag.

## sequence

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

## architecture

```html
<dg-architecture title="Upload a photo">
  <dg-group id="cloud" color="blue">Cloud</dg-group>
  <dg-box id="app">Photo app</dg-box>
  <dg-box id="api" sub="checks the file" region="cloud">Upload API</dg-box>
  <dg-box id="store" region="cloud">Storage</dg-box>
  <dg-step title="Upload">
    <dg-body>The app sends the photo, and the API checks it and stores it.</dg-body>
    <dg-edge from="app" to="api" main="true">upload</dg-edge>
    <dg-edge from="api" to="store">save</dg-edge>
  </dg-step>
</dg-architecture>
```

## state

```html
<dg-state title="A support ticket">
  <dg-box id="open">Open</dg-box>
  <dg-box id="done" color="blue">Done</dg-box>
  <dg-step title="Open it">
    <dg-body>A report opens the ticket.</dg-body>
    <dg-edge from="start" to="open">Report</dg-edge>
  </dg-step>
  <dg-step title="Close it">
    <dg-body>The fix closes the ticket.</dg-body>
    <dg-edge from="open" to="done">Fix</dg-edge>
    <dg-edge from="done" to="finish"></dg-edge>
  </dg-step>
</dg-state>
```

## flow

```html
<dg-flow title="Check a password">
  <dg-box id="input">Input</dg-box>
  <dg-box id="done" color="blue">Signed in</dg-box>
  <dg-box id="err" color="rose">Show an error</dg-box>
  <dg-choice id="pw">Password correct?</dg-choice>
  <dg-path from="pw" to="err">No</dg-path>
  <dg-step title="Enter">
    <dg-body>The user enters a password.</dg-body>
    <dg-edge from="start" to="input"></dg-edge>
    <dg-edge from="input" to="pw">Send</dg-edge>
  </dg-step>
  <dg-step title="Sign in">
    <dg-body>The password is correct, so the user is signed in.</dg-body>
    <dg-edge from="pw" to="done">Yes</dg-edge>
    <dg-edge from="done" to="finish"></dg-edge>
  </dg-step>
</dg-flow>
```

## judge

```html
<dg-judge title="Which sign-ups to refuse">
  <dg-judge>
    <dg-rule id="mail" value="has @">Email</dg-rule>
    <dg-rule id="pw" value="8 or more">Password</dg-rule>
    <dg-case note="all filled in">Ann</dg-case>
    <dg-case note="short password" name="Ben">
      <dg-fail rule="pw" value="5"></dg-fail>
    </dg-case>
    <dg-case note="no email" name="Cal">
      <dg-fail rule="mail" value="empty" stop="true"></dg-fail>
    </dg-case>
  </dg-judge>
  <dg-step title="Email">
    <dg-body>has @</dg-body>
  </dg-step>
  <dg-step title="Password">
    <dg-body>8 or more</dg-body>
  </dg-step>
  <dg-step title="Which sign-ups to refuse">
    <dg-body>Which sign-ups to refuse</dg-body>
  </dg-step>
</dg-judge>
```

## time

```html
<dg-time title="Retry with back-off">
  <dg-scale unit="min" length="1min" count="8"></dg-scale>
  <dg-row id="attempt" color="blue">Attempts</dg-row>
  <dg-point id="first" at="0"></dg-point>
  <dg-point id="last" at="3"></dg-point>
  <dg-step title="Fail">
    <dg-body>The first try fails at minute 0.</dg-body>
    <dg-now to="0"></dg-now>
    <dg-swap box="first" color="rose">Failed</dg-swap>
  </dg-step>
  <dg-step title="Retry">
    <dg-body>The retry waits three minutes and goes through.</dg-body>
    <dg-now to="3"></dg-now>
    <dg-span from="0" to="3" color="amber">wait</dg-span>
    <dg-swap box="last" color="green">Delivered</dg-swap>
  </dg-step>
</dg-time>
```

## cycle

```html
<dg-cycle title="The weekly review">
  <dg-box id="plan">Decide</dg-box>
  <dg-box id="work">Do</dg-box>
  <dg-box id="look">Look back</dg-box>
  <dg-step title="Do">
    <dg-body>Work on what was decided.</dg-body>
    <dg-edge from="plan" to="work"></dg-edge>
  </dg-step>
  <dg-step title="Look back">
    <dg-body>Look back, and take what is left to the next plan.</dg-body>
    <dg-edge from="work" to="look"></dg-edge>
    <dg-edge from="look" to="plan"></dg-edge>
  </dg-step>
</dg-cycle>
```

## lineup

```html
<dg-lineup title="A queue">
  <dg-box id="wait">Waiting</dg-box>
  <dg-box id="done" color="blue">Done</dg-box>
  <dg-item id="a"></dg-item>
  <dg-item id="b"></dg-item>
  <dg-step title="Line up">
    <dg-body>Two jobs wait.</dg-body>
    <dg-line box="wait">
      <dg-item>a</dg-item>
      <dg-item>b</dg-item>
    </dg-line>
  </dg-step>
  <dg-step title="Serve">
    <dg-body>The first job is done.</dg-body>
    <dg-line box="wait">
      <dg-item>b</dg-item>
    </dg-line>
    <dg-line box="done">
      <dg-item>a</dg-item>
    </dg-line>
  </dg-step>
</dg-lineup>
```

## cards

```html
<dg-cards title="Hand over a ticket">
  <dg-box id="ann">Ann</dg-box>
  <dg-box id="ben">Ben</dg-box>
  <dg-card id="t1" amount="1 seat" name="Ticket #1">
    <dg-in>ann</dg-in>
  </dg-card>
  <dg-step title="Hand it over">
    <dg-body>Ann gives her ticket to Ben.</dg-body>
    <dg-edge from="ann" to="t1">Give</dg-edge>
    <dg-card-move card="t1">
      <dg-in>ben</dg-in>
    </dg-card-move>
  </dg-step>
</dg-cards>
```

## stock

```html
<dg-stock title="A transaction changes the pool">
  <dg-stock pool-id="utxo" pool-name="UTXO set">
    <dg-item id="a" in="utxo" amount="0.5 BTC">a1f3:0</dg-item>
    <dg-item id="b" in="utxo" amount="0.3 BTC">c9d2:1</dg-item>
    <dg-event id="tx">Tx b7c2</dg-event>
  </dg-stock>
  <dg-step title="Spend and make">
    <dg-body>The transaction uses both outputs and makes a new one.</dg-body>
    <dg-stock-use event="tx">
      <dg-item>a</dg-item>
      <dg-item>b</dg-item>
    </dg-stock-use>
    <dg-stock-make event="tx" id="c" amount="0.8 BTC">b7c2:0</dg-stock-make>
  </dg-step>
</dg-stock>
```

## pairs

```html
<dg-pairs title="SQL and NoSQL terms">
  <dg-pairs>
    <dg-side id="sql">SQL</dg-side>
    <dg-side id="nosql">NoSQL</dg-side>
    <dg-part id="table" side="sql">Table</dg-part>
    <dg-part id="collection" side="nosql">Collection</dg-part>
  </dg-pairs>
  <dg-step title="Table and collection">
    <dg-body>Both gather records of the same kind.</dg-body>
    <dg-pairs-pair left="table" right="collection">A set of records of one kind</dg-pairs-pair>
  </dg-step>
</dg-pairs>
```

## pipe

```html
<dg-pipe title="Pay a shop">
  <dg-box id="alice">Alice</dg-box>
  <dg-box id="shop">Shop</dg-box>
  <dg-box id="usdc">USDC</dg-box>
  <dg-hold box="alice" amount="100" token="USDC"></dg-hold>
  <dg-hold box="shop" amount="0" token="USDC"></dg-hold>
  <dg-step title="Pay">
    <dg-body>Alice asks USDC to send 30 to the shop.</dg-body>
    <dg-call from="alice" to="usdc">transfer shop 30</dg-call>
    <dg-move box="usdc" amount="30" from="alice" to="shop"></dg-move>
    <dg-return box="usdc" value="true"></dg-return>
  </dg-step>
</dg-pipe>
```

## git

```html
<dg-git title="Merge a feature">
  <dg-branch id="main"></dg-branch>
  <dg-branch id="feature"></dg-branch>
  <dg-step title="Work on a branch">
    <dg-body>feature is cut from A and gets commit B.</dg-body>
    <dg-commit id="A" branch="main"></dg-commit>
    <dg-branch branch="feature" from="A"></dg-branch>
    <dg-commit id="B" branch="feature"></dg-commit>
  </dg-step>
  <dg-step title="Merge">
    <dg-body>main takes feature with a merge commit.</dg-body>
    <dg-commit id="M" branch="main" merge="feature"></dg-commit>
  </dg-step>
</dg-git>
```

## tree

```html
<dg-tree title="Hash two files">
  <dg-step title="Hash">
    <dg-body>Each file is hashed into a leaf.</dg-body>
    <dg-leaf id="a" hash="3fa0"></dg-leaf>
    <dg-leaf id="b" hash="8b04"></dg-leaf>
  </dg-step>
  <dg-step title="Join">
    <dg-body>The two leaves join into the root.</dg-body>
    <dg-node id="root" hash="7a21">
      <dg-child>a</dg-child>
      <dg-child>b</dg-child>
    </dg-node>
  </dg-step>
</dg-tree>
```

## er

```html
<dg-er title="The customer of an order">
  <dg-table id="users" name="Customers">
    <dg-field value="U-7" key="true">id</dg-field>
    <dg-field value="Tanaka">name</dg-field>
  </dg-table>
  <dg-table id="orders" name="Orders">
    <dg-field value="O-41" key="true">id</dg-field>
    <dg-field value="U-7" ref="users.id">user_id</dg-field>
  </dg-table>
  <dg-step title="Follow the key">
    <dg-body>The order points at its customer by user_id.</dg-body>
    <dg-lookup field="orders.id"></dg-lookup>
    <dg-edge from="orders.user_id" to="users.id" carry-kind="tag" carry-text="U-7"></dg-edge>
  </dg-step>
</dg-er>
```

## mind

```html
<dg-mind title="Features of a budget app">
  <dg-step title="The topic">
    <dg-body>The app is the topic in the middle.</dg-body>
    <dg-idea id="app">Budget app</dg-idea>
  </dg-step>
  <dg-step title="Input">
    <dg-body>Ways to log money grow out of it.</dg-body>
    <dg-idea id="input" parent="app">Input</dg-idea>
    <dg-idea id="scan" parent="input">Scan receipts</dg-idea>
  </dg-step>
</dg-mind>
```

## chart

```html
<dg-chart title="Share by OS">
  <dg-chart shape="bar" unit-label="%">
    <dg-item id="ios">iOS</dg-item>
    <dg-item id="android">Android</dg-item>
  </dg-chart>
  <dg-step title="2024">
    <dg-body>Android has the larger share.</dg-body>
    <dg-set item="ios" value="40"></dg-set>
    <dg-set item="android" value="58"></dg-set>
  </dg-step>
</dg-chart>
```

## sankey

```html
<dg-sankey title="Where the pocket money goes">
  <dg-box id="pay">Pocket money</dg-box>
  <dg-box id="food">Food</dg-box>
  <dg-box id="save">Savings</dg-box>
  <dg-step title="Split it">
    <dg-body>Most goes to food, and the rest is saved.</dg-body>
    <dg-edge from="pay" to="food">70</dg-edge>
    <dg-edge from="pay" to="save">30</dg-edge>
  </dg-step>
</dg-sankey>
```

## matrix

```html
<dg-matrix title="Sort tasks">
  <dg-matrix>
    <dg-axis from="low" to="high">Urgency</dg-axis>
    <dg-axis from="low" to="high">Importance</dg-axis>
    <dg-item id="report">Report due tomorrow</dg-item>
    <dg-item id="feed">Social feed</dg-item>
  </dg-matrix>
  <dg-box id="plan">Schedule it</dg-box>
  <dg-box id="now">Do it now</dg-box>
  <dg-box id="drop">Drop it</dg-box>
  <dg-box id="ask">Hand it off</dg-box>
  <dg-step title="Sort">
    <dg-body>The report is urgent and important. The feed is neither.</dg-body>
    <dg-line box="now">
      <dg-item>report</dg-item>
    </dg-line>
    <dg-line box="drop">
      <dg-item>feed</dg-item>
    </dg-line>
  </dg-step>
</dg-matrix>
```

## venn

```html
<dg-venn title="Morning and night runners">
  <dg-circle id="morning">Run in the morning</dg-circle>
  <dg-circle id="night">Run at night</dg-circle>
  <dg-step title="Count">
    <dg-body>30 run in the morning, 20 at night, and 5 at both times.</dg-body>
    <dg-count value="30">
      <dg-set>morning</dg-set>
    </dg-count>
    <dg-count value="20">
      <dg-set>night</dg-set>
    </dg-count>
    <dg-count value="5">
      <dg-set>morning</dg-set>
      <dg-set>night</dg-set>
    </dg-count>
  </dg-step>
</dg-venn>
```

## try

```html
<dg-try title="Add to a queue">
  <dg-queue id="Pending" order="Fee"></dg-queue>
  <dg-ask id="ask" into="Pending">
    <dg-field>Payer</dg-field>
    <dg-field>Fee</dg-field>
  </dg-ask>
  <dg-item id="p1">
    <dg-value key="Fee">4</dg-value>
  </dg-item>
  <dg-step title="Wait">
    <dg-body>One payment waits.</dg-body>
    <dg-line part="Pending">
      <dg-item>p1</dg-item>
    </dg-line>
  </dg-step>
  <dg-step title="You add one">
    <dg-body>Your payment joins the line by its fee.</dg-body>
    <dg-ask>
      <dg-value>you</dg-value>
      <dg-value>9</dg-value>
    </dg-ask>
  </dg-step>
</dg-try>
```

## checkout

```html
<dg-checkout checkout-format="1" checkout-kind="checkout" checkout-id="acp" checkout-title="Approve a purchase" checkout-note="Change the delivery, then approve the latest quote." title="Approve a purchase">
  <dg-purchase-party kind="party" id="buyer" line="2" name="You">
    <dg-option key="role">buyer</dg-option>
    <dg-option key="note">Purchase decision</dg-option>
    <dg-option key="icon">user</dg-option>
  </dg-purchase-party>
  <dg-purchase-party kind="party" id="agent" line="3" name="Agent">
    <dg-option key="role">agent</dg-option>
    <dg-option key="note">Connect information</dg-option>
    <dg-option key="icon">agent</dg-option>
  </dg-purchase-party>
  <dg-purchase-party kind="party" id="seller" line="4" name="Merchant">
    <dg-option key="role">seller</dg-option>
    <dg-option key="note">Terms and orders</dg-option>
    <dg-option key="icon">shop</dg-option>
  </dg-purchase-party>
  <dg-purchase-party kind="party" id="processor" line="5" name="Payment provider">
    <dg-option key="role">payment</dg-option>
    <dg-option key="note">Process payment</dg-option>
    <dg-option key="icon">card</dg-option>
  </dg-purchase-party>
  <dg-purchase-flow kind="flow" id="orders" line="6" name="Order flow">
    <dg-option key="buyer">buyer</dg-option>
    <dg-option key="agent">agent</dg-option>
    <dg-option key="seller">seller</dg-option>
    <dg-option key="payment">processor</dg-option>
    <dg-option key="wire">horizontal</dg-option>
    <dg-option key="carry">message</dg-option>
  </dg-purchase-flow>
  <dg-purchase-product kind="product" id="shoes" line="7" name="Running shoes">
    <dg-option key="price">18000</dg-option>
    <dg-option key="min">1</dg-option>
    <dg-option key="max">3</dg-option>
    <dg-option key="initial">1</dg-option>
    <dg-option key="unit">items</dg-option>
    <dg-option key="merchant">Example shop</dg-option>
    <dg-option key="art">shoe</dg-option>
  </dg-purchase-product>
  <dg-purchase-delivery kind="delivery" id="shipping" line="8" name="Delivery">
    <dg-option key="initial">standard</dg-option>
  </dg-purchase-delivery>
  <dg-purchase-option kind="option" id="standard" line="9" name="Standard">
    <dg-option key="for">shipping</dg-option>
    <dg-option key="fee">1000</dg-option>
    <dg-option key="note">Lower delivery fee</dg-option>
    <dg-option key="icon">truck</dg-option>
  </dg-purchase-option>
  <dg-purchase-option kind="option" id="pickup" line="10" name="Pickup">
    <dg-option key="for">shipping</dg-option>
    <dg-option key="fee">0</dg-option>
    <dg-option key="note">No delivery</dg-option>
    <dg-option key="icon">bag</dg-option>
  </dg-purchase-option>
  <dg-purchase-budget kind="budget" id="spending" line="11" name="Budget">
    <dg-option key="min">15000</dg-option>
    <dg-option key="max">60000</dg-option>
    <dg-option key="step">500</dg-option>
    <dg-option key="initial">20000</dg-option>
  </dg-purchase-budget>
  <dg-purchase-total kind="total" id="quote" line="12" name="Merchant total">
    <dg-option key="product">shoes</dg-option>
    <dg-option key="delivery">shipping</dg-option>
    <dg-option key="rule">price * quantity + fee</dg-option>
  </dg-purchase-total>
  <dg-purchase-approval kind="approval" id="consent" line="13" name="Approve latest terms">
    <dg-option key="total">quote</dg-option>
    <dg-option key="invalidates">quantity, delivery</dg-option>
  </dg-purchase-approval>
  <dg-purchase-payment kind="payment" id="delegated" line="14" name="Payment for this purchase">
    <dg-option key="approval">consent</dg-option>
    <dg-option key="limit">approved-total</dg-option>
  </dg-purchase-payment>
  <dg-purchase-order kind="order" id="result" line="15" name="Order">
    <dg-option key="payment">delegated</dg-option>
    <dg-option key="policy">once</dg-option>
  </dg-purchase-order>
  <dg-purchase-scenario kind="scenario" id="normal" line="16" name="Normal purchase">
    <dg-option key="outcome">normal</dg-option>
  </dg-purchase-scenario>
  <dg-purchase-scenario kind="scenario" id="declined" line="17" name="Payment declined">
    <dg-option key="outcome">decline</dg-option>
  </dg-purchase-scenario>
  <dg-purchase-scenario kind="scenario" id="missing" line="18" name="Lost response">
    <dg-option key="outcome">lost</dg-option>
  </dg-purchase-scenario>
  <dg-step title="Order flow">
    <dg-body>Change the delivery, then approve the latest quote.</dg-body>
    <dg-edge from="buyer" to="agent"></dg-edge>
    <dg-edge from="agent" to="seller"></dg-edge>
    <dg-edge from="seller" to="processor"></dg-edge>
  </dg-step>
</dg-checkout>
```

## layers

```html
<dg-layers title="A web app">
  <dg-box id="page" sub="what people see">Page</dg-box>
  <dg-box id="api" sub="rules and checks" color="green">API</dg-box>
  <dg-box id="db" sub="what is kept">Database</dg-box>
  <dg-step title="A web app">
    <dg-body>A web app</dg-body>
  </dg-step>
</dg-layers>
```

## match

```html
<dg-match title="Who answers what">
  <dg-group id="asks">Questions</dg-group>
  <dg-group id="teams">Teams</dg-group>
  <dg-box id="late" region="asks">Not here yet</dg-box>
  <dg-box id="size" region="asks">Wrong size</dg-box>
  <dg-box id="ship" region="teams">Delivery</dg-box>
  <dg-box id="back" region="teams">Returns</dg-box>
  <dg-step title="Sort">
    <dg-body>Not here yet → Delivery
Wrong size → Returns</dg-body>
    <dg-edge from="late" to="ship"></dg-edge>
    <dg-edge from="size" to="back"></dg-edge>
  </dg-step>
</dg-match>
```

## net

```html
<dg-net title="Bought together">
  <dg-box id="shoe" main="true">Shoes</dg-box>
  <dg-box id="sock">Socks</dg-box>
  <dg-box id="lace">Laces</dg-box>
  <dg-step title="Count">
    <dg-body>96 times
31 times</dg-body>
    <dg-edge from="shoe" to="sock">96 times</dg-edge>
    <dg-edge from="shoe" to="lace">31 times</dg-edge>
  </dg-step>
</dg-net>
```

## steps

```html
<dg-steps title="Return a parcel">
  <dg-box id="ask">Ask online</dg-box>
  <dg-box id="pack">Box it</dg-box>
  <dg-box id="send">Hand it over</dg-box>
  <dg-box id="paid" color="blue">Get the money back</dg-box>
  <dg-step title="Go">
    <dg-body>Ask online → Box it
Box it → Hand it over
Hand it over → Get the money back</dg-body>
    <dg-edge from="ask" to="pack"></dg-edge>
    <dg-edge from="pack" to="send"></dg-edge>
    <dg-edge from="send" to="paid"></dg-edge>
  </dg-step>
</dg-steps>
```

## plan

```html
<dg-plan title="Launch">
  <dg-scale unit="day" count="90" calendar="2027-01-01"></dg-scale>
  <dg-task id="design" from="4" to="30">Design</dg-task>
  <dg-task id="build" from="31" to="68">Build</dg-task>
  <dg-point id="open" at="78" color="blue">Open</dg-point>
  <dg-step title="Today">
    <dg-body>Today</dg-body>
    <dg-now to="40"></dg-now>
  </dg-step>
</dg-plan>
```

## sum

```html
<dg-sum title="What you pay">
  <dg-step title="Add up">
    <dg-body>Add up</dg-body>
    <dg-numeric-tile id="shoes" value="$85">Shoes</dg-numeric-tile>
    <dg-numeric-tile id="ship" value="$8" op="+">Shipping</dg-numeric-tile>
    <dg-numeric-tile id="off" value="$5" op="−">Discount</dg-numeric-tile>
    <dg-numeric-tile id="total" value="$88" op="=" main="true">You pay</dg-numeric-tile>
  </dg-step>
</dg-sum>
```

## scale

```html
<dg-scale title="Shoes in stock">
  <dg-value-scale min="0" max="100" unit="pairs">
    <dg-band from="0" to="20" color="rose">Too few</dg-band>
    <dg-band from="20" to="70" color="green">Right</dg-band>
    <dg-band from="70" to="100" color="amber">Too many</dg-band>
  </dg-value-scale>
  <dg-step title="Now">
    <dg-body>Now</dg-body>
    <dg-scale-reading value="12"></dg-scale-reading>
  </dg-step>
</dg-scale>
```

## heat

```html
<dg-heat title="Orders by day">
  <dg-density side="column" id="sat">Sat</dg-density>
  <dg-density side="column" id="sun">Sun</dg-density>
  <dg-density side="row" id="noon">Noon</dg-density>
  <dg-density side="row" id="night">Night</dg-density>
  <dg-step title="Count">
    <dg-body>Count</dg-body>
    <dg-density-value row="noon" column="sat" value="31"></dg-density-value>
    <dg-density-value row="noon" column="sun" value="28"></dg-density-value>
    <dg-density-value row="night" column="sat" value="57"></dg-density-value>
    <dg-density-value row="night" column="sun" value="41"></dg-density-value>
  </dg-step>
</dg-heat>
```

## stat

```html
<dg-stat title="Last month">
  <dg-step title="Sum up">
    <dg-body>Sum up</dg-body>
    <dg-numeric-tile id="sales" value="$72,800" sub="20% more" main="true" name="Sales">
      <dg-past>480</dg-past>
      <dg-past>562</dg-past>
      <dg-past>607</dg-past>
      <dg-past>728</dg-past>
    </dg-numeric-tile>
    <dg-numeric-tile id="back" value="41" sub="6 fewer">Returns</dg-numeric-tile>
  </dg-step>
</dg-stat>
```

## compare

```html
<dg-compare title="Order page">
  <dg-comparison id="before">Before</dg-comparison>
  <dg-comparison id="after" color="blue">After</dg-comparison>
  <dg-step title="Compare">
    <dg-body>Compare</dg-body>
    <dg-grid-row name="Fields to fill">
      <dg-cell>12</dg-cell>
      <dg-cell>4</dg-cell>
    </dg-grid-row>
    <dg-grid-row name="Time to finish">
      <dg-cell>5 min</dg-cell>
      <dg-cell>1 min</dg-cell>
    </dg-grid-row>
  </dg-step>
</dg-compare>
```

## table

```html
<dg-table title="Ways to ship">
  <dg-comparison id="mail">Mail</dg-comparison>
  <dg-comparison id="fast" main="true">Express</dg-comparison>
  <dg-comparison id="shop">Pick up</dg-comparison>
  <dg-step title="Compare">
    <dg-body>Compare</dg-body>
    <dg-grid-row name="Arrives in">
      <dg-cell>3 days</dg-cell>
      <dg-cell>1 day</dg-cell>
      <dg-cell>Today</dg-cell>
    </dg-grid-row>
    <dg-grid-row name="Fee">
      <dg-cell>$5</dg-cell>
      <dg-cell>$9</dg-cell>
      <dg-cell>$0</dg-cell>
    </dg-grid-row>
    <dg-grid-row name="Tracking">
      <dg-cell>No</dg-cell>
      <dg-cell>Yes</dg-cell>
      <dg-cell>No</dg-cell>
    </dg-grid-row>
  </dg-step>
</dg-table>
```

## nest

```html
<dg-nest title="Shipping zones">
  <dg-box id="world" amount="$28">World</dg-box>
  <dg-box id="home" parent="world" amount="$8">Country</dg-box>
  <dg-box id="city" parent="home" amount="$0" color="blue">City</dg-box>
  <dg-step title="Shipping zones">
    <dg-body>Shipping zones</dg-body>
  </dg-step>
</dg-nest>
```

## parts

```html
<dg-parts title="Reading a tag">
  <dg-annotation>RN-240-W</dg-annotation>
  <dg-step title="Split">
    <dg-body>Split</dg-body>
    <dg-annotation from="1" to="2" sub="running">Type</dg-annotation>
    <dg-annotation from="4" to="6" sub="24 cm">Size</dg-annotation>
    <dg-annotation from="8" to="8" sub="white">Color</dg-annotation>
  </dg-step>
</dg-parts>
```
