import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { hasStatus } from '../../shared/api/api.utils';
import { uk } from '../../shared/i18n/uk';
import { NotFound } from '../../shared/ui/not-found';
import { Window } from '../../shared/ui/window';
import { FitEditor } from './fit-editor';
import { itemQuery } from './wardrobe.queries';

/** Fitting one item on the doll by hand, reached from its card. */
export function ItemFit() {
  const { id = '' } = useParams();
  const { data: item, error } = useQuery(itemQuery(id));

  if (hasStatus(error, 404) || hasStatus(error, 400)) {
    return <NotFound />;
  }

  if (error !== null) {
    return (
      <Window title={uk.wardrobe.title} parent={`/wardrobe/${id}`}>
        <p role="alert">{uk.errors.unavailable}</p>
      </Window>
    );
  }

  return item === undefined ? null : <FitEditor item={item} />;
}
