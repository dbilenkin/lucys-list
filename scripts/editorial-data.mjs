/**
 * Curated, human-editable data for Lucy's List.
 *
 * Everything here is either an editorial judgment (campusBeauty, settingScore) or a
 * researched fact that no API exposes cleanly (education programs, licensure pathways,
 * merit aid). Quantitative fields — acceptance rate, enrollment, SAT, cost — come from the
 * College Scorecard and are NOT duplicated here. See scripts/build-data.mjs.
 *
 * EDIT THIS FILE to change scores or fix a fact, then re-run `npm run build:data`.
 *
 * ----------------------------------------------------------------------------------------
 * campusBeauty (1-10) — OPINION, NOT A STATISTIC. Labeled as such in the UI.
 *   10  Fixture on "most beautiful campus" lists; the campus is a reason people apply.
 *       (Princeton, Colgate, Wellesley, Middlebury, Bryn Mawr, Mount Holyoke, Williams, Cornell)
 *    9  Architecturally distinctive and widely admired (Swarthmore's arboretum, Yale's gothic).
 *    8  Handsome, cohesive, memorable.
 *    7  Pleasant and well-kept; no strong identity.
 *    5-6 Functional. Serviceable brick, or an urban campus with no real quad.
 *    3-4 Little sense of campus at all — buildings scattered through a city.
 *
 * settingScore (1-10) — how rural/pastoral, per spec §5.3. Derived from Carnegie locale
 * codes (Scorecard `LOCALE`) plus judgment about what the place actually feels like.
 *   10  Deeply rural. Nearest city is an hour-plus. (Middlebury, Colgate, St. Lawrence)
 *    8-9 Small town the college dominates. (Hanover, Amherst, Gettysburg, Storrs)
 *    6-7 Classic college town or small city. (Ithaca, Northampton, Burlington)
 *    4-5 Suburban. (Villanova, Wellesley, Brandeis, Stony Brook)
 *    1-3 Dense urban, no campus boundary. (Columbia, NYU, Northeastern, BU)
 *
 * ----------------------------------------------------------------------------------------
 * EDUCATION + LICENSURE FIELDS — methodology
 *
 * Backbone: the federal Title II report (scripts/fetch-title2.mjs), which registers every
 * state-approved educator preparation program. Per MA DESE, completing a state-approved
 * program is what qualifies an out-of-state candidate for a Massachusetts Initial license
 * via the NASDTEC Interstate Agreement.
 *   https://www.doe.mass.edu/edprep/nasdtec.html
 *
 * But Title II is a floor, not the whole truth, and it has real gaps. Verified by hand
 * against each college's own catalog where the answer was surprising. Cases where Title II
 * alone would have given Lucy the WRONG answer:
 *   - Amherst    — absent from Title II, but Amherst students earn MA initial licensure
 *                  through Mount Holyoke via the Five College consortium. Genuinely "direct".
 *   - MIT        — absent, but the Scheller Teacher Education Program leads to a MA Initial
 *                  license. Genuinely "direct".
 *   - Haverford  — absent, but certification runs through the PA-accredited Bryn Mawr/
 *                  Haverford Bi-Co program.
 *   - Trinity CT — absent, but Trinity students complete the state-approved program at
 *                  University of Saint Joseph at no extra cost via the Hartford Consortium.
 *   - St. Lawrence — absent, but SLU states its undergrad AND graduate certification
 *                  programs are registered with NYSED.
 *   - Union      — absent, but Union runs an M.A.T. recommended for NY certification.
 *
 * And cases where a plausible-sounding program does NOT lead to a license, which matters
 * just as much because the college websites can read as though it does:
 *   - Williams   — Program in Teaching includes supervised student teaching, but no
 *                  certification; alumni need a master's or alternative route afterward.
 *   - Dartmouth  — Education minor only; no undergraduate certification.
 *   - Yale       — cancelled its undergraduate teacher preparation program in 2010.
 *   - Dickinson  — ended its PA certification program after the class of 2017.
 *   - Conn College — Educational Studies major and minor; department states plainly that it
 *                  "does not offer a teacher certification program."
 *   - Wesleyan   — Education Studies only; partners with Connecticut's post-graduate
 *                  Alternative Route to Certification.
 *   - Lafayette  — no certification on campus; students use DeSales University's ninth
 *                  semester program.
 *
 * Field definitions:
 *   educationMajor    true if there is a named undergraduate major, minor, concentration,
 *                     or certification track in education. Coursework alone does not count.
 *   educationMasters  "yes"       a master's in education is available at this institution
 *                     "5th-year"  an accelerated 4+1 or articulated fifth-year route
 *                     "no"        neither
 *   maLicensurePath   "direct"      in MA, or the program leads straight to MA initial licensure
 *                     "reciprocity" state-approved program elsewhere; qualifies via NASDTEC,
 *                                   candidate still takes the MTELs and meets MA requirements
 *                     "unclear"     no state-approved preparation program — education study
 *                                   without a certification route
 *
 * `scorecard` is the exact College Scorecard INSTNM, used to join. `title2` is the exact
 * Title II provider name where one exists, or null — stated explicitly rather than fuzzy
 * matched, because normalizing names collapses Boston College onto Boston University.
 */

