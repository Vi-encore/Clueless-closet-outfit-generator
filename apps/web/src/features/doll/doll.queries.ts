import { queryOptions } from '@tanstack/react-query';
import { getBody } from './doll.api';
import { bodyKeys } from './doll.constants';

/**
 * Shorter than the life of the photo link a profile may carry, so a doll drawn much later
 * asks again rather than drawing a photo that stopped loading.
 */
const FRESH_FOR = 60_000;

/**
 * The person's body profile. It changes only on the doll screen, which writes its answer
 * into the cache; it is asked for again now and then only for its photo's link.
 */
export function bodyQuery() {
  return queryOptions({
    queryKey: bodyKeys.mine(),
    queryFn: getBody,
    staleTime: FRESH_FOR,
  });
}
