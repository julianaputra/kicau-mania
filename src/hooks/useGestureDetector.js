import { useEffect, useRef, useState } from 'react';
import { findMouthCoveringHand } from '../gestures/coverMouth.js';
import { createHompimpaDetector } from '../gestures/hompimpa.js';

/**
 * Loop deteksi gestur via requestAnimationFrame.
 * - videoRef: ref ke <video> dengan stream aktif
 * - mediapipe: { ready, handLandmarker, faceLandmarker } dari useMediaPipe
 * - onUpdate: ({ mouthCovered, hompimpaActive, now }) => void
 *
 * Return latest detection snapshot untuk debug overlay.
 */
export function useGestureDetector({ videoRef, mediapipe, onUpdate }) {
  const [debug, setDebug] = useState({
    mouthCovered: false,
    hompimpaActive: false,
    faceResult: null,
    handResult: null,
    fps: 0,
    videoReady: false,
  });

  useEffect(() => {
    if (!mediapipe.ready) return;
    console.log('[Detector] starting loop');

    const detector = createHompimpaDetector();
    let rafId;
    let lastTimestamp = -1;
    let frameCounter = 0;
    let lastDebugUpdate = performance.now();
    let framesSinceDebug = 0;

    function loop() {
      const video = videoRef.current;
      const hand = mediapipe.handLandmarker.current;
      const face = mediapipe.faceLandmarker.current;

      const videoReady =
        !!video && video.readyState >= 2 && video.videoWidth > 0;

      if (videoReady && hand && face) {
        const now = performance.now();
        const ts = Math.max(now, lastTimestamp + 1);
        lastTimestamp = ts;

        const faceResult = face.detectForVideo(video, ts);
        const handResult = hand.detectForVideo(video, ts);

        const cover = findMouthCoveringHand(faceResult, handResult);
        const mouthCovered = cover !== null;
        // Exclude tangan yang menutup mulut supaya tidak ikut tertrack
        // sebagai kandidat hompimpa.
        const hompimpaActive = detector.detect(
          handResult,
          now,
          cover ? cover.index : -1
        );

        onUpdate?.({ mouthCovered, hompimpaActive, now });

        frameCounter++;
        framesSinceDebug++;

        // Update debug state ~5 fps untuk hemat re-render
        if (now - lastDebugUpdate >= 200) {
          const fps = (framesSinceDebug * 1000) / (now - lastDebugUpdate);
          setDebug({
            mouthCovered,
            hompimpaActive,
            faceResult,
            handResult,
            fps,
            videoReady: true,
          });
          framesSinceDebug = 0;
          lastDebugUpdate = now;
        }
      } else {
        // Update sekali kalau video belum siap
        setDebug((d) => (d.videoReady === videoReady ? d : { ...d, videoReady }));
      }

      rafId = requestAnimationFrame(loop);
    }

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      console.log('[Detector] loop stopped');
    };
  }, [mediapipe.ready, videoRef, mediapipe.handLandmarker, mediapipe.faceLandmarker, onUpdate]);

  return debug;
}
