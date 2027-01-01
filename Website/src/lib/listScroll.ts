/** The area that scrolls this element: its own, the page's or a sheet's body. */
export function scrollerOf(node: HTMLElement | null): HTMLElement | null {
  for (let box = node; box && box !== document.body; box = box.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(box).overflowY)) return box;
  }
  return null;
}

export const offsetIn = (node: Element, scroller: HTMLElement) => node.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;

/** Keeps a highlighted row inside the visible part of its list, below `covered` pixels of sticky header. */
export function keepInView(node: HTMLElement | null, covered = 0) {
  const scroller = scrollerOf(node);
  if (!node || !scroller) return;
  const top = offsetIn(node, scroller);
  const bottom = top + node.offsetHeight;
  if (top < scroller.scrollTop + covered) scroller.scrollTop = top - covered - 8;
  else if (bottom > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = bottom - scroller.clientHeight + 8;
}
