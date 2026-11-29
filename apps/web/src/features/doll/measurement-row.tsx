import { BODY_LIMITS } from '@closet/core';
import { useId } from 'react';
import { uk } from '../../shared/i18n/uk';
import type { MeasurementRowProps } from './doll.interfaces';
import { withinLimits } from './doll.utils';

/**
 * One measurement: a slider to find it by eye, a number to type it exactly, and a way to
 * leave it empty. While empty the slider stands, dimmed, on the typical value.
 */
export function MeasurementRow({ measure, value, typical, onChange }: MeasurementRowProps) {
  const id = useId();
  const hintId = useId();
  const [min, max] = BODY_LIMITS[measure];
  const label = uk.doll.measures[measure];
  const valid = withinLimits(measure, value);

  return (
    <div className="measurement-row">
      <label htmlFor={id}>{label}</label>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={1}
        value={Math.min(max, Math.max(min, value ?? typical))}
        data-empty={value === null}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="measurement-number">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={1}
          value={value ?? ''}
          aria-invalid={!valid}
          aria-describedby={valid ? undefined : hintId}
          onChange={(event) =>
            onChange(event.target.value === '' ? null : Number(event.target.value))
          }
        />
        {uk.doll.unit}
        <button
          type="button"
          aria-label={uk.doll.clear(label)}
          disabled={value === null}
          onClick={() => onChange(null)}
        >
          {uk.doll.clearMark}
        </button>
      </span>
      {!valid && (
        <p id={hintId} role="alert" className="measurement-hint">
          {uk.doll.limits(min, max)}
        </p>
      )}
    </div>
  );
}
