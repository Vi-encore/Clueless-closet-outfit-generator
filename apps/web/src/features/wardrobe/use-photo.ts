import type { ItemColor } from '@closet/core';
import { useCallback, useRef, useState } from 'react';
import type { PhotoState } from './wardrobe.interfaces';
import { NO_CUTOUT_PROGRESS } from '../../shared/photo/photo.constants';
import type { CutoutProgressState } from '../../shared/photo/photo.interfaces';
import { colorsOf, cutOut, readPhoto, turn } from '../../shared/photo/prepare';
import {
  cutoutEnded,
  cutoutProgress,
  cutoutStarted,
  cutoutUnfit,
  failureOf,
  forgetCutoutUnfit,
} from '../../shared/photo/photo.utils';

/**
 * The new item's photograph, from the file chosen to the images that will be sent.
 *
 * Reading is quick and cutting out is slow - the first time, the model itself has to
 * arrive - so the original is there to look at while the cut-out is made. A cut-out that
 * fails leaves the original, which is still a photograph of the item. Choosing another
 * file while one is being worked on makes the first one's results arrive to nobody.
 *
 * With `cutOutAllowed` false the cut-out is not attempted at all, so the model it needs is
 * never fetched: that is what a deployment switching the `photoCutout` flag off asks for.
 * Nor is it attempted in a browser whose tab died in the middle of one before: a phone that
 * ran out of memory once will again, and a lost page each time saves nothing.
 */
export function usePhoto(onColors: (colors: ItemColor[]) => void, cutOutAllowed: boolean) {
  const [photo, setPhoto] = useState<PhotoState>({ step: 'none' });
  const [useCutout, setUseCutout] = useState(true);
  const [turning, setTurning] = useState(false);
  const [progress, setProgress] = useState<CutoutProgressState>(NO_CUTOUT_PROGRESS);
  const latest = useRef(0);

  const choose = useCallback(
    (file: File) => {
      latest.current += 1;
      const attempt = latest.current;
      const current = () => attempt === latest.current;

      setPhoto({ step: 'reading' });
      setProgress(NO_CUTOUT_PROGRESS);
      setUseCutout(true);

      const work = async () => {
        let read;

        try {
          read = await readPhoto(file);
        } catch {
          if (current()) {
            setPhoto({ step: 'unreadable' });
          }

          return;
        }

        const { image, original } = read;

        if (!current()) {
          image.close();

          return;
        }

        let cutout: Blob | null = null;
        let failure: string | null = null;
        const skipped = !cutOutAllowed ? 'switched-off' : cutoutUnfit() ? 'unfit' : null;

        if (skipped === null) {
          setPhoto({ step: 'cutting', original });
          cutoutStarted();

          // Null for "could not": the model would not load, say, and what it said is kept
          // to show. A tab that runs out of memory never gets here, which is what the mark
          // around this is for.
          // A photograph chosen meanwhile has its own progress; this one's reports stop counting.
          cutout = await cutOut(image, (key, done, total) => {
            if (current()) {
              setProgress((state) => cutoutProgress(state, key, done, total));
            }
          })
            .catch((error: unknown) => {
              failure = failureOf(error);
              return null;
            })
            .finally(() => {
              cutoutEnded();
              image.close();
            });
        } else {
          image.close();
        }

        if (!current()) {
          return;
        }

        setPhoto({ step: 'ready', original, cutout, skipped, failure });

        // The cut-out's colors are the item's; the original's include whatever it lay on.
        const found = await colorsOf(cutout ?? original).catch(() => []);

        if (current()) {
          onColors(found);
        }
      };

      void work();
    },
    [onColors, cutOutAllowed],
  );

  /** The images to send, or null while there are none yet. */
  const kept = () =>
    photo.step === 'ready'
      ? { original: photo.original, cutout: useCutout ? photo.cutout : null }
      : null;

  /** Forgets that this browser could not cut out, and asks for the photograph again. */
  const tryCutout = () => {
    forgetCutoutUnfit();
    latest.current += 1;
    setPhoto({ step: 'none' });
  };

  /**
   * A quarter turn clockwise, for an item photographed lying sideways: the cut-out turns
   * with the original, and the colours stay, since turning changes no pixel's colour. A
   * photograph chosen meanwhile wins, as it does for reading.
   */
  const rotate = () => {
    if (photo.step !== 'ready') {
      return;
    }

    const attempt = latest.current;
    const ready = photo;

    setTurning(true);
    void Promise.all([
      turn(ready.original, 'original'),
      ready.cutout === null ? null : turn(ready.cutout, 'cutout'),
    ])
      .then(([original, cutout]) => {
        if (attempt === latest.current) {
          setPhoto({ ...ready, original, cutout });
        }
      })
      // A canvas that would not draw leaves the photograph as it was, still usable.
      .catch(() => {})
      .finally(() => setTurning(false));
  };

  return { photo, useCutout, setUseCutout, choose, kept, tryCutout, rotate, turning, progress };
}
