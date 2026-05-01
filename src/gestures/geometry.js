import { LIP_LANDMARKS, PALM_LANDMARKS } from '../utils/constants.js';

export function distance2D(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function getLipCenter(faceResult) {
  const landmarks = faceResult?.faceLandmarks?.[0];
  if (!landmarks) return null;

  let sx = 0, sy = 0, sz = 0;
  for (const i of LIP_LANDMARKS) {
    const p = landmarks[i];
    sx += p.x; sy += p.y; sz += p.z;
  }
  const n = LIP_LANDMARKS.length;
  return { x: sx / n, y: sy / n, z: sz / n };
}

export function getLipBoundingBox(faceResult) {
  const landmarks = faceResult?.faceLandmarks?.[0];
  if (!landmarks) return null;

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const i of LIP_LANDMARKS) {
    const p = landmarks[i];
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

export function getPalmCenter(landmarks) {
  let sx = 0, sy = 0, sz = 0;
  for (const i of PALM_LANDMARKS) {
    const p = landmarks[i];
    sx += p.x; sy += p.y; sz += p.z;
  }
  const n = PALM_LANDMARKS.length;
  return { x: sx / n, y: sy / n, z: sz / n };
}

export function getHandBoundingBox(landmarks) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of landmarks) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

export function bboxOverlap(a, b) {
  return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY);
}

/**
 * Cek apakah telapak menghadap titik target.
 * Cross-product order tergantung handedness anatomis (label MediaPipe).
 */
export function isPalmFacingTarget(landmarks, target, mpHandedness) {
  const wrist = landmarks[0];
  const idx5 = landmarks[5];
  const idx17 = landmarks[17];

  const ax = idx5.x - wrist.x,  ay = idx5.y - wrist.y,  az = idx5.z - wrist.z;
  const bx = idx17.x - wrist.x, by = idx17.y - wrist.y, bz = idx17.z - wrist.z;

  let nx, ny, nz;
  if (mpHandedness === 'Left') {
    // B × A
    nx = by * az - bz * ay;
    ny = bz * ax - bx * az;
    nz = bx * ay - by * ax;
  } else {
    // A × B
    nx = ay * bz - az * by;
    ny = az * bx - ax * bz;
    nz = ax * by - ay * bx;
  }

  const palm = getPalmCenter(landmarks);
  const dx = target.x - palm.x;
  const dy = target.y - palm.y;
  const dz = target.z - palm.z;

  const dot = nx * dx + ny * dy + nz * dz;
  return dot > 0;
}

/**
 * Cek apakah telapak vertikal (menghadap samping, jari ke atas/depan).
 */
export function isPalmVertical(landmarks) {
  const wrist = landmarks[0];
  const idx5 = landmarks[5];
  const idx17 = landmarks[17];
  const middleTip = landmarks[12];

  const ax = idx5.x - wrist.x,  ay = idx5.y - wrist.y,  az = idx5.z - wrist.z;
  const bx = idx17.x - wrist.x, by = idx17.y - wrist.y, bz = idx17.z - wrist.z;

  const nx = ay * bz - az * by;
  const ny = az * bx - ax * bz;

  return Math.abs(nx) > Math.abs(ny) && middleTip.y < wrist.y;
}

/**
 * Iterator semua tangan dari hasil HandLandmarker.
 * Yield { index, handedness, landmarks }.
 */
export function* iterHands(handResult) {
  if (!handResult?.landmarks?.length) return;
  for (let i = 0; i < handResult.landmarks.length; i++) {
    yield {
      index: i,
      handedness: handResult.handedness?.[i]?.[0]?.categoryName ?? `hand_${i}`,
      landmarks: handResult.landmarks[i],
    };
  }
}
