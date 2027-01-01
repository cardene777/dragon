import { READER_LOOK } from "./typography";

export const checkoutReaderCss = (grid: number, gridStroke: number) => {
  const { padding, type, comparison, parts } = READER_LOOK;
  return `
  .dg-checkout-reader *{font-kerning:var(--kerning,auto)!important}
  .dg-checkout-reader{box-sizing:border-box;position:relative;max-width:${READER_LOOK.width}px;margin:0 auto;background:var(--bg);color:var(--ink);font:${type.note}px var(--sans)}
  :host([data-checkout-reader]){box-sizing:border-box;min-inline-size:0;max-inline-size:100%}
  :host([data-checkout-reader])::before{display:none}
  .lab.dg-checkout-reader{width:100%;max-width:${READER_LOOK.width}px;padding:0;margin-inline:auto}
  .dg-checkout-reader :is(.product-info h3,.qty,.delivery-card strong,.delivery-card em,.quote-row,#approval-status,.dg-checkout-sheet h2,.quote-total strong){font-weight:400}
  .dg-checkout-reader .dg-checkout-sheet .dg-checkout-cell{padding-bottom:calc(${padding}px - 1px)}
  .dg-checkout-reader :is(.product-info strong,.quote-total strong,.budget-head output){font-weight:400}
  .dg-checkout-reader .dg-checkout-sheet:has(#order-result[hidden]) #order-result{display:none}
  .dg-checkout-reader [hidden]{display:none!important}
  .dg-checkout-reader .dg-checkout-cell [hidden]{display:none!important}
  .dg-checkout-reader .board{display:flow-root;min-inline-size:0;max-inline-size:100%;overflow:clip;border:1px solid var(--receipt-key,var(--line));border-radius:12px;box-shadow:none;background-color:var(--bg);background-image:linear-gradient(90deg,var(--grid-line,var(--hair)) ${gridStroke}px,transparent ${gridStroke}px),linear-gradient(var(--grid-line,var(--hair)) ${gridStroke}px,transparent ${gridStroke}px);background-size:${grid}px ${grid}px}
  .dg-checkout-reader :is(.page-header,.scene-heading,.flow-map,.actor-note,.transfer,.coach,.page-foot,.section-label,.panel-foot,.product-category,.quantity>small,.delivery-card>small,.delivery-card svg,.quote-total>div,.permit){display:none}
  .dg-checkout-reader .workspace{display:flex;flex-direction:column;gap:${padding / 2}px;min-height:0;margin:${padding / 2}px ${padding}px ${padding}px}
  .dg-checkout-reader :is(.merchant-panel,.buyer-panel){background:none;border:0;padding:0}
  .dg-checkout-reader .dg-checkout-sheet{display:grid;min-height:0;grid-template-columns:1fr 1.3fr 1.3fr;overflow:hidden;border:1px solid var(--receipt-key,var(--c-blue));border-radius:${parts.box.padding / 2}px;background:var(--surf)}
  .dg-checkout-reader .dg-checkout-sheet>section{min-width:0;min-height:0}
  .dg-checkout-reader .workspace>:is(.buyer-panel,.merchant-panel){display:none}
  .dg-checkout-reader .dg-checkout-sheet h2{font-size:${type.name}px;margin:0;padding:4px 12px;border-inline-start:${comparison.accent}px solid var(--receipt-key,var(--c-blue));background:var(--receipt-rule,var(--face-blue))}
  .dg-checkout-reader .dg-checkout-cell{padding:12px 16px}
  .dg-checkout-reader .product{display:block;margin:6px 0}
  .dg-checkout-reader .product-art{display:none}
  .dg-checkout-reader .product-info h3{margin:0;color:var(--ink);font-size:${type.name}px}
  .dg-checkout-reader .product-info p :is(strong,span),.dg-checkout-reader .quantity{color:var(--ink);font-size:${type.note}px}
  .dg-checkout-reader .stepper{width:max-content;background:var(--control-face,#fffefa);border-color:var(--control-line,#ccd8c4)}
  .dg-checkout-reader .stepper button{color:var(--control-ink,#42694c)}
  .dg-checkout-reader .stepper button:hover:not(:disabled){background:var(--control-on,#e8f0de)}
  .dg-checkout-reader .stepper button:disabled{color:var(--control-line,#b9c5b2)}
  .dg-checkout-reader .delivery-options{margin:0}
  .dg-checkout-reader .delivery-options legend{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .dg-checkout-reader .delivery-options>div{display:grid;grid-template-columns:1fr;gap:8px}
  .dg-checkout-reader .delivery-card{display:flex;flex-direction:row;align-items:center;justify-content:space-between;min-height:36px;padding:4px 12px;gap:8px;border-color:var(--line);color:var(--ink);background:var(--surf)}
  .dg-checkout-reader .delivery-card :is(strong,em){font-size:${type.note}px;color:var(--ink)}
  .dg-checkout-reader .delivery-option input:checked+.delivery-card{background:var(--face-blue);border-color:var(--receipt-key,var(--c-blue));box-shadow:none}
  .dg-checkout-reader .delivery-option input:checked+.delivery-card:after{display:none}
  .dg-checkout-reader .quote{padding:0;background:none;border:0}
  .dg-checkout-reader .quote-total{margin:0;border:0;padding:0}
  .dg-checkout-reader .quote-row{color:var(--ink);font-size:${type.note}px}
  .dg-checkout-reader .quote-total strong{font-size:${type.large}px}
  .dg-checkout-reader #budget-gap{display:block;color:var(--ink);margin:0;font-size:${type.edge}px}
  .dg-checkout-reader #budget-gap[data-over=true]{color:var(--c-rose)}
  .dg-checkout-reader .approve-button,.dg-checkout-reader .buy-button{font:400 ${type.note}px var(--sans);min-height:36px;margin-top:8px;background:var(--receipt-key,var(--c-blue));color:var(--on-c)}
  .dg-checkout-reader .approve-button:disabled,.dg-checkout-reader .buy-button:disabled{opacity:.7}
  .dg-checkout-reader :is(#approve,#buy,#reconcile){font:400 ${type.note}px var(--sans);min-height:36px;margin-top:8px;background:var(--receipt-key,var(--c-blue));border-color:var(--receipt-key,var(--c-blue));color:var(--on-c)}
  .dg-checkout-reader #approval button{font-size:${type.edge}px;color:var(--ink)}
  .dg-checkout-reader .dg-checkout-settings{display:flex;min-inline-size:0;flex-wrap:wrap;align-items:center;gap:8px 16px;margin:0;padding:0}
  .dg-checkout-reader .dg-checkout-settings .budget-head,.dg-checkout-reader .dg-checkout-settings .budget-slider{margin:0}
  .dg-checkout-reader .budget-slider{flex:0 1 ${type.edge * 14}px;max-inline-size:100%}
  .dg-checkout-reader .range-ticks{gap:${padding / 2}px;flex-wrap:wrap}
  .dg-checkout-reader .range-ticks span{white-space:nowrap}
  .dg-checkout-reader .scenario-tabs{display:flex;flex-wrap:wrap;margin:0;background:var(--control-track,#e8efe1);border-color:var(--control-line,#d4dfcd)}
  .dg-checkout-reader .scenario-tabs input:checked+span{color:var(--control-ink,#31583c);background:var(--control-on,#fffefa);border-color:var(--control-key,#d1deca)}
  .dg-checkout-reader .budget-slider input::-webkit-slider-thumb{border-color:var(--control-face,#fffefa);background:var(--control-key,#366d45);box-shadow:0 0 0 1px var(--control-key,#93b18d),0 2px 5px #2a4e301a}
  .dg-checkout-reader .budget-slider input::-moz-range-thumb{border-color:var(--control-face,#fffefa);background:var(--control-key,#366d45);box-shadow:0 0 0 1px var(--control-key,#93b18d)}
  .dg-checkout-reader :is(.budget-head label,.scenario-tabs span){font-size:${type.note}px;font-weight:400;color:var(--ink)}
  .dg-checkout-reader :is(.range-ticks span,#button-hint){font-size:${type.edge}px;font-weight:400;color:var(--ink)}
  .dg-checkout-reader #button-hint{margin:4px 0 0;text-align:start}
  .dg-checkout-reader .stepper output{font-size:${type.note}px;font-weight:400;color:var(--ink)}
  .dg-checkout-reader slot::slotted(div){display:block;min-inline-size:0;width:100%;max-width:100%}
  .dg-checkout-reader .dg-detail-view{margin:0;border:none}
  .dg-checkout-reader #approval{padding:0;border:0;background:transparent;margin:3px 0 0;min-height:0;font-size:${type.edge}px}
  .dg-checkout-reader #approval-status{font-size:${type.edge}px}
  .dg-checkout-reader #approval-notice{font-size:${type.edge}px}
  .dg-checkout-reader #reset{position:static;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-inline-size:0;border:1px solid var(--line);background:var(--surf);color:var(--ink);padding:8px 12px;font-size:${type.edge}px}
  .dg-checkout-reader #approval :is(svg,#approval-mark,#approval-detail){display:none}
  .dg-checkout-reader #order-result{margin:8px 0;padding:8px 12px;border-radius:${parts.box.padding / 2}px;border:1px solid var(--receipt-key,var(--c-blue));background:var(--face-blue);color:var(--ink);font-size:${type.note}px}
  .dg-checkout-reader #order-result[data-state=declined]{border-color:var(--c-rose);background:var(--face-rose);color:var(--t-rose)}
  .dg-checkout-reader #order-result[data-state=unknown]{border-color:var(--c-amber);background:var(--face-amber);color:var(--t-amber)}
  .dg-checkout-reader #order-result :is(strong,p){margin:0;font-size:${type.note}px;font-weight:400;line-height:1.6;color:inherit}
  @container (width < 600px){
    .dg-checkout-reader .dg-checkout-sheet{grid-template-columns:minmax(0,1fr)}
    .dg-checkout-reader .dg-checkout-settings .scenario-tabs{flex-basis:100%;min-inline-size:0}
  }
  `;
};
