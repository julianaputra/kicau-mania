# Implementation Plan: Website Deteksi Gestur "Tutup Mulut + Hompimpa"

Website yang mendeteksi 2 gestur pengguna melalui webcam (**hand-agnostic** — tidak peduli kiri/kanan, yang penting kedua gestur dilakukan):
- Salah satu tangan **menutup bibir** dengan telapak menghadap wajah
- Tangan **lainnya** melakukan gerakan **hompimpa** (telapak vertikal seperti hendak bersalaman, diayun cepat kanan-kiri seperti menampar)

Saat kedua gestur terdeteksi bersamaan → menampilkan GIF/video. Saat salah satu gestur hilang → media disembunyikan.

**Asset GIF yang ditampilkan**: https://tenor.com/f92Wl1334A0.gif

> Catatan: URL di atas adalah halaman share Tenor, bukan file GIF langsung. Untuk dipakai di `<img>`, ada 2 opsi:
> 1. **Download** GIF-nya, simpan ke `public/assets/reaction.gif`, lalu gunakan path lokal `/assets/reaction.gif` (rekomendasi — cepat, tidak tergantung jaringan, tidak ada CORS issue).
> 2. Gunakan **direct CDN URL** Tenor (format: `https://media.tenor.com/<id>.gif`). Bisa diperoleh via [Tenor API](https://developers.google.com/tenor/guides/quickstart) atau klik kanan → "Copy image address" pada gambar di halaman share.

---

## 1. Tech Stack

| Layer | Pilihan | Alasan |
|---|---|---|
| Framework | **React 18 + Vite** | Cepat, HMR baik, ekosistem matang |
| Bahasa | JavaScript (atau TypeScript opsional) | Cukup untuk skala project |
| Styling | Tailwind CSS | Utility-first, cepat untuk prototyping |
| Gesture Detection | **MediaPipe Tasks Vision** (`@mediapipe/tasks-vision`) | `HandLandmarker` + `FaceLandmarker`, akurat & realtime di browser |
| Camera | WebRTC `getUserMedia()` | Native browser API |
| State | React `useState` + `useRef` + custom hooks | Tidak perlu Redux untuk skala ini |

---

## 2. Struktur Folder

```
kicau-mania/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── public/
│   └── assets/
│       ├── reaction.gif
│       └── models/                  # opsional cache model .task
├── src/
│   ├── main.jsx                     # entry point React
│   ├── App.jsx                      # root component
│   ├── index.css                    # tailwind directives
│   ├── components/
│   │   ├── CameraView.jsx           # render <video> + canvas overlay
│   │   ├── ReactionMedia.jsx        # GIF/video yang muncul saat gestur aktif
│   │   ├── DebugPanel.jsx           # tampil status deteksi (dev only)
│   │   └── PermissionGate.jsx       # handle izin kamera
│   ├── hooks/
│   │   ├── useCamera.js             # akses webcam + stream lifecycle
│   │   ├── useMediaPipe.js          # load HandLandmarker + FaceLandmarker
│   │   ├── useGestureDetector.js    # loop deteksi per frame
│   │   └── useGestureState.js       # state machine + debounce
│   ├── gestures/
│   │   ├── coverMouth.js            # logic tangan kiri menutup bibir
│   │   ├── hompimpa.js              # logic deteksi hompimpa
│   │   └── geometry.js              # helper (distance, normal vector, dll)
│   └── utils/
│       ├── drawLandmarks.js         # render landmark ke canvas (debug)
│       └── constants.js             # threshold, model URLs, dll
└── README.md
```

---

## 3. Logika Deteksi Gestur

### A. Tangan Kiri Menutup Bibir (`coverMouth.js`)

**Input**: hasil `FaceLandmarker` + `HandLandmarker`

**Algoritma**:
1. Ambil landmark bibir dari face mesh:
   - `13` (atas), `14` (bawah), `78` (kiri), `308` (kanan)
2. Hitung bounding box bibir + titik tengahnya (3D — termasuk Z)
3. Filter `HandLandmarker` results: ambil hand dengan `handedness === "Left"` (perhatikan: MediaPipe melaporkan dari sudut pandang kamera, jadi tangan kiri user = "Right" di hasil — atau aktifkan flag mirror)
4. Hitung titik tengah telapak tangan dari landmark `0` (wrist), `5`, `9`, `13`, `17`
5. **Validasi orientasi telapak (telapak harus menghadap wajah)**:
   - Hitung normal vektor telapak via cross product. Untuk **tangan kiri**, gunakan urutan `B × A` (di mana `A = idx5 - idx0`, `B = idx17 - idx0`) supaya normal selalu mengarah ke sisi telapak (bukan punggung tangan)
   - Saat telapak menghadap wajah, palm normal mengarah dari palm-center menuju mouth-center
   - **Cek dot product** antara `palmNormal` dan vektor `(mouthCenter - palmCenter)` — harus **positif** (kedua vektor searah)
   - Tambahan: saat menutup mulut dengan telapak menghadap wajah, **palm Z < mouth Z** (telapak lebih dekat ke kamera daripada mulut yang tertutup di belakangnya)
6. **Trigger** jika:
   - Jarak titik tengah telapak ke titik tengah bibir < `MOUTH_COVER_THRESHOLD` (mis. 0.08 koordinat ternormalisasi)
   - DAN bounding box tangan overlap dengan bounding box bibir
   - DAN telapak menghadap wajah (validasi langkah 5)

```js
export function isMouthCovered(faceResult, handResult) {
  const lipCenter = getLipCenter(faceResult);            // {x, y, z}
  const leftHand = getHandByHandedness(handResult, 'Left');
  if (!lipCenter || !leftHand) return false;

  const palmCenter = getPalmCenter(leftHand);            // {x, y, z}
  const dist = distance2D(palmCenter, lipCenter);
  if (dist >= MOUTH_COVER_THRESHOLD) return false;

  // Wajib: telapak menghadap wajah, bukan punggung tangan
  if (!isPalmFacingTarget(leftHand, lipCenter, 'Left')) return false;

  return true;
}

/**
 * Cek apakah telapak menghadap titik target (dalam kasus ini, mulut).
 * Gunakan dot product antara palm normal dengan vektor palm→target.
 * Untuk tangan kiri, normal dihitung dengan urutan B×A supaya mengarah ke sisi telapak.
 */
export function isPalmFacingTarget(landmarks, target, handedness) {
  const wrist = landmarks[0];
  const idx5 = landmarks[5];
  const idx17 = landmarks[17];

  // A = wrist → index_mcp, B = wrist → pinky_mcp
  const ax = idx5.x - wrist.x,  ay = idx5.y - wrist.y,  az = idx5.z - wrist.z;
  const bx = idx17.x - wrist.x, by = idx17.y - wrist.y, bz = idx17.z - wrist.z;

  // Cross product. Urutan tergantung handedness supaya normal selalu mengarah
  // ke sisi telapak (bukan punggung tangan).
  let nx, ny, nz;
  if (handedness === 'Left') {
    // B × A
    nx = by * az - bz * ay;
    ny = bz * ax - bx * az;
    nz = bx * ay - by * ax;
  } else {
    // A × B
    nx = ay * bz - az * by;
    ny = az * bx - ax * bz;
    nz = ax * by - ay * bx;
  }

  // Vektor palm-center → target
  const palmCenter = getPalmCenter(landmarks);
  const dx = target.x - palmCenter.x;
  const dy = target.y - palmCenter.y;
  const dz = target.z - palmCenter.z;

  // Normalisasi tidak perlu — kita hanya butuh tanda dot product
  const dot = nx * dx + ny * dy + nz * dz;
  return dot > 0;
}
```

> Catatan handedness: MediaPipe melaporkan handedness dari **sudut pandang kamera** (sebelum mirror). Jika kamu mirror video di UI, perlu **swap label** Left↔Right saat membaca hasil. Pilih satu konvensi dan terapkan konsisten di seluruh kode.

### B. Gestur Hompimpa (`hompimpa.js`)

**Definisi**: tangan kanan diarahkan ke depan (posisi seperti hendak bersalaman — telapak menghadap samping, jari mengarah ke depan/atas), lalu **digerakkan cepat ke kanan dan kiri seperti menampar** (ayunan horizontal bolak-balik).

**Karakteristik**:
- **Pose**: telapak vertikal — jempol di atas, kelingking di bawah, jari mengarah ke depan kamera
- **Gerakan**: pergelangan tangan bergeser horizontal (sumbu X) bolak-balik dengan cepat
- **Trigger**: minimal **3 pergantian arah horizontal dalam 1 detik** (cepat & ritmis seperti menampar)

**Algoritma**:
1. Ambil tangan kanan dari `HandLandmarker`
2. **Validasi pose** (telapak vertikal menghadap samping):
   - Hitung normal vektor telapak: `A × B` di mana `A = landmark[5] - landmark[0]`, `B = landmark[17] - landmark[0]`
   - Pose valid jika `|normal.x|` dominan (telapak menghadap samping), bukan `|normal.y|` (atas/bawah)
   - Cek juga jari mengarah ke depan/atas: posisi `landmark[12]` (middle fingertip) lebih tinggi dari `landmark[0]` (wrist) di sumbu Y
3. **Track posisi horizontal** wrist (`landmark[0].x`) tiap frame, simpan di sliding window 1 detik dengan timestamp
4. Hitung **kecepatan horizontal** (`dx/dt`) antar frame
5. Deteksi **pergantian arah**: tanda `dx` berubah dari positif ↔ negatif
6. **Trigger** jika:
   - Pose valid (langkah 2)
   - Jumlah pergantian arah ≥ `MIN_DIRECTION_CHANGES` (default 3) dalam window
   - Kecepatan rata-rata > `MIN_VELOCITY` (mencegah gerakan lambat ikut terdeteksi)

```js
export function createHompimpaDetector() {
  const history = []; // [{ t, x, dx }]
  const WINDOW_MS = 1000;
  const MIN_DIRECTION_CHANGES = 3;
  const MIN_VELOCITY = 0.5; // unit ternormalisasi per detik

  return function detect(handResult, now) {
    const rightHand = getHandByHandedness(handResult, 'Right');
    if (!rightHand) { history.length = 0; return false; }

    // 1. Validasi pose: telapak vertikal menghadap samping
    if (!isPalmVertical(rightHand)) { history.length = 0; return false; }

    // 2. Track posisi X wrist
    const x = rightHand[0].x;
    const prev = history[history.length - 1];
    const dx = prev ? (x - prev.x) / ((now - prev.t) / 1000) : 0;
    history.push({ t: now, x, dx });

    // 3. Buang entry di luar window
    while (history.length && now - history[0].t > WINDOW_MS) history.shift();

    // 4. Hitung pergantian arah + kecepatan rata-rata
    let changes = 0;
    let totalSpeed = 0;
    for (let i = 1; i < history.length; i++) {
      if (Math.sign(history[i].dx) !== Math.sign(history[i - 1].dx)
          && history[i].dx !== 0 && history[i - 1].dx !== 0) {
        changes++;
      }
      totalSpeed += Math.abs(history[i].dx);
    }
    const avgSpeed = totalSpeed / Math.max(history.length - 1, 1);

    return changes >= MIN_DIRECTION_CHANGES && avgSpeed >= MIN_VELOCITY;
  };
}

// Helper: cek apakah telapak vertikal (menghadap samping, jari ke depan/atas)
function isPalmVertical(landmarks) {
  const wrist = landmarks[0];
  const indexMcp = landmarks[5];
  const pinkyMcp = landmarks[17];
  const middleTip = landmarks[12];

  const ax = indexMcp.x - wrist.x, ay = indexMcp.y - wrist.y, az = indexMcp.z - wrist.z;
  const bx = pinkyMcp.x - wrist.x, by = pinkyMcp.y - wrist.y, bz = pinkyMcp.z - wrist.z;
  // normal = A × B
  const nx = ay * bz - az * by;
  const ny = az * bx - ax * bz;

  // Telapak menghadap samping: |nx| > |ny|
  // Jari mengarah ke atas/depan: middleTip.y < wrist.y
  return Math.abs(nx) > Math.abs(ny) && middleTip.y < wrist.y;
}
```

### C. State Machine (`useGestureState.js`)

```
       ┌─────────┐
       │  IDLE   │ ◄────────────────────┐
       └────┬────┘                      │
            │ mouth covered             │
            ▼                           │
   ┌──────────────────┐                 │
   │ MOUTH_COVERED    │                 │
   └────────┬─────────┘                 │
            │ hompimpa detected         │
            ▼                           │
   ┌──────────────────┐                 │
   │  BOTH_ACTIVE     │ ── salah satu hilang > 300ms ─┘
   │ (show media)     │
   └──────────────────┘
```

**Debounce**: gunakan timer 300ms sebelum kembali ke IDLE supaya media tidak berkedip saat deteksi sesaat hilang.

---

## 4. Komponen React

### `App.jsx` (root)
```jsx
export default function App() {
  return (
    <PermissionGate>
      <main className="relative w-screen h-screen bg-black">
        <CameraView />
        <ReactionMedia />
        {import.meta.env.DEV && <DebugPanel />}
      </main>
    </PermissionGate>
  );
}
```

### `CameraView.jsx`
- Render `<video ref={videoRef} autoPlay playsInline muted />` (di-mirror via `transform: scaleX(-1)`)
- Render `<canvas>` overlay untuk landmark (mode debug)
- Inisiasi hooks: `useCamera`, `useMediaPipe`, `useGestureDetector`

### `ReactionMedia.jsx`
- Subscribe ke gesture state via context atau prop
- Render `<img src="/assets/reaction.gif" alt="reaction" />` (sumber: https://tenor.com/f92Wl1334A0.gif — download dulu ke `public/assets/`)
- Transisi fade in/out via Tailwind `transition-opacity duration-200`
- Visibility dikontrol oleh state `BOTH_ACTIVE`

```jsx
export default function ReactionMedia({ active }) {
  return (
    <div
      className={`absolute inset-0 flex items-center justify-center pointer-events-none
                  transition-opacity duration-200 ${active ? 'opacity-100' : 'opacity-0'}`}
    >
      <img
        src="/assets/reaction.gif"
        alt="reaction"
        className="max-w-[60%] max-h-[60%] drop-shadow-2xl"
      />
    </div>
  );
}
```

### `useCamera.js`
```js
export function useCamera(videoRef) {
  useEffect(() => {
    let stream;
    navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
      .then(s => {
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      });
    return () => stream?.getTracks().forEach(t => t.stop());
  }, []);
}
```

### `useMediaPipe.js`
- Lazy-load `HandLandmarker` + `FaceLandmarker` dari CDN
- Simpan instance di `useRef` agar tidak re-init
- Return `{ ready, handLandmarker, faceLandmarker }`

### `useGestureDetector.js`
- Loop dengan `requestAnimationFrame`
- Tiap frame: panggil `detectForVideo()` dari kedua landmarker
- Jalankan `isMouthCovered()` + `hompimpaDetector()`
- Update state machine via `useGestureState`

---

## 5. Loop Eksekusi (Pseudocode)

```js
function loop() {
  if (videoReady && modelsReady) {
    const now = performance.now();
    const faceResult = faceLandmarker.detectForVideo(video, now);
    const handResult = handLandmarker.detectForVideo(video, now);

    const mouthCovered = isMouthCovered(faceResult, handResult);
    const hompimpaActive = hompimpaDetector(handResult, now);

    updateState({ mouthCovered, hompimpaActive, now });
  }
  requestAnimationFrame(loop);
}
```

---

## 6. Edge Cases & Tuning

- **Mirroring**: video ditampilkan terbalik (mirror) untuk UX natural; pastikan deteksi handedness tetap benar
- **Pengguna kidal**: sediakan toggle `swap hands` di settings
- **Tangan keluar frame**: state kembali ke IDLE setelah debounce 300ms
- **Izin kamera ditolak**: tampilkan fallback dengan instruksi
- **Pencahayaan rendah**: tingkatkan `minHandDetectionConfidence` agar tidak false positive
- **Performa**: target 25–30 FPS pada laptop mid-range; turunkan resolusi jika perlu
- **Threshold tunable**: ekspos di `DebugPanel` (slider) saat dev

---

## 7. Tahap Implementasi (urutan eksekusi)

| Tahap | Output | Estimasi |
|---|---|---|
| 1 | Setup Vite + React + Tailwind, struktur folder | 30 mnt |
| 2 | `useCamera` + render `<video>` + `PermissionGate` | 30 mnt |
| 3 | `useMediaPipe` load model, log result ke console | 1 jam |
| 4 | `drawLandmarks` overlay canvas (verifikasi visual) | 45 mnt |
| 5 | `coverMouth.js` + indikator di `DebugPanel` | 1 jam |
| 6 | `hompimpa.js` (history + sliding window) | 1.5 jam |
| 7 | `useGestureState` state machine + debounce | 45 mnt |
| 8 | `ReactionMedia` show/hide + transisi fade | 30 mnt |
| 9 | Tuning threshold + uji multi pencahayaan | 1 jam |
| 10 | Polish UI + responsiveness + README | 1 jam |

**Total estimasi**: ~8–9 jam kerja.

---

## 8. Dependensi

```json
{
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "@mediapipe/tasks-vision": "^0.10.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.0",
    "vite": "^5.4.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0"
  }
}
```

---

## 9. Catatan Performa

- Resolusi kamera **640×480** cukup; lebih tinggi memperlambat tanpa peningkatan akurasi signifikan
- Model `.task` dimuat sekali, di-cache browser
- Hindari re-render React saat tiap frame — update state hanya saat **transisi** state machine berubah, bukan setiap deteksi
- Gunakan `useRef` untuk nilai yang tidak perlu memicu re-render (history hompimpa, instance landmarker)
- Pertimbangkan `OffscreenCanvas` + Web Worker jika FPS turun di bawah 20

---

## 10. Constants Awal (untuk tuning)

```js
// src/utils/constants.js
export const MOUTH_COVER_THRESHOLD = 0.08;        // jarak ternormalisasi
export const HOMPIMPA_WINDOW_MS = 1000;           // window deteksi gerakan menampar
export const HOMPIMPA_MIN_DIRECTION_CHANGES = 3;  // min pergantian arah horizontal
export const HOMPIMPA_MIN_VELOCITY = 0.5;         // min kecepatan horizontal (unit/detik)
export const STATE_DEBOUNCE_MS = 300;
export const HAND_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
export const FACE_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
```

---

## 11. Kriteria Selesai (Definition of Done)

- [ ] Webcam aktif dengan izin user
- [ ] Landmark tangan & wajah terdeteksi realtime (visible di debug mode)
- [ ] Tangan kiri menutup bibir → terdeteksi konsisten
- [ ] Hompimpa tangan kanan → terdeteksi konsisten
- [ ] GIF/video muncul hanya saat **kedua** gestur aktif bersamaan
- [ ] GIF/video hilang dalam 300ms setelah salah satu gestur berhenti
- [ ] Tidak ada flicker saat deteksi sesaat hilang
- [ ] Berjalan ≥ 25 FPS di laptop mid-range
- [ ] Fallback UI saat izin kamera ditolak
