import { useId } from 'react';
import { uk } from '../i18n/uk';
import { useClose } from '../hooks/use-close';
import type { WindowProps } from './ui.interfaces';

/**
 * The frame every screen is drawn into. A "window" is page chrome rather than a thing
 * that moves: closing one is going back, so links, the back button and a phone all
 * work without anything having to know about windows.
 *
 * Full height on a phone, where a screen is the window, and a centred box from `md:`, never
 * taller than the desktop: its body scrolls inside it, so the title bar and the back button
 * stay in sight, and a centred box taller than its parent cannot lose its top.
 * The classes come from 98.css and the sizes from Tailwind utilities, which win only
 * because 98.css sits in the `components` layer - see index.css.
 */
export function Window({
  title,
  closable = true,
  wide = false,
  parent,
  fills = false,
  children,
}: WindowProps) {
  const titleId = useId();
  const close = useClose(parent);

  return (
    <section
      aria-labelledby={titleId}
      className={`window flex h-full w-full flex-col max-md:shadow-none md:h-auto md:max-h-full ${wide ? 'md:max-w-3xl' : 'md:max-w-md'} ${fills ? 'md:h-full' : ''}`}
    >
      <div className="title-bar">
        <h1 id={titleId} className="title-bar-text">
          {title}
        </h1>
        {closable && (
          <div className="title-bar-controls">
            {/* `close` and not just the label: 98.css draws the cross for an
                aria-label of exactly "Close", and this one is in Ukrainian. */}
            <button type="button" className="close" aria-label={uk.window.close} onClick={close} />
          </div>
        )}
      </div>
      {/* 98.css gives the body a margin, outside the scrollbar it draws inside: the right
          padding keeps the content off that scrollbar, as the margin keeps it off the left. */}
      <div
        className={`window-body min-h-0 flex-1 ${fills ? 'flex flex-col overflow-hidden' : 'overflow-auto pr-2'}`}
      >
        {parent !== undefined && (
          <button type="button" className="mb-4 self-start" onClick={close}>
            {uk.window.back}
          </button>
        )}
        {children}
      </div>
    </section>
  );
}
