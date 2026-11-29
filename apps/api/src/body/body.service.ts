import { DOLL_BASES } from '@closet/core';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { BodyView } from './body.interfaces.js';
import type { BodyRequest } from './requests/body.request.js';

/**
 * A person's measurements for a mannequin of their own. Every read and write is the
 * caller's: there is no route to anybody else's, and nothing else in the API includes it.
 */
@Injectable()
export class BodyService {
  constructor(private readonly prisma: PrismaService) {}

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
    };
  }

  /** Replaces the profile whole: a field not sent is cleared, as a form that left it empty means. */
  async replace(userId: string, request: BodyRequest): Promise<BodyView> {
    const data = {
      heightCm: request.heightCm ?? null,
      bustCm: request.bustCm ?? null,
      waistCm: request.waistCm ?? null,
      hipsCm: request.hipsCm ?? null,
      shoulderCm: request.shoulderCm ?? null,
      inseamCm: request.inseamCm ?? null,
      skinTone: request.skinTone?.toLowerCase() ?? null,
      dollBase: request.dollBase,
    };

    await this.prisma.bodyProfile.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });

    return this.read(userId);
  }
}
