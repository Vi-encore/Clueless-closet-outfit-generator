import { request } from '../../shared/api/client';
import type { BodyProfile } from './doll.interfaces';

export function getBody(): Promise<BodyProfile> {
  return request<BodyProfile>('/body');
}

/** Replaces the whole profile: a measurement sent as null is cleared. */
export function saveBody(profile: BodyProfile): Promise<BodyProfile> {
  return request<BodyProfile>('/body', { method: 'PUT', body: profile });
}
