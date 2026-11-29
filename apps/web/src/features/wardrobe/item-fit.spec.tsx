import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { anItem, signedIn } from '../../../test/api-fixtures';
import { renderApp } from '../../../test/render-app';
import { API, server } from '../../../test/server';
import { uk } from '../../shared/i18n/uk';
import type { Item } from './wardrobe.interfaces';

const tee = anItem({
  id: 'tee',
  name: 'Grey tee',
  slot: 'top',
  type: 't_shirt',
  photoUrl: 'https://s.test/tee.jpg',
  cutoutUrl: 'https://s.test/tee.webp',
});

/** Signed in, owning `item`; every patch it is sent is kept in the answer. */
function owning(item: Item) {
  const sent: unknown[] = [];
  signedIn();
  server.use(
    http.get(`${API}/items/${item.id}`, () => HttpResponse.json(item)),
    http.patch(`${API}/items/${item.id}`, async ({ request }) => {
      const body = await request.json();
      sent.push(body);
      return HttpResponse.json({ ...item, ...(body as object) });
    }),
  );
  return sent;
}

const fittingScreen = () => screen.findByRole('region', { name: uk.fit.title(tee.name ?? '') });

const stage = async () =>
  within(await fittingScreen()).findByRole('button', { name: uk.fit.stage });

