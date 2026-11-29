/**
 * What a service asks for the time. "Today" decides which days of the diary are memories
 * and which items have gone unworn, and a test cannot wait a year for either, so the clock
 * is a provider a test replaces.
 */
export const CLOCK = Symbol('CLOCK');
