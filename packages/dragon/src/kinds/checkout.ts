import { checkoutWords } from "../checkout/words.mjs";
/** Native purchase kind. Ports, edges and carriers use the shared SVG pipeline. */
import { CHECKOUT_MARKER, layoutCheckout, type PurchaseLayout } from "./checkout/layout";
import type { KindParts } from "./kind-parts";
import { isCheckoutNotation, parseCheckout } from "../checkout/read";
import { definitionOf, purchaseNotation, validatePurchase, modelOf, diagramOf, checkoutModel } from "../checkout/definition";
import { mountCheckoutRuntime } from "../checkout/runtime.mjs";
import { fromModel } from "../model";
import { renderDiagram } from "../render/draw";
import { card } from "../blocks/box/draw";
import { checkSpeed, type Player } from "../player";
import { drawnLayout } from "../blocks/box/picture";
import { mountDetail } from "../blocks/pop/detail-menu";
import { designOf } from "../look/design";
import { checkoutReaderCss } from "../look/checkout-reader";
import { READER_LOOK } from "../look/typography";
import { paletteFor } from "../look/hand-palette";
import { paletteVars } from "../look/values";
import { DEFAULT_LANG } from "../words";
import { kind } from "./checkout/kind";

const mounted = new WeakMap<HTMLElement, Player>();
export const parts: KindParts<PurchaseLayout> = {
  ownBoxes: true,
  model: {from: diagramOf, to: checkoutModel},
  validate: validatePurchase,
  times(_diagram, timeline) {
    if (timeline.edges.length !== 1) return timeline;
    return {
      ...timeline,
      total: 4,
      last: 3.8,
      steps: [{ start: 0, end: 3.2 }],
      edges: timeline.edges.map((e) => ({ ...e, start: 0.1, drawn: 3, end: 3.2 })),
      carriers: timeline.carriers.map((c) => ({
        ...c,
        start: 0,
        depart: 0.1,
        arrive: 3,
        end: 3.6,
      })),
      stills: [3.3],
    };
  },
  notation: {
    matches: isCheckoutNotation,
    print: (diagram) => purchaseNotation(definitionOf(diagram)),
    read(text) {
      const read = parseCheckout(text);
      return read.ok ? { ok:true, diagram:fromModel(modelOf(read.definition), 2) } : read;
    },
  },
  layout: layoutCheckout,
  draw(layout, _diagram, ctx, subs) {
    if (layout.presentation) return drawnLayout(layout.presentation, _diagram, ctx);
    const compact = layout.edges.some((e) => Math.abs(e.points[1]![0] - e.points[0]![0]) < 28);
    return {
      css: `.dg{background:transparent}.dg-bg{display:none}.dg-env{transform:scale(.52);fill:#fffefa;stroke:#518563;stroke-width:2.2;filter:none}.dg-env-in{transform:scale(.52);fill:none;stroke:#518563;stroke-width:1.5}.dg-e{stroke-dasharray:none;stroke:#c2d1bc;stroke-width:1.4}.dg-e-on,.dg-eh-on{stroke-width:1.8}${compact ? ".dg-env{x:-1.5px;y:-1.5px;width:3px;height:3px;rx:1.5px;transform:none;fill:#518563;stroke:#fffefa;stroke-width:.6}.dg-env-in{display:none}" : ""}`,
      top: layout.overlay
        ? layout.edges
            .map((e) => {
              const time = ctx.t.carriers.find((c) => c.step === e.step && c.event === e.event);
              if (!time) return "";
              const [x, y] = e.points.at(-1)!;
              const animation = ctx.m.kf([
                [0, { opacity: 0 }],
                [time.arrive, { opacity: 0, r: "2px" }],
                [time.arrive + 0.08, { opacity: 0.7, r: "3px" }],
                [time.end, { opacity: 0, r: "7px" }],
                [ctx.m.total, { opacity: 0 }],
              ]);
              return `<circle class="dg-a" cx="${x}" cy="${y}" r="2" fill="none" stroke="#518563" stroke-width="1.3" style="${animation}"/>`;
            })
            .join("")
        : "",
      node: layout.overlay
        ? ""
        : `<g ${CHECKOUT_MARKER}="">${layout.boxes.map((b) => card(b, ctx, [], subs.get(b.id) ?? [])).join("")}</g>`,
    };
  },
  mountInput(place, diagram, options) {
    mounted.get(place)?.destroy();
    // 影の木は付けた要素から外せない。置き場に直に付けると、片付けた後に置いた別の図が表示されない
    const host = place.ownerDocument.createElement("div");
    host.dataset.dragonInput = "";
    host.style.inlineSize = "100%";
    place.append(host);
    const definition = definitionOf(diagram);
    const { label } = checkoutWords(options.lang);
    const design = designOf(options.design);
    const reader = design.operation !== undefined && !definition.shape;
    const readerCss = reader
      ? checkoutReaderCss(design.surface!.grid, design.surface!.gridStroke)
      : "";
    const scope =
      reader && options.styles
        ? (host.shadowRoot ?? host.attachShadow({ mode: "open" }))
        : undefined;
    // An adopted reader sheet must precede the base sheet just as the previous inline sheet did.
    const adoptBeforeBase = scope && "adoptedStyleSheets" in scope;
    if (adoptBeforeBase) options.styles?.adopt("dragon-checkout-reader", readerCss, scope);
    let detail: ReturnType<typeof mountDetail> | undefined;
    const input = mountCheckoutRuntime(host, definition, {
      ...options,
      ...(reader
        ? {
            trace(from: string, to: string) {
              detail?.trace(from, to);
            },
          }
        : {}),
      drawFlow(
        anchors: Record<string, { x: number; y: number; w: number; h: number }>,
        route?: { from: string; to: string },
      ) {
        const source = structuredClone(diagram);
        if (route)
          source.steps = [
            {
              title: label("traceTitle"),
              body: label("traceDescription"),
              events: [
                { type: "edge", from: route.from, to: route.to, carry: { kind: "envelope" } },
              ],
            },
          ];
        const rendered = renderDiagram(source, {
          ...options,
          anchors,
          overlay: true,
          width: host.clientWidth,
        });
        return { svg: rendered.svg, timeline: rendered.timeline };
      },
    });
    if (reader && host.shadowRoot) {
      const scope = host.shadowRoot;
      const doc = host.ownerDocument;
      const lang = options.lang ?? DEFAULT_LANG;
      const picture = renderDiagram(diagram, {
        ...options,
        overlay: true,
        still: true,
        figure: true,
        reader: true,
      });
      if (!adoptBeforeBase) {
        if (options.styles) options.styles.adopt("dragon-checkout-reader", readerCss, scope);
        else scope.append(Object.assign(doc.createElement("style"), { textContent: readerCss }));
      }
      const lab = scope.querySelector<HTMLElement>("#lab")!;
      lab.classList.add("dg-checkout-reader");
      const theme = picture.theme;
      lab.style.cssText = `${paletteVars(paletteFor(picture.palette, design), theme)};${design.fonts ?? ""}`;
      const board = scope.querySelector<HTMLElement>(".board")!;
      host.dataset.checkoutReader = "";
      host.style.setProperty("background", "var(--bg)", "important");
      const slot = doc.createElement("slot");
      slot.name = "checkout-diagram";
      board.prepend(slot);
      const surface = doc.createElement("div");
      surface.slot = slot.name;
      surface.dataset.detailClipped = "";
      host.append(surface);
      detail = mountDetail(
        surface,
        picture,
        kind.detail!,
        undefined,
        lang,
        options.styles,
        options.menu,
        { scroll: { nameSize: READER_LOOK.type.name } },
      );
      detail.show(true);
      const view = surface.querySelector<HTMLElement>(".dg-detail-view");
      view?.style.setProperty("border", "none");
      view?.style.setProperty("background", "none");
      for (const backdrop of view?.shadowRoot?.querySelectorAll(".dg-bg,.dg-paper-grid") ?? [])
        backdrop.setAttribute("visibility", "hidden");
      const workspace = scope.querySelector<HTMLElement>(".workspace")!;
      const sheet = doc.createElement("div");
      sheet.className = "dg-checkout-sheet";
      const add = (name: string, selectors: string[]) => {
        const section = doc.createElement("section");
        const title = doc.createElement("h2");
        title.textContent = name;
        const cell = doc.createElement("div");
        cell.className = "dg-checkout-cell";
        for (const selector of selectors) {
          const node = scope.querySelector(selector);
          if (node) cell.append(node);
        }
        section.append(title, cell);
        sheet.append(section);
      };
      // 値段の横の補足は、点でつながずに空けて並べる
      for (const span of scope.querySelectorAll(".product-info p>span"))
        span.textContent = (span.textContent ?? "").replace("・", "  ");
      add(lang === "ja" ? "品物" : "Product", [".product"]);
      add(lang === "ja" ? "送り方を選ぶ" : "Delivery", [".delivery-options"]);
      add(lang === "ja" ? "合計" : "Total", [
        ".quote",
        "#approve",
        "#buy",
        "#reconcile",
        "#approval",
        "#order-result",
        "#button-hint",
      ]);
      const settings = doc.createElement("div");
      settings.className = "dg-checkout-settings";
      for (const selector of [
        ".budget-head",
        ".budget-slider",
        "#modes",
        "#reset",
        "#approval-notice",
      ]) {
        const node = scope.querySelector(selector);
        if (node) settings.append(node);
      }
      workspace.prepend(sheet, settings);
    }
    const player: Player = {
      get step() {
        return input.getState().eventCount;
      },
      get playing() {
        return false;
      },
      get held() {
        return false;
      },
      diagram,
      dispatch: (event) => input.dispatch(event),
      getState: () => input.getState(),
      next() {},
      prev() {},
      play() {},
      pause() {},
      hold() {},
      rewind() {},
      goTo() {},
      setSpeed(speed) {
        checkSpeed(speed);
      },
      mark() {},
      destroy() {
        detail?.destroy();
        input.destroy();
        host.remove();
      },
    };
    mounted.set(place, player);
    options.onStep?.(0);
    return player;
  },
};

// 登録簿の型にこの種類の行を足す。登録簿はこの file を読まない (#3763)
declare module "./registry" {
  interface LaterKinds {
    checkout: typeof import("./checkout");
  }
}
