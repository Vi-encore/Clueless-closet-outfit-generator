import { uk } from '../../shared/i18n/uk';
import type { DollFigureProps } from './doll.interfaces';
import { BACKDROPS, DOLL_SIDE_ROOM } from './doll.constants';
import { backdropFor, fittedOf, nameOf, positioned } from './doll.utils';
import { useBase } from './use-base';
import { useMannequinShown } from './use-mannequin-shown';

/**
 * The mannequin with every item that has a cut-out and a place on it, and nothing around
 * it. It fills its container's width, so the same figure is a full doll on the outfit
 * screen and a small one in a calendar cell. Images load lazily: a month has many dolls.
 */
export function DollFigure({
  items,
  mannequin: given,
  skinTone: givenTone,
  showFigure,
}: DollFigureProps) {
  const base = useBase();
  const mannequin = given ?? base.mannequin;
  const skinTone = givenTone === undefined ? base.skinTone : givenTone;
  const worn = fittedOf(items, mannequin).sort((a, b) => a.placement.layer - b.placement.layer);
  // Chosen by what is on the doll only: an item beside it is shown on the window's grey.
  const backdrop = backdropFor(worn.map(({ item }) => item));
  const [shown] = useMannequinShown();
  const fill = skinTone === null ? undefined : { fill: skinTone };

  return (
    <figure
      aria-label={uk.outfits.doll}
      className="doll faint-plaid relative m-0 w-full overflow-hidden"
      data-backdrop={backdrop}
      style={{ paddingInline: DOLL_SIDE_ROOM, backgroundColor: BACKDROPS[backdrop] }}
    >
      {/* The doll's own frame, with room beside it: items are placed in percent of this,
          and whatever reaches past the room is cut at the backdrop's edge. */}
      <div
        className="doll-frame relative w-full"
        style={{ aspectRatio: `${mannequin.width} / ${mannequin.height}` }}
      >
        {/* Left out, not hidden: items are placed in percent of the frame, not of the figure. */}
        {(showFigure ?? shown) && (
          <svg
            className="absolute inset-0 h-full w-full"
            viewBox={`0 0 ${mannequin.width} ${mannequin.height}`}
            aria-hidden="true"
          >
            {mannequin.image === undefined ? (
              <>
                <circle
                  {...mannequin.head}
                  className="fill-[silver] stroke-[gray] stroke-[0.5]"
                  style={fill}
                />
                <path
                  d={mannequin.body}
                  className="fill-[silver] stroke-[gray] stroke-[0.5]"
                  style={fill}
                />
              </>
            ) : (
              <image
                href={mannequin.image}
                width={mannequin.width}
                height={mannequin.height}
                transform={`rotate(${mannequin.imageRotation ?? 0} ${mannequin.width / 2} ${mannequin.height / 2})`}
              />
            )}
          </svg>
        )}
        {worn.map(({ item, src, placement }) => (
          <img
            key={item.id}
            src={src}
            alt={nameOf(item)}
            loading="lazy"
            className="absolute max-w-none"
            style={positioned(placement)}
          />
        ))}
      </div>
    </figure>
  );
}
