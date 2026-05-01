// Threshold deteksi (versi paling longgar — diutamakan mudah trigger)
export const MOUTH_COVER_THRESHOLD = 0.22;        // ~22% jarak normal dari mulut
export const LIP_BBOX_PAD = 0.10;                 // padding bbox bibir besar
export const HOMPIMPA_WINDOW_MS = 1200;
export const HOMPIMPA_MIN_RANGE = 0.10;           // rentang horizontal min (10% — di atas noise floor MediaPipe)
export const HOMPIMPA_MIN_VELOCITY = 0.20;        // kecepatan rata-rata min (unit/detik)
export const STATE_DEBOUNCE_MS = 400;             // sedikit lebih panjang supaya stabil

// Model URLs
export const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
export const FACE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
export const WASM_BASE_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';

// Indeks landmark bibir di FaceLandmarker (468 mesh)
export const LIP_LANDMARKS = [13, 14, 78, 308];

// Indeks landmark telapak (untuk hitung center)
export const PALM_LANDMARKS = [0, 5, 9, 13, 17];

// Mirror video di UI (CSS transform). Tidak mempengaruhi deteksi karena
// MediaPipe membaca buffer asli, bukan hasil rendering.
export const MIRROR_VIDEO = true;
