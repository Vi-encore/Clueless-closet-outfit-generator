import { FLAG_DEFAULTS, type ColorFamily } from '@closet/core';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render as draw, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { aBodyProfile, anItem, anOutfit, signedIn } from '../../../test/api-fixtures';
import { renderApp } from '../../../test/render-app';
import { API, server } from '../../../test/server';
import { createQueryClient } from '../../shared/api/query-client';
import { autoFit } from './auto-fit';
import type { BodyProfile } from './doll.interfaces';
import { DOLL_SIDE_ROOM } from './doll.constants';
import { positioned } from './doll.utils';
import { MANNEQUIN } from './mannequin';
import { mannequinFrom } from './mannequin-from';
import { uk } from '../../shared/i18n/uk';
import { Doll } from './doll';
import { DollFigure } from './doll-figure';
import { takeBasePhoto } from './take-base-photo';

// The cut-out and the pose model need a real browser; what they hand back is stated here.
vi.mock('./take-base-photo', () => ({ takeBasePhoto: vi.fn() }));

/** A doll on its own, with the cache it reads the person's base from. */
const render = (ui: ReactElement) =>
  draw(ui, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
    ),
  });

const coat = anItem({
  id: 'coat',
  name: 'Coat',
  slot: 'outerwear',
  type: 'coat',
  cutoutUrl: 'https://s.test/coat.webp',
});
const blouse = anItem({
  id: 'blouse',
  name: 'Blouse',
  slot: 'top',
  type: 'blouse',
  cutoutUrl: 'https://s.test/blouse.webp',
});
const jeans = anItem({
  id: 'jeans',
  name: 'Jeans',
  slot: 'bottom',
  type: 'jeans',
  cutoutUrl: 'https://s.test/jeans.webp',
});
const boots = anItem({
  id: 'boots',
  name: 'Boots',
  slot: 'shoes',
  type: 'boots',
  cutoutUrl: 'https://s.test/boots.webp',
});

describe('Requirement: The doll wears the outfit', () => {
  it('Scenario: Proportions are kept', () => {
    render(<Doll items={[blouse, jeans]} />);

    const image = screen.getByRole('img', { name: 'Blouse' });

    expect(image.style.width).not.toBe('');
    expect(image.style.left).not.toBe('');
    expect(image.style.top).not.toBe('');
    expect(image.style.height).toBe('');
  });

  it('Scenario: Layers', () => {
    render(<Doll items={[coat, blouse, jeans, boots]} />);

    const depth = (name: string) => Number(screen.getByRole('img', { name }).style.zIndex);

    expect(depth('Jeans')).toBeLessThan(depth('Blouse'));
    expect(depth('Blouse')).toBeLessThan(depth('Coat'));
    expect(depth('Coat')).toBeLessThan(depth('Boots'));
  });

  it('Scenario: No cut-out', () => {
    const photographed = anItem({
      id: 'skirt',
      name: 'Skirt',
      slot: 'bottom',
      type: 'skirt',
      photoUrl: 'https://s.test/skirt.webp',
    });

    render(<Doll items={[blouse, photographed]} />);

    const doll = screen.getByRole('figure', { name: uk.outfits.doll });
    const beside = screen.getByRole('list', { name: uk.outfits.notOnDoll });
    expect(within(beside).getByRole('img', { name: 'Skirt' })).toBeTruthy();
    expect(within(doll).queryByRole('img', { name: 'Skirt' })).toBeNull();
    expect(within(doll).getByRole('img', { name: 'Blouse' })).toBeTruthy();
  });
});

describe('Requirement: Outerwear can be taken off the doll', () => {
  it('Scenario: Taking the coat off', async () => {
    const person = userEvent.setup();
    render(<Doll items={[coat, blouse, jeans]} />);
    const checkbox = screen.getByRole('checkbox', { name: uk.outfits.showOuterwear });
    expect(checkbox).toBeChecked();

    await person.click(checkbox);

    expect(screen.queryByRole('img', { name: 'Coat' })).toBeNull();
    expect(screen.getByRole('img', { name: 'Blouse' })).toBeInTheDocument();
  });

  it('Scenario: Putting it back', async () => {
    const person = userEvent.setup();
    render(<Doll items={[coat, blouse, jeans]} />);
    const checkbox = screen.getByRole('checkbox', { name: uk.outfits.showOuterwear });

    await person.click(checkbox);
    await person.click(checkbox);

    expect(screen.getByRole('img', { name: 'Coat' })).toBeInTheDocument();
  });

  it('Scenario: No outerwear, no checkbox', () => {
    render(<Doll items={[blouse, jeans]} />);

    expect(screen.queryByRole('checkbox', { name: uk.outfits.showOuterwear })).toBeNull();
  });
});

