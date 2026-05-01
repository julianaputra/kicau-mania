import { useCallback, useRef, useState } from 'react';
import { STATE_DEBOUNCE_MS } from '../utils/constants.js';

/**
 * State machine: IDLE → MOUTH_COVERED → BOTH_ACTIVE.
 * Hanya update React state saat transisi penting agar tidak re-render tiap frame.
 * Debounce 300ms sebelum kembali ke IDLE supaya media tidak flicker.
 */
export function useGestureState() {
  const [state, setState] = useState('IDLE');
  const stateRef = useRef('IDLE');
  const inactiveSinceRef = useRef(null);

  const update = useCallback(({ mouthCovered, hompimpaActive, now }) => {
    const bothActive = mouthCovered && hompimpaActive;
    const current = stateRef.current;

    if (bothActive) {
      inactiveSinceRef.current = null;
      if (current !== 'BOTH_ACTIVE') {
        stateRef.current = 'BOTH_ACTIVE';
        setState('BOTH_ACTIVE');
      }
      return;
    }

    if (mouthCovered) {
      inactiveSinceRef.current = null;
      if (current !== 'BOTH_ACTIVE' && current !== 'MOUTH_COVERED') {
        stateRef.current = 'MOUTH_COVERED';
        setState('MOUTH_COVERED');
      } else if (current === 'BOTH_ACTIVE') {
        // sudah aktif, tunggu debounce sebelum turun
        if (inactiveSinceRef.current == null) inactiveSinceRef.current = now;
        if (now - inactiveSinceRef.current >= STATE_DEBOUNCE_MS) {
          stateRef.current = 'MOUTH_COVERED';
          setState('MOUTH_COVERED');
          inactiveSinceRef.current = null;
        }
      }
      return;
    }

    // Tidak ada gestur
    if (current === 'IDLE') return;
    if (inactiveSinceRef.current == null) inactiveSinceRef.current = now;
    if (now - inactiveSinceRef.current >= STATE_DEBOUNCE_MS) {
      stateRef.current = 'IDLE';
      setState('IDLE');
      inactiveSinceRef.current = null;
    }
  }, []);

  return { state, update };
}
