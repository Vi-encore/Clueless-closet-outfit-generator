import { Global, Module } from '@nestjs/common';
import { CLOCK } from './clock.constants.js';

/**
 * One clock for every service that needs "now", global like Prisma and storage: the diary
 * and the statistics each had a copy of their own, and the tests replaced each separately.
 */
@Global()
@Module({
  providers: [{ provide: CLOCK, useValue: () => new Date() }],
  exports: [CLOCK],
})
export class ClockModule {}