const colored = (item: typeof blouse, hex: string, family: ColorFamily) => ({
  ...item,
  colors: [{ family, hex, share: 0.9 }],
});

describe('Requirement: The doll stands on a backdrop its outfit shows against', () => {
  const backdrop = () =>
    screen.getByRole('figure', { name: uk.outfits.doll }).getAttribute('data-backdrop');

  it('Scenario: A white top on a dark backdrop', () => {
    render(<Doll items={[colored(blouse, '#f8f8f6', 'white'), jeans]} />);

    expect(backdrop()).toBe('dark');
  });

  it('Scenario: Black clothes on a light backdrop', () => {
    render(
      <Doll items={[colored(blouse, '#111111', 'black'), colored(jeans, '#1a1a1a', 'black')]} />,
    );

    expect(backdrop()).toBe('light');
  });

  it('Scenario: No colours known', () => {
    render(<Doll items={[blouse, jeans]} />);

    expect(backdrop()).toBe('light');
  });
});

describe('Requirement: The mannequin can be hidden', () => {
  // The choice outlives a render on purpose; it must not outlive a test.
  afterEach(() => {
    window.localStorage.clear();
  });

  const mannequin = () =>
    screen.getByRole('figure', { name: uk.outfits.doll }).querySelector('svg');

  it('Scenario: Hiding the mannequin', async () => {
    const person = userEvent.setup();
    render(<Doll items={[blouse, jeans]} />);
    const top = screen.getByRole('img', { name: 'Blouse' });
    const placed = { left: top.style.left, top: top.style.top, width: top.style.width };
    expect(mannequin()).not.toBeNull();

    await person.click(screen.getByRole('checkbox', { name: uk.outfits.showMannequin }));

    expect(mannequin()).toBeNull();
    const after = screen.getByRole('img', { name: 'Blouse' });
    expect({ left: after.style.left, top: after.style.top, width: after.style.width }).toEqual(
      placed,
    );
  });

  it('Scenario: The choice is remembered', async () => {
    const person = userEvent.setup();
    const { unmount } = render(<Doll items={[blouse, jeans]} />);
    await person.click(screen.getByRole('checkbox', { name: uk.outfits.showMannequin }));
    unmount();

    render(<DollFigure items={[blouse]} />);

    expect(mannequin()).toBeNull();
  });

  it('is shown by default, and comes back when ticked', async () => {
    const person = userEvent.setup();
    render(<Doll items={[blouse, jeans]} />);
    const checkbox = screen.getByRole('checkbox', { name: uk.outfits.showMannequin });
    expect(checkbox).toBeChecked();

    await person.click(checkbox);
    await person.click(checkbox);

    expect(mannequin()).not.toBeNull();
  });
});

/** Signed in, with `profile` saved; what the screen sends is kept in the answer. */
function theBodyIs(profile: BodyProfile) {
  const sent: unknown[] = [];
  signedIn();
  server.use(
    http.get(`${API}/body`, () => HttpResponse.json(profile)),
    http.put(`${API}/body`, async ({ request }) => {
      const body = await request.json();
      sent.push(body);
      return HttpResponse.json(body);
    }),
  );
  return sent;
}

const myDoll = () => screen.findByRole('region', { name: uk.doll.title });

/** The outline the preview draws. */
const outline = async () => {
  const figure = await within(await myDoll()).findByRole('figure', { name: uk.outfits.doll });
  return figure.querySelector('path')?.getAttribute('d');
};

const number = (key: keyof typeof uk.doll.measures) =>
  screen.findByRole('spinbutton', { name: uk.doll.measures[key] });

describe(`Requirement: "${uk.doll.title}" is reached from the desktop`, () => {
  it('Scenario: The shortcut', async () => {
    const person = userEvent.setup();
    theBodyIs(aBodyProfile({ heightCm: 170 }));
    renderApp('/');

    await person.click(await screen.findByRole('link', { name: uk.doll.title }));

    expect(await myDoll()).toBeInTheDocument();
    await waitFor(async () => expect(await number('heightCm')).toHaveValue(170));
  });

  it('Scenario: Back to the desktop', async () => {
    const person = userEvent.setup();
    theBodyIs(aBodyProfile());
    renderApp('/doll');

    await person.click(await screen.findByRole('button', { name: uk.window.back }));

    expect(await screen.findByRole('region', { name: uk.desktop.title })).toBeInTheDocument();
  });
});

