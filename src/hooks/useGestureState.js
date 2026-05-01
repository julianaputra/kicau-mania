import { useCallback, useRef, useState } from 'react';

/**
 * State machine: IDLE → MOUTH_COVERED → BOTH_ACTIVE.
 *
 * Tidak ada debounce — perubahan state instan:
 * - Jika kedua gestur terdeteksi → langsung BOTH_ACTIVE (GIF + audio menyala)
 * - Jika salah satu hilang → langsung turun (GIF + audio mati)
 *
 * Hanya update React state saat transisi berubah (bukan tiap frame)
 * untuk hindari re-render berlebihan.
 */
export function useGestureState() {
  const [state, setState] = useState('IDLE');
  const stateRef = useRef('IDLE');

  const update = useCallback(({ mouthCovered, hompimpaActive }) => {
    let next;
    if (mouthCovered && hompimpaActive) next = 'BOTH_ACTIVE';
    else if (mouthCovered) next = 'MOUTH_COVERED';
    else next = 'IDLE';

    if (stateRef.current !== next) {
      stateRef.current = next;
      setState(next);
    }
  }, []);

  return { state, update };
}
