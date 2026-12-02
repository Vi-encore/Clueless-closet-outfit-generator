import { MANNEQUIN } from './mannequin';
import { encode } from '../../shared/photo/encode';
import { cutOut, readPhoto } from '../../shared/photo/prepare';
import { anchorsFromPose, centredOnMidline } from './anchors-from-pose';
import type { TakenPhoto } from './doll.interfaces';
import { detectPose } from './pose';

/** A canvas of `width` x `height`, with its 2D context, or an error where there is none. */
function canvasOf(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');

  if (context === null) {
    throw new Error('This browser cannot draw a photo');
  }

  return { canvas, context };
}

/**
 * A full-length photo made into a doll base: read and turned upright, its background cut
 * out (when the `photoCutout` flag allows), the body's lines found on it over white, and
 * padded so the body's middle is in the middle. Nothing leaves the browser here.
 */
export async function takeBasePhoto(file: File, cutout: boolean): Promise<TakenPhoto> {
  const { image } = await readPhoto(file);

  try {
    const cut = cutout ? await cutOut(image) : await encode(image, 'cutout');
    const picture = await createImageBitmap(cut);

    try {
      const white = canvasOf(picture.width, picture.height);
      white.context.fillStyle = 'white';
      white.context.fillRect(0, 0, picture.width, picture.height);
      white.context.drawImage(picture, 0, 0);

      const landmarks = await detectPose(white.canvas);
      const { anchors, midline } = anchorsFromPose(landmarks);
      const centred = centredOnMidline(anchors, midline, picture.width);
      const padded = canvasOf(centred.width, picture.height);
      padded.context.drawImage(picture, centred.padLeft, 0);

      const blob = await encode(padded.canvas, 'cutout');
      // Read back, not computed: the encoder may have made it smaller.
      const sized = await createImageBitmap(blob);
      const { width, height } = sized;
      sized.close();

      return {
        blob,
        url: URL.createObjectURL(blob),
        width,
        height,
        anchors: centred.anchors,
        found: landmarks !== null && anchors !== MANNEQUIN.anchors,
      };
    } finally {
      picture.close();
    }
  } finally {
    image.close();
  }
}
