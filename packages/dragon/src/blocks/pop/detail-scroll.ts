import { READER_LOOK } from "../../look/typography";
import { DETAIL_SCROLL, READABLE_PX } from "../../look/values";

const scrollData = "data-detail-scroll";
const scrollWidth = "--dt-readable-width";

export function readableWidth(art: SVGSVGElement | undefined, nameSize: number): number {
  if (!art) return 0;
  const typeSize = art.hasAttribute("data-reader-parts") ? READER_LOOK.type.name : nameSize;
  const names = Math.ceil(
    (Number(art.getAttribute("width")) * DETAIL_SCROLL.readableName) / typeSize,
  );
  const currentWidth = art.getBoundingClientRect().width;
  const win = art.ownerDocument.defaultView;
  if (!currentWidth || !win) return names;

  let smallest = Infinity;
  for (const label of art.querySelectorAll<SVGTextContentElement>("text, tspan")) {
    if (!label.textContent?.trim() || label.querySelector("tspan") || label.closest("defs"))
      continue;
    const transform = label.getScreenCTM?.();
    if (!transform) continue;
    const style = win.getComputedStyle(label);
    if (style.visibility === "hidden" || style.display === "none") continue;
    const size = parseFloat(style.fontSize) * Math.hypot(transform.a, transform.b);
    if (size > 0) smallest = Math.min(smallest, size);
  }
  return Math.max(names, Math.ceil((currentWidth * READABLE_PX) / smallest));
}

export function fitReadablePane(pane: HTMLElement, width: number, narrow: boolean): void {
  pane.toggleAttribute(scrollData, narrow);
  if (narrow) {
    pane.style.setProperty(scrollWidth, `${width}px`);
    pane.tabIndex = 0;
  } else {
    pane.style.removeProperty(scrollWidth);
    pane.removeAttribute("tabindex");
  }
}

/** Keep the two views of the same figure at the same horizontal position. */
export function detailScroll(
  root: HTMLElement,
  view: HTMLElement,
  sheet: SVGSVGElement,
  play: HTMLElement | undefined,
  nameSize: number,
) {
  const panes = play ? [view, play] : [view];
  const active = () => panes.find((pane) => pane.clientWidth > 0 && !pane.closest("[hidden]"));
  let live: SVGSVGElement | undefined;
  let left = 0;
  let narrow = false;
  const remember = () => {
    const pane = active();
    if (narrow && pane) left = pane.scrollLeft;
    return left;
  };
  const restore = (saved = left) => {
    left = saved;
    const pane = active();
    if (narrow && pane) pane.scrollLeft = saved;
  };
  for (const pane of panes) pane.addEventListener("scroll", remember, { passive: true });
  const fit = () => {
    const width = root.clientWidth;
    const smallFrame = width > 0 && width < DETAIL_SCROLL.narrow;
    const overviewWidth = smallFrame ? readableWidth(sheet, nameSize) : 0;
    const playbackWidth = smallFrame ? readableWidth(live, nameSize) : 0;
    narrow = smallFrame && Math.max(overviewWidth, playbackWidth) > width;
    panes.forEach((pane, i) =>
      fitReadablePane(pane, i === 0 ? overviewWidth : playbackWidth, narrow),
    );
    return smallFrame;
  };
  return {
    fit,
    remember,
    restore,
    setPlayback(next: SVGSVGElement) {
      live = next;
      fit();
      restore();
    },
    reveal(target: Element, label?: Element) {
      if (!narrow || !view.clientWidth) return;
      const from = view.getBoundingClientRect().left + view.clientLeft;
      const to = from + view.clientWidth;
      const bounds = target.getBoundingClientRect();
      const rect =
        bounds.width > view.clientWidth && label ? label.getBoundingClientRect() : bounds;
      if (rect.left < from) view.scrollLeft += rect.left - from;
      else if (rect.right > to) view.scrollLeft += Math.min(rect.right - to, rect.left - from);
      remember();
    },
    destroy() {
      for (const pane of panes) {
        pane.removeEventListener("scroll", remember);
        fitReadablePane(pane, 0, false);
      }
    },
  };
}
