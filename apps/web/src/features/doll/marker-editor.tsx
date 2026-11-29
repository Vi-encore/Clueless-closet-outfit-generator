import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { uk } from '../../shared/i18n/uk';
import { MARKER_ARROWS as ARROWS, MARKER_STEP, MARKERS } from './doll.constants';
import type { DragPoint, Marker, MarkerEditorProps } from './doll.interfaces';
import { markerHeight, markerMoved } from './doll.utils';

/**
 * The base photo with a line for each of the body's lines and a handle at its right end.
 * A handle is dragged, or moved with the arrow keys: up and down for a line's height,
 * left and right for its width. The lines are kept in order from the shoulders down.
 */
export function MarkerEditor({ photo, onChange }: MarkerEditorProps) {
  const dragFrom = useRef<DragPoint | null>(null);
  const { anchors } = photo;

  const keyed = (marker: Marker) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const arrow = ARROWS[event.key];

    if (arrow === undefined) {
      return;
    }

    event.preventDefault();
    onChange(markerMoved(anchors, marker, arrow[0] * MARKER_STEP, arrow[1] * MARKER_STEP));
  };

  const dragged = (marker: Marker) => (event: PointerEvent<HTMLButtonElement>) => {
    const from = dragFrom.current;
    const frame = event.currentTarget.parentElement?.getBoundingClientRect();

    if (from === null || frame === undefined || frame.width <= 0 || frame.height <= 0) {
      return;
    }

    dragFrom.current = { x: event.clientX, y: event.clientY };
    onChange(
      markerMoved(
        anchors,
        marker,
        (event.clientX - from.x) / frame.width,
        (event.clientY - from.y) / frame.height,
      ),
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="m-0">{uk.doll.markersHint}</p>
      <div
        className="marker-editor relative mx-auto w-56"
        style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
      >
        <img src={photo.url} alt={uk.doll.photoAlt} className="block h-full w-full" />
        {MARKERS.map((marker) => {
          const top = markerHeight(anchors, marker) * 100;
          const width = marker.width === undefined ? 100 : anchors[marker.width] * 100;
          return (
            <div key={marker.name}>
              <span
                className="marker-line"
                style={{ top: `${top}%`, left: `${50 - width / 2}%`, width: `${width}%` }}
                aria-hidden="true"
              />
              <button
                type="button"
                className="marker-handle"
                aria-label={uk.doll.markers[marker.name]}
                style={{ top: `${top}%`, left: `${Math.min(97, 50 + width / 2)}%` }}
                onKeyDown={keyed(marker)}
                onPointerDown={(event) => {
                  dragFrom.current = { x: event.clientX, y: event.clientY };
                  try {
                    event.currentTarget.setPointerCapture(event.pointerId);
                  } catch {
                    // A pointer the browser no longer knows: the drag ends at the edge.
                  }
                }}
                onPointerMove={dragged(marker)}
                onPointerUp={() => {
                  dragFrom.current = null;
                }}
                onPointerCancel={() => {
                  dragFrom.current = null;
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
