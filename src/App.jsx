import { useCallback, useEffect, useMemo, useState } from 'react';
import data from './data/colleges.json';
import { anchors } from './data/anchors.js';
import {
  AXES, DEFAULT_WEIGHTS, DEFAULT_FILTERS,
  buildAxisIndex, rankColleges, applyFilters,
} from './lib/scoring.js';
import { readStateFromUrl, writeStateToUrl } from './lib/urlState.js';
import { useShortlist } from './hooks/useShortlist.js';
import { milesBetween } from './lib/distance.js';
import { SliderPanel } from './components/SliderPanel.jsx';
import { FilterChips } from './components/FilterChips.jsx';
import { CollegeMap } from './components/CollegeMap.jsx';
import { RankTable } from './components/RankTable.jsx';
import { ComparePanel } from './components/ComparePanel.jsx';
import { MethodologyNote } from './components/MethodologyNote.jsx';

const { colleges, meta } = data;

// Normalization only depends on the dataset, which never changes at runtime — so this is
// computed once at module load rather than on every slider tick.
const axisIndex = buildAxisIndex(colleges);

export default function App() {
  const initial = useMemo(() => readStateFromUrl(), []);

  const [weights, setWeights] = useState(initial.weights);
  const [filters, setFilters] = useState(initial.filters);
  const [sort, setSort] = useState(initial.sort);
  const [sortDir, setSortDir] = useState(initial.sortDir);
  const [selectedId, setSelectedId] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [showMethodology, setShowMethodology] = useState(false);
  const [anchorId, setAnchorId] = useState(
    initial.anchor && anchors.some((a) => a.id === initial.anchor)
      ? initial.anchor
      : (anchors[0]?.id ?? null)
  );

  const { shortlist, toggle: toggleStar } = useShortlist();

  const anchor = useMemo(
    () => anchors.find((a) => a.id === anchorId) ?? null,
    [anchorId]
  );

  // Keep the URL in step so the current view can be shared as a link.
  useEffect(() => {
    writeStateToUrl({ weights, filters, sort, sortDir, anchor: anchorId });
  }, [weights, filters, sort, sortDir, anchorId]);

  // Ranked over the whole dataset — see rankColleges for why ranks aren't recomputed
  // after filtering.
  const ranked = useMemo(
    () => rankColleges(colleges, axisIndex, weights),
    [weights]
  );

  const filtered = useMemo(
    () => applyFilters(ranked, filters, shortlist),
    [ranked, filters, shortlist]
  );

  const sorted = useMemo(() => {
    if (sort === 'score' || sort === 'rank') {
      const rows = [...filtered];
      // Rank and score are the same ordering, just expressed differently.
      return sortDir === 'asc' ? rows.reverse() : rows;
    }

    const direction = sortDir === 'asc' ? 1 : -1;
    const value = (entry) => {
      const c = entry.college;
      switch (sort) {
        case 'name': return c.name;
        case 'acceptanceRate': return c.acceptanceRate ?? Infinity;
        case 'setting': return c.settingScore;
        case 'undergradEnrollment': return c.undergradEnrollment ?? 0;
        case 'distance': return anchor ? milesBetween(anchor, c) : 0;
        default: return entry.score;
      }
    };

    return [...filtered].sort((a, b) => {
      const av = value(a);
      const bv = value(b);
      if (typeof av === 'string') return av.localeCompare(bv) * direction;
      return (av - bv) * direction;
    });
  }, [filtered, sort, sortDir, anchor]);

  const visibleIds = useMemo(() => sorted.map((e) => e.college.id), [sorted]);

  const compareEntries = useMemo(
    () => compareIds.map((id) => ranked.find((e) => e.college.id === id)).filter(Boolean),
    [compareIds, ranked]
  );

  const handleWeight = useCallback((key, value) => {
    setWeights((w) => ({ ...w, [key]: value }));
  }, []);

  const handleReset = useCallback(() => setWeights(DEFAULT_WEIGHTS), []);

  const handleFilterToggle = useCallback((key, excludes) => {
    if (key === '__clear') {
      setFilters(DEFAULT_FILTERS);
      return;
    }
    setFilters((f) => ({
      ...f,
      [key]: !f[key],
      // Public and private can't both be on — together they'd match nothing.
      ...(excludes && !f[key] ? { [excludes]: false } : {}),
    }));
  }, []);

  const handleSort = useCallback((key) => {
    setSort((current) => {
      if (current === key) {
        // Second click on the same column flips direction.
        setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
        return current;
      }
      // Text sorts read better A-Z; everything else defaults to biggest-first.
      setSortDir(key === 'name' ? 'asc' : 'desc');
      return key;
    });
  }, []);

  const handleCompare = useCallback((id) => {
    setCompareIds((current) =>
      current.includes(id)
        ? current.filter((x) => x !== id)
        : current.length >= 3
          ? current
          : [...current, id]
    );
  }, []);

  const isDefaultWeights = AXES.every((a) => weights[a.key] === a.defaultWeight);

  return (
    <div className="app">
      <header className="header">
        <div className="header__text">
          <h1 className="header__title">Lucy's List</h1>
          <p className="header__sub">
            Selective colleges from New Jersey to Maine. Move the sliders to say what matters
            — the ranking and the map update as you go.
          </p>
        </div>

        <div className="header__side">
          {anchors.length > 0 && (
            <label className="anchor-picker">
              <span className="anchor-picker__label">Distance from</span>
              <select
                value={anchorId ?? ''}
                onChange={(e) => setAnchorId(e.target.value || null)}
              >
                <option value="">Don't show</option>
                {anchors.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            className="link-button"
            onClick={() => setShowMethodology(true)}
          >
            How this works
          </button>
        </div>
      </header>

      <main className="layout">
        <div className="layout__map">
          <CollegeMap
            ranked={ranked}
            visibleIds={visibleIds}
            selectedId={selectedId}
            onSelect={setSelectedId}
            anchor={anchor}
          />
        </div>

        <div className="layout__panel">
          <SliderPanel
            weights={weights}
            onChange={handleWeight}
            onReset={handleReset}
            isDefault={isDefaultWeights}
          />

          <FilterChips
            filters={filters}
            onToggle={handleFilterToggle}
            shownCount={sorted.length}
            totalCount={colleges.length}
            starredCount={shortlist.length}
          />

          <div className="table-wrap">
            <RankTable
              rows={sorted}
              selectedId={selectedId}
              onSelect={setSelectedId}
              shortlist={shortlist}
              onStar={toggleStar}
              sort={sort}
              sortDir={sortDir}
              onSort={handleSort}
              anchor={anchor}
              compareIds={compareIds}
              onCompare={handleCompare}
            />
          </div>

          <footer className="footer">
            <p>
              Data compiled {meta.generated} from the College Scorecard and federal Title II
              educator-preparation reports. Campus beauty is an opinion, not a statistic.{' '}
              <button
                type="button"
                className="link-button"
                onClick={() => setShowMethodology(true)}
              >
                Read the methodology
              </button>
            </p>
          </footer>
        </div>
      </main>

      <ComparePanel
        entries={compareEntries}
        onRemove={handleCompare}
        onClear={() => setCompareIds([])}
        anchor={anchor}
      />

      <MethodologyNote
        meta={meta}
        open={showMethodology}
        onClose={() => setShowMethodology(false)}
      />
    </div>
  );
}