export const colleges = [
  // ---------- Reaches / need-based-only tier ----------
  {
    id: 'princeton',
    scorecard: 'Princeton University',
    title2: 'Princeton University',
    campusBeauty: 10,
    settingScore: 6,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'Program in Teacher Preparation leads to New Jersey certification, which transfers to MA via NASDTEC. Collegiate gothic campus that tops most "most beautiful" lists. No merit aid — aid is need-based only, but famously generous.',
  },
  {
    id: 'dartmouth',
    scorecard: 'Dartmouth College',
    title2: null,
    campusBeauty: 9,
    settingScore: 9,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'unclear',
    meritAid: false,
    notes:
      'Education minor only — no undergraduate teaching certification, so licensure means a graduate program afterward. Hanover is a genuine small town wrapped around the college.',
  },
  {
    id: 'brown',
    scorecard: 'Brown University',
    title2: 'Brown University',
    campusBeauty: 8,
    settingScore: 3,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'Education Studies concentration plus a well-regarded MAT. Open curriculum with no distribution requirements. College Hill is urban but self-contained.',
  },
  {
    id: 'amherst',
    scorecard: 'Amherst College',
    title2: null,
    campusBeauty: 8,
    settingScore: 8,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'direct',
    meritAid: false,
    notes:
      'Education Studies major, and MA initial licensure is available during the undergraduate years through Mount Holyoke under the Five College consortium. Open curriculum. Not in the Title II register itself — the licensure runs through Mount Holyoke.',
  },
  {
    id: 'williams',
    scorecard: 'Williams College',
    title2: null,
    campusBeauty: 10,
    settingScore: 10,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'unclear',
    meritAid: false,
    notes:
      'Program in Teaching includes coursework and intensive supervised student teaching but leads to no license — alumni need a master\'s or alternative route. Deep in the Berkshires; the Purple Valley is about as pastoral as it gets.',
  },
  {
    id: 'swarthmore',
    scorecard: 'Swarthmore College',
    title2: 'Swarthmore College',
    campusBeauty: 9,
    settingScore: 4,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'Educational Studies with PA secondary certification. The whole campus is the Scott Arboretum, which is why it scores so high on looks despite being a commuter rail stop from Philadelphia.',
  },
  {
    id: 'bowdoin',
    scorecard: 'Bowdoin College',
    title2: 'Bowdoin College',
    campusBeauty: 8,
    settingScore: 8,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'Education minor with a Maine certification pathway. Coastal Brunswick, twenty-five minutes from Portland. Famous dining hall food.',
  },
  {
    id: 'middlebury',
    scorecard: 'Middlebury College',
    title2: 'Middlebury College',
    campusBeauty: 10,
    settingScore: 10,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'Education Studies with a Vermont licensure track. Green Mountains on one side, Adirondacks on the other — one of the most scenic campuses in the country, and one of the most remote.',
  },
  {
    id: 'wesleyan',
    scorecard: 'Wesleyan University',
    title2: null,
    campusBeauty: 7,
    settingScore: 6,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'unclear',
    meritAid: true,
    notes:
      'Education Studies minor with no undergraduate certification; Wesleyan instead partners with Connecticut\'s post-graduate Alternative Route to Certification. Open curriculum in practice, strong arts culture.',
  },
  {
    id: 'yale',
    scorecard: 'Yale University',
    title2: null,
    campusBeauty: 9,
    settingScore: 2,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'unclear',
    meritAid: false,
    notes:
      'Education Studies scholars program, but Yale cancelled undergraduate teacher preparation in 2010 — no certification route on campus. Residential college system; spectacular gothic architecture in a small city.',
  },
  {
    id: 'columbia',
    scorecard: 'Columbia University in the City of New York',
    title2: null,
    campusBeauty: 7,
    settingScore: 1,
    educationMajor: false,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'No undergraduate education program; Teachers College is a separate graduate institution with its own admissions. Core Curriculum. Morningside Heights is dense Manhattan.',
  },
  {
    id: 'cornell',
    scorecard: 'Cornell University',
    title2: null,
    campusBeauty: 10,
    settingScore: 8,
    educationMajor: true,
    educationMasters: '5th-year',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'Education minor in CALS; Cornell closed its education department, so certification runs through an articulation agreement with Ithaca College, including a joint Agriculture Education M.A.T. Gorges and waterfalls run through campus.',
  },
  {
    id: 'penn',
    scorecard: 'University of Pennsylvania',
    title2: 'University of Pennsylvania',
    campusBeauty: 7,
    settingScore: 2,
    educationMajor: false,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'Penn GSE offers certification at the graduate level; there is no undergraduate education major. Urban campus in West Philadelphia with a real quad at its center.',
  },
  {
    id: 'vassar',
    scorecard: 'Vassar College',
    title2: 'Vassar College',
    campusBeauty: 9,
    settingScore: 6,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'Education major with a New York certification track. The campus is a registered arboretum with 200 species of trees. Formerly a women\'s college, coed since 1969.',
  },
  {
    id: 'hamilton',
    scorecard: 'Hamilton College',
    title2: null,
    campusBeauty: 8,
    settingScore: 9,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'unclear',
    meritAid: false,
    notes:
      'Education Studies minor without a certification route. Open curriculum with no distribution requirements and a famously strong writing program. Hilltop campus in rural central New York.',
  },
  {
    id: 'colgate',
    scorecard: 'Colgate University',
    title2: 'Colgate University',
    campusBeauty: 10,
    settingScore: 10,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Educational Studies with New York certification and a small M.A.T. Perennially named one of the most beautiful campuses in America. Hamilton, NY is genuinely remote.',
  },
  {
    id: 'colby',
    scorecard: 'Colby College',
    title2: 'Colby College',
    campusBeauty: 9,
    settingScore: 9,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'Education Program with a Maine certification pathway. Georgian brick campus on Mayflower Hill above Waterville. Colby meets full need with no loans.',
  },
  {
    id: 'bates',
    scorecard: 'Bates College',
    title2: 'Bates College',
    campusBeauty: 7,
    settingScore: 6,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'Education minor with a Maine certification track. Test-optional since 1984 — the first in the country. Short five-week spring term for intensive projects.',
  },
  {
    id: 'haverford',
    scorecard: 'Haverford College',
    title2: null,
    campusBeauty: 9,
    settingScore: 4,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'Education Studies major and minor, with PA secondary certification through the state-accredited Bryn Mawr/Haverford Bi-Co program. Student-run honor code with self-scheduled exams. The campus is an arboretum.',
  },
  {
    id: 'tufts',
    scorecard: 'Tufts University',
    title2: 'Tufts University',
    campusBeauty: 7,
    settingScore: 3,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'direct',
    meritAid: false,
    notes:
      'Education minor plus a Department of Education offering MA licensure at the master\'s level — a direct in-state route. Hilltop campus straddling Medford and Somerville, twenty minutes from Boston.',
  },

  // ---------- Merit-realistic privates ----------
  {
    id: 'lafayette',
    scorecard: 'Lafayette College',
    title2: null,
    campusBeauty: 8,
    settingScore: 6,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'unclear',
    meritAid: true,
    notes:
      'Education minor, but no certification on campus — students who complete the core requirements enroll in DeSales University\'s ninth-semester program to certify. Hilltop campus above Easton. Unusually strong merit aid for a college this selective.',
  },
  {
    id: 'bucknell',
    scorecard: 'Bucknell University',
    title2: 'Bucknell University',
    campusBeauty: 9,
    settingScore: 9,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Education major with PA certification. Large, handsome campus above the Susquehanna in small-town Lewisburg. Engineering and liberal arts under one roof.',
  },
  {
    id: 'trinity-ct',
    scorecard: 'Trinity College',
    title2: null,
    campusBeauty: 8,
    settingScore: 3,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Educational Studies major. Certification comes through the state-approved program at University of Saint Joseph — and because both belong to the Hartford Consortium, it costs nothing above Trinity tuition if finished in four years. Gothic campus in a working city.',
  },
  {
    id: 'union',
    scorecard: 'Union College',
    title2: null,
    campusBeauty: 8,
    settingScore: 4,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Education Studies plus an M.A.T. that recommends graduates for New York certification. The Nott Memorial and Jackson\'s Garden anchor the oldest planned campus in the country.',
  },
  {
    id: 'connecticut-college',
    scorecard: 'Connecticut College',
    title2: null,
    campusBeauty: 8,
    settingScore: 6,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'unclear',
    meritAid: true,
    notes:
      'Educational Studies major and minor, but the department states plainly that it does not offer teacher certification — it prepares students for graduate certification programs instead. 750-acre arboretum campus overlooking the Thames.',
  },
  {
    id: 'clark',
    scorecard: 'Clark University',
    title2: 'Clark University',
    campusBeauty: 5,
    settingScore: 3,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'direct',
    meritAid: true,
    notes:
      'The standout for teaching: the Accelerated B.A./Master\'s lets qualified students take a fifth year tuition-free, and the M.A.T. places candidates in Worcester Public Schools for the full year leading to MA licensure. Urban campus, strong on social justice.',
  },
  {
    id: 'skidmore',
    scorecard: 'Skidmore College',
    title2: 'Skidmore College',
    campusBeauty: 7,
    settingScore: 7,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Education Studies with New York certification. Saratoga Springs is a lively small town with a racetrack and a performing arts center. "Creative thought matters" is the actual motto.',
  },
  {
    id: 'holy-cross',
    scorecard: 'College of the Holy Cross',
    title2: 'College of the Holy Cross',
    campusBeauty: 8,
    settingScore: 4,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'direct',
    meritAid: true,
    notes:
      'Teacher Education Program leading directly to MA initial licensure — in-state, no reciprocity step. Jesuit college on a steep hillside above Worcester. All undergraduate, no graduate students competing for attention.',
  },
  {
    id: 'lehigh',
    scorecard: 'Lehigh University',
    title2: 'Lehigh University',
    campusBeauty: 8,
    settingScore: 5,
    educationMajor: false,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Certification runs through the College of Education at the graduate level rather than an undergraduate major. Campus climbs a mountainside above Bethlehem — beautiful, and a genuine workout.',
  },
  {
    id: 'villanova',
    scorecard: 'Villanova University',
    title2: 'Villanova University',
    campusBeauty: 7,
    settingScore: 4,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Education major with PA certification and a master\'s on campus. Suburban Main Line campus with a strong Augustinian service culture.',
  },
  {
    id: 'dickinson',
    scorecard: 'Dickinson College',
    title2: null,
    campusBeauty: 8,
    settingScore: 7,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'unclear',
    meritAid: true,
    notes:
      'Educational Studies major, but Dickinson ended its PA certification program after the class of 2017 to make the department more interdisciplinary. Distinctive limestone campus in small-town Carlisle; unusually strong study abroad.',
  },
  {
    id: 'gettysburg',
    scorecard: 'Gettysburg College',
    title2: 'Gettysburg College',
    campusBeauty: 8,
    settingScore: 8,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Education major with PA certification. The campus sits directly on the battlefield in a small historic town. Generous merit aid.',
  },
  {
    id: 'muhlenberg',
    scorecard: 'Muhlenberg College',
    title2: 'Muhlenberg College',
    campusBeauty: 7,
    settingScore: 4,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Education major with PA certification — one of the more accessible admits on this list with a real licensure route. Strong theatre program. Suburban Allentown.',
  },

  // ---------- Publics ----------
  {
    id: 'umass-amherst',
    scorecard: 'University of Massachusetts-Amherst',
    title2: 'University of Massachusetts/Amherst',
    campusBeauty: 6,
    settingScore: 7,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'direct',
    meritAid: true,
    notes:
      'The most direct teaching pipeline on this list: a full College of Education, MA licensure at both levels, and the Five College consortium giving access to Amherst, Smith, Mount Holyoke, and Hampshire courses.',
  },
  {
    id: 'uvm',
    scorecard: 'University of Vermont',
    title2: 'University of Vermont',
    campusBeauty: 8,
    settingScore: 6,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'College of Education and Social Services with Vermont licensure at both levels. Burlington sits between Lake Champlain and the Green Mountains — a small city that feels outdoorsy.',
  },
  {
    id: 'binghamton',
    scorecard: 'Binghamton University',
    title2: 'SUNY Binghamton',
    campusBeauty: 6,
    settingScore: 5,
    educationMajor: false,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Certification through the graduate School of Education rather than an undergraduate major. The academic standout of the SUNY system, and a relative bargain even out-of-state.',
  },
  {
    id: 'rutgers',
    scorecard: 'Rutgers University-New Brunswick',
    title2: 'Rutgers University New Brunswick',
    campusBeauty: 5,
    settingScore: 3,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Large Graduate School of Education with both undergraduate and graduate certification. Campus is spread across several towns and connected by bus, which takes getting used to.',
  },
  {
    id: 'penn-state',
    scorecard: 'Pennsylvania State University-Main Campus',
    title2: 'Penn State University - University Park',
    campusBeauty: 8,
    settingScore: 8,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'One of the largest teacher preparation programs in the country. State College is a true college town in the middle of the state — Happy Valley — with everything that implies about football.',
  },
  {
    id: 'uconn',
    scorecard: 'University of Connecticut',
    title2: 'University of Connecticut',
    campusBeauty: 7,
    settingScore: 9,
    educationMajor: true,
    educationMasters: '5th-year',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'The Neag School of Education runs a well-known Integrated Bachelor\'s/Master\'s — a five-year program ending in certification and a master\'s. Storrs is genuinely rural for a flagship.',
  },
  {
    id: 'unh',
    scorecard: 'University of New Hampshire-Main Campus',
    title2: 'University of New Hampshire',
    campusBeauty: 7,
    settingScore: 8,
    educationMajor: true,
    educationMasters: '5th-year',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Long-standing five-year teacher education program ending in a master\'s and certification. Durham is a small town near the seacoast. The least selective school on this list — a genuine safety.',
  },
  {
    id: 'stony-brook',
    scorecard: 'Stony Brook University',
    title2: 'SUNY Stony Brook',
    campusBeauty: 5,
    settingScore: 4,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Undergraduate teacher preparation across science and math plus graduate certification. Strong in the sciences; the campus itself is unlovely 1960s concrete on Long Island.',
  },

  // ---------- Women's colleges ----------
  {
    id: 'smith',
    scorecard: 'Smith College',
    title2: 'Smith College',
    campusBeauty: 9,
    settingScore: 7,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'direct',
    meritAid: true,
    notes:
      'Department of Education and Child Study with MA licensure at both the undergraduate and master\'s level, plus the Campus School as a laboratory placement. Olmsted-designed campus and botanic garden; Five College consortium. One of the best teaching pipelines here.',
  },
  {
    id: 'mount-holyoke',
    scorecard: 'Mount Holyoke College',
    title2: 'Mount Holyoke College',
    campusBeauty: 10,
    settingScore: 8,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'direct',
    meritAid: true,
    notes:
      'Psychology and Education department running MA initial licensure — and it is the program Amherst students use for certification too. Olmsted landscape with two lakes and a waterfall. Five College consortium.',
  },
  {
    id: 'barnard',
    scorecard: 'Barnard College',
    title2: 'Barnard College',
    campusBeauty: 7,
    settingScore: 1,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'reciprocity',
    meritAid: false,
    notes:
      'Education Program with New York certification, and full access to Columbia\'s course catalog across the street. A four-acre campus in Manhattan — as urban as this list gets.',
  },
  {
    id: 'bryn-mawr',
    scorecard: 'Bryn Mawr College',
    title2: 'Bryn Mawr College',
    campusBeauty: 10,
    settingScore: 4,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Runs the PA-accredited Bi-Co Education Program that certifies both its own and Haverford\'s students, with a post-baccalaureate route as well. Collegiate gothic by Cope & Stewardson — the model half the country copied.',
  },
  {
    id: 'wellesley',
    scorecard: 'Wellesley College',
    title2: 'Wellesley College',
    campusBeauty: 10,
    settingScore: 5,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'direct',
    meritAid: false,
    notes:
      'Education Studies with MA initial licensure — in-state and direct. Olmsted-planned campus around Lake Waban, routinely called the most beautiful women\'s college in the country. MIT cross-registration.',
  },

  // ---------- Rounding out the selective Northeast ----------
  {
    id: 'mit',
    scorecard: 'Massachusetts Institute of Technology',
    title2: null,
    campusBeauty: 6,
    settingScore: 2,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'direct',
    meritAid: false,
    notes:
      'The Scheller Teacher Education Program leads to a MA Initial license in middle and high school math and science — an unexpected and genuinely direct route. Urban Cambridge campus along the Charles.',
  },
  {
    id: 'northeastern',
    scorecard: 'Northeastern University',
    title2: 'Northeastern University',
    campusBeauty: 6,
    settingScore: 1,
    educationMajor: false,
    educationMasters: 'yes',
    maLicensurePath: 'direct',
    meritAid: true,
    notes:
      'Certification at the graduate level; no undergraduate education major. Built around co-op — most students do six months of full-time paid work between terms. Dense Boston campus.',
  },
  {
    id: 'nyu',
    scorecard: 'New York University',
    title2: 'New York University - Main',
    campusBeauty: 4,
    settingScore: 1,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Steinhardt offers undergraduate and graduate certification and is one of the largest education schools in the country. There is no campus — the buildings are scattered around Greenwich Village.',
  },
  {
    id: 'bu',
    scorecard: 'Boston University',
    title2: 'Boston University',
    campusBeauty: 5,
    settingScore: 1,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'direct',
    meritAid: true,
    notes:
      'Wheelock College of Education offers MA licensure at both levels, including accelerated bachelor\'s/master\'s options. The campus is essentially a mile and a half of Commonwealth Avenue.',
  },
  {
    id: 'bc',
    scorecard: 'Boston College',
    title2: 'Boston College',
    campusBeauty: 9,
    settingScore: 4,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'direct',
    meritAid: true,
    notes:
      'The Lynch School is one of the largest and best-regarded educator preparation programs in Massachusetts, with undergraduate licensure and a fifth-year master\'s. Gothic campus in suburban Chestnut Hill, on the T.',
  },
  {
    id: 'franklin-marshall',
    scorecard: 'Franklin and Marshall College',
    title2: null,
    campusBeauty: 7,
    settingScore: 5,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'unclear',
    meritAid: true,
    notes:
      'Education program without its own certification route; the Franklin Fellowship instead funds F&M graduates into Penn GSE\'s Urban Teaching Residency. Lancaster is a small city with a surprisingly good food scene.',
  },
  {
    id: 'rochester',
    scorecard: 'University of Rochester',
    title2: 'University of Rochester',
    campusBeauty: 7,
    settingScore: 3,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Warner School offers undergraduate and graduate certification, including accelerated options. Open curriculum with no core requirements — unusual for a research university.',
  },
  {
    id: 'brandeis',
    scorecard: 'Brandeis University',
    title2: 'Brandeis University',
    campusBeauty: 6,
    settingScore: 5,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'direct',
    meritAid: true,
    notes:
      'Education Program with MA initial licensure. Small research university in suburban Waltham, twenty minutes from Boston by commuter rail.',
  },
  {
    id: 'bennington',
    scorecard: 'Bennington College',
    title2: null,
    campusBeauty: 9,
    settingScore: 10,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'unclear',
    meritAid: true,
    notes:
      'Education is available as a focus, but Bennington does not appear on Vermont\'s register of approved preparation programs, so treat licensure as a post-graduate step. Every student designs their own plan of study and does a seven-week winter Field Work Term. Deeply rural.',
  },
  {
    id: 'bard',
    scorecard: 'Bard College',
    title2: 'Bard College',
    campusBeauty: 9,
    settingScore: 9,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'The Master of Arts in Teaching program leads to New York certification. Hudson Valley campus with a Frank Gehry performing arts center dropped into the middle of the woods.',
  },
  {
    id: 'st-lawrence',
    scorecard: 'St Lawrence University',
    title2: null,
    campusBeauty: 8,
    settingScore: 10,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Education department states that its undergraduate and graduate certification programs are registered with NYSED — a strong teaching route at an admissions-realistic school. Canton is far north, near the Adirondacks and the Canadian border.',
  },
  {
    id: 'allegheny',
    scorecard: 'Allegheny College',
    title2: null,
    campusBeauty: 7,
    settingScore: 8,
    educationMajor: true,
    educationMasters: '5th-year',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Education Studies plus an articulation agreement with Pitt\'s School of Education for a master\'s and PA certification. Students must declare a major and a minor in different divisions. Rural western PA.',
  },
  {
    id: 'fordham',
    scorecard: 'Fordham University',
    title2: 'Fordham Univ. Lincoln Ctr/Rose Hill',
    campusBeauty: 8,
    settingScore: 2,
    educationMajor: false,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Graduate School of Education handles certification; no undergraduate major. The Rose Hill campus in the Bronx is a walled eighty-five acres of gothic next to the Botanical Garden.',
  },
  {
    id: 'wpi',
    scorecard: 'Worcester Polytechnic Institute',
    title2: 'Worcester Polytechnic Institute',
    campusBeauty: 6,
    settingScore: 3,
    educationMajor: true,
    educationMasters: 'no',
    maLicensurePath: 'direct',
    meritAid: true,
    notes:
      'STEM Education Center supports MA licensure for science and math teachers. Project-based curriculum with seven-week terms and a required off-campus project. Engineering-heavy.',
  },
  {
    id: 'sarah-lawrence',
    scorecard: 'Sarah Lawrence College',
    title2: 'Sarah Lawrence College',
    campusBeauty: 8,
    settingScore: 4,
    educationMajor: true,
    educationMasters: 'yes',
    maLicensurePath: 'reciprocity',
    meritAid: true,
    notes:
      'Art of Teaching graduate program leads to New York certification, paired with the Early Childhood Center on campus. Teaching is by seminar and one-on-one conference with faculty — no lectures, no traditional majors. Thirty minutes from Manhattan.',
  },
];