describe('Requirement: An item can be fitted on the doll', () => {
  it('Scenario: From the card', async () => {
    const person = userEvent.setup();
    owning(tee);
    renderApp(`/wardrobe/${tee.id}`);

    await person.click(await screen.findByRole('link', { name: uk.fit.open }));

    const figure = within(await fittingScreen()).getByRole('figure', { name: uk.outfits.doll });
    expect(within(figure).getByRole('img', { name: 'Grey tee' })).toBeInTheDocument();
  });

  it('Scenario: Nothing to fit', async () => {
    const bag = anItem({
      id: 'bag',
      slot: 'accessory',
      type: 'bag',
      cutoutUrl: 'https://s.test/b.webp',
    });
    const uncut = anItem({
      id: 'uncut',
      slot: 'top',
      type: 'blouse',
      photoUrl: 'https://s.test/u.jpg',
    });

    for (const item of [bag, uncut]) {
      owning(item);
      const { unmount } = renderApp(`/wardrobe/${item.id}`);

      expect(await screen.findByText(uk.item.makeOutfit)).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: uk.fit.open })).not.toBeInTheDocument();
      unmount();
    }
  });

  it('Scenario: Moved, sized and saved', async () => {
    const person = userEvent.setup();
    const sent = owning(tee);
    renderApp(`/wardrobe/${tee.id}/fit`);

    (await stage()).focus();
    await person.keyboard('{ArrowRight}');
    fireEvent.change(screen.getByRole('slider', { name: uk.fit.size }), {
      target: { value: '1.3' },
    });
    await person.click(screen.getByRole('button', { name: uk.fit.save }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toEqual({
      dollFit: { x: 0.02, y: 0, scale: 1.3, rotation: 0 },
      bodyMarks: null,
    });
    expect(await screen.findByText(uk.fit.saved)).toBeInTheDocument();
  });

  it('moves further with Shift, and never past its limits', async () => {
    const person = userEvent.setup();
    const sent = owning(tee);
    renderApp(`/wardrobe/${tee.id}/fit`);

    (await stage()).focus();
    await person.keyboard('{Shift>}{ArrowDown}{/Shift}');
    for (let step = 0; step < 60; step += 1) {
      await person.keyboard('{ArrowLeft}');
    }
    await person.click(screen.getByRole('button', { name: uk.fit.save }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toEqual({
      dollFit: { x: -1, y: 0.1, scale: 1, rotation: 0 },
      bodyMarks: null,
    });
  });

  it('shows the item moved as it is moved', async () => {
    const person = userEvent.setup();
    owning(tee);
    renderApp(`/wardrobe/${tee.id}/fit`);
    const picture = within(await fittingScreen()).getByRole('img', { name: 'Grey tee' });
    const before = picture.style.left;

    (await stage()).focus();
    await person.keyboard('{ArrowRight}');

    expect(picture.style.left).not.toBe(before);
  });

  it('Scenario: Back to auto-fit', async () => {
    const person = userEvent.setup();
    const sent = owning({ ...tee, dollFit: { x: 0.2, y: 0.1, scale: 1.4, rotation: 6 } });
    renderApp(`/wardrobe/${tee.id}/fit`);

    await person.click(await screen.findByRole('button', { name: uk.fit.reset }));
    await person.click(screen.getByRole('button', { name: uk.fit.save }));

    await waitFor(() => expect(sent).toEqual([{ dollFit: null, bodyMarks: null }]));
  });

  it('Scenario: A failed save', async () => {
    const person = userEvent.setup();
    owning(tee);
    server.use(http.patch(`${API}/items/${tee.id}`, () => HttpResponse.json({}, { status: 500 })));
    renderApp(`/wardrobe/${tee.id}/fit`);

    await person.click(await screen.findByRole('button', { name: uk.fit.save }));

    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText(uk.fit.saveFailed)).toBeInTheDocument();
  });

  it('leads back to the item', async () => {
    const person = userEvent.setup();
    owning(tee);
    renderApp(`/wardrobe/${tee.id}/fit`);

    await person.click(await screen.findByRole('button', { name: uk.window.back }));

    expect(await screen.findByRole('link', { name: uk.fit.open })).toBeInTheDocument();
  });
});

describe("Requirement: An item's body can be marked", () => {
  const mark = (name: string, percent: number) =>
    fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(percent) } });

  it('Scenario: Marked and saved', async () => {
    const person = userEvent.setup();
    const sent = owning(tee);
    renderApp(`/wardrobe/${tee.id}/fit`);
    await fittingScreen();

    mark(uk.fit.leftMark, 30);
    mark(uk.fit.rightMark, 70);
    await person.click(screen.getByRole('button', { name: uk.fit.save }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toEqual({ dollFit: null, bodyMarks: { left: 0.3, right: 0.7 } });
  });

  it('Scenario: The doll follows the marks', async () => {
    owning(tee);
    renderApp(`/wardrobe/${tee.id}/fit`);
    const figure = within(await fittingScreen()).getByRole('figure', { name: uk.outfits.doll });
    const width = () => Number.parseFloat(within(figure).getByRole('img').style.width);
    const before = width();

    mark(uk.fit.leftMark, 35);
    mark(uk.fit.rightMark, 65);

    expect(width()).toBeGreaterThan(before);
  });

  it('keeps the marks in order and apart', async () => {
    owning(tee);
    renderApp(`/wardrobe/${tee.id}/fit`);
    await fittingScreen();

    mark(uk.fit.rightMark, 40);
    mark(uk.fit.leftMark, 90);

    expect(screen.getByRole('slider', { name: uk.fit.leftMark })).toHaveValue('30');
  });

  it('Scenario: Marks cleared', async () => {
    const person = userEvent.setup();
    const sent = owning({ ...tee, bodyMarks: { left: 0.3, right: 0.7 } });
    renderApp(`/wardrobe/${tee.id}/fit`);

    await person.click(await screen.findByRole('button', { name: uk.fit.clearMarks }));
    await person.click(screen.getByRole('button', { name: uk.fit.save }));

    await waitFor(() => expect(sent).toEqual([{ dollFit: null, bodyMarks: null }]));
  });

  it('Scenario: Shoes', async () => {
    const boots = anItem({
      id: 'boots',
      name: 'Boots',
      slot: 'shoes',
      type: 'boots',
      cutoutUrl: 'https://s.test/boots.webp',
    });
    owning(boots);
    renderApp(`/wardrobe/${boots.id}/fit`);

    expect(await screen.findByRole('slider', { name: uk.fit.size })).toBeInTheDocument();
    expect(screen.queryByRole('slider', { name: uk.fit.leftMark })).not.toBeInTheDocument();
  });
});
