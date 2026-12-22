// Map dispatch notices: happenings and rival notes on the parish survey.
// Pure helpers so tests can lock cycling and jump-to-place without the DOM.

export const DISPATCH_FIND_ZOOM = 0.15;

export function happeningNoticeId(window, anchorId) {
  return 'hap:' + window + ':' + anchorId;
}

export function happeningDispatchItems(happenings, { window, placeFor, textFor, dismissed } = {}) {
  const list = (happenings || []).filter(h => h?.anchorId && !dismissed?.has?.(happeningNoticeId(window, h.anchorId)));
  const count = list.length;
  return list.map(h => {
    const place = placeFor ? placeFor(h) : 'a building on the map';
    const text = textFor ? textFor(h, place) : String(h?.text || '');
    return {
      id: happeningNoticeId(window, h.anchorId),
      kind: 'hap',
      title: `Something's off${count > 1 ? ` (${count})` : ''}.`,
      text,
      happening: h,
      place,
      anchorId: h.anchorId,
    };
  });
}

export function currentDispatchItem(items, index) {
  if (!items?.length) return { item: null, index: 0 };
  const n = items.length;
  const i = ((Number(index) || 0) % n + n) % n;
  return { item: items[i], index: i };
}

export function dispatchJumpAnchorId(item) {
  return (item?.kind === 'hap' || item?.kind === 'hidden') && item.anchorId ? item.anchorId : null;
}

export function nextDispatchIndex(items, index) {
  if (!items?.length) return 0;
  return (currentDispatchItem(items, index).index + 1) % items.length;
}
