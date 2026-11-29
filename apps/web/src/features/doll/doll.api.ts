import { ApiError } from '../../shared/api/api-error';
import { request } from '../../shared/api/client';
import type { BodyProfile, PhotoTarget } from './doll.interfaces';

export function getBody(): Promise<BodyProfile> {
  return request<BodyProfile>('/body');
}

/** Replaces the whole profile: a measurement sent as null is cleared. */
export function saveBody(profile: BodyProfile): Promise<BodyProfile> {
  return request<BodyProfile>('/body', { method: 'PUT', body: profile });
}

/**
 * Puts a base photo where the API said, and returns its key. Plain `fetch`, as for an
 * item's photo: storage is not our API, and no credentials of ours may reach it.
 */
export async function uploadBasePhoto(photo: Blob): Promise<string> {
  const { key, url } = await request<PhotoTarget>('/body/photo-url', {
    method: 'POST',
    body: { contentType: photo.type },
  });
  const answer = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': photo.type },
    credentials: 'omit',
    body: photo,
  });

  if (!answer.ok) {
    throw new ApiError(answer.status);
  }

  return key;
}
