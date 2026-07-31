/**
 * Filter chips. Unlike the sliders these really do hide schools, and they compose with AND.
 */

const CHIPS = [
  { key: 'educationMajor', label: 'Education major', icon: '🎓' },
  { key: 'educationMasters', label: "Master's / 5th-year", icon: '📘' },
  { key: 'maPath', label: 'Path to teaching in MA', icon: '✓' },
  { key: 'meritAid', label: 'Offers merit aid', icon: '$' },
];

const TYPE_CHIPS = [
  { key: 'publicOnly', label: 'Public', excludes: 'privateOnly' },
  { key: 'privateOnly', label: 'Private', excludes: 'publicOnly' },
];

export function FilterChips({ filters, onToggle, shownCount, totalCount, starredCount }) {
  const anyActive = Object.values(filters).some(Boolean);

  return (
    <section className="chips" aria-label="Filters">
      <div className="chips__row">
        {CHIPS.map((chip) => (
          <button
            key={chip.key}
            type="button"
            className={`chip ${filters[chip.key] ? 'chip--on' : ''}`}
            aria-pressed={filters[chip.key]}
            onClick={() => onToggle(chip.key)}
          >
            <span className="chip__icon" aria-hidden="true">{chip.icon}</span>
            {chip.label}
          </button>
        ))}

        <span className="chips__divider" role="presentation" />

        {TYPE_CHIPS.map((chip) => (
          <button
            key={chip.key}
            type="button"
            className={`chip ${filters[chip.key] ? 'chip--on' : ''}`}
            aria-pressed={filters[chip.key]}
            // Public and private are mutually exclusive — turning one on clears the other,
            // since together they'd filter out everything.
            onClick={() => onToggle(chip.key, chip.excludes)}
          >
            {chip.label}
          </button>
        ))}

        {starredCount > 0 && (
          <>
            <span className="chips__divider" role="presentation" />
            <button
              type="button"
              className={`chip chip--star ${filters.starred ? 'chip--on' : ''}`}
              aria-pressed={filters.starred}
              onClick={() => onToggle('starred')}
            >
              <span aria-hidden="true">★</span> Starred ({starredCount})
            </button>
          </>
        )}
      </div>

      <p className="chips__count" aria-live="polite">
        {shownCount === totalCount
          ? `All ${totalCount} schools`
          : `${shownCount} of ${totalCount} schools`}
        {anyActive && (
          <button type="button" className="link-button" onClick={() => onToggle('__clear')}>
            Clear filters
          </button>
        )}
      </p>

      {/* The row badges are abbreviated to fit a narrow column; this decodes them without
          making anyone hover to find out what "MA ↔" means. */}
      <p className="chips__legend">
        Teaching in Massachusetts:
        <span className="badge badge--strong">MA ✓</span> licenses directly
        <span className="badge badge--soft">MA ↔</span> qualifies via reciprocity
        <span className="badge badge--muted">MA ✗</span> no licensure route
      </p>
    </section>
  );
}
