import { useId, useState, type ChangeEvent } from 'react';
import { uk } from '../../shared/i18n/uk';
import type { PhotoBaseStepProps } from './doll.interfaces';
import { takeBasePhoto } from './take-base-photo';

/**
 * Taking the base photo: how to take it, a camera and a gallery, and what became of it.
 * The photo is made ready in the browser; it is uploaded only when the profile is saved.
 */
export function PhotoBaseStep({ cutout, onTaken }: PhotoBaseStepProps) {
  const cameraId = useId();
  const galleryId = useId();
  const [step, setStep] = useState<'idle' | 'working' | 'unreadable' | 'found' | 'lost'>('idle');

  const chosen = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // So that choosing the same file again is still a choice.
    event.target.value = '';

    if (file === undefined) {
      return;
    }

    setStep('working');

    try {
      const photo = await takeBasePhoto(file, cutout);
      onTaken(photo);
      setStep(photo.found ? 'found' : 'lost');
    } catch {
      setStep('unreadable');
    }
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend>{uk.doll.photoTitle}</legend>
      <p className="m-0">{uk.doll.photoTips}</p>
      <div className="flex flex-wrap gap-2">
        <label htmlFor={cameraId} className="action">
          {uk.doll.camera}
        </label>
        <input
          id={cameraId}
          className="sr-only"
          type="file"
          accept="image/*"
          capture="user"
          disabled={step === 'working'}
          onChange={(event) => void chosen(event)}
        />
        <label htmlFor={galleryId} className="action">
          {uk.doll.gallery}
        </label>
        <input
          id={galleryId}
          className="sr-only"
          type="file"
          accept="image/*"
          disabled={step === 'working'}
          onChange={(event) => void chosen(event)}
        />
      </div>
      {step === 'working' && <p className="m-0">{uk.doll.preparingPhoto}</p>}
      {step === 'unreadable' && <p role="alert">{uk.doll.unreadablePhoto}</p>}
      {step === 'lost' && <output>{uk.doll.noPose}</output>}
    </fieldset>
  );
}
