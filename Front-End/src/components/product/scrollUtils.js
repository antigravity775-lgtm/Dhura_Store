/**
 * Scroll `child` to the middle of `container` along one axis without ever scrolling the page
 * (unlike Element.scrollIntoView). Works in RTL because it only uses relative deltas.
 */
export function centerChildInContainer(container, child, axis = 'x', instant = false) {
  if (!container || !child) return;
  const c = container.getBoundingClientRect();
  const r = child.getBoundingClientRect();
  const behavior = instant ? 'auto' : 'smooth';
  if (axis === 'x') {
    const delta = r.left - c.left - (c.width - r.width) / 2;
    if (Math.abs(delta) > 1) container.scrollBy({ left: delta, behavior });
  } else {
    const delta = r.top - c.top - (c.height - r.height) / 2;
    if (Math.abs(delta) > 1) container.scrollBy({ top: delta, behavior });
  }
}
