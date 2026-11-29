import { useId } from 'react';
import { uk } from '../../shared/i18n/uk';
import { MARKS_GAP_PERCENT, WHOLE_PICTURE } from './wardrobe.constants';
import type { BodyMarksProps } from './wardrobe.interfaces';
import { percentOf as percent } from './wardrobe.utils';

/**
 * The item's cut-out with a line where its body starts and where it ends, and a slider
 * for each. Each slider stops short of the other mark by the gap, so the marks never
 * cross. Before anything is marked the lines stand at the picture's edges.
 */
export function BodyMarks({ src, alt, marks, onChange }: BodyMarksProps) {
  const leftId = useId();
  const rightId = useId();
  const { left, right } = marks ?? WHOLE_PICTURE;

  return (
    <fieldset className="flex flex-col gap-2">
      <legend>{uk.fit.marks}</legend>
      <p className="m-0">{uk.fit.marksHint}</p>
      <div className="body-marks relative mx-auto w-48">
        <img src={src} alt={alt} className="block w-full" />
        <span className="body-mark" style={{ left: `${percent(left)}%` }} aria-hidden="true" />
        <span className="body-mark" style={{ left: `${percent(right)}%` }} aria-hidden="true" />
      </div>
      <div className="field-row-stacked">
        <label htmlFor={leftId}>{uk.fit.markAt(uk.fit.leftMark, percent(left))}</label>
        <input
          id={leftId}
          type="range"
          min={0}
          max={100}
          step={1}
          value={percent(left)}
          aria-label={uk.fit.leftMark}
          onChange={(event) => {
            const at = Math.min(Number(event.target.value), percent(right) - MARKS_GAP_PERCENT);
            onChange({ left: at / 100, right });
          }}
        />
      </div>
      <div className="field-row-stacked">
        <label htmlFor={rightId}>{uk.fit.markAt(uk.fit.rightMark, percent(right))}</label>
        <input
          id={rightId}
          type="range"
          min={0}
          max={100}
          step={1}
          value={percent(right)}
          aria-label={uk.fit.rightMark}
          onChange={(event) => {
            const at = Math.max(Number(event.target.value), percent(left) + MARKS_GAP_PERCENT);
            onChange({ left, right: at / 100 });
          }}
        />
      </div>
      <button
        type="button"
        className="self-start"
        disabled={marks === null}
        onClick={() => onChange(null)}
      >
        {uk.fit.clearMarks}
      </button>
    </fieldset>
  );
}
