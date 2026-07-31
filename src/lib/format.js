/** Shared display formatting, so the table, popups, and compare drawer agree. */

export const percent = (rate) =>
  rate == null ? '—' : `${(rate * 100).toFixed(rate < 0.1 ? 1 : 0)}%`;

export const compactNumber = (n) =>
  n == null ? '—' : n.toLocaleString('en-US');

export const money = (n) =>
  n == null ? '—' : `$${Math.round(n / 1000)}k`;

export const moneyFull = (n) =>
  n == null ? '—' : `$${n.toLocaleString('en-US')}`;

export const SETTING_LABEL = {
  rural: 'Rural',
  town: 'Town',
  suburban: 'Suburban',
  urban: 'Urban',
};

export const TYPE_LABEL = {
  'private-lac': 'Liberal arts college',
  'private-university': 'Private university',
  public: 'Public university',
};

export const MASTERS_LABEL = {
  yes: "Master's in education on campus",
  '5th-year': "Accelerated 4+1 / 5th-year master's",
  no: "No master's in education",
};

export const LICENSURE_LABEL = {
  direct: 'Leads directly to a Massachusetts license',
  reciprocity: 'Qualifies for Massachusetts via NASDTEC reciprocity',
  unclear: 'No state-approved prep program — licensure is a separate step',
};

// Kept very short because these sit inline in a narrow table column — the full meaning is
// in the title attribute on every badge, and spelled out in the methodology note.
export const LICENSURE_SHORT = {
  direct: 'MA ✓',
  reciprocity: 'MA ↔',
  unclear: 'MA ✗',
};

export const satRange = (sat) => (sat ? `${sat[0]}–${sat[1]}` : 'Test-blind / not reported');
