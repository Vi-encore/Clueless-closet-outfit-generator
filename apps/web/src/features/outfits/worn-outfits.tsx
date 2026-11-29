import { useInfiniteQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { uk } from '../../shared/i18n/uk';
import { Window } from '../../shared/ui/window';
import { wornOutfitsQuery } from './outfits.queries';
import { calendarDate } from './outfits.utils';

/**
 * The outfits that were worn, the most recently worn first, each with its last day and how
 * many times, and a link to its own screen, where it can be worn again.
 */
export function WornOutfits() {
  const { data, error, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery(wornOutfitsQuery());
  const outfits = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <Window title={uk.outfits.worn} parent="/outfits" wide>
      {error !== null && <p role="alert">{uk.errors.unavailable}</p>}
      {data !== undefined && outfits.length === 0 && <p>{uk.outfits.wornEmpty}</p>}
      {outfits.length > 0 && (
        <ul aria-label={uk.outfits.worn} className="m-0 flex list-none flex-col gap-3 p-0">
          {outfits.map((outfit) => (
            <li key={outfit.id}>
              <Link to={`/outfits/${outfit.id}`} className="saved-outfit">
                <span className="flex gap-1" aria-hidden="true">
                  {outfit.items.map((item) => {
                    const image = item.cutoutUrl ?? item.photoUrl;
                    return image === null ? null : (
                      <img key={item.id} src={image} alt="" className="h-12 w-12 object-contain" />
                    );
                  })}
                </span>
                {uk.outfits.wornOutfit(
                  uk.occasions[outfit.occasion],
                  calendarDate(outfit.lastWornOn),
                  outfit.wornTimes,
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {hasNextPage && (
        <button
          type="button"
          className="mt-4 self-start"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {uk.outfits.more}
        </button>
      )}
    </Window>
  );
}
