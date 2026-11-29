import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { Base } from './doll.interfaces';
import { bodyQuery } from './doll.queries';
import { mannequinOf } from './doll.utils';

/**
 * The base every doll stands on: the person's photo or measured mannequin when they chose
 * one, the standard mannequin otherwise. Until the profile arrives, or if it cannot, the
 * standard one, so a doll never waits for it. A photo takes no skin tone: it is the skin.
 */
export function useBase(): Base {
  const { data } = useQuery(bodyQuery());

  return useMemo(
    () => ({
      mannequin: mannequinOf(data),
      skinTone: data?.dollBase === 'photo' ? null : (data?.skinTone ?? null),
    }),
    [data],
  );
}
