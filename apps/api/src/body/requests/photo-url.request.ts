import { PHOTO_CONTENT_TYPES } from '@closet/core';
import { z } from 'zod';

/** What `POST /body/photo-url` accepts: the same image types as an item's photo. */
export const bodyPhotoUrlRequestSchema = z.object({
  contentType: z.enum(PHOTO_CONTENT_TYPES),
});

export type BodyPhotoUrlRequest = z.infer<typeof bodyPhotoUrlRequestSchema>;
