/**
 * Joins the three sources into the single file the app reads: src/data/colleges.json.
 *
 *   node scripts/merge-data.mjs
 *
 *   scripts/raw/scorecard-raw.json   quantitative (build-data.mjs)
 *   scripts/raw/title2-by-ipeds.json state-approved educator prep (fetch-title2.mjs)
 *   scripts/editorial-data.mjs       curated scores, education research, notes
 *
 * Joins are by exact name, declared in editorial-data.mjs. Nothing is fuzzy-matched: an
 * unmatched school is a hard error rather than a silently dropped or mis-attributed row.
 */

import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { colleges as editorial } from './editorial-data.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, '../src/data/colleges.json');

const readJson = async (p) => JSON.parse(await readFile(resolve(__dirname, p), 'utf8'));

/** Carnegie locale codes -> the coarse `setting` label shown in the UI. */
function localeToSetting(locale) {
  if (locale === null || locale === undefined) return 'suburban';
  if (locale >= 11 && locale <= 13) return 'urban';
  if (locale >= 21 && locale <= 23) return 'suburban';
  if (locale >= 31 && locale <= 33) return 'town';
  return 'rural';
}

function classifyType(row) {
  if (row.control === 1) return 'public';
  // Carnegie basic 21-23 are the baccalaureate/arts-&-sciences classifications.
  if (row.carnegieBasic >= 21 && row.carnegieBasic <= 23) return 'private-lac';
  return 'private-university';
}

/**
 * Sticker cost. Scorecard's COSTT4_A is an average across all students, which for a public
 * university is dominated by in-state tuition — misleading for a family applying from out
 * of state. Swap in the out-of-state tuition line for publics so the number is comparable
 * to what a private actually costs this family.
 */
function costOfAttendance(row) {
  const base = row.costOfAttendance;
  if (base === null || base === undefined) return null;
  if (row.control !== 1) return Math.round(base);
  const { tuitionInState: inState, tuitionOutOfState: outState } = row;
  if (!inState || !outState) return Math.round(base);
  return Math.round(base - inState + outState);
}

function satMid50(row) {
  const { satVerbal25: v25, satVerbal75: v75, satMath25: m25, satMath75: m75 } = row;
  if (!v25 || !v75 || !m25 || !m75) return null; // test-blind or unreported
  return [v25 + m25, v75 + m75];
}

