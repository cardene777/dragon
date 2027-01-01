# Checkout

Use `checkout` when readers should change purchase terms, approve the latest quote and try payment outcomes.
It is a registered diagram kind: use the usual `parseNotation`, `printNotation`, `renderDiagram` and `mountDiagram` APIs.
Do not implement the purchase model in page-specific JavaScript.

The head is `checkout <id> as <title> [version: 1, note: <intro>]`.
The semantic blocks are `party`, `flow`, `product`, `delivery`, `option`, `budget`, `total`, `approval`, `payment`, `order` and `scenario`.
Each block has an ASCII id; references name that id.
The shared JSON stores purchase blocks under `blocks.purchase-*`.
The native SVG pipeline draws the horizontal routes, arrows and envelopes; the native player mounts the purchase inputs.

Read `packages/dragon/examples/checkout/acp-purchase.dragon` for a full example.
Changing quantity or delivery recalculates the quote and invalidates prior approval.
Payment is limited to the approved total, and repeated requests cannot create duplicate orders or charges.
The model uses integer yen and never performs real payment or card authentication.

For an article toolbar, use `mountFramedDiagram` from `@cardenelabs/dragon/frame`.
It provides source tabs, syntax colors, copy, fullscreen, the official editor link, and PNG/SVG/HTML/GIF/MP4 export.
The frame exports the complete input view; generic `renderDiagram` returns the route SVG.
GIF/MP4 replay recent operation states, rather than recording the screen continuously.

Check notation/JSON round trips, stale approvals, decline, lost responses, duplicate completion, reset and teardown.

## The same diagram in JSON

This short JSON draws the [checkout example in the cheatsheet](../cheatsheet.md#checkout).

```json
{
  "kind": "checkout",
  "title": "Approve a purchase",
  "steps": [
    {
      "title": "Order flow",
      "say": "Change the delivery, then approve the latest quote.",
      "lines": [
        {
          "from": "buyer",
          "to": "agent"
        },
        {
          "from": "agent",
          "to": "seller"
        },
        {
          "from": "seller",
          "to": "processor"
        }
      ]
    }
  ],
  "id": "acp",
  "note": "Change the delivery, then approve the latest quote.",
  "parties": [
    {
      "id": "buyer",
      "name": "You",
      "role": "buyer",
      "note": "Purchase decision",
      "icon": "user",
      "sourceLine": 2
    },
    {
      "id": "agent",
      "name": "Agent",
      "role": "agent",
      "note": "Connect information",
      "icon": "agent",
      "sourceLine": 3
    },
    {
      "id": "seller",
      "name": "Merchant",
      "role": "seller",
      "note": "Terms and orders",
      "icon": "shop",
      "sourceLine": 4
    },
    {
      "id": "processor",
      "name": "Payment provider",
      "role": "payment",
      "note": "Process payment",
      "icon": "card",
      "sourceLine": 5
    }
  ],
  "products": [
    {
      "id": "shoes",
      "name": "Running shoes",
      "price": "18000",
      "min": "1",
      "max": "3",
      "initial": "1",
      "unit": "items",
      "merchant": "Example shop",
      "art": "shoe",
      "sourceLine": 7
    }
  ],
  "deliveries": [
    {
      "id": "shipping",
      "name": "Delivery",
      "initial": "standard",
      "sourceLine": 8
    }
  ],
  "options": [
    {
      "id": "standard",
      "name": "Standard",
      "for": "shipping",
      "fee": "1000",
      "note": "Lower delivery fee",
      "icon": "truck",
      "sourceLine": 9
    },
    {
      "id": "pickup",
      "name": "Pickup",
      "for": "shipping",
      "fee": "0",
      "note": "No delivery",
      "icon": "bag",
      "sourceLine": 10
    }
  ],
  "budgets": [
    {
      "id": "spending",
      "name": "Budget",
      "min": "15000",
      "max": "60000",
      "step": "500",
      "initial": "20000",
      "sourceLine": 11
    }
  ],
  "totals": [
    {
      "id": "quote",
      "name": "Merchant total",
      "product": "shoes",
      "delivery": "shipping",
      "rule": "price * quantity + fee",
      "sourceLine": 12
    }
  ],
  "approvals": [
    {
      "id": "consent",
      "name": "Approve latest terms",
      "total": "quote",
      "invalidates": "quantity, delivery",
      "sourceLine": 13
    }
  ],
  "payments": [
    {
      "id": "delegated",
      "name": "Payment for this purchase",
      "approval": "consent",
      "limit": "approved-total",
      "sourceLine": 14
    }
  ],
  "orders": [
    {
      "id": "result",
      "name": "Order",
      "payment": "delegated",
      "policy": "once",
      "sourceLine": 15
    }
  ],
  "scenarios": [
    {
      "id": "normal",
      "name": "Normal purchase",
      "outcome": "normal",
      "sourceLine": 16
    },
    {
      "id": "declined",
      "name": "Payment declined",
      "outcome": "decline",
      "sourceLine": 17
    },
    {
      "id": "missing",
      "name": "Lost response",
      "outcome": "lost",
      "sourceLine": 18
    }
  ],
  "flows": [
    {
      "id": "orders",
      "name": "Order flow",
      "buyer": "buyer",
      "agent": "agent",
      "seller": "seller",
      "payment": "processor",
      "wire": "horizontal",
      "carry": "message",
      "sourceLine": 6
    }
  ]
}
```
