import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { Base } from './doll.interfaces';
import { bodyQuery } from './doll.queries';
import { MANNEQUIN } from './mannequin';
import { mannequinFrom } from './mannequin-from';

/**
 * The base every doll stands on: the person's measured mannequin when they chose it, the
 * standard one otherwise. Until the profile arrives, or if it cannot, the standard one,
 * so a doll never waits for it.
 */
export function useBase(): Base {
  const { data } = useQuery(bodyQuery());

  return useMemo(
    () => ({
      mannequin: data?.dollBase === 'measured' ? mannequinFrom(data) : MANNEQUIN,
      skinTone: data?.skinTone ?? null,
    }),
    [data],
  );
}
