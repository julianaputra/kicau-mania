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

export default function CameraView({ onActiveChange, active }) {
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

  const isActive = gestureState.state === 'BOTH_ACTIVE';

  useEffect(() => {
    onActiveChange?.(isActive);
  }, [isActive, onActiveChange]);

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

  const ready = camera.status === 'ready' && mediapipe.ready;

  return (
    <div className="relative h-full w-full overflow-hidden p-2 md:p-4">
      <div
        className={`
          relative h-full w-full overflow-hidden rounded-2xl
          shadow-2xl ring-1 transition-all duration-300
          ${active ? 'ring-emerald-400/60 ring-2' : 'ring-white/10'}
        `}
      >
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

        {/* Subtle vignette + active glow */}
        <div
          className={`
            pointer-events-none absolute inset-0 transition-opacity duration-300
            ${active
              ? 'shadow-[inset_0_0_120px_30px_rgba(16,185,129,0.4)] opacity-100'
              : 'opacity-0'}
          `}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/40" />

        {/* Title */}
        <div className="pointer-events-none absolute left-3 top-3 z-30 md:left-5 md:top-5">
          <div className="rounded-full bg-black/40 px-3 py-1 text-xs font-medium tracking-wide text-white/90 backdrop-blur md:text-sm">
            Kicau Mania
          </div>
        </div>

        {/* Idle hint */}
        {ready && !active && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-4 md:bottom-6">
            <div className="rounded-full bg-black/50 px-4 py-2 text-center text-xs text-white/80 backdrop-blur md:text-sm">
              Tutup mulut & hidung + ayun tangan kiri-kanan
            </div>
          </div>
        )}

        {/* Active badge */}
        {active && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-4 md:bottom-6">
            <div className="flex items-center gap-2 rounded-full bg-emerald-500/90 px-4 py-2 text-sm font-medium text-white shadow-lg backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
              </span>
              Gestur terdeteksi
            </div>
          </div>
        )}

        {/* Permission overlay */}
        {camera.status !== 'ready' && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/85 backdrop-blur-sm">
            <PermissionGate status={camera.status} error={camera.error}>
              <></>
            </PermissionGate>
          </div>
        )}

        {/* Loading model */}
        {camera.status === 'ready' && !mediapipe.ready && !mediapipe.error && (
          <div className="absolute inset-0 z-30 flex items-center justify-center">
            <div className="flex items-center gap-3 rounded-full bg-black/60 px-5 py-3 text-sm text-white/80 backdrop-blur">
              <Spinner />
              Memuat model AI...
            </div>
          </div>
        )}

        {/* Model error */}
        {mediapipe.error && (
          <div className="absolute inset-x-0 bottom-8 z-30 mx-auto max-w-md rounded-xl bg-red-900/85 p-4 text-center text-sm text-white shadow-xl backdrop-blur">
            <div className="font-semibold">Gagal memuat model AI</div>
            <div className="mt-1 text-white/80">
              {mediapipe.error.message || String(mediapipe.error)}
            </div>
            <div className="mt-1 text-xs text-white/60">
              Cek koneksi internet, lalu refresh halaman.
            </div>
          </div>
        )}

        {/* Debug controls */}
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
            className="absolute right-3 top-3 z-30 rounded-full bg-white/10 px-3 py-1 text-xs text-white/80 backdrop-blur transition-colors hover:bg-white/20 md:right-5 md:top-5"
          >
            {showDebug ? 'Hide' : 'Debug'}
          </button>
        )}
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <span
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white/90"
      role="status"
      aria-label="loading"
    />
  );
}