async function main() {
  const scorecard = await readJson('raw/scorecard-raw.json');
  const title2 = await readJson('raw/title2-by-ipeds.json');

  const scByName = new Map(scorecard.results.map((r) => [r.name, r]));
  const t2ByName = new Map(title2.institutions.map((r) => [r.title2Name, r]));

  const errors = [];
  const out = [];

  for (const ed of editorial) {
    const sc = scByName.get(ed.scorecard);
    if (!sc) {
      errors.push(`${ed.id}: no College Scorecard row named "${ed.scorecard}"`);
      continue;
    }

    let t2 = null;
    if (ed.title2) {
      t2 = t2ByName.get(ed.title2);
      if (!t2) {
        errors.push(`${ed.id}: no Title II provider named "${ed.title2}"`);
        continue;
      }
    }

    const rate = sc.admitRate ?? sc.admitRateAll;

    out.push({
      id: ed.id,
      name: sc.name,
      city: sc.city,
      state: sc.state,
      lat: sc.lat,
      lng: sc.lng,
      url: sc.url ? (sc.url.startsWith('http') ? sc.url : `https://${sc.url}`) : null,
      type: classifyType(sc),
      undergradEnrollment: sc.undergradEnrollment,
      acceptanceRate: rate === null || rate === undefined ? null : Number(rate.toFixed(4)),
      satMid50: satMid50(sc),
      setting: localeToSetting(sc.locale),
      settingScore: ed.settingScore,
      campusBeauty: ed.campusBeauty,
      educationMajor: ed.educationMajor,
      educationMasters: ed.educationMasters,
      maLicensurePath: ed.maLicensurePath,
      meritAid: ed.meritAid,
      costOfAttendance: costOfAttendance(sc),
      notes: ed.notes,
      // Provenance, so a curious reader can see why a licensure badge says what it says.
      stateApprovedEducatorPrep: Boolean(t2),
      title2: t2
        ? {
            name: t2.title2Name,
            undergraduate: t2.hasUndergradProgram,
            graduate: t2.hasGraduateProgram,
            completers: t2.completers,
          }
        : null,
    });
  }

  if (errors.length) {
    console.error('Join failures:\n  ' + errors.join('\n  '));
    process.exit(1);
  }

  out.sort((a, b) => a.name.localeCompare(b.name));

  const payload = {
    meta: {
      title: "Lucy's List — selective colleges in the Northeast corridor",
      generated: '2026-07-31',
      states: ['NJ', 'PA', 'NY', 'CT', 'RI', 'MA', 'VT', 'NH', 'ME'],
      count: out.length,
      sources: {
        quantitative: {
          name: 'U.S. Dept. of Education College Scorecard',
          detail: 'Most-recent-cohorts institution file, updated 2026-06-10',
          url: 'https://collegescorecard.ed.gov/data/',
          fields: [
            'acceptanceRate', 'undergradEnrollment', 'satMid50',
            'costOfAttendance', 'lat', 'lng', 'setting', 'type',
          ],
        },
        educatorPrep: {
          name: 'U.S. Dept. of Education Title II state report cards, 2025',
          detail:
            'Federal register of state-approved educator preparation programs. Used as the ' +
            'backbone for licensure fields, then verified by hand against each college.',
          url: 'https://title2.ed.gov/Public/DataTools/Files.aspx',
          fields: ['stateApprovedEducatorPrep', 'title2'],
        },
        editorial: {
          name: 'Curated by hand — see scripts/editorial-data.mjs for the full rubric',
          fields: [
            'campusBeauty', 'settingScore', 'educationMajor',
            'educationMasters', 'maLicensurePath', 'meritAid', 'notes',
          ],
        },
      },
      caveats: {
        campusBeauty:
          'An opinion, not a statistic. A 1-10 editorial score based on how consistently a ' +
          'campus turns up on "most beautiful campus" lists and how distinctive it is in ' +
          'person. Reasonable people will disagree, and that is fine — it is a slider, not a fact.',
        settingScore:
          'A 1-10 judgment of how rural a place feels, seeded from Carnegie locale codes. ' +
          '10 is deeply rural, 1 is dense urban.',
        maLicensurePath:
          'Massachusetts grants an Initial license to out-of-state applicants through the ' +
          'NASDTEC Interstate Agreement, but reciprocity is not automatic. A candidate still ' +
          'has to pass the MTELs, meet the SEI endorsement requirement, and satisfy every ' +
          'other Massachusetts prerequisite. "reciprocity" here means the school runs a ' +
          'state-approved preparation program that qualifies under the agreement — not that ' +
          'a license transfers on its own. "unclear" means there is no approved preparation ' +
          'program, so licensure would be a separate step after graduating.',
        costOfAttendance:
          'Sticker price before aid. For public universities this is adjusted to out-of-state ' +
          'tuition, since Lucy would be applying from outside all nine states. Nobody with ' +
          'need-based or merit aid pays this number.',
        acceptanceRate:
          'Overall institutional rate. It hides a lot: early vs. regular decision, and how ' +
          'much harder some individual programs are than the university as a whole.',
      },
    },
    colleges: out,
  };

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(payload, null, 2));

  console.log(`Merged ${out.length} colleges -> ${OUT}`);
  const withPrep = out.filter((c) => c.stateApprovedEducatorPrep).length;
  console.log(`  ${withPrep} with a state-approved educator prep program on campus`);
  console.log(`  MA licensure: ` +
    ['direct', 'reciprocity', 'unclear']
      .map((p) => `${p}=${out.filter((c) => c.maLicensurePath === p).length}`)
      .join('  '));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
