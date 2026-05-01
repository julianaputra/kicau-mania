import {
  distance2D,
  getLipCenter,
  getLipBoundingBox,
  getPalmCenter,
  getHandBoundingBox,
  bboxOverlap,
  iterHands,
} from './geometry.js';
import { MOUTH_COVER_THRESHOLD, LIP_BBOX_PAD } from '../utils/constants.js';

/**
 * Versi paling longgar.
 * Trigger jika tangan dekat ke mulut (jarak < threshold) ATAU bbox tangan
 * menyentuh area bibir yang sudah di-pad besar.
 */
export function findMouthCoveringHand(faceResult, handResult) {
  const lipCenter = getLipCenter(faceResult);
  const lipBox = getLipBoundingBox(faceResult);
  if (!lipCenter || !lipBox) return null;

  const paddedLipBox = {
    minX: lipBox.minX - LIP_BBOX_PAD,
    minY: lipBox.minY - LIP_BBOX_PAD,
    maxX: lipBox.maxX + LIP_BBOX_PAD,
    maxY: lipBox.maxY + LIP_BBOX_PAD,
  };

  for (const hand of iterHands(handResult)) {
    const palmCenter = getPalmCenter(hand.landmarks);
    const dist = distance2D(palmCenter, lipCenter);
    const handBox = getHandBoundingBox(hand.landmarks);

    // Pakai OR — salah satu condition true sudah cukup
    if (dist < MOUTH_COVER_THRESHOLD || bboxOverlap(handBox, paddedLipBox)) {
      return hand;
    }
  }
  return null;
}

export function isMouthCovered(faceResult, handResult) {
  return findMouthCoveringHand(faceResult, handResult) !== null;
}
