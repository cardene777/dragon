import { checkoutQuantity, checkoutWords } from "./words.mjs";
import { createCheckoutModel } from "./model.mjs";
import { template, skin } from "./assets";

export function mountCheckoutRuntime(host, definition, options = {}) {
  const lang = options.lang ?? "ja";
  const { label } = checkoutWords(lang);
  const document = host.ownerDocument;
  const environment = document.defaultView;
  if (!environment) throw new Error("checkout requires a browser document");
  const scope = host.shadowRoot ?? host.attachShadow({ mode: "open" });
  // 見た目は再生の部品が渡す口で図の影の根へ入れ、style要素を作らない (#3695)。口を渡さずに直に置いた時は影の根にstyle要素で入れる
  const markup = template(lang);
  scope.innerHTML = options.styles ? markup : `<style>${skin}</style>${markup}`;
  options.styles?.adopt("dragon-checkout-css", skin, scope);
  const {
    UNIT_PRICE,
    DELIVERY,
    QUANTITY,
    BUDGET,
    PRODUCT,
    PARTIES,
    initialState,
    transition,
    viewOf,
  } = createCheckoutModel(definition, lang);
  let disposed = false;
  const $ = (id) => scope.querySelector(`[id="${id}"]`);
  const yen = (n) => label("yen", n.toLocaleString("ja-JP"));
  const quantity = (n) => checkoutQuantity(n, PRODUCT.options.unit, lang);
  const timers = new Set();
  const effects = new Set();
  let transferVersion = 0;
  let pulseVersion = 0;
  let inspectedActor = false;
  const reduceMotion =
    environment.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  let state = initialState();
  $("lab").dataset.reducedMotion = String(reduceMotion);

  const heading = scope.querySelector("h1");
  heading.textContent = definition.title;
  scope.querySelector(".intro").textContent = definition.note;
  scope.querySelector(".product-info h3").textContent = PRODUCT.name;
  scope.querySelector(".product-category").textContent = PRODUCT.options.merchant;
  scope.querySelector(".product-info p strong").textContent = yen(UNIT_PRICE);
  scope.querySelector(".product-info p").lastChild.textContent = label("taxIncluded", quantity(1));
  scope.querySelector(".quantity small").textContent = label(
    "quantityLimit",
    quantity(QUANTITY.max),
  );
  $("qty-down").setAttribute("aria-label", label("decreaseQuantity", quantity(1)));
  $("qty-up").setAttribute("aria-label", label("increaseQuantity", quantity(1)));
  const of = (kind) => definition.blocks.find((block) => block.kind === kind);
  scope.querySelector(".flow-heading h2").textContent = of("flow").name;
  scope.querySelector(".delivery-options legend").textContent = of("delivery").name;
  scope.querySelector(".budget-head label").textContent = of("budget").name;
  scope.querySelector(".quote-total > div > span").textContent = of("total").name;
  $("budget").setAttribute("aria-label", of("budget").name);
  for (const key of ["min", "max", "step"]) $("budget").setAttribute(key, String(BUDGET[key]));
  scope.querySelector(".range-ticks").replaceChildren(
    ...[BUDGET.min, BUDGET.max].map((value) => {
      const span = document.createElement("span");
      span.textContent = yen(value);
      return span;
    }),
  );
  for (const button of scope.querySelectorAll("[data-actor]")) {
    const part = PARTIES[button.dataset.actor];
    button.querySelector("strong").textContent = part.name;
    button.querySelector(".actor-top small").textContent = part.options.note;
    button.querySelector("use").setAttribute("href", "#i-" + part.options.icon);
    button.dataset.dragonBlock = part.id;
  }
  for (const input of scope.querySelectorAll('input[name="mode"]')) {
    const part = definition.blocks.find(
      (block) => block.kind === "scenario" && block.options.outcome === input.value,
    );
    input.nextElementSibling.textContent = part.name;
    input.closest("label").dataset.dragonBlock = part.id;
  }
  for (const [kind, selector] of Object.entries({
    product: ".product",
    delivery: ".delivery-options",
    budget: ".budget-head",
    total: ".quote",
    approval: ".approval",
    payment: ".permit",
    order: ".order-result",
    flow: ".flow-map",
  }))
    scope.querySelector(selector).dataset.dragonBlock = of(kind).id;
  if (PRODUCT.options.art !== "shoe")
    scope.querySelector(".product-art").innerHTML =
      '<svg aria-hidden="true"><use href="#i-bag"/></svg>';

  for (const [id, method] of Object.entries(DELIVERY)) {
    const optionLabel = document.createElement("label");
    optionLabel.className = "delivery-option";
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "delivery";
    input.value = id;
    input.setAttribute("aria-label", method.name);
    const card = document.createElement("span");
    card.className = "delivery-card";
    const art = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    art.setAttribute("aria-hidden", "true");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#i-" + method.icon);
    art.append(use);
    const name = document.createElement("strong");
    name.textContent = method.name;
    const price = document.createElement("em");
    price.textContent = method.fee.toLocaleString("ja-JP");
    const currency = document.createElement("small");
    currency.textContent = lang === "en" ? ` ${label("currency")}` : label("currency");
    price.append(currency);
    const note = document.createElement("small");
    note.textContent = method.note;
    card.append(art, name, price, note);
    optionLabel.append(input, card);
    input.addEventListener("change", () => dispatch({ type: "TERMS", delivery: id }));
    $("delivery-options").append(optionLabel);
  }

  function later(fn, delay) {
    const timer = environment.setTimeout(() => {
      timers.delete(timer);
      fn();
    }, delay);
    timers.add(timer);
  }

  function sendLater(from, to, delay, color, label, amount) {
    const version = transferVersion;
    later(() => {
      if (version === transferVersion) pulse(from, to, color, label, amount);
    }, delay);
  }

  function emphasize(id, tone = "good") {
    if (reduceMotion || $(id).hidden) return;
    const effect = $(id).animate(
      [
        {
          transform: "translateY(3px)",
          boxShadow: `0 0 0 4px ${tone === "warning" ? "#cc935b55" : "#81a96b55"}`,
        },
        { transform: "translateY(0)", boxShadow: "0 0 0 0 transparent" },
      ],
      { duration: 900, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
    effects.add(effect);
    effect.finished.then(
      () => effects.delete(effect),
      () => effects.delete(effect),
    );
  }

  function dispatch(event) {
    const before = state;
    const next = transition(state, event);
    if (disposed || next === state) return;
    state = next;
    if (!["FOCUS", "MODE"].includes(event.type)) {
      transferVersion++;
      pulseVersion++;
      for (const actor of scope.querySelectorAll("[data-actor]")) {
        delete actor.dataset.transfer;
        delete actor.dataset.bypass;
      }
      delete $("transfer").dataset.active;
      activeRoute = undefined;
    }
    if (event.type === "RESET") {
      inspectedActor = false;
      for (const timer of timers) environment.clearTimeout(timer);
      timers.clear();
      activeRoute = undefined;
      for (const effect of effects) effect.cancel();
      effects.clear();
      for (const actor of scope.querySelectorAll("[data-actor]")) delete actor.dataset.transfer;
      delete $("transfer").dataset.active;
      $("transfer").textContent = label("transferIdle");
    }
    render();
    const { session, revision, attempt } = state;
    if (event.type === "TERMS") {
      pulse("buyer", "agent", "#518563", label("sendChanges"));
      sendLater("agent", "seller", 800, "#518563", label("requestTotal"));
      later(() => dispatch({ type: "QUOTE_READY", session, revision }), 1700);
      if (before.approval) emphasize("approval", "warning");
    } else if (event.type === "QUOTE_READY") {
      pulse("seller", "agent", "#518563", label("returnQuote"), state.quote.total);
      sendLater("agent", "buyer", 900, "#518563", label("showTotal"), state.quote.total);
      emphasize("quote");
    } else if (event.type === "APPROVE") {
      pulse("buyer", "agent", "#518563", label("approveQuote"), state.approval.total);
      emphasize("approval");
    } else if (event.type === "BUY") {
      pulse("agent", "payment", "#518563", label("requestPermit"), state.approval.total);
      later(() => dispatch({ type: "TOKEN_READY", session, attempt }), reduceMotion ? 120 : 900);
      later(() => dispatch({ type: "SETTLE", session, attempt }), reduceMotion ? 450 : 3800);
    } else if (event.type === "TOKEN_READY") {
      const amount = state.token.maxAmount;
      pulse("payment", "agent", "#518563", label("returnToken"), amount);
      sendLater("agent", "seller", 900, "#518563", label("sendToken"), amount);
      sendLater("seller", "payment", 1800, "#518563", label("requestCharge"), amount);
      emphasize("permit");
    } else if (event.type === "SETTLE") {
      pulse(
        "payment",
        "seller",
        state.phase === "declined" ? "#b76743" : "#4e8761",
        state.phase === "declined" ? label("returnDecline") : label("returnSuccess"),
        before.token.maxAmount,
      );
      emphasize("coach", state.phase === "declined" ? "warning" : "good");
      if (state.order) emphasize("merchant-order");
      if (state.phase === "ordered") {
        sendLater("seller", "agent", 900, "#518563", label("returnOrder"), state.order.total);
        sendLater("agent", "buyer", 1800, "#518563", label("notifyOrder"), state.order.total);
        emphasize("order-result");
      }
    } else if (event.type === "RECONCILE_START") {
      pulse("agent", "seller", "#518563", label("requestExistingOrder"));
      later(() => dispatch({ type: "RECONCILE", session }), 1200);
    } else if (event.type === "RECONCILE") {
      pulse("seller", "agent", "#518563", label("returnExistingOrder"), state.order.total);
      emphasize("order-result");
    } else if (event.type === "BUDGET" && before.approval && !state.approval) {
      pulse("buyer", "agent", "#c58d4c");
    }
  }

  function actorDescriptions(s, v) {
    return {
      buyer: v.approved
        ? label("buyerApproved", yen(s.approval.total), DELIVERY[s.approval.delivery].name)
        : label("buyerBudget", yen(s.budget)),
      agent:
        s.phase === "unknown"
          ? label("agentNoResponse")
          : s.phase === "reconciling"
            ? label("agentChecking")
            : s.phase === "ordered"
              ? label("agentOrderSeen")
              : v.pending
                ? label("agentSending")
                : v.gap < 0
                  ? label("agentOverBudget")
                  : v.approved
                    ? label("agentCanPrepare")
                    : label("agentAwaiting"),
      seller: s.order
        ? label("sellerHasOrder", yen(s.order.total))
        : v.pending
          ? label("sellerCalculating", yen(UNIT_PRICE))
          : label("sellerQuote", yen(s.quote.total)),
      payment: s.token
        ? label("processorToken", s.token.merchant, yen(s.token.maxAmount))
        : s.phase === "declined"
          ? label("processorDeclined")
          : label("processorIdle"),
    };
  }

  function render() {
    const s = state;
    const v = viewOf(s);
    const reconciling = s.phase === "reconciling";
    const busy = v.pending || s.phase === "processing" || reconciling;
    $("scene-title").textContent = v.title;
    $("scene-description").textContent = v.description;
    $("coach").dataset.tone = ["over_budget", "unknown"].includes(s.phase)
      ? "warning"
      : s.phase === "declined"
        ? "error"
        : ["approved", "ordered"].includes(s.phase)
          ? "good"
          : "neutral";
    $("coach").dataset.busy = String(busy);
    $("phase-label").textContent = {
      quoting: label("phaseUpdating"),
      over_budget: label("phaseReview"),
      ready: label("phaseAwaiting"),
      approved: label("phaseApproved"),
      processing: label("phaseProcessing"),
      declined: label("phaseDeclined"),
      unknown: label("phaseUnknown"),
      reconciling: label("phaseChecking"),
      ordered: label("phaseOrdered"),
    }[s.phase];

    $("quantity").textContent = quantity(s.qty);
    $("qty-down").disabled = v.lockedInputs || s.qty === QUANTITY.min;
    $("qty-up").disabled = v.lockedInputs || s.qty === QUANTITY.max;
    for (const input of scope.querySelectorAll('input[name="delivery"]')) {
      input.checked = input.value === s.delivery;
      input.disabled = v.lockedInputs;
    }
    $("quote").dataset.pending = String(v.pending);
    $("quote").setAttribute("aria-busy", String(v.pending));
    $("quote-badge").dataset.pending = String(v.pending);
    $("quote-badge").textContent = v.pending ? label("updating") : label("latest");
    $("subtotal").textContent = v.pending ? label("recalculating") : yen(s.quote.subtotal);
    $("shipping-fee").textContent = v.pending ? "—" : yen(s.quote.fee);
    $("total").innerHTML = v.pending
      ? "···"
      : label("currencyMarkup", s.quote.total.toLocaleString("ja-JP"));
    $("quote-detail").textContent = v.pending
      ? label("awaitingReply")
      : label("quoteDetail", DELIVERY[s.quote.delivery].name, quantity(s.quote.qty));
    $("budget-gap").dataset.over = String(v.gap < 0);
    $("budget-gap").textContent = v.pending
      ? label("sendingChanges")
      : v.gap < 0
        ? label("budgetExceeded", yen(-v.gap))
        : v.gap === 0
          ? label("budgetExact")
          : label("budgetRemaining", yen(v.gap));
    $("budget").value = s.budget;
    $("budget").disabled = v.lockedInputs;
    $("budget").setAttribute("aria-valuetext", yen(s.budget));
    $("budget").style.background =
      `linear-gradient(to right,var(--control-fill,#6c9365) ${((s.budget - BUDGET.min) / (BUDGET.max - BUDGET.min)) * 100}%,var(--control-rail,#d8e4cf) 0)`;
    $("budget-value").innerHTML = label("currencyMarkup", s.budget.toLocaleString("ja-JP"));

    $("approval").dataset.approved = String(v.approved);
    $("approval-status").textContent = v.approved
      ? label("approvedAmount", yen(s.approval.total))
      : label("approvalNeeded");
    $("approval-mark").textContent = v.approved ? label("approvedMark") : label("waitingMark");
    $("approval-detail").textContent = v.approved
      ? label("approvalDetail", quantity(s.approval.qty), DELIVERY[s.approval.delivery].name)
      : v.pending
        ? label("waitingQuote")
        : label("checkBeforeApproval", yen(s.quote.total), DELIVERY[s.quote.delivery].name);
    $("revoke").hidden = !v.approved || v.lockedInputs;
    $("approval-notice").hidden = !s.notice;
    $("approval-notice").textContent = s.notice;
    $("approve").disabled = !v.canApprove;
    $("approve").dataset.done = String(v.approved);
    $("approve").setAttribute("aria-busy", String(v.pending));
    $("approve").textContent = v.approved
      ? label("termsApproved")
      : v.pending
        ? label("termsUpdating")
        : v.gap < 0
          ? label("cannotApprove")
          : label("approveAmount", yen(s.quote.total));

    if (options.trace) {
      $("approve").disabled = v.approved ? !v.canBuy : !v.canApprove;
      $("approve").hidden = ["unknown", "reconciling", "ordered"].includes(s.phase);
      $("approve").textContent =
        s.phase === "processing"
          ? label("processingPayment")
          : v.gap < 0
            ? label("cannotApprove")
            : v.pending
              ? label("termsUpdating")
              : s.phase === "declined"
                ? label("retryTerms")
                : label("approveTerms");
    }
    $("permit").dataset.issued = String(Boolean(s.token));
    $("permit-title").textContent = s.token
      ? label("purchaseLimit", yen(s.token.maxAmount))
      : label("limitedPayment");
    $("permit-detail").textContent = s.token
      ? label("permitDetail", s.token.merchant, yen(s.budget))
      : v.approved
        ? label("prepareApprovedPayment", yen(s.approval.total))
        : label("prepareAfterApproval");
    $("buy").disabled = !v.canBuy;
    $("buy").hidden =
      Boolean(options.trace) || ["unknown", "reconciling", "ordered"].includes(s.phase);
    $("buy").setAttribute("aria-busy", String(s.phase === "processing"));
    $("buy").textContent =
      s.phase === "processing"
        ? s.token
          ? label("checkingPaymentTerms")
          : label("preparingPayment")
        : s.phase === "declined"
          ? label("retryTerms")
          : v.approved
            ? label("buyAmount", yen(s.approval.total))
            : label("approveAndBuy");
    $("reconcile").hidden = !["unknown", "reconciling"].includes(s.phase);
    $("reconcile").disabled = reconciling;
    $("reconcile").setAttribute("aria-busy", String(reconciling));
    $("reconcile").textContent = reconciling ? label("checkingResult") : label("checkResult");
    $("order-result").hidden = options.trace
      ? !["ordered", "declined", "unknown"].includes(s.phase)
      : s.phase !== "ordered";
    $("order-result").replaceChildren();
    $("order-result").dataset.state = s.phase;
    if (s.phase === "ordered") {
      const title = document.createElement("strong");
      title.textContent = label("oneOrder");
      const description = document.createElement("p");
      const bought = [yen(s.order.total), DELIVERY[s.order.delivery].name, quantity(s.order.qty)];
      if (options.trace) {
        const after = document.createElement("p");
        after.textContent = label("deliveryLater");
        description.textContent = bought.join("  ");
        $("order-result").append(title, description, after);
      } else {
        description.textContent = label("resultDetail", bought.join("・"));
        $("order-result").append(title, description);
      }
    }
    if (options.trace && s.phase === "declined")
      $("order-result").textContent = label("paymentRefused");
    if (options.trace && s.phase === "unknown")
      $("order-result").textContent = label("resultUnknown");
    $("merchant-order").hidden = !s.order;
    $("merchant-order-detail").textContent = s.order
      ? label("orderDetail", yen(s.order.total), DELIVERY[s.order.delivery].name, s.chargeCount)
      : "";
    $("button-hint").textContent = ["unknown", "reconciling"].includes(s.phase)
      ? label("noExtraCharge")
      : s.phase === "ordered"
        ? options.trace
          ? label("resetHint")
          : label("resetTopHint")
        : s.phase === "processing"
          ? label("lockedHint")
          : v.approved
            ? label("approvalChangedHint")
            : label("approvalGate");
    for (const input of scope.querySelectorAll('input[name="mode"]')) {
      input.checked = input.value === s.mode;
      input.disabled = v.lockedInputs;
    }
    renderActors(s, v);
    drawLinks();
  }

  function renderActors(s, v) {
    const actorStates = {
      buyer: [
        s.phase === "ordered"
          ? label("actorOrderConfirmed")
          : v.approved
            ? label("phaseApproved")
            : v.gap < 0
              ? label("actorOverBudget")
              : label("actorReview"),
        s.phase === "unknown" ? "warning" : v.approved ? "good" : v.gap < 0 ? "warning" : "neutral",
      ],
      agent: [
        {
          quoting: label("actorSendTerms"),
          over_budget: label("actorStopPurchase"),
          ready: label("actorWaitApproval"),
          approved: label("actorPreparePurchase"),
          processing: label("actorRequestPayment"),
          declined: label("actorReportFailure"),
          unknown: label("actorResultUnknown"),
          reconciling: label("actorCheckOrder"),
          ordered: label("actorReportOrder"),
        }[s.phase],
        ["over_budget", "unknown", "declined"].includes(s.phase)
          ? "warning"
          : ["quoting", "processing", "reconciling"].includes(s.phase)
            ? "busy"
            : v.approved
              ? "good"
              : "neutral",
      ],
      seller: [
        s.order
          ? label("actorOneOrder")
          : v.pending
            ? label("actorNewTotal")
            : label("actorTotal", yen(s.quote.total)),
        v.pending ? "busy" : "good",
      ],
      payment: [
        s.order
          ? label("actorPaid")
          : s.phase === "declined"
            ? label("actorRefused")
            : s.phase === "processing"
              ? s.token
                ? label("actorCheckTerms")
                : label("actorIssueToken")
              : label("actorWaiting"),
        s.order
          ? "good"
          : s.phase === "declined"
            ? "warning"
            : s.phase === "processing"
              ? "busy"
              : "muted",
      ],
    };
    for (const button of scope.querySelectorAll("[data-actor]")) {
      const id = button.dataset.actor;
      $("actor-" + id).textContent = actorStates[id][0];
      button.dataset.state = actorStates[id][1];
      button.classList.toggle("selected", s.focus === id);
      button.setAttribute("aria-pressed", String(s.focus === id));
    }
    const name = PARTIES[s.focus].name;
    const title = document.createElement("strong");
    title.textContent = name;
    const description = document.createElement("span");
    description.textContent = actorDescriptions(s, v)[s.focus];
    $("actor-note").replaceChildren(title, description);
    $("actor-note").hidden = !inspectedActor;
  }

  let activeRoute;
  let flowDrawKey;
  function anchors() {
    const parent = $("flow-map").getBoundingClientRect();
    return Object.fromEntries(
      [...scope.querySelectorAll("[data-actor]")].map((el) => {
        const r = el.getBoundingClientRect();
        const party = PARTIES[el.dataset.actor];
        return [party.id, { x: r.left - parent.x, y: r.top - parent.y, w: r.width, h: r.height }];
      }),
    );
  }
  function drawLinks() {
    if (!$("flow-map").clientWidth) return;
    const ports = anchors();
    const key = JSON.stringify([ports, activeRoute, pulseVersion]);
    if (key === flowDrawKey) return;
    flowDrawKey = key;
    const output = options.drawFlow(ports, activeRoute);
    $("flow-svg").innerHTML = options.styles ? options.styles.markup(output.svg) : output.svg;
    const svg = $("flow-svg").firstElementChild;
    svg.setAttribute("width", $("flow-map").clientWidth);
    svg.setAttribute("height", $("flow-map").clientHeight);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.style.setProperty("--play", activeRoute && !reduceMotion ? "running" : "paused");
    // Native timeline is played once for each input action, then held at arrival.
    const total = output.timeline.total;
    svg.style.setProperty("--T", ".7s");
    if (!activeRoute) {
      for (const item of svg.querySelectorAll(".dg-a")) item.style.visibility = "hidden";
    } else
      later(() => {
        if (svg !== $("flow-svg").firstElementChild) return;
        svg.style.setProperty("--play", "paused");
        svg.style.setProperty(
          "--at",
          String((Math.min(total, output.timeline.last) * 0.7) / total),
        );
      }, 700);
  }
  function pulse(from, to, _color = "#518563", label = "", amount = null) {
    const names = Object.fromEntries(
      Object.entries(PARTIES).map(([role, block]) => [role, block.name]),
    );
    if (label) {
      const route = document.createElement("span");
      route.className = "transfer-route";
      route.textContent = `${names[from]} → ${names[to]}`;
      const action = document.createElement("span");
      action.className = "transfer-action";
      action.textContent = label;
      $("transfer").replaceChildren(route, action);
      if (amount !== null) {
        const value = document.createElement("span");
        value.className = "transfer-amount";
        value.textContent = yen(amount);
        $("transfer").append(value);
      }
    }
    if (options.trace) {
      options.trace(PARTIES[from].id, PARTIES[to].id);
      return;
    }
    if (reduceMotion) return;
    const roles = ["buyer", "agent", "seller", "payment"];
    const first = Math.min(roles.indexOf(from), roles.indexOf(to));
    const last = Math.max(roles.indexOf(from), roles.indexOf(to));
    for (const actor of scope.querySelectorAll("[data-actor]")) {
      delete actor.dataset.transfer;
      actor.dataset.bypass = String(
        roles.indexOf(actor.dataset.actor) > first && roles.indexOf(actor.dataset.actor) < last,
      );
    }
    scope.querySelector(`[data-actor="${from}"]`).dataset.transfer = "sending";
    $("transfer").dataset.active = "true";
    const version = ++pulseVersion;
    later(() => {
      if (version !== pulseVersion) return;
      delete scope.querySelector(`[data-actor="${from}"]`).dataset.transfer;
      scope.querySelector(`[data-actor="${to}"]`).dataset.transfer = "received";
      later(() => {
        if (version !== pulseVersion) return;
        delete scope.querySelector(`[data-actor="${to}"]`).dataset.transfer;
        delete $("transfer").dataset.active;
      }, 450);
    }, 700);
    activeRoute = undefined;
    activeRoute = { from: PARTIES[from].id, to: PARTIES[to].id };
    drawLinks();
  }

  $("qty-down").addEventListener("click", () => dispatch({ type: "TERMS", qty: state.qty - 1 }));
  $("qty-up").addEventListener("click", () => dispatch({ type: "TERMS", qty: state.qty + 1 }));
  $("budget").addEventListener("input", (event) =>
    dispatch({ type: "BUDGET", value: Number(event.target.value) }),
  );
  $("approve").addEventListener("click", () => {
    if (!viewOf(state).approved) dispatch({ type: "APPROVE" });
    if (options.trace && viewOf(state).canBuy) dispatch({ type: "BUY" });
  });
  $("revoke").addEventListener("click", () => dispatch({ type: "REVOKE" }));
  $("buy").addEventListener("click", () => dispatch({ type: "BUY" }));
  $("reconcile").addEventListener("click", () => dispatch({ type: "RECONCILE_START" }));
  $("reset").addEventListener("click", () => dispatch({ type: "RESET" }));
  for (const input of scope.querySelectorAll('input[name="mode"]'))
    input.addEventListener("change", () => dispatch({ type: "MODE", mode: input.value }));
  for (const button of scope.querySelectorAll("[data-actor]"))
    button.addEventListener("click", () => {
      inspectedActor = !inspectedActor || state.focus !== button.dataset.actor;
      dispatch({ type: "FOCUS", actor: button.dataset.actor });
      renderActors(state, viewOf(state));
    });
  const onResize = () => {
    drawLinks();
    options.onResize?.(Math.ceil($("lab").getBoundingClientRect().height));
  };
  const observer = environment.ResizeObserver
    ? new environment.ResizeObserver(onResize)
    : undefined;
  observer?.observe($("lab"));
  if (!observer) environment.addEventListener("resize", onResize);
  render();
  return {
    definition,
    dispatch,
    getState: () => globalThis.structuredClone(state),
    destroy() {
      if (disposed) return;
      disposed = true;
      observer?.disconnect();
      environment.removeEventListener("resize", onResize);
      for (const timer of timers) environment.clearTimeout(timer);
      for (const effect of effects) effect.cancel();
      timers.clear();
      effects.clear();
      scope.replaceChildren();
    },
  };
}
