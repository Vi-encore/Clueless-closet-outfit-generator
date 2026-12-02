import { anchorsSchema, DOLL_BASES } from '@closet/core';
import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, type BodyProfile } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { keyFor, ownerOf } from '../storage/keys.js';
import type { UploadTarget } from '../storage/storage.interfaces.js';
import { StorageService } from '../storage/storage.service.js';
import type { BodyPhotoView, BodyView } from './body.interfaces.js';
import type { BodyRequest } from './requests/body.request.js';

/**
 * A person's measurements and base photo for a doll of their own. Every read and write is
 * the caller's: there is no route to anybody else's, and nothing else in the API includes it.
 */
@Injectable()
export class BodyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /** The profile, or every field empty on the default base when nothing was saved yet. */
  async read(userId: string): Promise<BodyView> {
    const row = await this.prisma.bodyProfile.findUnique({ where: { userId } });

    return {
      heightCm: row?.heightCm ?? null,
      bustCm: row?.bustCm ?? null,
      waistCm: row?.waistCm ?? null,
      hipsCm: row?.hipsCm ?? null,
      shoulderCm: row?.shoulderCm ?? null,
      inseamCm: row?.inseamCm ?? null,
      skinTone: row?.skinTone ?? null,
      // Read back through the vocabulary rather than cast: a column is only as typed as
      // what wrote it.
      dollBase: DOLL_BASES.find((base) => base === row?.dollBase) ?? 'default',
      photo: row === null ? null : await this.photoOf(row),
    };
  }

  /** Somewhere to put a base photo, under a key that names the caller. */
  photoUrl(userId: string, contentType: string): Promise<UploadTarget> {
    return this.storage.uploadUrl(keyFor('body', userId, contentType), contentType);
  }

  /**
   * Replaces the profile whole: a field not sent is cleared, as a form that left it empty
   * means, the photo included. A photo that is no longer the profile's is removed from
   * storage after the row is written, never before, as an item's replaced photo is.
   */
  async replace(userId: string, request: BodyRequest): Promise<BodyView> {
    const photo = request.photo ?? null;

    if (photo !== null && ownerOf('body', photo.key) !== userId) {
      throw new BadRequestException('That photo key was not issued to you');
    }

    const before = await this.prisma.bodyProfile.findUnique({
      where: { userId },
      select: { photoKey: true },
    });
    const data = {
      heightCm: request.heightCm ?? null,
      bustCm: request.bustCm ?? null,
      waistCm: request.waistCm ?? null,
      hipsCm: request.hipsCm ?? null,
      shoulderCm: request.shoulderCm ?? null,
      inseamCm: request.inseamCm ?? null,
      skinTone: request.skinTone?.toLowerCase() ?? null,
      dollBase: request.dollBase,
      photoKey: photo?.key ?? null,
      photoWidth: photo?.width ?? null,
      photoHeight: photo?.height ?? null,
      photoAnchors: photo?.anchors ?? Prisma.DbNull,
      photoRotation: photo?.rotation ?? 0,
    };

    await this.prisma.bodyProfile.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });

    const old = before?.photoKey ?? null;

    if (old !== null && old !== data.photoKey) {
      await this.storage.remove(old);
    }

    return this.read(userId);
  }

  /** The stored photo with a link, or null when any part of it is missing or malformed. */
  private async photoOf(row: BodyProfile): Promise<BodyPhotoView | null> {
    const anchors = anchorsSchema.safeParse(row.photoAnchors);

    if (row.photoKey === null || row.photoWidth === null || row.photoHeight === null) {
      return null;
    }

    if (!anchors.success) {
      return null;
    }

    return {
      key: row.photoKey,
      url: await this.storage.viewUrl(row.photoKey),
      width: row.photoWidth,
      height: row.photoHeight,
      anchors: anchors.data,
      rotation: row.photoRotation,
    };
  }
}
