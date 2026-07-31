/**
 * Encodes slider weights, filters, and sort into the URL so a particular way of looking at
 * the list can be shared as a link (spec §9).
 *
 * Writes use history.replaceState rather than pushState — dragging a slider fires dozens of
 * updates, and each one becoming a history entry would make the back button useless.
 */

import { AXES, DEFAULT_WEIGHTS, DEFAULT_FILTERS } from './scoring.js';

const FILTER_KEYS = Object.keys(DEFAULT_FILTERS);

export function readStateFromUrl() {
  const params = new URLSearchParams(window.location.search);

  const weights = { ...DEFAULT_WEIGHTS };
  for (const axis of AXES) {
    const raw = params.get(axis.key);
    if (raw !== null) {
      const n = Number(raw);
      if (Number.isFinite(n)) weights[axis.key] = Math.min(100, Math.max(0, Math.round(n)));
    }
  }

  const filters = { ...DEFAULT_FILTERS };
  const active = (params.get('f') || '').split(',').filter(Boolean);
  for (const key of active) {
    if (FILTER_KEYS.includes(key)) filters[key] = true;
  }

  return {
    weights,
    filters,
    sort: params.get('sort') || 'score',
    sortDir: params.get('dir') === 'asc' ? 'asc' : 'desc',
    anchor: params.get('from') || null,
  };
}

export function writeStateToUrl({ weights, filters, sort, sortDir, anchor }) {
  const params = new URLSearchParams();

  // Only non-default values go in, so a freshly loaded page keeps a clean URL and a shared
  // link shows at a glance what was actually changed.
  for (const axis of AXES) {
    if (weights[axis.key] !== axis.defaultWeight) {
      params.set(axis.key, String(weights[axis.key]));
    }
  }

  const active = FILTER_KEYS.filter((k) => filters[k]);
  if (active.length) params.set('f', active.join(','));
  if (sort && sort !== 'score') params.set('sort', sort);
  if (sortDir === 'asc') params.set('dir', 'asc');
  if (anchor) params.set('from', anchor);

  const query = params.toString();
  const url = query ? `${window.location.pathname}?${query}` : window.location.pathname;
  window.history.replaceState(null, '', url);
}
