import { useEffect, useState } from 'react';

export function useCamera(videoRef) {
  const [status, setStatus] = useState('idle'); // idle | requesting | ready | denied | error
  const [error, setError] = useState(null);

  useEffect(() => {
    let stream;
    let cancelled = false;

    async function start() {
      setStatus('requesting');
      try {
        console.log('[Camera] requesting getUserMedia');
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: 'user' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          try {
            await videoRef.current.play();
          } catch (playErr) {
            console.warn('[Camera] video.play() failed', playErr);
          }
          console.log('[Camera] stream attached:', {
            width: videoRef.current.videoWidth,
            height: videoRef.current.videoHeight,
          });
        } else {
          console.warn('[Camera] videoRef is null when stream arrived');
        }
        setStatus('ready');
      } catch (err) {
        console.error('[Camera] getUserMedia failed', err);
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          setStatus('denied');
        } else {
          setStatus('error');
        }
        setError(err);
      }
    }

    start();

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [videoRef]);

  return { status, error };
}
