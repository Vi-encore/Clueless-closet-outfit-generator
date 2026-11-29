import { bodyProfileSchema, DOLL_BASES } from '@closet/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useFlag } from '../flags';
import { uk } from '../../shared/i18n/uk';
import { ErrorDialog } from '../../shared/ui/error-dialog';
import { saveBody, uploadBasePhoto } from './doll.api';
import { bodyKeys, MEASUREMENTS, NEW_PHOTO_KEY, SKIN_TONE_LIST } from './doll.constants';
import type { BodyProfile, DollEditorProps, TakenPhoto } from './doll.interfaces';
import { typicalOf } from './doll.utils';
import { DollFigure } from './doll-figure';
import { MANNEQUIN } from './mannequin';
import { mannequinFrom } from './mannequin-from';
import { MarkerEditor } from './marker-editor';
import { MeasurementRow } from './measurement-row';
import { PhotoBaseStep } from './photo-base-step';

/**
 * The profile as a draft: the preview follows every change, and nothing is sent until it
 * is saved. The answer goes into the cache, so every doll takes it at once.
 */
export function DollEditor({ profile }: DollEditorProps) {
  const queryClient = useQueryClient();
  const baseName = useId();
  const skinName = useId();
  const photoOn = useFlag('photoDollBase');
  const cutoutOn = useFlag('photoCutout');
  const [draft, setDraft] = useState(profile);
  // A photo taken here and not yet uploaded; a saved one is never sent again.
  const [newPhoto, setNewPhoto] = useState<Blob | null>(null);
  const saving = useMutation({
    mutationFn: async () => {
      const photo =
        draft.photo !== null && newPhoto !== null
          ? { ...draft.photo, key: await uploadBasePhoto(newPhoto) }
          : draft.photo;
      return saveBody({ ...draft, photo });
    },
    onSuccess: (answer) => {
      queryClient.setQueryData(bodyKeys.mine(), answer);
      setNewPhoto(null);
      setDraft((before) => ({ ...before, photo: answer.photo }));
    },
  });
  const valid = bodyProfileSchema.safeParse(draft).success;
  const bases = DOLL_BASES.filter((base) => photoOn || base !== 'photo');
  const onPhoto = draft.dollBase === 'photo';

  const taken = (photo: TakenPhoto) => {
    setNewPhoto(photo.blob);
    change({
      photo: {
        key: NEW_PHOTO_KEY,
        url: photo.url,
        width: photo.width,
        height: photo.height,
        anchors: photo.anchors,
        rotation: 0,
      },
    });
  };
  const mannequin = draft.dollBase === 'measured' ? mannequinFrom(draft) : MANNEQUIN;

  const change = (patch: Partial<BodyProfile>) => {
    setDraft((before) => ({ ...before, ...patch }));
    saving.reset();
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      {/* A band kept in sight while the sliders below it are moved. The photo base is
          shown larger, with its markers, beside the photo's own step instead. */}
      {!onPhoto && (
        <div className="sticky top-0 z-10 shrink-0 bg-[silver] pb-2 sm:w-36">
          <div className="mx-auto w-24 sm:w-full">
            <DollFigure items={[]} mannequin={mannequin} skinTone={draft.skinTone} showFigure />
          </div>
        </div>
      )}
      <form
        className="flex min-w-0 flex-1 flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          saving.mutate();
        }}
      >
        <fieldset>
          <legend>{uk.doll.base}</legend>
          {bases.map((base) => (
            <div key={base} className="field-row">
              <input
                id={`${baseName}-${base}`}
                type="radio"
                name={baseName}
                checked={draft.dollBase === base}
                onChange={() => change({ dollBase: base })}
              />
              <label htmlFor={`${baseName}-${base}`}>{uk.doll.bases[base]}</label>
            </div>
          ))}
        </fieldset>
        {onPhoto && (
          <>
            <PhotoBaseStep cutout={cutoutOn} onTaken={taken} />
            {draft.photo === null ? (
              <p className="m-0">{uk.doll.noPhotoYet}</p>
            ) : (
              <MarkerEditor
                photo={draft.photo}
                onRotate={(rotation) => {
                  if (draft.photo !== null) {
                    change({ photo: { ...draft.photo, rotation } });
                  }
                }}
                onChange={(anchors) => {
                  if (draft.photo !== null) {
                    change({ photo: { ...draft.photo, anchors } });
                  }
                }}
              />
            )}
          </>
        )}
        <fieldset className="flex flex-col gap-2">
          <legend>{uk.doll.measurements}</legend>
          {MEASUREMENTS.map((measure) => (
            <MeasurementRow
              key={measure}
              measure={measure}
              value={draft[measure]}
              typical={typicalOf(measure, draft.heightCm)}
              onChange={(value) => change({ [measure]: value })}
            />
          ))}
        </fieldset>
        <fieldset className="skin-tones">
          <legend>{uk.doll.skin}</legend>
          <div className="field-row">
            <input
              id={`${skinName}-grey`}
              type="radio"
              name={skinName}
              checked={draft.skinTone === null}
              onChange={() => change({ skinTone: null })}
            />
            <label htmlFor={`${skinName}-grey`}>
              <span className="skin-swatch" style={{ background: 'silver' }} />
              {uk.doll.grey}
            </label>
          </div>
          {SKIN_TONE_LIST.map(([tone, hex]) => (
            <div key={tone} className="field-row">
              <input
                id={`${skinName}-${tone}`}
                type="radio"
                name={skinName}
                checked={draft.skinTone === hex}
                onChange={() => change({ skinTone: hex })}
              />
              <label htmlFor={`${skinName}-${tone}`}>
                <span className="skin-swatch" style={{ background: hex }} />
                {uk.doll.tones[tone]}
              </label>
            </div>
          ))}
        </fieldset>
        <p className="m-0">{uk.doll.private}</p>
        <button type="submit" className="action self-start" disabled={!valid || saving.isPending}>
          {uk.doll.save}
        </button>
        {saving.isSuccess && <output>{uk.doll.saved}</output>}
      </form>
      {saving.isError && (
        <ErrorDialog message={uk.doll.saveFailed} onClose={() => saving.reset()} />
      )}
    </div>
  );
}
