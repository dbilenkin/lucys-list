/**
 * The map panel.
 *
 * CircleMarkers rather than image pins: they restyle instantly when a slider moves, and
 * radius can encode score without swapping icon assets. CARTO's Positron basemap is free,
 * needs no key, and its pale grey sits under a cream palette far better than default OSM.
 */

import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, Popup, useMap } from 'react-leaflet';
import { rankTier } from '../lib/scoring.js';
import { Badges } from './Badges.jsx';
import {
  percent, compactNumber, money, SETTING_LABEL, TYPE_LABEL,
} from '../lib/format.js';
import { milesBetween, formatMiles, formatDrive } from '../lib/distance.js';

// Frames NJ through Maine on first paint (spec §6).
const INITIAL_BOUNDS = [
  [39.3, -80.6],
  [47.2, -66.9],
];

const TIER_STYLE = {
  top: { color: '#1f4d3a', fill: '#2e6f52', weight: 2 },
  mid: { color: '#8a6a2f', fill: '#c9a45c', weight: 1.5 },
  rest: { color: '#9a9284', fill: '#c4bdb0', weight: 1 },
};

/** Radius grows with score, but stays inside a range that keeps 61 markers legible. */
function radiusFor(score, isSelected) {
  const base = 5 + (score / 100) * 7;
  return isSelected ? base + 4 : base;
}

/**
 * Re-frames the corridor once the container has settled, and again whenever it resizes.
 *
 * Leaflet measures its container the moment it initializes, which can happen before CSS
 * (the width cap on the stacked layout, web fonts reflowing the panel) has finished. It
 * then keeps whatever zoom that first measurement produced, leaving the map zoomed out
 * over half a continent. Watching the element with a ResizeObserver and re-fitting fixes
 * both that startup race and later window resizes.
 */
function FitToRegion() {
  const map = useMap();
  const userHasMoved = useRef(false);

  useEffect(() => {
    const container = map.getContainer();

    const refit = () => {
      // Once someone has panned or zoomed deliberately, snapping back would be obnoxious.
      if (userHasMoved.current) return;
      map.invalidateSize({ animate: false });
      map.fitBounds(INITIAL_BOUNDS, { padding: [16, 16], animate: false });
    };

    const markMoved = () => { userHasMoved.current = true; };
    map.on('zoomstart dragstart', markMoved);

    const observer = new ResizeObserver(refit);
    observer.observe(container);
    // One deferred pass catches the case where fonts land after the observer's first call.
    const timer = setTimeout(refit, 120);

    return () => {
      observer.disconnect();
      clearTimeout(timer);
      map.off('zoomstart dragstart', markMoved);
    };
  }, [map]);

  return null;
}

/**
 * Flies to whichever school is selected elsewhere in the app, and opens its popup —
 * the table-to-map half of the bidirectional selection (spec §8.5).
 */
function SelectionSync({ selectedId, markerRefs }) {
  const map = useMap();
  const lastFlown = useRef(null);

  useEffect(() => {
    if (!selectedId || selectedId === lastFlown.current) return;
    lastFlown.current = selectedId;

    const marker = markerRefs.current.get(selectedId);
    if (!marker) return;

    const latlng = marker.getLatLng();
    map.flyTo(latlng, Math.max(map.getZoom(), 7), { duration: 0.6 });

    // Wait out the flight before opening, or the popup gets yanked across the screen.
    const timer = setTimeout(() => marker.openPopup(), 650);
    return () => clearTimeout(timer);
  }, [selectedId, map, markerRefs]);

  return null;
}

function PopupCard({ college, rank, score, anchor }) {
  const distance = anchor ? milesBetween(anchor, college) : null;

  return (
    <div className="popup">
      <div className="popup__rank">#{rank}</div>
      <h3 className="popup__name">{college.name}</h3>
      <p className="popup__where">
        {college.city}, {college.state} · {TYPE_LABEL[college.type]}
      </p>

      <dl className="popup__stats">
        <div><dt>Fit score</dt><dd>{Math.round(score)}</dd></div>
        <div><dt>Accepts</dt><dd>{percent(college.acceptanceRate)}</dd></div>
        <div><dt>Undergrads</dt><dd>{compactNumber(college.undergradEnrollment)}</dd></div>
        <div><dt>Setting</dt><dd>{SETTING_LABEL[college.setting]}</dd></div>
        <div><dt>Sticker cost</dt><dd>{money(college.costOfAttendance)}</dd></div>
        {distance !== null && (
          <div>
            <dt>{anchor.label}</dt>
            <dd title={formatDrive(distance)}>{formatMiles(distance)}</dd>
          </div>
        )}
      </dl>

      <Badges college={college} size="small" />
      <p className="popup__note">{college.notes}</p>

      {college.url && (
        <a className="popup__link" href={college.url} target="_blank" rel="noreferrer">
          Visit site ↗
        </a>
      )}
    </div>
  );
}

export function CollegeMap({ ranked, visibleIds, selectedId, onSelect, anchor }) {
  const markerRefs = useRef(new Map());
  const visible = useMemo(() => new Set(visibleIds), [visibleIds]);

  return (
    <div className="map">
      <MapContainer
        bounds={INITIAL_BOUNDS}
        boundsOptions={{ padding: [16, 16] }}
        scrollWheelZoom
        className="map__canvas"
        // Fractional zoom. The corridor's natural fit lands around 5.5, and snapping that
        // down to integer 5 doubles the visible area — suddenly Detroit and Halifax are on
        // screen. zoomSnap: 0 lets fitBounds use the zoom it actually calculated.
        zoomSnap={0}
        minZoom={4}
        maxZoom={12}
        zoomControl
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          subdomains="abcd"
          maxZoom={19}
        />

        <FitToRegion />
        <SelectionSync selectedId={selectedId} markerRefs={markerRefs} />

        {ranked.map(({ college, rank, score }) => {
          const shown = visible.has(college.id);
          const tier = TIER_STYLE[rankTier(rank)];
          const isSelected = selectedId === college.id;

          return (
            <CircleMarker
              key={college.id}
              center={[college.lat, college.lng]}
              radius={radiusFor(score, isSelected)}
              ref={(instance) => {
                if (instance) markerRefs.current.set(college.id, instance);
                else markerRefs.current.delete(college.id);
              }}
              pathOptions={{
                color: isSelected ? '#1c1a17' : tier.color,
                fillColor: tier.fill,
                // Filtered-out schools fade rather than vanish, so the map keeps its shape
                // and you can see what a filter is excluding.
                fillOpacity: shown ? 0.85 : 0.12,
                opacity: shown ? 1 : 0.2,
                weight: isSelected ? 3 : tier.weight,
              }}
              eventHandlers={{ click: () => onSelect(college.id) }}
            >
              <Tooltip direction="top" offset={[0, -6]} opacity={1} className="map-tooltip">
                <strong>{college.name}</strong>
                <span className="map-tooltip__meta">
                  #{rank} · {Math.round(score)} fit
                </span>
              </Tooltip>

              <Popup minWidth={260} maxWidth={300} autoPan>
                <PopupCard college={college} rank={rank} score={score} anchor={anchor} />
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      <div className="map__legend" aria-hidden="true">
        <span className="map__legend-item"><i className="dot dot--top" /> Top 10</span>
        <span className="map__legend-item"><i className="dot dot--mid" /> 11–25</span>
        <span className="map__legend-item"><i className="dot dot--rest" /> Rest</span>
      </div>
    </div>
  );
}
