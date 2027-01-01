import { checkoutQuantity, checkoutWords } from "./words.mjs";
export function createCheckoutModel(definition, lang = "ja") {
  const { label } = checkoutWords(lang);
const part = kind => definition.blocks.find(block => block.kind === kind);
const PRODUCT = part('product');
const SHIPPING = part('delivery');
const QUANTITY = Object.fromEntries(['min','max','initial'].map(key => [key, Number(PRODUCT.options[key])]));
const BUDGET = Object.fromEntries(['min','max','step','initial'].map(key => [key, Number(part('budget').options[key])]));
const UNIT_PRICE = Number(PRODUCT.options.price);
const DELIVERY = Object.freeze(Object.fromEntries(definition.blocks.filter(block => block.kind === 'option').map(block => [block.id, { name: block.name, fee: Number(block.options.fee), note: block.options.note, icon: block.options.icon }])));
const PARTIES = Object.fromEntries(definition.blocks.filter(block => block.kind === 'party').map(block => [block.options.role, block]));
const locked = s => ['processing', 'unknown', 'reconciling', 'ordered'].includes(s.phase);
const quoted = (s, qty = s.qty, delivery = s.delivery) => ({
  revision: s.revision, qty, delivery, subtotal: UNIT_PRICE * qty,
  fee: DELIVERY[delivery].fee, total: UNIT_PRICE * qty + DELIVERY[delivery].fee,
  merchant: PRODUCT.options.merchant,
});
const add = (s, actor, text) => {
  s.events = [...s.events, { actor, text, n: s.eventCount + 1 }].slice(-6);
  s.eventCount++;
};
const resting = s => s.quote.total > s.budget ? 'over_budget' : s.approval ? 'approved' : 'ready';

function initialState(session = 1) {
  const s = {
    session, revision: 1, qty: QUANTITY.initial, delivery: SHIPPING.options.initial, budget: BUDGET.initial,
    phase: 'over_budget', quote: null, approval: null, token: null,
    order: null, chargeCount: 0, attempt: 0, mode: 'normal',
    events: [], eventCount: 0, notice: '', invalidated: false, focus: 'agent',
  };
  s.quote = quoted(s);
  s.phase = resting(s);
  add(s, label("seller"), label("logInitialQuote", UNIT_PRICE.toLocaleString('ja-JP'), s.quote.fee.toLocaleString('ja-JP'), s.quote.total.toLocaleString('ja-JP')));
  return s;
}

function approvalValid(s) {
  return Boolean(s.approval && s.phase !== 'quoting' &&
    s.approval.revision === s.quote.revision &&
    s.approval.total === s.quote.total && s.approval.total <= s.budget);
}

/** 説明用の購入モデル。通信、カード認証、課金は実行しない。 */
function transition(previous, event) {
  if (event.type === 'RESET') return initialState(previous.session + 1);
  if (event.session !== undefined && event.session !== previous.session) return previous;
  const s = globalThis.structuredClone(previous);
  switch (event.type) {
    case 'FOCUS':
      if (!['buyer', 'agent', 'seller', 'payment'].includes(event.actor)) return previous;
      s.focus = event.actor;
      return s;
    case 'BUDGET': {
      if (locked(s)) return previous;
      const amount = Number(event.value);
      if (!Number.isFinite(amount) || amount < BUDGET.min || amount > BUDGET.max || (amount - BUDGET.min) % BUDGET.step !== 0) return previous;
      s.budget = amount;
      if (s.approval && s.approval.total > amount) {
        s.approval = null; s.token = null; s.invalidated = true;
        s.notice = label("noticeBudget");
      }
      if (s.phase !== 'quoting') s.phase = resting(s);
      return s;
    }
    case 'TERMS': {
      if (locked(s)) return previous;
      const qty = event.qty ?? s.qty;
      const delivery = event.delivery ?? s.delivery;
      if (!Number.isInteger(qty) || qty < QUANTITY.min || qty > QUANTITY.max || !Object.hasOwn(DELIVERY, delivery)) return previous;
      if (qty === s.qty && delivery === s.delivery) return previous;
      s.invalidated = Boolean(s.approval) || s.invalidated;
      s.qty = qty; s.delivery = delivery; s.revision++;
      s.approval = null; s.token = null; s.phase = 'quoting';
      s.notice = s.invalidated ? label("noticeChanged") : '';
      return s;
    }
    case 'QUOTE_READY':
      if (s.phase !== 'quoting' || event.revision !== s.revision) return previous;
      s.quote = quoted(s); s.phase = resting(s);
      add(s, label("seller"), label("logUpdatedQuote", DELIVERY[s.delivery].name, checkoutQuantity(s.qty, PRODUCT.options.unit, lang), s.quote.total.toLocaleString('ja-JP')));
      return s;
    case 'APPROVE':
      if (!['ready', 'declined'].includes(s.phase) || s.quote.total > s.budget) return previous;
      s.approval = { ...s.quote }; s.invalidated = false; s.notice = '';
      s.phase = 'approved';
      add(s, label("buyer"), label("logApproval", s.quote.total.toLocaleString('ja-JP'), DELIVERY[s.delivery].name));
      return s;
    case 'REVOKE':
      if (locked(s) || !s.approval) return previous;
      s.approval = null; s.token = null; s.phase = resting(s);
      s.notice = label("noticeRevoked");
      add(s, label("buyer"), label("logRevoked"));
      return s;
    case 'MODE':
      if (locked(s) || !['normal', 'decline', 'lost'].includes(event.mode)) return previous;
      s.mode = event.mode;
      return s;
    case 'BUY':
      if (!['approved', 'declined'].includes(s.phase) || !approvalValid(s)) return previous;
      s.phase = 'processing'; s.attempt++; s.token = null; s.notice = '';
      add(s, label("agent"), label("logRequestedPermit"));
      return s;
    case 'TOKEN_READY':
      if (s.phase !== 'processing' || event.attempt !== s.attempt || s.token) return previous;
      s.token = { maxAmount: s.approval.total, merchant: s.quote.merchant, session: s.session };
      add(s, label("processor"), label("logToken", s.token.merchant, s.token.maxAmount.toLocaleString('ja-JP')));
      return s;
    case 'SETTLE':
      if (s.phase !== 'processing' || event.attempt !== s.attempt || !s.token || !approvalValid(s)) return previous;
      if (s.token.maxAmount !== s.quote.total || s.token.session !== s.session || s.token.merchant !== s.quote.merchant) return previous;
      if (s.mode === 'decline') {
        s.phase = 'declined'; s.token = null;
        add(s, label("processor"), label("logRefused"));
        return s;
      }
      s.chargeCount++;
      s.order = { number: `DEMO-${String(s.session).padStart(3, '0')}`, ...s.quote };
      s.phase = s.mode === 'lost' ? 'unknown' : 'ordered';
      add(s, label("seller"), label("logOrdered", s.order.total.toLocaleString('ja-JP')));
      if (s.mode === 'lost') add(s, label("agent"), label("logLost"));
      else add(s, label("agent"), label("logNotified"));
      return s;
    case 'RECONCILE_START':
      if (s.phase !== 'unknown' || !s.order) return previous;
      s.phase = 'reconciling';
      add(s, label("agent"), label("logChecking"));
      return s;
    case 'RECONCILE':
      if (!['unknown', 'reconciling'].includes(s.phase) || !s.order) return previous;
      s.phase = 'ordered';
      add(s, label("agent"), label("logExisting"));
      return s;
    default:
      return previous;
  }
}

function viewOf(s) {
  const pending = s.phase === 'quoting';
  const approved = approvalValid(s);
  const gap = s.budget - s.quote.total;
  const lockedInputs = locked(s);
  const titles = {
    over_budget: [label("viewOverBudget"), label("viewAdjust")],
    quoting: [label("viewQuoting"), label("viewWaiting")],
    ready: [s.invalidated ? label("viewReapprove") : label("viewReady"), label("viewReview")],
    approved: [label("viewApproved"), label("viewLimit")],
    processing: [s.token ? label("viewProcessing") : label("viewPreparing"), label("viewSimulation")],
    declined: [label("viewDeclined"), label("viewRetry")],
    unknown: [label("viewUnknown"), label("viewReconcile")],
    reconciling: [label("viewChecking"), label("viewNoRetry")],
    ordered: [label("viewOrdered"), label("viewOneOrder")],
  };
  return { pending, approved, gap, lockedInputs, title: titles[s.phase][0], description: titles[s.phase][1],
    canApprove: !lockedInputs && !pending && !approved && gap >= 0,
    canBuy: !lockedInputs && !pending && approved,
  };
}

return { UNIT_PRICE, DELIVERY, QUANTITY, BUDGET, PRODUCT, PARTIES, initialState, approvalValid, transition, viewOf };
}
