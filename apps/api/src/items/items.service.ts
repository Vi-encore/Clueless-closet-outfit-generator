import { itemTagsSchema, type ArchiveReason } from '@closet/core';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { FriendsService } from '../friends/friends.service.js';
import { Prisma, type Item } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { keyFor, ownerOf } from '../storage/keys.js';
import { StorageService } from '../storage/storage.service.js';
import { pageArgs, toPage } from '../pagination.js';
import { type PageQuery } from '../pagination.constants.js';
import { UsersService } from '../users/users.service.js';
import { validationException } from '../validation/validation-exception.js';
import { fitOf } from './fit-of.js';
import { marksOf } from './marks-of.js';
import { tagsOf } from './tags-of.js';
import type { CreateItemRequest } from './requests/create-item.request.js';
import type { ListItemsQuery } from './requests/list-items.query.js';
import type { UpdateItemRequest } from './requests/update-item.request.js';
import type { Page } from '../pagination.interfaces.js';
import type { ItemView } from './items.interfaces.js';
import type { UploadTarget } from '../storage/storage.interfaces.js';

@Injectable()
export class ItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly friends: FriendsService,
    private readonly storage: StorageService,
    private readonly users: UsersService,
  ) {}

  /**
   * Adds an item to one person's wardrobe.
   *
   * The owner is a parameter rather than a field of the request, and that is the whole
   * defence: zod strips keys it does not know, so an `ownerId` sent in the body is gone
   * before this method is reached, and this line is the only place the column is set.
   */
  async create(ownerId: string, input: CreateItemRequest): Promise<ItemView> {
    this.assertOwnKey(ownerId, input.photoOriginalKey);
    this.assertOwnKey(ownerId, input.photoCutoutKey);

    return this.withPhoto(await this.prisma.item.create({ data: { ...input, ownerId } }));
  }

  /**
   * Refuses a photo key that was issued to somebody else, or to nobody.
   *
   * The upload URL is handed out before the item exists, so the key leaves
   * through the client and comes back on this request, where it could be any
   * string at all. `ownerOf` answers null for anything that is not a key this
   * API ever made, which fails the comparison exactly as a stolen one does.
   */
  private assertOwnKey(ownerId: string, key: string | undefined): void {
    if (key !== undefined && ownerOf('items', key) !== ownerId) {
      throw new BadRequestException('That photo key was not issued to you');
    }
  }

  /** The row with a link to each of its images, or with null where there is none. */
  private async withPhoto(item: Item): Promise<ItemView> {
    const [photoUrl, cutoutUrl] = await Promise.all([
      item.photoOriginalKey ? this.storage.viewUrl(item.photoOriginalKey) : null,
      item.photoCutoutKey ? this.storage.viewUrl(item.photoCutoutKey) : null,
    ]);

    return {
      ...item,
      dollFit: fitOf(item.dollFit),
      bodyMarks: marksOf(item.bodyMarks),
      photoUrl,
      cutoutUrl,
    };
  }

  /**
   * Rows answered the way the wardrobe answers them, with a link on each. Public for
   * the services that answer with items they read themselves, such as an outfit's.
   */
  views(items: Item[]): Promise<ItemView[]> {
    return this.withPhotos(items);
  }

  private withPhotos(items: Item[]): Promise<ItemView[]> {
    return Promise.all(items.map((item) => this.withPhoto(item)));
  }

  /**
   * A page of rows, with a link on each.
   *
   * The page is cut first and signed afterwards, so the extra row `pageArgs`
   * asked for - the one that only answers "is there more" - is not signed and
   * thrown away.
   */
  private async pageWithPhotos(rows: Item[], limit: number): Promise<Page<ItemView>> {
    const page = toPage(rows, limit);

    return { ...page, items: await this.withPhotos(page.items) };
  }

  /**
   * Somewhere to put a photograph, before there is an item to attach it to.
   *
   * The key names the person asking, which is what stops one being useful to
   * anybody else when it comes back on the request that creates the item.
   */
  uploadUrl(ownerId: string, contentType: string): Promise<UploadTarget> {
    return this.storage.uploadUrl(keyFor('items', ownerId, contentType), contentType);
  }

  /** One person's wardrobe, narrowed by whatever they asked for, one page at a time. */
  async list(ownerId: string, query: ListItemsQuery): Promise<Page<ItemView>> {
    const rows = await this.prisma.item.findMany({
      where: {
        ownerId,
        slot: query.slot,
        status: query.status ?? { not: 'archived' },
      },
      ...pageArgs(query),
    });

    return this.pageWithPhotos(rows, query.limit);
  }

  /**
   * The part of somebody else's wardrobe they have opened to friends.
   *
   * Answers 404 rather than an empty list when the two are not friends. An empty
   * list would confirm that the person exists, which is exactly what somebody
   * working through names should not be able to learn by asking.
   *
   * Blocking needs no mention here: it asks whether the two are friends, and a
   * blocked pair is not.
   */
  async listVisibleTo(
    viewerId: string,
    username: string,
    query: PageQuery,
  ): Promise<Page<ItemView>> {
    const owner = await this.users.findByUsername(username);
    // Your own name works, so a client rendering "somebody's wardrobe" does not meet
    // a 404 on the one person it is certain about.
    const allowed = owner.id === viewerId || (await this.friends.areFriends(viewerId, owner.id));

    if (!allowed) {
      // Before any paging: a stranger must not be able to tell an empty page from
      // a refusal.
      throw new NotFoundException('No such person');
    }

    const rows = await this.prisma.item.findMany({
      where: { ownerId: owner.id, visibility: 'friends', status: { not: 'archived' } },
      ...pageArgs(query),
    });

    return this.pageWithPhotos(rows, query.limit);
  }

  /**
   * One item, if it is theirs.
   *
   * This is also the public face of the ownership check: a caller that holds an id
   * and a user - the chat gateway in step 6, forwarding an item into a conversation -
   * asks this and gets either the item or the same 404 everybody else gets.
   */
  async findOne(ownerId: string, id: string): Promise<ItemView> {
    return this.withPhoto(await this.ownedOrNotFound(ownerId, id));
  }

  /**
   * Corrects an item's tags.
   *
   * The pipe has already checked that each field is a legal value on its own; what it
   * could not check is the one rule that needs two fields at once. A patch may carry
   * `type` without `slot`, so the pair is judged here, against the item as it will be
   * rather than as the request describes it.
   */
  async update(ownerId: string, id: string, patch: UpdateItemRequest): Promise<ItemView> {
    const stored = await this.ownedOrNotFound(ownerId, id);

    this.assertOwnKey(ownerId, patch.photoOriginalKey);
    this.assertOwnKey(ownerId, patch.photoCutoutKey);

    const merged = itemTagsSchema.safeParse({ ...tagsOf(stored), ...patch });

    if (!merged.success) {
      // Raised in the pipe's own shape. A client that meets two different formats for
      // the same kind of mistake has to learn both, and will get one of them wrong.
      throw validationException(merged.error.issues);
    }

    // `patch` holds only the keys that were sent, so everything else is left alone. A fit
    // and body marks are made for one picture and are wrong for another, so a new cut-out
    // clears each unless the same patch sets it; JSON null is written as the database's.
    const { dollFit, bodyMarks, ...tags } = patch;
    const newCutout =
      patch.photoCutoutKey !== undefined && patch.photoCutoutKey !== stored.photoCutoutKey;
    const forPicture = <T>(sent: T | null | undefined) =>
      sent === undefined && newCutout ? null : sent;
    const json = <T>(value: T | null | undefined) =>
      value === undefined ? undefined : (value ?? Prisma.DbNull);
    const updated = await this.prisma.item.update({
      where: { id },
      data: {
        ...tags,
        dollFit: json(forPicture(dollFit)),
        bodyMarks: json(forPicture(bodyMarks)),
      },
    });

    if (stored.photoOriginalKey && stored.photoOriginalKey !== updated.photoOriginalKey) {
      // After the row is written, never before. A delete that succeeded ahead of
      // a write that then failed would destroy a photograph the item is still
      // pointing at. `remove` logs and swallows its own failures: by this line
      // the item is already correct, and an orphaned object costs a fraction of
      // a cent, while an error here would tell somebody their edit failed when
      // it did not.
      await this.storage.remove(stored.photoOriginalKey);
    }

    // The cut-out by the same rule, and for the same reasons.
    if (stored.photoCutoutKey && stored.photoCutoutKey !== updated.photoCutoutKey) {
      await this.storage.remove(stored.photoCutoutKey);
    }

    return this.withPhoto(updated);
  }

  /**
   * Takes an item out of the wardrobe without taking it out of the database.
   *
   * Outfit history and statistics keep pointing at items long after their owner has
   * stopped wearing them, so `DELETE` is a change of status rather than a row going
   * away. Real deletion is an explicit act that does not exist yet.
   */
  async archive(ownerId: string, id: string, reason?: ArchiveReason): Promise<ItemView> {
    const stored = await this.ownedOrNotFound(ownerId, id);

    if (stored.status === 'archived') {
      // Already where the request wanted it. Archiving states something about the
      // world rather than recording an event, so a client retrying a request whose
      // answer it never saw is right, not wrong - and the moment the item actually
      // left the wardrobe is the first one, which the history cares about.
      return this.withPhoto(stored);
    }

    const archived = await this.prisma.item.update({
      where: { id },
      data: { status: 'archived', archivedAt: new Date(), archivedReason: reason ?? null },
    });

    return this.withPhoto(archived);
  }

  /**
   * Puts an archived item back in the wardrobe, forgetting when and why it left.
   *
   * Idempotent for the same reason archiving is: it states where the item is, so an
   * item already in the wardrobe is answered as it is, untouched, and a retry whose
   * first answer was lost is not an error.
   */
  async restore(ownerId: string, id: string): Promise<ItemView> {
    const stored = await this.ownedOrNotFound(ownerId, id);

    if (stored.status !== 'archived') {
      return this.withPhoto(stored);
    }

    const restored = await this.prisma.item.update({
      where: { id },
      data: { status: 'available', archivedAt: null, archivedReason: null },
    });

    return this.withPhoto(restored);
  }

  /**
   * The single query that answers "does this exist" and "is it theirs" at once.
   *
   * Nothing here may fetch an item by id alone. Asking the two questions separately
   * is how an IDOR bug is born: the second one gets forgotten in one method, or
   * written slightly differently in the next.
   */
  private async ownedOrNotFound(ownerId: string, id: string): Promise<Item> {
    const item = await this.prisma.item.findFirst({ where: { id, ownerId } });

    if (!item) {
      // Not 403. That would confirm the id belongs to somebody, which is the one
      // thing worth withholding from whoever is working through guesses.
      throw new NotFoundException('No such item');
    }

    return item;
  }
}
