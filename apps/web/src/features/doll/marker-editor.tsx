import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { uk } from '../../shared/i18n/uk';
import { PHOTO_TURN } from '@closet/core';
import { MARKER_ARROWS as ARROWS, MARKER_STEP, MARKERS } from './doll.constants';
import type { DragPoint, Marker, MarkerEditorProps, MarkerName } from './doll.interfaces';
import { markerHeight, markerMoved } from './doll.utils';

/**
 * The base photo with a line for each of the body's lines. A line is a control: grab it
 * anywhere and drag, up and down for its height, out and in for its width; or focus it and
 * use the arrow keys. The line being moved is drawn thicker and in pink. The lines are kept
 * in order from the shoulders down. The photo can be turned to stand straight, and stands
 * on the faint plaid with room beside it, so the lines' ends never run off the edge.
 */
export function MarkerEditor({ photo, onChange, onRotate }: MarkerEditorProps) {
  const turnId = useId();
  const dragFrom = useRef<DragPoint | null>(null);
  // The lines as moved so far in one drag, for moves that arrive faster than the screen
  // redraws. Taken afresh from the photo when a drag or a key press starts.
  const latest = useRef(photo.anchors);
  // Which end was grabbed: dragging away from the middle widens the line, from either side.
  const side = useRef(1);
  // The line being dragged, else the one with the keyboard's focus, is the one drawn active.
  const [dragging, setDragging] = useState<MarkerName | null>(null);
  const [focused, setFocused] = useState<MarkerName | null>(null);
  const active = dragging ?? focused;

  const moved = (marker: Marker, across: number, down: number) => {
    latest.current = markerMoved(latest.current, marker, across, down);
    onChange(latest.current);
  };

  const keyed = (marker: Marker) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const arrow = ARROWS[event.key];

    if (arrow === undefined) {
      return;
    }

    event.preventDefault();
    latest.current = photo.anchors;
    moved(marker, arrow[0] * MARKER_STEP, arrow[1] * MARKER_STEP);
  };

  const dragged = (marker: Marker) => (event: PointerEvent<HTMLButtonElement>) => {
    const from = dragFrom.current;
    const frame = event.currentTarget.closest('.marker-editor')?.getBoundingClientRect();

    if (from === null || frame === undefined || frame.width <= 0 || frame.height <= 0) {
      return;
    }

    dragFrom.current = { x: event.clientX, y: event.clientY };
    moved(
      marker,
      (side.current * (event.clientX - from.x)) / frame.width,
      (event.clientY - from.y) / frame.height,
    );
  };

  const released = () => {
    dragFrom.current = null;
    setDragging(null);
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="m-0">{active === null ? uk.doll.markersHint : uk.doll.markerHints[active]}</p>
      <div className="marker-stage faint-plaid mx-auto">
        <div
          className="marker-editor relative w-56"
          style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
        >
          <img
            src={photo.url}
            alt={uk.doll.photoAlt}
            className="block h-full w-full"
            style={photo.rotation === 0 ? undefined : { transform: `rotate(${photo.rotation}deg)` }}
          />
          {MARKERS.map((marker) => {
            const top = markerHeight(photo.anchors, marker) * 100;
            const width = marker.width === undefined ? 100 : photo.anchors[marker.width] * 100;
            return (
              <button
                key={marker.name}
                type="button"
                className="marker"
                data-active={active === marker.name}
                aria-label={uk.doll.markers[marker.name]}
                style={{ top: `${top}%`, left: `${50 - width / 2}%`, width: `${width}%` }}
                onKeyDown={keyed(marker)}
                onFocus={() => setFocused(marker.name)}
                onBlur={() => setFocused(null)}
                onPointerDown={(event) => {
                  const box = event.currentTarget.getBoundingClientRect();
                  side.current = event.clientX < box.left + box.width / 2 ? -1 : 1;
                  dragFrom.current = { x: event.clientX, y: event.clientY };
                  latest.current = photo.anchors;
                  setDragging(marker.name);
                  try {
                    event.currentTarget.setPointerCapture(event.pointerId);
                  } catch {
                    // A pointer the browser no longer knows: the drag ends at the edge.
                  }
                }}
                onPointerMove={dragged(marker)}
                onPointerUp={released}
                onPointerCancel={released}
              >
                <span className="marker-line" aria-hidden="true" />
                <span className="marker-label" aria-hidden="true">
                  {uk.doll.markers[marker.name]}
                </span>
                {marker.width !== undefined && <span className="marker-dot" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
      <div className="field-row-stacked">
        <label htmlFor={turnId}>{uk.doll.turnIs(photo.rotation)}</label>
        <input
          id={turnId}
          type="range"
          min={-PHOTO_TURN}
          max={PHOTO_TURN}
          step={0.5}
          value={photo.rotation}
          aria-label={uk.doll.turn}
          onChange={(event) => onRotate(Number(event.target.value))}
        />
      </div>
    </div>
  );
}
