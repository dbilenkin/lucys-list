/**
 * Side-by-side comparison drawer for up to three schools (spec §9).
 */

import { motion, AnimatePresence } from 'framer-motion';
import {
  percent, compactNumber, moneyFull, satRange,
  SETTING_LABEL, TYPE_LABEL, MASTERS_LABEL, LICENSURE_LABEL,
} from '../lib/format.js';
import { milesBetween, formatMiles, formatDrive } from '../lib/distance.js';

/**
 * Rows are declared rather than hand-written per column so every school is guaranteed to
 * show the same attributes in the same order — the point of a comparison.
 *
 * `best` marks which direction is preferable, and is deliberately absent for attributes
 * where there's no universal better ("suburban" isn't superior to "rural"). Only genuinely
 * ordered attributes get a highlight.
 */
const ROWS = [
  { label: 'Fit score', get: (c, ctx) => Math.round(ctx.score), best: 'high', numeric: true },
  { label: 'Rank', get: (_, ctx) => `#${ctx.rank}`, raw: (_, ctx) => ctx.rank, best: 'low', numeric: true },
  { label: 'Where', get: (c) => `${c.city}, ${c.state}` },
  { label: 'Type', get: (c) => TYPE_LABEL[c.type] },
  { label: 'Setting', get: (c) => SETTING_LABEL[c.setting] },
  { label: 'Acceptance rate', get: (c) => percent(c.acceptanceRate), raw: (c) => c.acceptanceRate, best: 'high', numeric: true },
  { label: 'Undergrads', get: (c) => compactNumber(c.undergradEnrollment), raw: (c) => c.undergradEnrollment, numeric: true },
  { label: 'SAT middle 50%', get: (c) => satRange(c.satMid50) },
  { label: 'Sticker cost', get: (c) => moneyFull(c.costOfAttendance), raw: (c) => c.costOfAttendance, best: 'low', numeric: true },
  { label: 'Campus beauty', get: (c) => `${c.campusBeauty}/10`, raw: (c) => c.campusBeauty, best: 'high', numeric: true },
  { label: 'How rural', get: (c) => `${c.settingScore}/10`, raw: (c) => c.settingScore, numeric: true },
  { label: 'Education major', get: (c) => (c.educationMajor ? 'Yes' : 'No') },
  { label: "Master's in education", get: (c) => MASTERS_LABEL[c.educationMasters] },
  { label: 'Teaching in Massachusetts', get: (c) => LICENSURE_LABEL[c.maLicensurePath] },
  { label: 'Merit aid', get: (c) => (c.meritAid ? 'Yes' : 'Need-based only') },
];

export function ComparePanel({ entries, onRemove, onClear, anchor }) {
  const open = entries.length > 0;

  const rows = anchor
    ? [
        ...ROWS,
        {
          label: `Distance from ${anchor.label}`,
          get: (c) => `${formatMiles(milesBetween(anchor, c))} · ${formatDrive(milesBetween(anchor, c))}`,
          raw: (c) => milesBetween(anchor, c),
          best: 'low',
          numeric: true,
        },
      ]
    : ROWS;

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          className="compare"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          aria-label="Compare schools"
        >
          <div className="compare__head">
            <h2 className="compare__title">
              Comparing {entries.length} {entries.length === 1 ? 'school' : 'schools'}
              {entries.length < 3 && (
                <span className="compare__hint"> — pick up to {3 - entries.length} more with ⇄</span>
              )}
            </h2>
            <button type="button" className="link-button" onClick={onClear}>
              Close
            </button>
          </div>

          <div className="compare__scroll">
            <table className="compare__table">
              <thead>
                <tr>
                  <th scope="col" className="compare__corner" />
                  {entries.map(({ college }) => (
                    <th key={college.id} scope="col" className="compare__school">
                      <span>{college.name}</span>
                      <button
                        type="button"
                        className="compare__remove"
                        onClick={() => onRemove(college.id)}
                        aria-label={`Remove ${college.name} from comparison`}
                      >
                        ×
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {rows.map((row) => {
                  // Work out which cell wins, but only when the attribute has a direction
                  // and at least two schools are on screen to compare.
                  let winners = [];
                  if (row.best && entries.length > 1) {
                    const values = entries.map(({ college, score, rank }) => {
                      const raw = row.raw
                        ? row.raw(college, { score, rank })
                        : row.get(college, { score, rank });
                      return typeof raw === 'number' ? raw : null;
                    });
                    const usable = values.filter((v) => v !== null);
                    if (usable.length > 1) {
                      const target = row.best === 'high' ? Math.max(...usable) : Math.min(...usable);
                      winners = values.map((v) => v === target);
                    }
                  }

                  return (
                    <tr key={row.label}>
                      <th scope="row" className="compare__label">{row.label}</th>
                      {entries.map(({ college, score, rank }, i) => (
                        <td
                          key={college.id}
                          className={`compare__cell ${winners[i] ? 'compare__cell--best' : ''} ${
                            row.numeric ? 'compare__cell--numeric' : ''
                          }`}
                        >
                          {row.get(college, { score, rank })}
                        </td>
                      ))}
                    </tr>
                  );
                })}

                <tr>
                  <th scope="row" className="compare__label">Notes</th>
                  {entries.map(({ college }) => (
                    <td key={college.id} className="compare__cell compare__cell--note">
                      {college.notes}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
