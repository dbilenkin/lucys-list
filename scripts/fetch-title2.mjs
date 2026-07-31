/**
 * Extracts state-approved educator preparation program data from the U.S. Dept. of
 * Education's Title II reports, and caches it to scripts/raw/title2-by-ipeds.json.
 *
 *   node scripts/fetch-title2.mjs
 *
 * Why this source: spec §5.5 asks whether a school's program qualifies a candidate for
 * Massachusetts licensure via the NASDTEC Interstate Agreement. Per MA DESE
 * (https://www.doe.mass.edu/edprep/nasdtec.html), the qualifying routes require the
 * candidate to have completed a *state-approved* educator preparation program (or a
 * CAEP/NCATE/TEAC-accredited one). Title II is the federal register of exactly those
 * programs — every state must report all its approved providers annually. So presence in
 * this dataset is the authoritative answer to "does this school have a program that leads
 * to licensure", rather than us guessing from marketing copy on department webpages.
 *
 * Note: use the PER-STATE files, not AllStates.xlsx. AllStates is a partial summary — it
 * omits major providers (Boston College's Lynch School, Smith, Clark), which would produce
 * false "no program here" answers. The per-state files are complete.
 *
 * Reads: UGPrograms / PGPrograms (flags for undergraduate and post-graduate program
 * availability), completer counts, and the narrative assurance comments, which often spell
 * out 4+1 / 5th-year structures.
 */

import { writeFile, mkdir, readFile, stat } from 'node:fs/promises';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readdirSync, readFileSync } from 'node:fs';

const execFileAsync = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, 'raw/title2-by-ipeds.json');

const YEAR = 2025;
const BASE = `https://title2.ed.gov/Public/DataTools/${YEAR}`;
const CACHE_DIR = join(tmpdir(), 'lucys-list-title2');

// Filenames use the state's display name, spaces and all ("New York.xlsx"), so these get
// URL-encoded on fetch. Note the concatenated forms ("NewYork.xlsx") 404 in every year.
const STATE_FILES = {
  NJ: 'New Jersey',
  PA: 'Pennsylvania',
  NY: 'New York',
  CT: 'Connecticut',
  RI: 'Rhode Island',
  MA: 'Massachusetts',
  VT: 'Vermont',
  NH: 'New Hampshire',
  ME: 'Maine',
};

const decodeXml = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d))
    .replace(/&amp;/g, '&');

/**
 * Minimal .xlsx reader. The per-state Title II files use inline strings; the AllStates
 * file uses a shared-strings table. Handle both so this keeps working if ED changes format.
 */
function readSheet(dir, sheetFile) {
  let shared = null;
  try {
    const ssXml = readFileSync(join(dir, 'xl/sharedStrings.xml'), 'utf8');
    shared = [...ssXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
      decodeXml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join(''))
    );
  } catch {
    /* inline-string workbook, no shared table */
  }

  const xml = readFileSync(join(dir, 'xl/worksheets', sheetFile), 'utf8');
  const rows = [];
  for (const rm of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const row = [];
    for (const cm of rm[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*)>([\s\S]*?)<\/c>/g)) {
      const col = cm[1].split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      const type = /t="([^"]+)"/.exec(cm[2])?.[1];
      let val;
      if (type === 's' && shared) {
        val = shared[Number(/<v>([\s\S]*?)<\/v>/.exec(cm[3])?.[1] ?? 0)] ?? '';
      } else {
        const t = /<t[^>]*>([\s\S]*?)<\/t>/.exec(cm[3]);
        const v = /<v>([\s\S]*?)<\/v>/.exec(cm[3]);
        val = decodeXml(t?.[1] ?? v?.[1] ?? '');
      }
      row[col] = val;
    }
    rows.push(row);
  }
  return rows;
}

/** The Program sheet is the second sheet in the workbook. */
function programSheetFile(dir) {
  const wb = readFileSync(join(dir, 'xl/workbook.xml'), 'utf8');
  const sheets = [...wb.matchAll(/<sheet name="([^"]+)"[^>]*r:id="rId(\d+)"/g)];
  const program = sheets.find((s) => s[1] === 'Program');
  if (program) {
    const files = readdirSync(join(dir, 'xl/worksheets'));
    const candidate = `sheet${program[2]}.xml`;
    if (files.includes(candidate)) return candidate;
  }
  return 'sheet2.xml';
}

