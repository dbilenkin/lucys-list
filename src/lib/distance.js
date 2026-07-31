/**
 * Great-circle distance, so the app can measure from any anchor you add to
 * src/data/anchors.js without calling a routing API at runtime.
 */

import { ROAD_FACTOR, AVERAGE_MPH } from '../data/anchors.js';

const EARTH_RADIUS_MILES = 3958.8;
const toRadians = (deg) => (deg * Math.PI) / 180;

/** Haversine distance in straight-line miles. */
export function milesBetween(a, b) {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);

  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(h));
}

/**
 * A rough drive-time hint. Deliberately coarse — rounded to the half hour, and always
 * rendered with a "≈" so nobody mistakes it for a routing result.
 */
export function estimatedDriveHours(straightLineMiles) {
  const hours = (straightLineMiles * ROAD_FACTOR) / AVERAGE_MPH;
  return Math.round(hours * 2) / 2;
}

export function formatMiles(miles) {
  return `${Math.round(miles).toLocaleString()} mi`;
}

export function formatDrive(miles) {
  const hours = estimatedDriveHours(miles);
  if (hours < 1) return '≈ under an hour';
  if (hours === 1) return '≈ 1 hour drive';
  return `≈ ${hours} hour drive`;
}
