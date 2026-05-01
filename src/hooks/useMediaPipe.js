import { useEffect, useRef, useState } from 'react';
import {
  FilesetResolver,
  HandLandmarker,
  FaceLandmarker,
} from '@mediapipe/tasks-vision';
import {
  HAND_MODEL_URL,
  FACE_MODEL_URL,
  WASM_BASE_URL,
} from '../utils/constants.js';

async function createHand(fileset, delegate) {
  return HandLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate },
    runningMode: 'VIDEO',
    numHands: 2,
  });
}

async function createFace(fileset, delegate) {
  return FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate },
    runningMode: 'VIDEO',
    numFaces: 1,
  });
}

export function useMediaPipe() {
  const handRef = useRef(null);
  const faceRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const [delegateUsed, setDelegateUsed] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        console.log('[MediaPipe] resolving fileset from', WASM_BASE_URL);
        const fileset = await FilesetResolver.forVisionTasks(WASM_BASE_URL);
        console.log('[MediaPipe] fileset ready, creating landmarkers...');

        let hand;
        let face;
        let usedDelegate = 'GPU';
        try {
          [hand, face] = await Promise.all([
            createHand(fileset, 'GPU'),
            createFace(fileset, 'GPU'),
          ]);
        } catch (gpuErr) {
          console.warn('[MediaPipe] GPU delegate failed, falling back to CPU', gpuErr);
          usedDelegate = 'CPU';
          [hand, face] = await Promise.all([
            createHand(fileset, 'CPU'),
            createFace(fileset, 'CPU'),
          ]);
        }

        if (cancelled) {
          hand.close();
          face.close();
          return;
        }
        handRef.current = hand;
        faceRef.current = face;
        setDelegateUsed(usedDelegate);
        setReady(true);
        console.log('[MediaPipe] ready (delegate:', usedDelegate + ')');
      } catch (err) {
        console.error('[MediaPipe] failed to load', err);
        setError(err);
      }
    }

    load();

    return () => {
      cancelled = true;
      handRef.current?.close();
      faceRef.current?.close();
      handRef.current = null;
      faceRef.current = null;
    };
  }, []);

  return {
    ready,
    error,
    delegateUsed,
    handLandmarker: handRef,
    faceLandmarker: faceRef,
  };
}
