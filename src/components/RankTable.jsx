/**
 * The ranked table.
 *
 * Built from grid rows rather than a real <table>. FLIP re-sorting needs to transform each
 * row, and browsers don't apply transforms reliably to `display: table-row` — rows visibly
 * pile up on top of each other mid-animation. A grid gives correct transforms, and turning
 * the rows into cards on a phone becomes a matter of changing one grid-template.
 *
 * ARIA table roles keep it a table as far as assistive tech is concerned.
 */

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { rankTier } from '../lib/scoring.js';
import { Badges } from './Badges.jsx';
import { percent, compactNumber, SETTING_LABEL } from '../lib/format.js';
import { milesBetween, formatMiles } from '../lib/distance.js';

const BASE_COLUMNS = [
  { key: 'rank', label: '#', align: 'right' },
  { key: 'name', label: 'School', align: 'left' },
  { key: 'score', label: 'Fit', align: 'left' },
  { key: 'acceptanceRate', label: 'Accepts', align: 'right' },
  { key: 'setting', label: 'Setting', align: 'left' },
  { key: 'undergradEnrollment', label: 'Size', align: 'right' },
];

function Row({
  entry, isSelected, isStarred, onSelect, onStar,
  anchor, compareIds, onCompare,
}) {
  const { college, rank, score } = entry;
  const tier = rankTier(rank);
  const medal = rank <= 3 ? ` row--medal-${rank}` : '';
  const rowRef = useRef(null);

  // Scroll into view when the selection arrives from the map — the map-to-table half of
  // the bidirectional link (spec §8.5).
  useEffect(() => {
    if (isSelected && rowRef.current) {
      rowRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [isSelected]);

  const distance = anchor ? milesBetween(anchor, college) : null;
  const inCompare = compareIds.includes(college.id);

  return (
    <motion.div
      ref={rowRef}
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{
        layout: { type: 'spring', stiffness: 500, damping: 42, mass: 0.6 },
        opacity: { duration: 0.15 },
      }}
      className={`row row--${tier}${medal} ${isSelected ? 'row--selected' : ''}`}
      role="row"
      tabIndex={0}
      aria-selected={isSelected}
      onClick={() => onSelect(college.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(college.id);
        }
      }}
    >
      <span className="cell cell--rank" role="cell">{rank}</span>

      <span className="cell cell--name" role="cell">
        <span className="row__name">{college.name}</span>
        <span className="row__where">{college.city}, {college.state}</span>
        <span className="row__badges">
          <Badges college={college} size="small" />
        </span>
      </span>

      <span className="cell cell--score" role="cell">
        <span className="score">
          <span className="score__bar">
            <motion.span
              className="score__fill"
              animate={{ width: `${score}%` }}
              transition={{ duration: 0.35, ease: [0.22, 0.61, 0.36, 1] }}
            />
          </span>
          <span className="score__num">{Math.round(score)}</span>
        </span>
      </span>

      <span className="cell cell--num" role="cell" data-label="Accepts">
        {percent(college.acceptanceRate)}
      </span>
      <span className="cell" role="cell" data-label="Setting">
        {SETTING_LABEL[college.setting]}
      </span>
      <span className="cell cell--num" role="cell" data-label="Undergrads">
        {compactNumber(college.undergradEnrollment)}
      </span>

      {anchor && (
        <span className="cell cell--num" role="cell" data-label={`From ${anchor.label}`}>
          {formatMiles(distance)}
        </span>
      )}

      <span className="cell cell--actions" role="cell">
        <button
          type="button"
          className={`star ${isStarred ? 'star--on' : ''}`}
          aria-label={
            isStarred
              ? `Remove ${college.name} from shortlist`
              : `Add ${college.name} to shortlist`
          }
          aria-pressed={isStarred}
          onClick={(e) => {
            e.stopPropagation();
            onStar(college.id);
          }}
        >
          {isStarred ? '★' : '☆'}
        </button>
        <button
          type="button"
          className={`compare-toggle ${inCompare ? 'compare-toggle--on' : ''}`}
          aria-label={
            inCompare
              ? `Remove ${college.name} from comparison`
              : `Compare ${college.name}`
          }
          aria-pressed={inCompare}
          // Disabled once three are picked — the drawer explains the cap.
          disabled={!inCompare && compareIds.length >= 3}
          onClick={(e) => {
            e.stopPropagation();
            onCompare(college.id);
          }}
        >
          ⇄
        </button>
      </span>
    </motion.div>
  );
}

export function RankTable({
  rows, selectedId, onSelect, shortlist, onStar,
  sort, sortDir, onSort, anchor, compareIds, onCompare,
}) {
  const columns = anchor
    ? [...BASE_COLUMNS, { key: 'distance', label: `From ${anchor.label}`, align: 'right' }]
    : BASE_COLUMNS;

  return (
    <div
      className={`table ${anchor ? 'table--with-distance' : ''}`}
      role="table"
      aria-label="Colleges ranked by fit"
      aria-rowcount={rows.length}
    >
      <div className="table__head" role="row">
        {columns.map((c) => {
          const active = sort === c.key;
          return (
            <span
              key={c.key}
              role="columnheader"
              aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
              className={`th th--${c.align} ${active ? 'th--active' : ''}`}
            >
              <button type="button" className="th__button" onClick={() => onSort(c.key)}>
                {c.label}
                <span className="th__arrow" aria-hidden="true">
                  {active ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                </span>
              </button>
            </span>
          );
        })}
        <span role="columnheader" className="th th--actions">
          <span className="visually-hidden">Shortlist and compare</span>
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="table-empty">
          <p>No schools match every filter at once.</p>
          <p className="table-empty__hint">Try turning one of the chips back off.</p>
        </div>
      ) : (
        <div className="table__body">
          <AnimatePresence initial={false}>
            {rows.map((entry) => (
              <Row
                key={entry.college.id}
                entry={entry}
                isSelected={selectedId === entry.college.id}
                isStarred={shortlist.includes(entry.college.id)}
                onSelect={onSelect}
                onStar={onStar}
                anchor={anchor}
                compareIds={compareIds}
                onCompare={onCompare}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
