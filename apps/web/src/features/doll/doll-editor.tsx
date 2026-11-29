import { bodyProfileSchema, DOLL_BASES } from '@closet/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { uk } from '../../shared/i18n/uk';
import { ErrorDialog } from '../../shared/ui/error-dialog';
import { saveBody } from './doll.api';
import { bodyKeys, MEASUREMENTS, SKIN_TONE_LIST } from './doll.constants';
import type { BodyProfile, DollEditorProps } from './doll.interfaces';
import { typicalOf } from './doll.utils';
import { DollFigure } from './doll-figure';
import { MANNEQUIN } from './mannequin';
import { mannequinFrom } from './mannequin-from';
import { MeasurementRow } from './measurement-row';

/**
 * The profile as a draft: the preview follows every change, and nothing is sent until it
 * is saved. The answer goes into the cache, so every doll takes it at once.
 */
export function DollEditor({ profile }: DollEditorProps) {
  const queryClient = useQueryClient();
  const baseName = useId();
  const skinName = useId();
  const [draft, setDraft] = useState(profile);
  const saving = useMutation({
    mutationFn: () => saveBody(draft),
    onSuccess: (answer) => queryClient.setQueryData(bodyKeys.mine(), answer),
  });
  const valid = bodyProfileSchema.safeParse(draft).success;
  const mannequin = draft.dollBase === 'measured' ? mannequinFrom(draft) : MANNEQUIN;

  const change = (patch: Partial<BodyProfile>) => {
    setDraft((before) => ({ ...before, ...patch }));
    saving.reset();
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      {/* A band kept in sight while the sliders below it are moved. */}
      <div className="sticky top-0 z-10 shrink-0 bg-[silver] pb-2 sm:w-36">
        <div className="mx-auto w-24 sm:w-full">
          <DollFigure items={[]} mannequin={mannequin} skinTone={draft.skinTone} showFigure />
        </div>
      </div>
      <form
        className="flex min-w-0 flex-1 flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          saving.mutate();
        }}
      >
        <fieldset>
          <legend>{uk.doll.base}</legend>
          {/* The photo base is offered once taking a base photo is on this screen. */}
          {DOLL_BASES.filter((base) => base !== 'photo').map((base) => (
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
