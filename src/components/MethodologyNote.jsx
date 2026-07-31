/**
 * The footer methodology note (spec §7). Spells out where numbers came from, that the
 * beauty score is an opinion, and what Massachusetts reciprocity actually does and doesn't
 * guarantee — the caveat most likely to mislead if left implicit.
 */

import { useEffect, useRef } from 'react';

export function MethodologyNote({ meta, open, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    dialogRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal" onClick={onClose}>
      <div
        className="modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="methodology-title"
        tabIndex={-1}
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          <h2 id="methodology-title">Where this comes from</h2>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="modal__body">
          <p className="modal__lede">
            This is a tool for thinking, not an official source. It's meant to make the
            trade-offs between {meta.count} schools visible — not to tell anyone where to apply.
          </p>

          <h3>The numbers</h3>
          <p>
            Acceptance rates, enrollment, SAT ranges, and costs come from the{' '}
            <a href={meta.sources.quantitative.url} target="_blank" rel="noreferrer">
              U.S. Department of Education's College Scorecard
            </a>
            . {meta.sources.quantitative.detail}. Compiled {meta.generated} and baked into
            the app — nothing is fetched while you use it.
          </p>
          <p className="modal__caveat">{meta.caveats.acceptanceRate}</p>
          <p className="modal__caveat">{meta.caveats.costOfAttendance}</p>

          <h3>Campus beauty is an opinion</h3>
          <p className="modal__caveat">{meta.caveats.campusBeauty}</p>

          <h3>How rural a place feels</h3>
          <p className="modal__caveat">{meta.caveats.settingScore}</p>

          <h3>Teaching in Massachusetts</h3>
          <p>
            Education programs and licensure pathways start from the federal{' '}
            <a href={meta.sources.educatorPrep.url} target="_blank" rel="noreferrer">
              Title II state report cards
            </a>
            , which register every state-approved educator preparation program, and were then
            checked school by school against each college's own catalog. That second pass
            mattered: several colleges with real licensure routes are missing from the federal
            file, and several with prominent-sounding education departments turn out to offer
            no path to a license at all.
          </p>
          <p className="modal__caveat">{meta.caveats.maLicensurePath}</p>
          <p className="modal__caveat">
            Rules change. Confirm anything that matters with{' '}
            <a href="https://www.doe.mass.edu/licensure/" target="_blank" rel="noreferrer">
              Massachusetts DESE
            </a>{' '}
            and with the college directly before making a decision on it.
          </p>

          <h3>How the ranking works</h3>
          <p>
            Each school's position on each slider is scaled from 0 to 1 across all{' '}
            {meta.count} schools, then combined as a weighted average and shown out of 100.
            Selectivity uses a square-root transform so the gap between 5% and 15% counts about
            as much as the gap between 30% and 50%. Size uses a log scale, because otherwise
            every liberal arts college looks identical next to Penn State.
          </p>
          <p>
            The sliders are weights, not filters. Turning one down pushes a school down the
            list — it never removes it. Only the chips hide schools.
          </p>
        </div>
      </div>
    </div>
  );
}
