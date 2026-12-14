# checkout extension

Use this for a purchase model whose quantity, delivery and budget the reader changes, approves and submits.
It uses the dedicated `@cardenelabs/dragon/checkout` entry, not `parseNotation`, `renderDiagram` or the step player.
The local engine must export `./checkout` before using it. A package version alone does not prove that this local extension is present.

The head is `checkout <id> as <title> [version: 1, note: <intro>]`.
The built-in semantic blocks are `party`, `flow`, `product`, `delivery`, `option`, `budget`, `total`, `approval`, `payment`, `order` and `scenario`.
Each block has an ASCII id; references name that id. Values and labels come from the notation.
These semantic blocks are separate from custom box/edge/icon shapes declared by `blocks 1`.

Read the engine's `src/checkout/README.md` and the example `examples/checkout/acp-purchase.dragon` for the supported attributes.
Use `parseCheckout` to check the source, then `mountCheckout(host, source)` to mount it.
Keep the `.dragon` file as the source and treat the bundled engine as a build artifact.
Do not put the purchase state machine or prices back into page-specific JavaScript.

Run `dragon check <file.dragon>`.
`dragon check --layout` warns that this responsive HTML view also requires a browser check.
Check desktop and narrow layouts, condition changes after approval, decline, lost responses, duplicate completion, reset, and multiple mounts.
Changing a price or delivery fee in the notation must change the rendered total and purchase guards; a metadata label alone does not count as using dragon.

This extension models integer yen and does not perform real payment, card authentication, expiry or delivery.
SVG/video export and the generic `mountDiagram` entry do not support this extension. Do not claim that they do.
