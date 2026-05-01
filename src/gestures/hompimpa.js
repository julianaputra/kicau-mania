import { iterHands } from './geometry.js';
import {
  HOMPIMPA_WINDOW_MS,
  HOMPIMPA_MIN_RANGE,
  HOMPIMPA_MIN_VELOCITY,
} from '../utils/constants.js';

/**
 * Trigger jika tangan kedua benar-benar bergerak — bukan jitter MediaPipe.
 * Syarat (kedua-duanya):
 * 1. Rentang horizontal dalam window ≥ HOMPIMPA_MIN_RANGE (di atas noise floor)
 * 2. Kecepatan horizontal rata-rata ≥ HOMPIMPA_MIN_VELOCITY
 *
 * Tanpa cek pose, tanpa cek arah — fokus ke "ada gerakan beneran".
 */
export function createHompimpaDetector() {
  const histories = new Map(); // key (handedness) -> [{ t, x }]

  function reset() {
    histories.clear();
  }

  function evaluate(history) {
    if (history.length < 4) return false;

    let minX = Infinity, maxX = -Infinity;
    let pathLength = 0;
    for (let i = 0; i < history.length; i++) {
      const x = history[i].x;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (i > 0) pathLength += Math.abs(x - history[i - 1].x);
    }

    const range = maxX - minX;
    const totalDt = (history[history.length - 1].t - history[0].t) / 1000;
    const avgVelocity = totalDt > 0 ? pathLength / totalDt : 0;

    return range >= HOMPIMPA_MIN_RANGE && avgVelocity >= HOMPIMPA_MIN_VELOCITY;
  }

  function detect(handResult, now, excludeIndex = -1) {
    const seen = new Set();
    let triggered = false;

    for (const hand of iterHands(handResult)) {
      if (hand.index === excludeIndex) continue;

      const key = hand.handedness;
      let history = histories.get(key);
      if (!history) {
        history = [];
        histories.set(key, history);
      }

      history.push({ t: now, x: hand.landmarks[0].x });

      while (history.length && now - history[0].t > HOMPIMPA_WINDOW_MS) {
        history.shift();
      }

      seen.add(key);
      if (evaluate(history)) triggered = true;
    }

    for (const key of histories.keys()) {
      if (!seen.has(key)) histories.delete(key);
    }

    return triggered;
  }

  return { detect, reset };
}
