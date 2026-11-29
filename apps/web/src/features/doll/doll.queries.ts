import { queryOptions } from '@tanstack/react-query';
import { getBody } from './doll.api';
import { bodyKeys } from './doll.constants';

/**
 * The person's body profile. It changes only on the doll screen, which writes its answer
 * into the cache, so it is never asked for again on its own.
 */
export function bodyQuery() {
  return queryOptions({
    queryKey: bodyKeys.mine(),
    queryFn: getBody,
    staleTime: Infinity,
  });
}
