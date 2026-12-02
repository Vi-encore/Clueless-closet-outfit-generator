import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { StorageService } from '../src/storage/storage.service.js';
import { createDatabaseApp } from './create-app.js';
import type { Account, BodyBody, ErrorBody } from './test.interfaces.js';

let app: INestApplication<App>;
let prisma: PrismaService;
let storage: StorageService;

const PASSWORD = 'as if! whatever';

beforeAll(async () => {
  app = await createDatabaseApp();
  prisma = app.get(PrismaService);
  storage = app.get(StorageService);
});

afterAll(async () => {
  await app.close();
});

// Who most scenarios are about, signed up afresh for each: the profile goes with its person.
let cher: Account;

beforeEach(async () => {
  await prisma.user.deleteMany();
  cher = await register('cher');
});

async function register(username: string): Promise<Account> {
  const email = `${username}@example.com`;
  const created = await request(app.getHttpServer())
    .post('/auth/sign-up')
    .send({ email, username, password: PASSWORD });
  const signedIn = await request(app.getHttpServer())
    .post('/auth/sign-in')
    .send({ email, password: PASSWORD });

  return { id: created.body.id, token: signedIn.body.accessToken };
}

function readBody(account: Account) {
  return request(app.getHttpServer()).get('/body').set('Authorization', `Bearer ${account.token}`);
}

function saveBody(account: Account, body: object) {
  return request(app.getHttpServer())
    .put('/body')
    .set('Authorization', `Bearer ${account.token}`)
    .send(body);
}

const NOTHING = {
  heightCm: null,
  bustCm: null,
  waistCm: null,
  hipsCm: null,
  shoulderCm: null,
  inseamCm: null,
  skinTone: null,
  dollBase: 'default',
  photo: null,
};

describe('Requirement: A body profile is read by its owner', () => {
  it('Scenario: Nothing saved yet', async () => {
    const response = await readBody(cher);

    expect(response.status).toBe(200);
    expect(response.body as BodyBody).toEqual(NOTHING);
  });

  it('Scenario: Signing in is required', async () => {
    expect((await request(app.getHttpServer()).get('/body')).status).toBe(401);
  });
});

describe('Requirement: A body profile is replaced by its owner', () => {
  it('Scenario: Measurements are saved', async () => {
    const saved = await saveBody(cher, { heightCm: 168, waistCm: 66, dollBase: 'measured' });

    expect(saved.status).toBe(200);
    expect((await readBody(cher)).body as BodyBody).toEqual({
      ...NOTHING,
      heightCm: 168,
      waistCm: 66,
      dollBase: 'measured',
    });
  });

  it('Scenario: Saving again replaces', async () => {
    await saveBody(cher, { heightCm: 168, waistCm: 66 });

    await saveBody(cher, { heightCm: 170 });

    expect((await readBody(cher)).body as BodyBody).toEqual({ ...NOTHING, heightCm: 170 });
  });

  it('Scenario: A measurement out of range is refused', async () => {
    const response = await saveBody(cher, { heightCm: 400 });

    expect(response.status).toBe(400);
    expect((response.body as ErrorBody).errors?.map(({ path }) => path)).toContain('heightCm');
  });

  it('Scenario: A skin tone that is not a colour is refused', async () => {
    expect((await saveBody(cher, { skinTone: 'beige' })).status).toBe(400);
  });

  it('saves a skin tone that is one', async () => {
    await saveBody(cher, { skinTone: '#e0b89a' });

    expect(((await readBody(cher)).body as BodyBody).skinTone).toBe('#e0b89a');
  });
});

