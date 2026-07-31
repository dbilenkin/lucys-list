/**
 * The ranking engine.
 *
 * Sliders are WEIGHTS, never filters (spec §6). Turning one down pushes a school down the
 * list; it never removes it. Filter chips are the only thing that hides a school.
 */

/**
 * The four preference axes. Each maps a college to a raw number where higher is better;
 * normalization to 0-1 happens afterward across the whole dataset.
 *
 * Adding a fifth axis means adding an entry here and a slider label — the rest of the
 * pipeline is generic. (A "closeness to home" axis keyed to the active distance anchor
 * would slot in the same way.)
 */
export const AXES = [
  {
    key: 'beauty',
    label: 'Campus beauty',
    hint: 'Our opinion, not a statistic',
    defaultWeight: 50,
    value: (c) => c.campusBeauty,
  },
  {
    key: 'rural',
    label: 'Rural & small-town',
    hint: 'Higher means pastoral rises, cities sink',
    // Starts above the others: Lucy has said she doesn't want a city.
    defaultWeight: 65,
    value: (c) => c.settingScore,
  },
  {
    key: 'selectivity',
    label: 'Selectivity',
    hint: 'Weighted toward harder-to-get-into schools',
    defaultWeight: 50,
    // A square-root transform keeps the ultra-selective tail from swamping everything else.
    // Linearly, 5% vs 15% would look like a rounding error next to 30% vs 50%. Under sqrt
    // the two gaps come out almost identical (0.163 and 0.159), which matches how the
    // difference actually feels when you're building a list.
    value: (c) => (c.acceptanceRate == null ? 0 : 1 - Math.sqrt(c.acceptanceRate)),
  },
  {
    key: 'small',
    label: 'Small college',
    hint: 'Higher favors small colleges over big universities',
    defaultWeight: 50,
    // Log scale because enrollment spans orders of magnitude — Amherst at 1,900 and Penn
    // State at 42,000. On a linear scale every liberal arts college would be identical.
    value: (c) => (c.undergradEnrollment > 0 ? -Math.log(c.undergradEnrollment) : 0),
  },
];

export const DEFAULT_WEIGHTS = Object.fromEntries(
  AXES.map((a) => [a.key, a.defaultWeight])
);

/**
 * Precomputes each college's 0-1 position on every axis.
 *
 * Normalization runs across the FULL dataset, not the filtered subset. If it were done per
 * filter, turning on "offers merit aid" would silently rescale every score and a school's
 * number would jump for reasons that have nothing to do with the school.
 */
export function buildAxisIndex(colleges) {
  const index = new Map(colleges.map((c) => [c.id, {}]));

  for (const axis of AXES) {
    const raw = colleges.map((c) => axis.value(c));
    const min = Math.min(...raw);
    const max = Math.max(...raw);
    const span = max - min;

    colleges.forEach((c, i) => {
      // A zero span means every school ties on this axis; give them all the same score
      // rather than dividing by zero.
      index.get(c.id)[axis.key] = span === 0 ? 0.5 : (raw[i] - min) / span;
    });
  }

  return index;
}

/**
 * score = Σ(weightᵢ × attributeᵢ) / Σ(weightᵢ), scaled to 0-100.
 *
 * With every slider at zero there's no meaningful ranking to express, so everything ties
 * at 50 and the table falls back to alphabetical rather than showing a spurious order.
 */
export function scoreCollege(college, axisIndex, weights) {
  const totalWeight = AXES.reduce((sum, a) => sum + (weights[a.key] ?? 0), 0);
  if (totalWeight === 0) return 50;

  const scores = axisIndex.get(college.id);
  const weighted = AXES.reduce(
    (sum, a) => sum + (weights[a.key] ?? 0) * (scores?.[a.key] ?? 0),
    0
  );
  return (weighted / totalWeight) * 100;
}

/**
 * Scores and ranks the full dataset. Ranks are assigned over ALL colleges before filtering,
 * so a school's rank badge means "12th best fit overall", not "12th among what's currently
 * on screen" — which would make the number shift every time a chip is toggled.
 */
export function rankColleges(colleges, axisIndex, weights) {
  const scored = colleges.map((college) => ({
    college,
    score: scoreCollege(college, axisIndex, weights),
  }));

  const allTied = scored.every((s) => s.score === scored[0].score);
  scored.sort((a, b) =>
    allTied ? a.college.name.localeCompare(b.college.name) : b.score - a.score
  );

  return scored.map((entry, i) => ({ ...entry, rank: i + 1 }));
}

/** Rank tiers drive marker colour on the map and the medal tint in the table. */
export function rankTier(rank) {
  if (rank <= 10) return 'top';
  if (rank <= 25) return 'mid';
  return 'rest';
}

/**
 * Which schools survive the filter chips. All chips compose with AND (spec §8.4).
 */
export function applyFilters(ranked, filters, shortlist) {
  return ranked.filter(({ college: c }) => {
    if (filters.educationMajor && !c.educationMajor) return false;
    if (filters.educationMasters && c.educationMasters === 'no') return false;
    if (filters.maPath && c.maLicensurePath === 'unclear') return false;
    if (filters.meritAid && !c.meritAid) return false;
    if (filters.publicOnly && c.type !== 'public') return false;
    if (filters.privateOnly && c.type === 'public') return false;
    if (filters.starred && !shortlist.includes(c.id)) return false;
    return true;
  });
}

export const DEFAULT_FILTERS = {
  educationMajor: false,
  educationMasters: false,
  maPath: false,
  meritAid: false,
  publicOnly: false,
  privateOnly: false,
  starred: false,
};
