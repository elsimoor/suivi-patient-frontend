import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

export interface MouthDetectionResult {
  detected: boolean;
  centered: boolean;
  closeEnough: boolean;
  locked: boolean;
  status: 'loading' | 'unavailable' | 'none' | 'move_closer' | 'center' | 'locked';
  hint: string;
  mouthCenter?: { x: number; y: number };
  mouthWidthRatio?: number;
}

// Key outer lip landmarks from MediaPipe FaceMesh (468 points)
const LIP_LEFT = 61;
const LIP_RIGHT = 291;
const LIP_TOP = 0;
const LIP_BOTTOM = 17;

let landmarkerInstance: FaceLandmarker | null = null;
let initPromise: Promise<FaceLandmarker | null> | null = null;

export async function getMouthLandmarker(): Promise<FaceLandmarker | null> {
  if (landmarkerInstance) return landmarkerInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
      );
      const landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
      landmarkerInstance = landmarker;
      return landmarker;
    } catch {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
        );
        const landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numFaces: 1,
        });
        landmarkerInstance = landmarker;
        return landmarker;
      } catch {
        return null;
      }
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

export function analyzeMouthFrame(
  landmarker: FaceLandmarker,
  video: HTMLVideoElement,
  timestampMs: number,
  zoom: number = 1
): MouthDetectionResult {
  try {
    const result = landmarker.detectForVideo(video, timestampMs);
    const landmarks = result.faceLandmarks?.[0];

    if (!landmarks || landmarks.length < 300) {
      return {
        detected: false,
        centered: false,
        closeEnough: false,
        locked: false,
        status: 'none',
        hint: 'Show your face & mouth',
      };
    }

    const left = landmarks[LIP_LEFT];
    const right = landmarks[LIP_RIGHT];
    const top = landmarks[LIP_TOP];
    const bottom = landmarks[LIP_BOTTOM];

    const centerX = (left.x + right.x) / 2;
    const centerY = (top.y + bottom.y) / 2;
    const mouthWidth = Math.hypot(right.x - left.x, right.y - left.y);
    const effectiveWidth = mouthWidth * zoom;

    const centered = Math.abs(centerX - 0.5) < 0.16 && Math.abs(centerY - 0.52) < 0.2;
    const closeEnough = effectiveWidth >= 0.14;

    if (!closeEnough) {
      return {
        detected: true,
        centered,
        closeEnough: false,
        locked: false,
        status: 'move_closer',
        hint: 'Move closer or zoom in',
        mouthCenter: { x: centerX, y: centerY },
        mouthWidthRatio: effectiveWidth,
      };
    }

    if (!centered) {
      return {
        detected: true,
        centered: false,
        closeEnough: true,
        locked: false,
        status: 'center',
        hint: 'Center mouth in guide',
        mouthCenter: { x: centerX, y: centerY },
        mouthWidthRatio: effectiveWidth,
      };
    }

    return {
      detected: true,
      centered: true,
      closeEnough: true,
      locked: true,
      status: 'locked',
      hint: 'Mouth locked ✓',
      mouthCenter: { x: centerX, y: centerY },
      mouthWidthRatio: effectiveWidth,
    };
  } catch {
    return {
      detected: false,
      centered: false,
      closeEnough: false,
      locked: false,
      status: 'none',
      hint: 'Align mouth inside guide',
    };
  }
}