describe('Requirement: A body profile belongs to its owner alone', () => {
  it("Scenario: Another person's profile is not read", async () => {
    const dionne = await register('dionne');
    await saveBody(dionne, { heightCm: 180 });

    expect(((await readBody(cher)).body as BodyBody).heightCm).toBeNull();
  });

  it('Scenario: Deleted with the account', async () => {
    await saveBody(cher, { heightCm: 168 });

    await prisma.user.delete({ where: { id: cher.id } });

    expect(await prisma.bodyProfile.count({ where: { userId: cher.id } })).toBe(0);
  });

  it('is in nothing a friend reads about the person', async () => {
    const dionne = await register('dionne');
    await request(app.getHttpServer())
      .post('/friends/cher')
      .set('Authorization', `Bearer ${dionne.token}`);
    await request(app.getHttpServer())
      .post('/friends/dionne/accept')
      .set('Authorization', `Bearer ${cher.token}`);
    await saveBody(cher, { heightCm: 168, waistCm: 66, skinTone: '#e0b89a' });

    const person = await request(app.getHttpServer())
      .get('/users/cher')
      .set('Authorization', `Bearer ${dionne.token}`);
    const wardrobe = await request(app.getHttpServer())
      .get('/users/cher/items')
      .set('Authorization', `Bearer ${dionne.token}`);

    expect(person.status).toBe(200);
    expect(wardrobe.status).toBe(200);
    for (const answer of [JSON.stringify(person.body), JSON.stringify(wardrobe.body)]) {
      expect(answer).not.toMatch(/heightCm|waistCm|skinTone|#e0b89a/);
    }
  });
});

/** A base photo uploaded to a key the API gave this person, with a file behind it. */
async function uploadedBasePhoto(account: Account, contents = 'a full-length photo') {
  const { body: target } = await request(app.getHttpServer())
    .post('/body/photo-url')
    .set('Authorization', `Bearer ${account.token}`)
    .send({ contentType: 'image/webp' });
  await fetch(target.url, {
    method: 'PUT',
    body: contents,
    headers: { 'content-type': 'image/webp' },
  });

  return target.key as string;
}

const anchors = {
  shoulderY: 0.2,
  shoulderWidth: 0.36,
  waistY: 0.42,
  hipWidth: 0.34,
  ankleY: 0.88,
  feetWidth: 0.3,
};

describe('Requirement: A body profile can hold a base photo', () => {
  it('Scenario: A photo is kept', async () => {
    const key = await uploadedBasePhoto(cher, 'cher, standing');
    expect(key).toMatch(new RegExp(`^body/${cher.id}/`));

    const saved = await saveBody(cher, {
      dollBase: 'photo',
      photo: { key, width: 600, height: 1400, anchors, rotation: 3 },
    });

    expect(saved.status).toBe(200);
    const { photo } = (await readBody(cher)).body as BodyBody;
    expect(photo).toMatchObject({ key, width: 600, height: 1400, anchors, rotation: 3 });
    expect(await (await fetch(photo?.url ?? '')).text()).toBe('cher, standing');
  });

  it("Scenario: Someone else's key", async () => {
    const dionne = await register('dionne');
    const key = await uploadedBasePhoto(dionne);

    const saved = await saveBody(cher, {
      dollBase: 'photo',
      photo: { key, width: 600, height: 1400, anchors },
    });

    expect(saved.status).toBe(400);
  });

  it("refuses an item's key as a base photo", async () => {
    const { body: target } = await request(app.getHttpServer())
      .post('/items/upload-url')
      .set('Authorization', `Bearer ${cher.token}`)
      .send({ contentType: 'image/webp' });

    const saved = await saveBody(cher, {
      photo: { key: target.key, width: 600, height: 1400, anchors },
    });

    expect(saved.status).toBe(400);
  });

  it('keeps a photo straight unless it was turned, and refuses one turned too far', async () => {
    const key = await uploadedBasePhoto(cher);

    await saveBody(cher, { photo: { key, width: 600, height: 1400, anchors } });
    expect(((await readBody(cher)).body as BodyBody).photo?.rotation).toBe(0);

    const tooFar = await saveBody(cher, {
      photo: { key, width: 600, height: 1400, anchors, rotation: 40 },
    });
    expect(tooFar.status).toBe(400);
  });

  it('Scenario: The photo base needs a photo', async () => {
    const saved = await saveBody(cher, { dollBase: 'photo' });

    expect(saved.status).toBe(400);
    expect((saved.body as ErrorBody).errors?.map((error) => error.path)).toContain('dollBase');
  });

  it('Scenario: Anchors out of order', async () => {
    const key = await uploadedBasePhoto(cher);

    const saved = await saveBody(cher, {
      photo: { key, width: 600, height: 1400, anchors: { ...anchors, waistY: 0.1 } },
    });

    expect(saved.status).toBe(400);
  });

  it('Scenario: A photo cleared', async () => {
    const key = await uploadedBasePhoto(cher);
    await saveBody(cher, { dollBase: 'photo', photo: { key, width: 600, height: 1400, anchors } });

    const saved = await saveBody(cher, { dollBase: 'default' });

    expect(saved.status).toBe(200);
    expect(((await readBody(cher)).body as BodyBody).photo).toBeNull();
    expect((await fetch(await storage.viewUrl(key))).status).toBe(404);
  });

  it('removes the old photo when another replaces it, and keeps one saved again', async () => {
    const first = await uploadedBasePhoto(cher, 'the first');
    await saveBody(cher, { photo: { key: first, width: 600, height: 1400, anchors } });
    await saveBody(cher, { photo: { key: first, width: 600, height: 1400, anchors } });
    expect((await fetch(await storage.viewUrl(first))).status).toBe(200);

    const second = await uploadedBasePhoto(cher, 'the second');
    await saveBody(cher, { photo: { key: second, width: 600, height: 1400, anchors } });

    expect((await fetch(await storage.viewUrl(first))).status).toBe(404);
  });
});