describe('Requirement: Measurements change the preview as they are entered', () => {
  it('Scenario: The preview follows the slider', async () => {
    const sent = theBodyIs(aBodyProfile({ dollBase: 'measured', hipsCm: 98 }));
    renderApp('/doll');
    await waitFor(async () => expect(await number('hipsCm')).toHaveValue(98));
    const before = await outline();

    fireEvent.change(screen.getByRole('slider', { name: uk.doll.measures.hipsCm }), {
      target: { value: '130' },
    });

    expect(await number('hipsCm')).toHaveValue(130);
    expect(await outline()).not.toBe(before);
    expect(sent).toEqual([]);
  });

  it('Scenario: A measurement left empty', async () => {
    const person = userEvent.setup();
    theBodyIs(aBodyProfile({ hipsCm: 98 }));
    renderApp('/doll');
    await waitFor(async () => expect(await number('hipsCm')).toHaveValue(98));

    await person.click(
      screen.getByRole('button', { name: uk.doll.clear(uk.doll.measures.hipsCm) }),
    );

    expect(await number('hipsCm')).toHaveValue(null);
  });

  it('Scenario: A number past its limit is not taken', async () => {
    const person = userEvent.setup();
    theBodyIs(aBodyProfile());
    renderApp('/doll');

    await person.type(await number('heightCm'), '300');

    expect(screen.getByRole('button', { name: uk.doll.save })).toBeDisabled();
    expect(await number('heightCm')).toBeInvalid();

    await person.clear(await number('heightCm'));
    await person.type(await number('heightCm'), '170');

    expect(screen.getByRole('button', { name: uk.doll.save })).toBeEnabled();
  });
});

