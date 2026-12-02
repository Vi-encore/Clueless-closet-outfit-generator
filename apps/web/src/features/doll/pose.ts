import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import type { PoseLandmark } from './doll.interfaces';
import { POSE_MODEL, POSE_WASM } from './doll.constants';

/** The model, made once per page and only when first asked for. */
let landmarker: Promise<PoseLandmarker> | null = null;

function loaded(): Promise<PoseLandmarker> {
  landmarker ??= (async () => {
    // Imported here, not at the top: the library and its model are a few megabytes that
    // only the base photo needs.
    const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
    const files = await FilesetResolver.forVisionTasks(POSE_WASM);

    return PoseLandmarker.createFromOptions(files, {
      // The processor rather than the graphics card: one photo is quick either way, and a
      // phone's graphics card is where this model most often fails to start.
      baseOptions: { modelAssetPath: POSE_MODEL, delegate: 'CPU' },
      runningMode: 'IMAGE',
      numPoses: 1,
    });
  })();

  return landmarker;
}

/**
 * The 33 landmarks of the one person on the picture, as shares of its width and height, or
 * null when nobody was found or the model could not be loaded. A failure is not kept, so
 * the next photo tries again; the person then sets the lines by hand.
 */
export async function detectPose(image: HTMLCanvasElement): Promise<PoseLandmark[] | null> {
  try {
    const result = (await loaded()).detect(image);
    const first = result.landmarks[0];

    return first === undefined ? null : first.map(({ x, y }) => ({ x, y }));
  } catch {
    landmarker = null;
    return null;
  }
}
