import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

export interface MouthBox {
  x: number; // normalized 0..1 left edge
  y: number; // normalized 0..1 top edge
  width: number; // normalized 0..1 width
  height: number; // normalized 0..1 height
  centerX: number; // normalized 0..1 center X
  centerY: number; // normalized 0..1 center Y
}

export interface MouthDetectionResult {
  detected: boolean;
  centered: boolean;
  closeEnough: boolean;
  locked: boolean;
  status: 'loading' | 'unavailable' | 'none' | 'move_closer' | 'center' | 'locked';
  hint: string;
  mouthCenter?: { x: number; y: number };
  mouthWidthRatio?: number;
  mouthBox?: MouthBox;
}

// Key outer lip landmarks from MediaPipe FaceMesh (468 points)
const LIP_LEFT = 61;
const LIP_RIGHT = 291;
const LIP_TOP = 0;
const LIP_BOTTOM = 17;

let landmarkerInstance: FaceLandmarker | null = null;
let initPromise: Promise<FaceLandmarker | null> | null = null;
let imageLandmarkerInstance: FaceLandmarker | null = null;
let imageInitPromise: Promise<FaceLandmarker | null> | null = null;

function computeMouthBox(landmarks: { x: number; y: number }[]): MouthBox {
  const left = landmarks[LIP_LEFT];
  const right = landmarks[LIP_RIGHT];
  const top = landmarks[LIP_TOP];
  const bottom = landmarks[LIP_BOTTOM];

  const minX = Math.min(left.x, right.x);
  const maxX = Math.max(left.x, right.x);
  const minY = Math.min(top.y, bottom.y);
  const maxY = Math.max(top.y, bottom.y);

  const rawW = Math.max(0.08, maxX - minX);
  const rawH = Math.max(0.05, maxY - minY);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  // Clinical framing padding around lips/teeth/gums
  const boxW = Math.min(1, Math.max(rawW * 2.1, rawH * 2.6));
  const boxH = Math.min(1, Math.max(rawH * 2.6, boxW * 0.72));

  const x = Math.max(0, Math.min(1 - boxW, centerX - boxW / 2));
  const y = Math.max(0, Math.min(1 - boxH, centerY - boxH / 2));

  return { x, y, width: boxW, height: boxH, centerX, centerY };
}

export async function getMouthImageLandmarker(): Promise<FaceLandmarker | null> {
  if (imageLandmarkerInstance) return imageLandmarkerInstance;
  if (imageInitPromise) return imageInitPromise;

  imageInitPromise = (async () => {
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
        runningMode: 'IMAGE',
        numFaces: 1,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
      imageLandmarkerInstance = landmarker;
      return landmarker;
    } catch {
      return null;
    } finally {
      imageInitPromise = null;
    }
  })();

  return imageInitPromise;
}

export interface MouthFocusResult {
  box: MouthBox | null;
  croppedDataUrl: string | null;
  reason: 'detected' | 'no_face' | 'cors_or_load' | 'unavailable';
}

export function toCorsSafeImageUrl(rawUrl: string): string {
  if (!rawUrl || rawUrl.startsWith('data:') || rawUrl.startsWith('blob:') || rawUrl.startsWith('/')) {
    return rawUrl;
  }
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'firebasestorage.googleapis.com' ||
      host === 'storage.googleapis.com' ||
      host.endsWith('.firebasestorage.app') ||
      host === 'suivi-patient-backend.vercel.app'
    ) {
      return `/api/media-proxy?url=${encodeURIComponent(rawUrl)}`;
    }
  } catch {
    // leave as-is
  }
  return rawUrl;
}

export async function detectMouthFocus(imageUrl: string): Promise<MouthFocusResult> {
  if (!imageUrl) return { box: null, croppedDataUrl: null, reason: 'cors_or_load' };
  const landmarker = await getMouthImageLandmarker();
  if (!landmarker) return { box: null, croppedDataUrl: null, reason: 'unavailable' };

  const safeUrl = toCorsSafeImageUrl(imageUrl);

  return new Promise<MouthFocusResult>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const result = landmarker.detect(img);
        const landmarks = result.faceLandmarks?.[0];
        if (!landmarks || landmarks.length < 300) {
          resolve({ box: null, croppedDataUrl: null, reason: 'no_face' });
          return;
        }
        const box = computeMouthBox(landmarks);

        // Render a clean pixel-accurate cropped image onto a canvas (eliminates CSS object-contain offset bugs!)
        let croppedDataUrl: string | null = null;
        try {
          const natW = img.naturalWidth || img.width;
          const natH = img.naturalHeight || img.height;
          if (natW > 0 && natH > 0) {
            const sx = Math.max(0, Math.round(box.x * natW));
            const sy = Math.max(0, Math.round(box.y * natH));
            const sw = Math.max(1, Math.min(natW - sx, Math.round(box.width * natW)));
            const sh = Math.max(1, Math.min(natH - sy, Math.round(box.height * natH)));
            const canvas = document.createElement('canvas');
            const outW = Math.min(1024, Math.max(480, sw));
            const outH = Math.max(1, Math.round(outW * (sh / sw)));
            canvas.width = outW;
            canvas.height = outH;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
              croppedDataUrl = canvas.toDataURL('image/jpeg', 0.92);
            }
          }
        } catch {
          // Canvas tainted or failed — fall back to box metadata
        }

        resolve({ box, croppedDataUrl, reason: 'detected' });
      } catch {
        resolve({ box: null, croppedDataUrl: null, reason: 'no_face' });
      }
    };
    img.onerror = () => resolve({ box: null, croppedDataUrl: null, reason: 'cors_or_load' });
    img.src = safeUrl;
  });
}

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
    const mouthBox = computeMouthBox(landmarks);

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
        mouthBox,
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
        mouthBox,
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
      mouthBox,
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