describe('Requirement: The profile is saved', () => {
  it('Scenario: Saved', async () => {
    const person = userEvent.setup();
    const sent = theBodyIs(aBodyProfile());
    renderApp('/doll');

    await person.type(await number('heightCm'), '168');
    await person.type(await number('hipsCm'), '98');
    await person.click(screen.getByRole('radio', { name: uk.doll.bases.measured }));
    await person.click(screen.getByRole('button', { name: uk.doll.save }));

    await waitFor(() =>
      expect(sent).toEqual([aBodyProfile({ heightCm: 168, hipsCm: 98, dollBase: 'measured' })]),
    );
    expect(await screen.findByText(uk.doll.saved)).toBeInTheDocument();
  });

  it('Scenario: A skin tone is saved with it', async () => {
    const person = userEvent.setup();
    const sent = theBodyIs(aBodyProfile());
    renderApp('/doll');

    await person.click(await screen.findByRole('radio', { name: uk.doll.tones.medium }));
    await person.click(screen.getByRole('button', { name: uk.doll.save }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ skinTone: expect.stringMatching(/^#[0-9a-f]{6}$/) });
  });

  it('Scenario: A failed save', async () => {
    const person = userEvent.setup();
    theBodyIs(aBodyProfile());
    server.use(http.put(`${API}/body`, () => HttpResponse.json({}, { status: 500 })));
    renderApp('/doll');

    await person.click(await screen.findByRole('button', { name: uk.doll.save }));

    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText(uk.doll.saveFailed)).toBeInTheDocument();
  });
});

/** Signed in, with `profile` saved, looking at an outfit of a blouse and jeans. */
async function anOutfitOn(profile: BodyProfile) {
  signedIn();
  const outfit = anOutfit({ id: 'outfit-1', items: [blouse, jeans] });
  server.use(
    http.get(`${API}/body`, () => HttpResponse.json(profile)),
    http.get(`${API}/outfits/${outfit.id}`, () => HttpResponse.json(outfit)),
  );
  renderApp(`/outfits/${outfit.id}`);
  return screen.findByRole('figure', { name: uk.outfits.doll });
}

/** Where an image stands, as its style says. */
const standing = (image: HTMLElement) => ({
  left: image.style.left,
  top: image.style.top,
  width: image.style.width,
});

describe('Requirement: Every doll stands on the chosen base', () => {
  it('Scenario: The outfit on the measured mannequin', async () => {
    const profile = aBodyProfile({ dollBase: 'measured', hipsCm: 110 });
    const measured = mannequinFrom(profile);
    const figure = await anOutfitOn(profile);

    await waitFor(() =>
      expect(figure.querySelector('path')?.getAttribute('d')).toBe(measured.body),
    );
    const bottom = autoFit(jeans, measured.anchors);
    if (bottom === null) {
      throw new Error('a bottom has a place');
    }
    const { left, top, width } = positioned(bottom);
    expect(standing(within(figure).getByRole('img', { name: 'Jeans' }))).toEqual({
      left,
      top,
      width,
    });
  });

  it('Scenario: The standard mannequin by default', async () => {
    const figure = await anOutfitOn(aBodyProfile({ hipsCm: 110 }));

    // Measurements alone change nothing: the standard base is still the chosen one.
    await waitFor(() =>
      expect(figure.querySelector('path')?.getAttribute('d')).toBe(MANNEQUIN.body),
    );
  });

  it('Scenario: The skin tone', async () => {
    const figure = await anOutfitOn(aBodyProfile({ skinTone: '#c99466' }));

    await waitFor(() =>
      expect(figure.querySelector('path')?.style.fill).toBe('rgb(201, 148, 102)'),
    );
  });

  it('Scenario: The outfit on the photo', async () => {
    const photo = {
      key: 'body/me/base.webp',
      url: 'https://storage.test/base.webp',
      width: 600,
      height: 1400,
      rotation: 4,
      anchors: {
        shoulderY: 0.25,
        shoulderWidth: 0.4,
        waistY: 0.45,
        hipWidth: 0.38,
        ankleY: 0.9,
        feetWidth: 0.3,
      },
    };
    const figure = await anOutfitOn(
      aBodyProfile({ dollBase: 'photo', photo, skinTone: '#c99466' }),
    );

    await waitFor(() =>
      expect(figure.querySelector('image')?.getAttribute('href')).toBe(photo.url),
    );
    expect(figure.querySelector('image')?.getAttribute('transform')).toBe('rotate(4 300 700)');
    // The photo is the figure: no drawn mannequin, and no skin tone over it.
    expect(figure.querySelector('path')).toBeNull();
    expect(within(figure).getByRole('img', { name: 'Blouse' }).style.top).toBe('25%');
    expect((figure.querySelector('.doll-frame') as HTMLElement).style.aspectRatio).toBe(
      '600 / 1400',
    );
  });
});

describe('A picture wider than the doll', () => {
  it('keeps its own width and is cut at the frame, rather than squeezed into it', () => {
    render(<DollFigure items={[{ ...blouse, dollFit: { x: 0, y: 0, scale: 4, rotation: 0 } }]} />);

    // The stylesheet's `img { max-width: 100% }` would squeeze it back to the frame's width
    // and leave its left edge where it was, pushing the item off to one side.
    expect(screen.getByRole('img', { name: 'Blouse' })).toHaveClass('max-w-none');
    expect(screen.getByRole('figure', { name: uk.outfits.doll })).toHaveClass('overflow-hidden');
  });

  it('sets only its backdrop colour, so the pattern from the stylesheet shows over it', () => {
    render(<DollFigure items={[blouse]} />);

    const figure = screen.getByRole('figure', { name: uk.outfits.doll });

    expect(figure.style.backgroundColor).not.toBe('');
    // A `background` shorthand would set the image to none and hide the pattern.
    expect(figure.style.backgroundImage).toBe('');
  });

  it('leaves room on each side of the doll for sleeves spread out', () => {
    render(<DollFigure items={[blouse]} />);

    const figure = screen.getByRole('figure', { name: uk.outfits.doll });

    expect(figure.style.paddingInline).toBe(DOLL_SIDE_ROOM);
    // The items are still placed in the doll's own frame, inside that room.
    expect(screen.getByRole('img', { name: 'Blouse' }).parentElement).not.toBe(figure);
  });
});

const STANDING = {
  shoulderY: 0.2,
  shoulderWidth: 0.36,
  waistY: 0.42,
  hipWidth: 0.34,
  ankleY: 0.88,
  feetWidth: 0.3,
};

const UPLOAD = 'https://storage.test/upload/base';

/**
 * Signed in with `profile`, a base photo ready to be taken, and storage that takes it.
 * What reaches the API and storage is kept in the answer.
 */
function readyForAPhoto(profile: BodyProfile) {
  const sent = theBodyIs(profile);
  const asked: string[] = [];
  const stored: string[] = [];
  vi.mocked(takeBasePhoto).mockResolvedValue({
    blob: new Blob(['me, standing'], { type: 'image/webp' }),
    url: 'blob:me',
    width: 600,
    height: 1400,
    anchors: STANDING,
    found: true,
  });
  server.use(
    http.post(`${API}/body/photo-url`, () => {
      asked.push('photo-url');
      return HttpResponse.json({ key: 'body/me/base.webp', url: UPLOAD });
    }),
    http.put(UPLOAD, async ({ request }) => {
      stored.push(await request.text());
      return new HttpResponse(null, { status: 200 });
    }),
  );
  return { sent, asked, stored };
}

const aPhoto = () => new File(['bytes'], 'me.jpg', { type: 'image/jpeg' });

describe(`Requirement: A base photo is taken on "${uk.doll.title}"`, () => {
  it('Scenario: Taken and saved', async () => {
    const person = userEvent.setup();
    const { sent, stored } = readyForAPhoto(aBodyProfile());
    renderApp('/doll');

    await person.click(await screen.findByRole('radio', { name: uk.doll.bases.photo }));
    expect(screen.getByText(uk.doll.photoTips)).toBeInTheDocument();
    await person.upload(screen.getByLabelText(uk.doll.gallery), aPhoto());
    expect(await screen.findByRole('button', { name: uk.doll.markers.waist })).toBeInTheDocument();
    await person.click(screen.getByRole('button', { name: uk.doll.save }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(stored).toEqual(['me, standing']);
    expect(sent[0]).toMatchObject({
      dollBase: 'photo',
      photo: { key: 'body/me/base.webp', width: 600, height: 1400, anchors: STANDING },
    });
  });

  it('Scenario: A marker moved', async () => {
    const person = userEvent.setup();
    const { sent } = readyForAPhoto(aBodyProfile());
    renderApp('/doll');

    await person.click(await screen.findByRole('radio', { name: uk.doll.bases.photo }));
    await person.upload(screen.getByLabelText(uk.doll.gallery), aPhoto());
    (await screen.findByRole('button', { name: uk.doll.markers.waist })).focus();
    await person.keyboard('{ArrowDown}');
    await person.click(screen.getByRole('button', { name: uk.doll.save }));

    await waitFor(() => expect(sent).toHaveLength(1));
    const saved = sent[0] as BodyProfile;
    expect(saved.photo?.anchors.waistY).toBeGreaterThan(STANDING.waistY);
  });

  it('says so when no pose was found, and still offers the markers', async () => {
    const person = userEvent.setup();
    readyForAPhoto(aBodyProfile());
    vi.mocked(takeBasePhoto).mockResolvedValue({
      blob: new Blob(['me'], { type: 'image/webp' }),
      url: 'blob:me',
      width: 600,
      height: 1400,
      anchors: STANDING,
      found: false,
    });
    renderApp('/doll');

    await person.click(await screen.findByRole('radio', { name: uk.doll.bases.photo }));
    await person.upload(screen.getByLabelText(uk.doll.gallery), aPhoto());

    expect(await screen.findByText(uk.doll.noPose)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: uk.doll.markers.shoulders })).toBeInTheDocument();
  });

  it('does not save the photo base before there is a photo', async () => {
    const person = userEvent.setup();
    readyForAPhoto(aBodyProfile());
    renderApp('/doll');

    await person.click(await screen.findByRole('radio', { name: uk.doll.bases.photo }));

    expect(screen.getByRole('button', { name: uk.doll.save })).toBeDisabled();
  });

  it('keeps a saved photo without sending it again, with its lines as moved', async () => {
    const person = userEvent.setup();
    const saved = {
      key: 'body/me/saved.webp',
      url: 'https://storage.test/saved.webp',
      width: 600,
      height: 1400,
      anchors: STANDING,
      rotation: 0,
    };
    const { sent, asked } = readyForAPhoto(aBodyProfile({ dollBase: 'photo', photo: saved }));
    renderApp('/doll');

    (await screen.findByRole('button', { name: uk.doll.markers.shoulders })).focus();
    await person.keyboard('{ArrowRight}');
    await person.click(screen.getByRole('button', { name: uk.doll.save }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(asked).toEqual([]);
    const body = sent[0] as BodyProfile;
    expect(body.photo?.key).toBe(saved.key);
    expect(body.photo?.anchors.shoulderWidth).toBeGreaterThan(STANDING.shoulderWidth);
  });

  it('Scenario: Straightened', async () => {
    const person = userEvent.setup();
    const { sent, stored } = readyForAPhoto(aBodyProfile());
    renderApp('/doll');

    await person.click(await screen.findByRole('radio', { name: uk.doll.bases.photo }));
    await person.upload(screen.getByLabelText(uk.doll.gallery), aPhoto());
    fireEvent.change(await screen.findByRole('slider', { name: uk.doll.turn }), {
      target: { value: '3' },
    });
    expect(screen.getByRole('img', { name: uk.doll.photoAlt }).style.transform).toBe(
      'rotate(3deg)',
    );
    await person.click(screen.getByRole('button', { name: uk.doll.save }));

    await waitFor(() => expect(sent).toHaveLength(1));
    // The picture goes as it was taken; the turn goes with it, and every doll applies it.
    expect(stored).toEqual(['me, standing']);
    expect((sent[0] as BodyProfile).photo?.rotation).toBe(3);
  });

  it('turns a saved photo too, without sending it again', async () => {
    const person = userEvent.setup();
    const { sent, asked } = readyForAPhoto(
      aBodyProfile({
        dollBase: 'photo',
        photo: {
          key: 'body/me/saved.webp',
          url: 'https://storage.test/saved.webp',
          width: 600,
          height: 1400,
          anchors: STANDING,
          rotation: 0,
        },
      }),
    );
    renderApp('/doll');

    fireEvent.change(await screen.findByRole('slider', { name: uk.doll.turn }), {
      target: { value: '-2' },
    });
    await person.click(screen.getByRole('button', { name: uk.doll.save }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(asked).toEqual([]);
    expect((sent[0] as BodyProfile).photo?.rotation).toBe(-2);
  });

  it('moves the hips apart from the waist, and the waist without the hips', async () => {
    const person = userEvent.setup();
    const { sent } = readyForAPhoto(aBodyProfile());
    renderApp('/doll');

    await person.click(await screen.findByRole('radio', { name: uk.doll.bases.photo }));
    await person.upload(screen.getByLabelText(uk.doll.gallery), aPhoto());
    (await screen.findByRole('button', { name: uk.doll.markers.hips })).focus();
    await person.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    screen.getByRole('button', { name: uk.doll.markers.waist }).focus();
    await person.keyboard('{ArrowUp}');
    await person.click(screen.getByRole('button', { name: uk.doll.save }));

    await waitFor(() => expect(sent).toHaveLength(1));
    const anchors = (sent[0] as BodyProfile).photo?.anchors;
    expect(anchors?.waistY).toBeLessThan(STANDING.waistY);
    // The hips started a little below the waist and went down on their own.
    expect(anchors?.hipY ?? 0).toBeGreaterThan(STANDING.waistY + 0.06);
  });

  it('says what the line in hand is for, and names every line', async () => {
    const person = userEvent.setup();
    readyForAPhoto(aBodyProfile());
    renderApp('/doll');

    await person.click(await screen.findByRole('radio', { name: uk.doll.bases.photo }));
    await person.upload(screen.getByLabelText(uk.doll.gallery), aPhoto());
    await person.click(await screen.findByRole('button', { name: uk.doll.markers.waist }));

    expect(await screen.findByText(uk.doll.markerHints.waist)).toBeInTheDocument();
    for (const name of Object.values(uk.doll.markers)) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });

  it('marks the line being moved', async () => {
    const person = userEvent.setup();
    readyForAPhoto(aBodyProfile());
    renderApp('/doll');

    await person.click(await screen.findByRole('radio', { name: uk.doll.bases.photo }));
    await person.upload(screen.getByLabelText(uk.doll.gallery), aPhoto());
    const waist = await screen.findByRole('button', { name: uk.doll.markers.waist });
    await person.click(waist);

    await waitFor(() => expect(waist).toHaveAttribute('data-active', 'true'));
    expect(screen.getByRole('button', { name: uk.doll.markers.hips })).toHaveAttribute(
      'data-active',
      'false',
    );
  });

  it('Scenario: The flag off', async () => {
    theBodyIs(aBodyProfile());
    server.use(
      http.get(`${API}/flags`, () => HttpResponse.json({ ...FLAG_DEFAULTS, photoDollBase: false })),
    );
    renderApp('/doll');

    expect(await screen.findByRole('radio', { name: uk.doll.bases.measured })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('radio', { name: uk.doll.bases.photo })).not.toBeInTheDocument(),
    );
  });
});
