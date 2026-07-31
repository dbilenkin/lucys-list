/**
 * The preference sliders. These are weights, not filters — nothing ever disappears because
 * of where a slider sits.
 */

import { AXES } from '../lib/scoring.js';

function Slider({ axis, value, onChange }) {
  return (
    <div className="slider">
      <div className="slider__head">
        <label className="slider__label" htmlFor={`slider-${axis.key}`}>
          {axis.label}
        </label>
        <span className="slider__value">{value}</span>
      </div>

      <input
        id={`slider-${axis.key}`}
        className="slider__input"
        type="range"
        min="0"
        max="100"
        step="1"
        value={value}
        onChange={(e) => onChange(axis.key, Number(e.target.value))}
        // The visible number is the percentage; give assistive tech the meaning instead.
        aria-valuetext={`${value} out of 100 — ${axis.hint}`}
        style={{ '--fill': `${value}%` }}
      />

      <div className="slider__ends">
        <span>Don't care</span>
        <span className="slider__hint">{axis.hint}</span>
        <span>Very important</span>
      </div>
    </div>
  );
}

export function SliderPanel({ weights, onChange, onReset, isDefault }) {
  return (
    <section className="sliders" aria-label="Preference weights">
      <div className="sliders__head">
        <h2 className="sliders__title">What matters to you?</h2>
        <button
          type="button"
          className="link-button"
          onClick={onReset}
          disabled={isDefault}
        >
          Reset
        </button>
      </div>

      <div className="sliders__grid">
        {AXES.map((axis) => (
          <Slider
            key={axis.key}
            axis={axis}
            value={weights[axis.key]}
            onChange={onChange}
          />
        ))}
      </div>
    </section>
  );
}
