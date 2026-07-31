/**
 * ============================================================================
 *  EDIT THIS FILE to add places you want distances measured from.
 * ============================================================================
 *
 * Each anchor shows up in a dropdown above the table. Pick one and every school
 * gets a distance from it, in the table and in the map popup.
 *
 * To add a place, add an entry:
 *
 *   { id: 'grandma', label: "Grandma's house", lat: 42.3601, lng: -71.0589 }
 *
 *   id     any short unique string
 *   label  what shows in the dropdown — keep it short, it sits in a narrow column
 *   lat    latitude, positive for north
 *   lng    longitude, NEGATIVE for the United States (e.g. -71.05, not 71.05)
 *
 * Nothing else needs to change. Leave the array empty and the distance column and
 * dropdown hide themselves entirely.
 *
 * To look up coordinates: search the place on openstreetmap.org, right-click the
 * spot, and choose "Show address" — the lat/lng appear in the sidebar. Or Google
 * Maps: right-click the location and the first menu item is the coordinate pair,
 * which you can click to copy.
 *
 * A few Northeast reference points, in case they're handy:
 *   Boston, MA        42.3601, -71.0589
 *   New York, NY      40.7128, -74.0060
 *   Philadelphia, PA  39.9526, -75.1652
 *   Hartford, CT      41.7658, -72.6734
 *   Portland, ME      43.6591, -70.2568
 */

export const anchors = [
  // No anchors set yet — add one above and the distance column appears.
];

/**
 * Straight-line miles are what we show, because that's what we can compute honestly
 * without a routing service. Real driving distance runs meaningfully longer — roads
 * bend, mountains are in the way. This multiplier is only used for the rough "≈ Xh
 * drive" hint, and it's labeled as an estimate everywhere it appears.
 */
export const ROAD_FACTOR = 1.25;
export const AVERAGE_MPH = 55;
