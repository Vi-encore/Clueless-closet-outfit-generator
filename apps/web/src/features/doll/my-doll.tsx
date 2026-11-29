import { useQuery } from '@tanstack/react-query';
import { uk } from '../../shared/i18n/uk';
import { Window } from '../../shared/ui/window';
import { DollEditor } from './doll-editor';
import { bodyQuery } from './doll.queries';

/** The doll screen: the person's measurements, their skin tone, and which mannequin they wear. */
export function MyDoll() {
  const { data, error } = useQuery(bodyQuery());

  return (
    <Window title={uk.doll.title} parent="/" wide>
      {error !== null && <p role="alert">{uk.errors.unavailable}</p>}
      {data !== undefined && <DollEditor profile={data} />}
    </Window>
  );
}
