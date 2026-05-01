import { useEffect, useRef } from 'react';

/**
 * Putar audio looping saat `active` true, pause + reset saat false.
 * Browser autoplay biasanya OK karena user sudah berinteraksi (izinkan kamera).
 */
export function useReactionAudio(active, src = '/assets/audio.mp3') {
  const audioRef = useRef(null);

  useEffect(() => {
    const audio = new Audio(src);
    audio.loop = true;
    audio.preload = 'auto';
    audioRef.current = audio;
    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [src]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (active) {
      audio.currentTime = 0;
      audio.play().catch((err) => console.warn('[Audio] play failed', err));
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [active]);
}