async function ensureState(abbr) {
  const file = `${STATE_FILES[abbr]}.xlsx`;
  const dir = join(CACHE_DIR, abbr);
  try {
    await stat(join(dir, 'xl/workbook.xml'));
    return dir;
  } catch {
    /* not cached */
  }
  await mkdir(dir, { recursive: true });
  const xlsx = join(CACHE_DIR, `${abbr}.xlsx`);
  await execFileAsync('curl', [
    '-sL', '--fail', '-m', '180', '--retry', '3', '--retry-delay', '2',
    '-H', 'User-Agent: Mozilla/5.0',
    '-o', xlsx,
    `${BASE}/${encodeURIComponent(file)}`,
  ]);
  await execFileAsync('unzip', ['-o', '-q', xlsx, '-d', dir]);
  return dir;
}

/**
 * Normalizes punctuation and spacing only. Deliberately KEEPS the institution-type word:
 * dropping "College"/"University" collapses Boston College and Boston University onto the
 * same key, which silently attributes one school's education program to the other. Genuine
 * renames are handled by explicit aliases in editorial-data.mjs, not by fuzzy matching.
 */
export function normalizeName(name) {
  return name
    .toLowerCase()
    .replace(/\bthe\b/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]/g, '');
}

async function main() {
  // A meaningful number of Title II rows ship with a blank IPEDSID — Boston College and
  // Smith among them. Keying only on IPEDS silently drops them and would have us report
  // "no educator prep program here" for schools that plainly have one. So we key on IPEDS
  // when present and always record a normalized name for fallback matching.
  const institutions = [];
  const seen = new Map();

  for (const abbr of Object.keys(STATE_FILES)) {
    const dir = await ensureState(abbr);
    const rows = readSheet(dir, programSheetFile(dir));
    const header = rows[0];
    const ix = (name) => header.indexOf(name);

    let n = 0;
    let blankIpeds = 0;
    for (const row of rows.slice(1)) {
      const name = row[ix('Program')];
      if (!name) continue;
      const ipeds = row[ix('IPEDSID')] || null;
      if (!ipeds) blankIpeds++;

      const key = ipeds ? `ipeds:${ipeds}` : `name:${abbr}:${normalizeName(name)}`;
      let entry = seen.get(key);
      if (!entry) {
        entry = {
          ipeds,
          title2Name: name,
          normalizedName: normalizeName(name),
          state: abbr,
          programTypes: [],
          hasUndergradProgram: false,
          hasGraduateProgram: false,
          enrollment: 0,
          completers: 0,
          assuranceText: '',
        };
        seen.set(key, entry);
        institutions.push(entry);
      }
      const type = row[ix('ProgramType')];
      if (type && !entry.programTypes.includes(type)) entry.programTypes.push(type);
      if (Number(row[ix('UGPrograms')]) > 0) entry.hasUndergradProgram = true;
      if (Number(row[ix('PGPrograms')]) > 0) entry.hasGraduateProgram = true;
      entry.enrollment += Number(row[ix('TotalEnrollment')]) || 0;
      entry.completers += Number(row[ix('CompletersCurrent')]) || 0;
      const note = row[ix('AssuranceComments')] || '';
      if (note.length > entry.assuranceText.length) entry.assuranceText = note;
      n++;
    }
    console.log(`  ${abbr}: ${n} program rows, ${blankIpeds} without an IPEDS id`);
  }

  // Trim assurance narratives — we only keep them as a research aid for the curation step.
  for (const e of institutions) {
    e.assuranceText = e.assuranceText.replace(/_x000D_/g, '').replace(/\s+/g, ' ').trim().slice(0, 600);
  }
  institutions.sort((a, b) => a.title2Name.localeCompare(b.title2Name));

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(
    OUT,
    JSON.stringify(
      {
        meta: {
          source: `U.S. Dept. of Education Title II Higher Education Act reports, ${YEAR} state report cards`,
          sourceUrl: `${BASE}/<State>.xlsx`,
          sourcePage: 'https://title2.ed.gov/Public/DataTools/Files.aspx',
          note:
            'Presence here means the institution operates a state-approved educator preparation ' +
            'program, which is what MA DESE requires for Initial licensure via the NASDTEC ' +
            'Interstate Agreement. Per-state files used; AllStates.xlsx is an incomplete summary.',
          reportYear: YEAR,
          count: institutions.length,
        },
        institutions,
      },
      null,
      2
    )
  );
  console.log(`\nWrote ${institutions.length} institutions to ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
