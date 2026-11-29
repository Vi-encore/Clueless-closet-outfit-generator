import { vi } from 'vitest';

/**
 * Today, as the client sees it, stopped at `moment` for one test. Only `Date` is faked, so
 * Testing Library's waits keep their real timers. setup.ts puts the real clock back after
 * every test, so a test never has to remember to.
 */
export function stopTimeAt(moment: Date): void {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(moment);
}
