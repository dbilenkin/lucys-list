/**
 * The small attribute badges that appear on every row and popup, regardless of whether the
 * matching filter chip is on (spec §6). They're the at-a-glance answer to "could she teach
 * after going here, and would they give her money".
 */

import { LICENSURE_LABEL, LICENSURE_SHORT, MASTERS_LABEL } from '../lib/format.js';

function Badge({ tone, title, children }) {
  return (
    <span className={`badge badge--${tone}`} title={title}>
      {children}
    </span>
  );
}

export function Badges({ college, size = 'normal' }) {
  const licensureTone =
    college.maLicensurePath === 'direct'
      ? 'strong'
      : college.maLicensurePath === 'reciprocity'
        ? 'soft'
        : 'muted';

  return (
    <span className={`badges badges--${size}`}>
      {college.educationMajor && (
        <Badge tone="soft" title="Undergraduate education major, minor, or certification track">
          <span aria-hidden="true">🎓</span> Ed major
        </Badge>
      )}

      {college.educationMasters !== 'no' && (
        <Badge
          tone={college.educationMasters === '5th-year' ? 'strong' : 'soft'}
          title={MASTERS_LABEL[college.educationMasters]}
        >
          {college.educationMasters === '5th-year' ? '4+1' : "Master's"}
        </Badge>
      )}

      <Badge tone={licensureTone} title={LICENSURE_LABEL[college.maLicensurePath]}>
        {LICENSURE_SHORT[college.maLicensurePath]}
      </Badge>

      {college.meritAid && (
        <Badge tone="brass" title="Offers merit scholarships, not just need-based aid">
          $ Merit
        </Badge>
      )}

      {college.type === 'public' && (
        <Badge tone="muted" title="Public university — cost shown is out-of-state">
          Public
        </Badge>
      )}
    </span>
  );
}
