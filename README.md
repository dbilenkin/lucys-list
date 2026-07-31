# Lucy's List

An interactive way to explore selective colleges from New Jersey to Maine. Move four
sliders to say what matters, and the ranking and the map respond as you go.

61 schools. No backend, no accounts, no runtime API calls — all the data is compiled once
and checked in.

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static bundle in dist/, deployable anywhere
```

## Adding places to measure distance from

Open **`src/data/anchors.js`** and add an entry:

```js
export const anchors = [
  { id: 'home', label: 'Home', lat: 42.3601, lng: -71.0589 },
];
```

That's the only change needed. A dropdown appears in the header, a distance column appears
in the table, and distances show up in the map popups and the compare drawer. Leave the
array empty and all of that stays hidden.

To find coordinates: right-click a spot in Google Maps and the first menu item is the
lat/lng pair — click it to copy. Longitude is **negative** in the United States.

## How the ranking works

Every school's position on each axis is scaled 0–1 across the whole dataset, then combined
as a weighted average and shown out of 100.

- **Campus beauty** — a curated 1–10 opinion score, labeled as such throughout
- **Rural & small-town** — a 1–10 judgment seeded from Carnegie locale codes
- **Selectivity** — `1 − √(acceptance rate)`, so the gap between 5% and 15% counts about
  as much as the gap between 30% and 50% instead of being swamped by the ultra-selective tail
- **Small college** — inverted `log(enrollment)`, because on a linear scale every liberal
  arts college looks identical next to Penn State's 42,000

Sliders are **weights, not filters** — turning one down pushes a school down the list, it
never removes it. Only the chips hide schools, and they compose with AND.

Ranks are computed across all 61 schools before filtering, so a school's rank means "12th
best fit overall" rather than "12th among whatever is currently on screen."

## Where the data comes from

| Fields | Source |
|---|---|
| Acceptance rate, enrollment, SAT, cost, coordinates, setting, type | [College Scorecard](https://collegescorecard.ed.gov/data/), most-recent-cohorts institution file (updated 2026-06-10) |
| Whether a school runs a state-approved educator preparation program | [Federal Title II state report cards](https://title2.ed.gov/Public/DataTools/Files.aspx), 2025 |
| Campus beauty, setting score, education program details, MA licensure path, merit aid, notes | Curated by hand — rubric documented in `scripts/editorial-data.mjs` |

Cost of attendance for public universities is adjusted to **out-of-state** tuition, since
the family is applying from outside all nine states.

### On the education and licensure fields

Massachusetts grants an Initial license to out-of-state applicants through the NASDTEC
Interstate Agreement, but [reciprocity is not automatic](https://www.doe.mass.edu/edprep/nasdtec.html) —
it requires having completed a *state-approved* educator preparation program, and the
candidate still has to pass the MTELs and meet every other Massachusetts requirement.

Title II is the federal register of exactly those approved programs, so it's the backbone
here. But it has real gaps, and taking it at face value would have given wrong answers in
both directions. Every school was checked against its own catalog. Some examples:

- **Amherst** is absent from Title II, but its students earn MA licensure through Mount
  Holyoke under the Five College consortium — genuinely direct.
- **MIT** is absent, but the Scheller Teacher Education Program leads to a MA Initial license.
- **St. Lawrence** is absent, but states its undergraduate and graduate certification
  programs are registered with NYSED.
- **Williams** has a Program in Teaching with supervised student teaching that leads to no
  license at all.
- **Dickinson** ended its certification program after the class of 2017.
- **Connecticut College** says plainly that it does not offer teacher certification.

`scripts/validate-data.mjs` runs as part of `npm run build` and fails if any school is
missing education or licensure data, so a school added later can't ship with holes in it.
It also warns when a school claims a licensure path but isn't in the Title II register —
each of those 9 warnings is an intentional partner-route case explained in its notes.

## Rebuilding the data

```bash
npm run build:data     # re-fetch everything, re-merge, re-validate
npm run merge:data     # just re-merge after editing editorial-data.mjs
npm run validate:data  # just check
```

`build-data.mjs` downloads the Scorecard bulk file (~22MB) and caches it outside the repo.
The REST API is deliberately not used — it needs a key, and the shared `DEMO_KEY` is capped
at 10 requests an hour, which isn't enough to cover nine states.

To change a beauty score, fix a fact, or add a school, edit `scripts/editorial-data.mjs`
and run `npm run merge:data`.

## Sharing a view

Slider positions, active filters, and sort order are encoded in the URL, so a particular
way of looking at the list can be sent as a link. Starred schools are kept in localStorage
on the individual browser.

## Structure

```
scripts/
  build-data.mjs       Scorecard bulk file -> raw JSON
  fetch-title2.mjs     Title II per-state files -> approved-program register
  editorial-data.mjs   curated scores, research, notes   <- edit this
  merge-data.mjs       joins all three -> src/data/colleges.json
  validate-data.mjs    build gate
src/
  data/    colleges.json, anchors.js                     <- edit anchors.js
  lib/     scoring, distance, urlState, format
  components/  Header, sliders, chips, map, table, compare, methodology
```

## Caveats worth repeating

Campus beauty is an opinion. Acceptance rates hide early vs. regular decision and vary a
lot by program. Sticker cost is before any aid, and almost nobody pays it. Licensure rules
change — confirm anything that matters with
[Massachusetts DESE](https://www.doe.mass.edu/licensure/) and with the college directly.

This is a tool for thinking, not an official source.
