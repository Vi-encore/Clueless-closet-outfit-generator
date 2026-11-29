import type { TestingModuleBuilder } from '@nestjs/testing';
import { CLOCK } from '../src/clock/clock.constants.js';
import type { StoppedClock } from './test.interfaces.js';

/**
 * A clock that stands still at `start` until a test moves it, for every suite whose
 * scenarios depend on "today". `prepare` goes to `createDatabaseApp`; `reset` belongs in a
 * `beforeEach`, so that a scenario that moved the clock does not move the next one's.
 */
export function stoppedClock(start: Date): StoppedClock {
  let now = start;

  return {
    prepare: (builder: TestingModuleBuilder) => builder.overrideProvider(CLOCK).useValue(() => now),
    moveTo: (moment: Date) => {
      now = moment;
    },
    reset: () => {
      now = start;
    },
  };
}
