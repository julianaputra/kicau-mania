import {
  distance2D,
  getLipCenter,
  getLipBoundingBox,
  getPalmCenter,
  iterHands,
} from './geometry.js';
import { MOUTH_COVER_THRESHOLD, LIP_BBOX_PAD } from '../utils/constants.js';

/**
 * Trigger jika palm center benar-benar berada di atas area bibir.
 * Pakai 2 syarat AND:
 * 1. Palm center ada DI DALAM padded lip bbox (containment, bukan overlap)
 * 2. Jarak palm-center → lip-center < threshold (extra safety)
 *
 * Tangan yang dekat wajah tapi tidak menutup mulut tidak akan trigger
 * karena palm center tidak akan masuk ke area kecil bibir.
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
    const palm = getPalmCenter(hand.landmarks);

    // Syarat 1: palm center di dalam area bibir (di-pad sedikit)
    const insideBox =
      palm.x >= paddedLipBox.minX &&
      palm.x <= paddedLipBox.maxX &&
      palm.y >= paddedLipBox.minY &&
      palm.y <= paddedLipBox.maxY;
    if (!insideBox) continue;

    // Syarat 2: jarak palm ke lip center cukup dekat
    if (distance2D(palm, lipCenter) >= MOUTH_COVER_THRESHOLD) continue;

    return hand;
  }
  return null;
}

export function isMouthCovered(faceResult, handResult) {
  return findMouthCoveringHand(faceResult, handResult) !== null;
}
