import type { App } from 'supertest/types.js';
import type { INestApplication } from '@nestjs/common';
import type { TestingModuleBuilder } from '@nestjs/testing';
import type { DiaryEntry, Memory } from '../src/diary/diary.interfaces.js';
import type {
  GenerateResponse,
  OutfitView,
  WearLogView,
  WornOutfitView,
} from '../src/outfits/outfits.interfaces.js';
import type { Page } from '../src/pagination.interfaces.js';
import type { StatsView, UnwornItem } from '../src/stats/stats.interfaces.js';
import type { BodyView } from '../src/body/body.interfaces.js';

/** Somebody signed up for a test, and the token that speaks for them. */
export interface Account {
  id: string;
  token: string;
}

export interface Registered {
  id: string;
  accessToken: string;
}

/** Enough of a supertest response to read its cookies. */
export interface WithHeaders {
  headers: Record<string, unknown>;
}

/** One entry of a 400's `errors`, as far as a test reads it. */
export interface FieldError {
  path: string;
}

export interface ErrorBody {
  errors?: FieldError[];
}

export interface ReceivedMessage {
  id: string;
  body: string;
}

export interface WithUsername {
  user: { username: string };
}

export interface WithId {
  id: string;
}

export interface WithType {
  type: string;
}

export interface WithPhotoUrl {
  photoUrl: string | null;
}

export interface UserIdentity {
  email: string;
  username: string;
}

export interface CountRow {
  count: bigint;
}

export interface AnswerRow {
  answer: number;
}

export interface ColumnRow {
  data_type: string;
}

/** An application listening on a real port, and which one. */
export interface SocketApp {
  app: INestApplication<App>;
  port: number;
}

/** A date column read back as Postgres prints it. */
export interface DateRow {
  date: string;
}

/**
 * What a value of the API becomes on the wire: whatever its `toJSON` answers (a `Date` and a
 * Prisma `Decimal` both become strings), each part in turn. The bodies below are the API's own
 * types read through it, so a test reads exactly the shape the code builds, never a copy of it
 * written again by hand.
 */
export type Json<T> = T extends { toJSON(): infer Wire }
  ? Wire
  : T extends readonly (infer Element)[]
    ? Json<Element>[]
    : T extends object
      ? { [Key in keyof T]: Json<T[Key]> }
      : T;

export type OutfitBody = Json<OutfitView>;
export type OutfitPage = Json<Page<OutfitView>>;
export type WornPage = Json<Page<WornOutfitView>>;
export type GenerateBody = Json<GenerateResponse>;
export type WearLogBody = Json<WearLogView>;
export type DiaryEntryBody = Json<DiaryEntry>;
export type MemoryBody = Json<Memory>;
export type StatsBody = Json<StatsView>;
export type UnwornPage = Json<Page<UnwornItem>>;
export type BodyBody = Json<BodyView>;

/** What a test needs to create an item straight in the database. */
export interface ItemSeed {
  slot: string;
  type: string;
  status?: string;
}

/** A signed-in person with a live connection, counting `friends:changed` events. */
export interface Listener extends Account {
  heard: number;
}

/** The time as the API's services see it in a test: still, unless a scenario moves it. */
export interface StoppedClock {
  prepare: (builder: TestingModuleBuilder) => TestingModuleBuilder;
  moveTo: (moment: Date) => void;
  reset: () => void;
}
