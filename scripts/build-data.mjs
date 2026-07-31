/**
 * Extracts quantitative college data for the NJ -> ME corridor from the U.S. Dept. of
 * Education's College Scorecard bulk institution file, and caches it to
 * scripts/raw/scorecard-raw.json.
 *
 *   node scripts/build-data.mjs
 *
 * This runs at build time only. The app never touches this — it reads the checked-in
 * src/data/colleges.json produced by merge-data.mjs.
 *
 * Why the bulk CSV instead of the Scorecard REST API: the API needs a key, and the
 * shared DEMO_KEY is capped at 10 requests/hour, which isn't enough to cover nine states
 * reliably. The bulk file is the same data with no key and no rate limit. It's ~22MB
 * zipped / ~95MB unzipped, so we cache it outside the repo and only check in the small
 * extracted JSON.
 */

import { createReadStream } from 'node:fs';
import { writeFile, mkdir, stat } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, 'raw/scorecard-raw.json');

// Updated periodically by ED; check https://collegescorecard.ed.gov/data/ for the current file.
const BULK_URL =
  'https://ed-public-download.scorecard.network/downloads/Most-Recent-Cohorts-Institution_06102026.zip';
const CACHE_DIR = join(tmpdir(), 'lucys-list-scorecard');
const CSV_PATH = join(CACHE_DIR, 'Most-Recent-Cohorts-Institution.csv');

// The NJ -> ME corridor, per spec §3.
const STATES = new Set(['NJ', 'PA', 'NY', 'CT', 'RI', 'MA', 'VT', 'NH', 'ME']);

// Cast a wide net here and let the curation step in editorial-data.mjs make the judgment
// calls about the 50-60% band. Deliberately generous: several must-include publics
// (UNH, UMaine) sit well above the spec's selectivity cutoff but belong in the dataset
// because they're already on the family's radar.
const MAX_ADMIT_RATE = 0.95;
const MIN_ENROLLMENT = 400;

const COLUMNS = {
  UNITID: 'id',
  INSTNM: 'name',
  ALIAS: 'alias',
  CITY: 'city',
  STABBR: 'state',
  INSTURL: 'url',
  LATITUDE: 'lat',
  LONGITUDE: 'lng',
  CONTROL: 'control', // 1 = public, 2 = private nonprofit, 3 = private for-profit
  LOCALE: 'locale', // Carnegie locale code -> seeds settingScore
  PREDDEG: 'predominantDegree', // 3 = bachelor's
  HIGHDEG: 'highestDegree', // 4 = graduate
  CCBASIC: 'carnegieBasic', // 21..23 = baccalaureate/arts & sciences -> LAC signal
  ADM_RATE: 'admitRate',
  ADM_RATE_ALL: 'admitRateAll',
  SATVR25: 'satVerbal25',
  SATVR75: 'satVerbal75',
  SATMT25: 'satMath25',
  SATMT75: 'satMath75',
  UGDS: 'undergradEnrollment',
  COSTT4_A: 'costOfAttendance',
  TUITIONFEE_IN: 'tuitionInState',
  TUITIONFEE_OUT: 'tuitionOutOfState',
};

const NUMERIC = new Set([
  'lat', 'lng', 'control', 'locale', 'predominantDegree', 'highestDegree', 'carnegieBasic',
  'admitRate', 'admitRateAll', 'satVerbal25', 'satVerbal75', 'satMath25', 'satMath75',
  'undergradEnrollment', 'costOfAttendance', 'tuitionInState', 'tuitionOutOfState',
]);

/** Minimal RFC-4180 splitter — the Scorecard file quotes fields containing commas. */
function splitCsvLine(line) {
  const out = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(field);
      field = '';
    } else field += ch;
  }
  out.push(field);
  return out;
}

async function ensureCsv() {
  try {
    const s = await stat(CSV_PATH);
    if (s.size > 1e7) {
      console.log(`Using cached CSV at ${CSV_PATH}`);
      return;
    }
  } catch {
    /* not cached yet */
  }
  console.log(`Downloading Scorecard bulk file (~22MB) to ${CACHE_DIR} ...`);
  await mkdir(CACHE_DIR, { recursive: true });
  const zip = join(CACHE_DIR, 'scorecard.zip');
  await execFileAsync('curl', ['-sL', '--fail', '-m', '600', '-o', zip, BULK_URL]);
  await execFileAsync('unzip', ['-o', '-q', zip, '-d', CACHE_DIR]);
  console.log('Download complete.');
}

async function main() {
  await ensureCsv();

  const rl = createInterface({ input: createReadStream(CSV_PATH), crlfDelay: Infinity });
  let header = null;
  let colIndex = null;
  const results = [];
  let scanned = 0;

  for await (const line of rl) {
    if (!header) {
      header = splitCsvLine(line);
      colIndex = {};
      for (const [csvCol, key] of Object.entries(COLUMNS)) {
        const idx = header.indexOf(csvCol);
        if (idx === -1) throw new Error(`Column ${csvCol} not found in Scorecard CSV`);
        colIndex[key] = idx;
      }
      continue;
    }
    scanned++;

    // Cheap pre-filter before the (relatively expensive) full line split.
    if (!line.includes(',')) continue;
    const cells = splitCsvLine(line);

    const state = cells[colIndex.state];
    if (!STATES.has(state)) continue;

    const row = {};
    for (const [key, idx] of Object.entries(colIndex)) {
      let v = cells[idx];
      if (v === 'NULL' || v === 'PrivacySuppressed' || v === '') v = null;
      if (v !== null && NUMERIC.has(key)) {
        const n = Number(v);
        v = Number.isFinite(n) ? n : null;
      }
      row[key] = v;
    }

    if (row.control === 3) continue; // drop for-profit
    if (row.predominantDegree !== 3 && row.predominantDegree !== 4) continue;
    if (!row.undergradEnrollment || row.undergradEnrollment < MIN_ENROLLMENT) continue;

    const rate = row.admitRate ?? row.admitRateAll;
    if (rate === null || rate === undefined || rate <= 0) continue;
    if (rate > MAX_ADMIT_RATE) continue;

    results.push(row);
  }

  results.sort((a, b) => a.name.localeCompare(b.name));

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(
    OUT,
    JSON.stringify(
      {
        meta: {
          source: 'U.S. Dept. of Education College Scorecard, most-recent-cohorts institution file',
          sourceUrl: BULK_URL,
          sourcePage: 'https://collegescorecard.ed.gov/data/',
          fileUpdated: '2026-06-10',
          states: [...STATES],
          filters: { maxAdmitRate: MAX_ADMIT_RATE, minEnrollment: MIN_ENROLLMENT },
          count: results.length,
        },
        results,
      },
      null,
      2
    )
  );

  console.log(`Scanned ${scanned} institutions; kept ${results.length} in the NJ->ME corridor.`);
  console.log(`Wrote ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
