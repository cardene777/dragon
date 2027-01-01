const FIGURE = 'svg[data-dragon="figure"],[data-dragon="judge"]';

/** 図を描いている根。購入を試す図は、置き場の中に作った要素の影の木に描く */
export const figureRoot = (host: Element): Element | ShadowRoot =>
  host.querySelector("[data-dragon-input]")?.shadowRoot ?? host;

/** Find the artwork the reader sees, including the overview in its shadow root. */
export function visibleFigure(root: Element | null): SVGSVGElement | HTMLElement | null {
  if (!root) return null;
  const win = root.ownerDocument.defaultView;
  for (let node: Element | null = root; node;) {
    if (node.hasAttribute("hidden") || win?.getComputedStyle(node).display === "none") return null;
    const tree = node.getRootNode();
    node = node.parentElement ?? ("host" in tree ? (tree as ShadowRoot).host : null);
  }
  const find = (node: Element): SVGSVGElement | HTMLElement | null => {
    const style = win?.getComputedStyle(node);
    if (node.hasAttribute("hidden") || style?.display === "none") return null;
    if (node.matches(FIGURE) && style?.visibility !== "hidden")
      return node as SVGSVGElement | HTMLElement;
    if (node.namespaceURI === "http://www.w3.org/2000/svg") return null;
    for (const child of (node.shadowRoot ?? node).children) {
      const found = find(child);
      if (found) return found;
    }
    return null;
  };
  return find(root);
}
