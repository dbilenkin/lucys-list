/**
 * Lucy's starred schools, kept in localStorage so the list survives a refresh (spec §9).
 */

import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'lucys-list:shortlist';

function load() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    // Private browsing, disabled storage, or corrupted JSON. Starring just won't persist,
    // which is a much better outcome than the app failing to start.
    return [];
  }
}

export function useShortlist() {
  const [shortlist, setShortlist] = useState(load);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(shortlist));
    } catch {
      /* see above — non-fatal */
    }
  }, [shortlist]);

  const toggle = useCallback((id) => {
    setShortlist((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    );
  }, []);

  const clear = useCallback(() => setShortlist([]), []);

  return { shortlist, toggle, clear };
}
