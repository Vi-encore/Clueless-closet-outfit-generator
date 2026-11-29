import type { ArchiveReason, ItemColor, Visibility } from '@closet/core';
import { ApiError } from '../../shared/api/api-error';
import { request } from '../../shared/api/client';
import type { Page } from '../../shared/api/api.interfaces';
import type { Fitting, Item, NewItem, UploadTarget } from './wardrobe.interfaces';
import type { ItemQuery, FriendItemQuery } from './wardrobe.interfaces';

/** Fewer than the API's default: every one of these is a whole photograph on a phone. */
const PAGE_SIZE = 24;

export function listItems({ slot, status, cursor }: ItemQuery): Promise<Page<Item>> {
  const query = new URLSearchParams({ limit: String(PAGE_SIZE) });

  if (slot !== undefined) {
    query.set('slot', slot);
  }

  if (status !== undefined) {
    query.set('status', status);
  }

  if (cursor !== undefined) {
    query.set('cursor', cursor);
  }

  return request<Page<Item>>(`/items?${query.toString()}`);
}

/** Only what they marked for friends: the API has no way to ask for the rest. */
export function listFriendItems({ username, cursor }: FriendItemQuery): Promise<Page<Item>> {
  const query = new URLSearchParams({ limit: String(PAGE_SIZE) });

  if (cursor !== undefined) {
    query.set('cursor', cursor);
  }

  return request<Page<Item>>(`/users/${encodeURIComponent(username)}/items?${query.toString()}`);
}

export function findItem(id: string): Promise<Item> {
  return request<Item>(`/items/${id}`);
}

export function setVisibility(id: string, visibility: Visibility): Promise<Item> {
  return request<Item>(`/items/${id}`, { method: 'PATCH', body: { visibility } });
}

/** The item's colours as the person set them; an empty list leaves it with none. */
export function setColors(id: string, colors: readonly ItemColor[]): Promise<Item> {
  return request<Item>(`/items/${id}`, { method: 'PATCH', body: { colors } });
}

/** The item's own fit on the doll and the marks of its body; null clears either. */
export function setFitting(id: string, fitting: Fitting): Promise<Item> {
  return request<Item>(`/items/${id}`, { method: 'PATCH', body: fitting });
}

/** `DELETE` is what a client means and archiving is what happens: nothing is destroyed. */
export function archiveItem(id: string, reason: ArchiveReason): Promise<Item> {
  return request<Item>(`/items/${id}?reason=${reason}`, { method: 'DELETE' });
}

/** Back from the archive, forgetting when and why it left. */
export function restoreItem(id: string): Promise<Item> {
  return request<Item>(`/items/${id}/restore`, { method: 'POST' });
}

/**
 * Puts a file where the API said, and returns the key that names it.
 *
 * Plain `fetch` rather than `request`: this is not our API, a 401 from it is not an
 * expired token, and the access token must never reach storage. No credentials of any
 * kind go with it, since the URL carries its own authorisation.
 */
async function uploadPhoto(photo: Blob): Promise<string> {
  const { key, url } = await request<UploadTarget>('/items/upload-url', {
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

/** A new cut-out for a saved item, uploaded first; the API removes the one it replaces. */
export async function replaceCutout(id: string, cutout: Blob): Promise<Item> {
  const photoCutoutKey = await uploadPhoto(cutout);

  return request<Item>(`/items/${id}`, { method: 'PATCH', body: { photoCutoutKey } });
}

/**
 * Adds an item, its images first.
 *
 * In that order on purpose. The other way round leaves an item pointing at something
 * that may never arrive, while this way round the worst case is a file nothing points
 * at: storage wasted, rather than data wrong. One after the other rather than together,
 * so that a refused original does not leave a cut-out behind it as well.
 */
export async function createItem({
  slot,
  type,
  name,
  original,
  cutout,
  tags,
}: NewItem): Promise<Item> {
  const photoOriginalKey = await uploadPhoto(original);
  const photoCutoutKey = cutout === null ? null : await uploadPhoto(cutout);
  const trimmed = name.trim();

  return request<Item>('/items', {
    method: 'POST',
    body: {
      slot,
      type,
      photoOriginalKey,
      ...(photoCutoutKey === null ? {} : { photoCutoutKey }),
      ...(trimmed === '' ? {} : { name: trimmed }),
      ...tags,
    },
  });
}
