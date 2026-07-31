/**
 * Fails the build if src/data/colleges.json is incomplete or internally inconsistent.
 *
 *   node scripts/validate-data.mjs
 *
 * Spec §8.6 requires education and MA-licensure data for every school — values may be
 * "no"/"unclear" but never missing. That's checked mechanically here rather than by eye,
 * so a school added later can't quietly ship with holes in the fields Lucy cares about.
 */

import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = resolve(__dirname, '../src/data/colleges.json');

const STATES = ['NJ', 'PA', 'NY', 'CT', 'RI', 'MA', 'VT', 'NH', 'ME'];
const SETTINGS = ['rural', 'town', 'suburban', 'urban'];
const TYPES = ['private-lac', 'private-university', 'public'];
const MASTERS = ['yes', '5th-year', 'no'];
const LICENSURE = ['direct', 'reciprocity', 'unclear'];

// Rough bounding box for the NJ -> ME corridor. Catches transposed or garbled coordinates,
// which on a map look like a school adrift in the Atlantic.
const BOUNDS = { minLat: 38.5, maxLat: 47.5, minLng: -81, maxLng: -66.5 };

const errors = [];
const warnings = [];

function check(cond, id, message) {
  if (!cond) errors.push(`${id}: ${message}`);
}

async function main() {
  const { meta, colleges } = JSON.parse(await readFile(FILE, 'utf8'));

  if (!meta) errors.push('missing meta block');
  if (!meta?.generated) errors.push('meta is missing a data year (meta.generated)');
  if (!meta?.sources) errors.push('meta is missing source notes');

  if (colleges.length < 40) {
    errors.push(`only ${colleges.length} colleges — spec §8.2 requires at least 40`);
  }

  const ids = new Set();
  for (const c of colleges) {
    const id = c.id || '<no id>';
    check(c.id, id, 'missing id');
    check(!ids.has(c.id), id, 'duplicate id');
    ids.add(c.id);

    check(c.name, id, 'missing name');
    check(c.city, id, 'missing city');
    check(STATES.includes(c.state), id, `state "${c.state}" is outside the NJ->ME corridor`);
    check(TYPES.includes(c.type), id, `invalid type "${c.type}"`);
    check(SETTINGS.includes(c.setting), id, `invalid setting "${c.setting}"`);

    // Geography — spec §8.2 wants accurate positions.
    check(typeof c.lat === 'number' && typeof c.lng === 'number', id, 'missing coordinates');
    if (typeof c.lat === 'number' && typeof c.lng === 'number') {
      check(
        c.lat >= BOUNDS.minLat && c.lat <= BOUNDS.maxLat &&
        c.lng >= BOUNDS.minLng && c.lng <= BOUNDS.maxLng,
        id,
        `coordinates (${c.lat}, ${c.lng}) fall outside the Northeast bounding box`
      );
    }

    // Education + licensure — the §8.6 requirement.
    check(typeof c.educationMajor === 'boolean', id, 'educationMajor must be true or false');
    check(MASTERS.includes(c.educationMasters), id, `invalid educationMasters "${c.educationMasters}"`);
    check(LICENSURE.includes(c.maLicensurePath), id, `invalid maLicensurePath "${c.maLicensurePath}"`);
    check(typeof c.meritAid === 'boolean', id, 'meritAid must be true or false');
    check(typeof c.notes === 'string' && c.notes.length > 20, id, 'notes missing or too short');

    // Scoring inputs — a missing or out-of-range value would silently skew every ranking.
    check(
      Number.isInteger(c.campusBeauty) && c.campusBeauty >= 1 && c.campusBeauty <= 10,
      id, `campusBeauty ${c.campusBeauty} is not an integer in 1-10`
    );
    check(
      Number.isInteger(c.settingScore) && c.settingScore >= 1 && c.settingScore <= 10,
      id, `settingScore ${c.settingScore} is not an integer in 1-10`
    );
    check(
      typeof c.acceptanceRate === 'number' && c.acceptanceRate > 0 && c.acceptanceRate <= 1,
      id, `acceptanceRate ${c.acceptanceRate} is not a fraction in (0, 1]`
    );
    check(
      typeof c.undergradEnrollment === 'number' && c.undergradEnrollment > 0,
      id, 'undergradEnrollment missing'
    );

    // Nullable, but if present must be sane.
    if (c.satMid50 !== null) {
      check(
        Array.isArray(c.satMid50) && c.satMid50.length === 2 && c.satMid50[0] < c.satMid50[1],
        id, `satMid50 ${JSON.stringify(c.satMid50)} is malformed`
      );
    }
    if (c.costOfAttendance !== null && c.costOfAttendance !== undefined) {
      check(c.costOfAttendance > 5000, id, `costOfAttendance ${c.costOfAttendance} looks wrong`);
    } else {
      warnings.push(`${id}: no cost of attendance`);
    }

    // Consistency: a school claiming a graduate education program but flagged as having no
    // approved preparation program at all is worth a second look, not a build failure —
    // partner-institution routes legitimately look like this (Trinity CT, Allegheny).
    if (c.maLicensurePath !== 'unclear' && !c.stateApprovedEducatorPrep) {
      warnings.push(
        `${id}: claims "${c.maLicensurePath}" licensure but is not itself in the Title II ` +
        `register — confirm the note explains the partner route`
      );
    }
  }

  for (const w of warnings) console.warn(`  warn  ${w}`);

  if (errors.length) {
    console.error(`\n${errors.length} validation error(s):`);
    for (const e of errors) console.error(`  FAIL  ${e}`);
    process.exit(1);
  }

  console.log(
    `\nValidated ${colleges.length} colleges — education and licensure data complete` +
    (warnings.length ? `, ${warnings.length} warning(s)` : '')
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
