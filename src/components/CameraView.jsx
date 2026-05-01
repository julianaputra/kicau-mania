import { useCallback, useEffect, useRef, useState } from 'react';
import { useCamera } from '../hooks/useCamera.js';
import { useMediaPipe } from '../hooks/useMediaPipe.js';
import { useGestureDetector } from '../hooks/useGestureDetector.js';
import { useGestureState } from '../hooks/useGestureState.js';
import { drawDebug } from '../utils/drawLandmarks.js';
import { MIRROR_VIDEO } from '../utils/constants.js';
import PermissionGate from './PermissionGate.jsx';
import DebugPanel from './DebugPanel.jsx';

const isDev = import.meta.env.DEV;

export default function CameraView({ onActiveChange }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const camera = useCamera(videoRef);
  const mediapipe = useMediaPipe();
  const gestureState = useGestureState();
  const [showDebug, setShowDebug] = useState(isDev);

  const debug = useGestureDetector({
    videoRef,
    mediapipe,
    onUpdate: gestureState.update,
  });

  const active = gestureState.state === 'BOTH_ACTIVE';

  useEffect(() => {
    onActiveChange?.(active);
  }, [active, onActiveChange]);

  const onVideoLoaded = useCallback(() => {
    const v = videoRef.current;
    const c = canvasRef.current;
    if (v && c) {
      c.width = v.videoWidth;
      c.height = v.videoHeight;
    }
  }, []);

  useEffect(() => {
    if (!showDebug) return;
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawDebug(ctx, debug, c.width, c.height);
  }, [debug, showDebug]);

  // Video harus selalu di-mount agar ref tersedia untuk useCamera.
  // Permission overlay ditampilkan di atas saat status belum ready.
  return (
    <div className="relative h-full w-full overflow-hidden">
      <video
        ref={videoRef}
        onLoadedMetadata={onVideoLoaded}
        autoPlay
        playsInline
        muted
        className="absolute inset-0 h-full w-full object-cover"
        style={{ transform: MIRROR_VIDEO ? 'scaleX(-1)' : 'none' }}
      />
      {showDebug && (
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{ transform: MIRROR_VIDEO ? 'scaleX(-1)' : 'none' }}
        />
      )}

      {camera.status !== 'ready' && (
        <div className="absolute inset-0 z-40 bg-black/80">
          <PermissionGate status={camera.status} error={camera.error}>
            <></>
          </PermissionGate>
        </div>
      )}

      {camera.status === 'ready' && !mediapipe.ready && !mediapipe.error && (
        <div className="absolute inset-x-0 bottom-8 z-30 text-center text-white/70">
          Memuat model AI...
        </div>
      )}

      {mediapipe.error && (
        <div className="absolute inset-x-0 bottom-8 z-30 mx-auto max-w-md rounded bg-red-900/80 p-3 text-center text-sm text-white backdrop-blur">
          <div className="font-semibold">Gagal memuat model AI</div>
          <div className="mt-1 text-white/80">
            {mediapipe.error.message || String(mediapipe.error)}
          </div>
          <div className="mt-1 text-xs text-white/60">
            Cek koneksi internet, lalu refresh halaman.
          </div>
        </div>
      )}

      {showDebug && (
        <DebugPanel
          state={gestureState.state}
          mouthCovered={debug.mouthCovered}
          hompimpaActive={debug.hompimpaActive}
          fps={debug.fps}
          videoReady={debug.videoReady}
          modelReady={mediapipe.ready}
          delegate={mediapipe.delegateUsed}
        />
      )}

      {isDev && (
        <button
          type="button"
          onClick={() => setShowDebug((s) => !s)}
          className="absolute right-4 top-4 z-30 rounded bg-white/10 px-3 py-1 text-xs text-white/80 backdrop-blur hover:bg-white/20"
        >
          {showDebug ? 'Hide debug' : 'Show debug'}
        </button>
      )}
    </div>
  );
}
