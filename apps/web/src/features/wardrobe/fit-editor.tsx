import { DOLL_FIT_LIMITS, type BodyMarks as Marks, type DollFit } from '@closet/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { uk } from '../../shared/i18n/uk';
import { ErrorDialog } from '../../shared/ui/error-dialog';
import { Window } from '../../shared/ui/window';
import { DollFigure, lineOf, useBase } from '../doll';
import { BodyMarks } from './body-marks';
import { setFitting } from './wardrobe.api';
import { FIT_ARROWS, FIT_START, FIT_STEP, FIT_STEP_LARGE, itemKeys } from './wardrobe.constants';
import type { DragPoint, FitEditorProps } from './wardrobe.interfaces';
import { nudged, withinFit } from './wardrobe.utils';

/**
 * The item alone on the person's base, drawn exactly as every doll will draw it, with its
 * fit as a draft: dragged or moved with the arrow keys, sized and tilted with sliders, and
 * the marks of its body as a second one.
 * Nothing is sent until it is saved; then every cached outfit is asked for again, since
 * each holds its own copy of the item.
 */
export function FitEditor({ item }: FitEditorProps) {
  const queryClient = useQueryClient();
  const { mannequin } = useBase();
  const sizeId = useId();
  const tiltId = useId();
  const [fit, setFit] = useState<DollFit | null>(item.dollFit);
  const [marks, setMarks] = useState<Marks | null>(item.bodyMarks);
  const dragFrom = useRef<DragPoint | null>(null);
  const saving = useMutation({
    mutationFn: () => setFitting(item.id, { dollFit: fit, bodyMarks: marks }),
    onSuccess: (answer) => {
      queryClient.setQueryData(itemKeys.one(item.id), answer);
      void queryClient.invalidateQueries();
    },
  });
  const current = fit ?? FIT_START;
  // The width of the line the item hangs from, as a share of the doll's width.
  const line = lineOf(item, mannequin.anchors)?.width ?? 1;
  const name = item.name ?? uk.types[item.type];

  const change = (next: (before: DollFit) => DollFit | null) => {
    setFit((before) => next(before ?? FIT_START));
    saving.reset();
  };

  const keyed = (event: KeyboardEvent<HTMLButtonElement>) => {
    const arrow = FIT_ARROWS[event.key];

    if (arrow === undefined) {
      return;
    }

    event.preventDefault();
    const step = event.shiftKey ? FIT_STEP_LARGE : FIT_STEP;
    change((before) => nudged(before, arrow[0] * step, arrow[1] * step));
  };

  const dragged = (event: PointerEvent<HTMLButtonElement>) => {
    const from = dragFrom.current;
    // Both ways in widths of the line: the doll's own frame in pixels, without the room
    // beside it, times the line's share.
    const frame = event.currentTarget.parentElement?.querySelector('.doll-frame');
    const span = (frame?.getBoundingClientRect().width ?? 0) * line;

    if (from === null || span <= 0) {
      return;
    }

    dragFrom.current = { x: event.clientX, y: event.clientY };
    change((before) =>
      nudged(before, (event.clientX - from.x) / span, (event.clientY - from.y) / span),
    );
  };

  return (
    <Window title={uk.fit.title(name)} parent={`/wardrobe/${item.id}`} wide>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="relative mx-auto w-56 shrink-0">
          <DollFigure items={[{ ...item, dollFit: fit, bodyMarks: marks }]} showFigure />
          {/* A button, so it takes focus and keys as any control does; pressing it does nothing.
              Above the item's picture, which would otherwise take the pointer and start the
              browser's own drag of an image. */}
          <button
            type="button"
            aria-roledescription={uk.fit.stageRole}
            aria-label={uk.fit.stage}
            className="fit-stage absolute inset-0 z-10"
            onKeyDown={keyed}
            onPointerDown={(event) => {
              dragFrom.current = { x: event.clientX, y: event.clientY };
              // Keeps the moves coming when the pointer leaves the doll mid-drag. A pointer
              // the browser no longer knows refuses; the drag then simply ends at the edge.
              try {
                event.currentTarget.setPointerCapture(event.pointerId);
              } catch {
                // Nothing to undo.
              }
            }}
            onPointerMove={dragged}
            onPointerUp={() => {
              dragFrom.current = null;
            }}
            onPointerCancel={() => {
              dragFrom.current = null;
            }}
          />
        </div>
        <form
          className="flex min-w-0 flex-1 flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            saving.mutate();
          }}
        >
          <div className="field-row-stacked">
            <label htmlFor={sizeId}>{uk.fit.sizeIs(Math.round(current.scale * 100))}</label>
            <input
              id={sizeId}
              type="range"
              min={DOLL_FIT_LIMITS.scale[0]}
              max={DOLL_FIT_LIMITS.scale[1]}
              step={0.05}
              value={current.scale}
              aria-label={uk.fit.size}
              onChange={(event) =>
                change((before) => ({
                  ...before,
                  scale: withinFit('scale', Number(event.target.value)),
                }))
              }
            />
          </div>
          <div className="field-row-stacked">
            <label htmlFor={tiltId}>{uk.fit.tiltIs(current.rotation)}</label>
            <input
              id={tiltId}
              type="range"
              min={DOLL_FIT_LIMITS.rotation[0]}
              max={DOLL_FIT_LIMITS.rotation[1]}
              step={1}
              value={current.rotation}
              aria-label={uk.fit.tilt}
              onChange={(event) =>
                change((before) => ({
                  ...before,
                  rotation: withinFit('rotation', Number(event.target.value)),
                }))
              }
            />
          </div>
          {item.slot !== 'shoes' && item.cutoutUrl !== null && (
            <BodyMarks
              src={item.cutoutUrl}
              alt={uk.fit.marksPicture(name)}
              marks={marks}
              onChange={(next) => {
                setMarks(next);
                saving.reset();
              }}
            />
          )}
          <p className="m-0">{uk.fit.same}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => change(() => null)} disabled={fit === null}>
              {uk.fit.reset}
            </button>
            <button type="submit" className="action" disabled={saving.isPending}>
              {uk.fit.save}
            </button>
          </div>
          {saving.isSuccess && <output>{uk.fit.saved}</output>}
        </form>
      </div>
      {saving.isError && <ErrorDialog message={uk.fit.saveFailed} onClose={() => saving.reset()} />}
    </Window>
  );
}
