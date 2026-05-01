# Kicau Mania — Gesture Detector

Website pendeteksi gestur via webcam (**hand-agnostic** — kiri atau kanan tidak masalah, yang penting kedua gestur dilakukan). Saat **satu tangan menutup bibir (telapak menghadap wajah)** DAN **tangan lainnya melakukan hompimpa (telapak vertikal seperti hendak bersalaman, diayun cepat kanan-kiri)** terdeteksi bersamaan, sebuah GIF reaksi akan ditampilkan. GIF disembunyikan saat salah satu gestur berhenti.

## Stack

- React 18 + Vite
- Tailwind CSS
- MediaPipe Tasks Vision (`HandLandmarker` + `FaceLandmarker`)

## Setup

```bash
npm install
```

### Asset GIF

Download GIF dari https://tenor.com/f92Wl1334A0.gif lalu simpan ke:

```
public/assets/reaction.gif
```

(atau ganti path di `src/components/ReactionMedia.jsx`)

## Run

```bash
npm run dev      # development server (http://localhost:5173)
npm run build    # production build → dist/
npm run preview  # preview production build
```

> Camera API hanya jalan di **HTTPS** atau `http://localhost`. Kalau dev di IP LAN, perlu HTTPS.

## Cara pakai

1. Buka aplikasi, izinkan akses kamera
2. Tunggu model AI selesai dimuat (notifikasi di bawah layar)
3. Posisikan wajah di tengah frame
4. **Satu tangan**: tutup mulut dengan telapak menghadap wajah
5. **Tangan lainnya**: posisi vertikal (jempol di atas, jari mengarah ke depan/atas seperti mau bersalaman), ayun cepat kanan-kiri
6. GIF muncul saat keduanya terdeteksi bersamaan

## Tuning

Threshold deteksi ada di `src/utils/constants.js`:

| Constant | Default | Fungsi |
|---|---|---|
| `MOUTH_COVER_THRESHOLD` | `0.22` | Jarak max telapak ke bibir (ternormalisasi) |
| `LIP_BBOX_PAD` | `0.10` | Padding bbox bibir untuk overlap test |
| `HOMPIMPA_WINDOW_MS` | `1200` | Window deteksi gerakan |
| `HOMPIMPA_MIN_RANGE` | `0.10` | Min rentang horizontal (10% — di atas noise floor) |
| `HOMPIMPA_MIN_VELOCITY` | `0.20` | Min kecepatan rata-rata berdasarkan path length |
| `STATE_DEBOUNCE_MS` | `400` | Debounce sebelum sembunyikan media |
| `MIRROR_VIDEO` | `true` | Video di-mirror di UI (CSS only) |

## Struktur

```
src/
├── App.jsx
├── main.jsx
├── components/
│   ├── CameraView.jsx       # video + canvas overlay + integrasi semua hook
│   ├── ReactionMedia.jsx    # GIF reaksi
│   ├── DebugPanel.jsx       # status deteksi (dev only)
│   └── PermissionGate.jsx   # handle izin kamera
├── hooks/
│   ├── useCamera.js
│   ├── useMediaPipe.js
│   ├── useGestureDetector.js  # rAF loop + panggil detector
│   └── useGestureState.js     # state machine + debounce
├── gestures/
│   ├── coverMouth.js
│   ├── hompimpa.js
│   └── geometry.js            # cross product, dot product, bbox helpers
└── utils/
    ├── constants.js
    └── drawLandmarks.js       # debug overlay
```

## Catatan

- Mode debug (overlay landmark + status panel) aktif otomatis saat `npm run dev`. Tombol toggle di pojok kanan atas.
- Validasi orientasi telapak (palm facing face / palm vertical) memakai cross product 3D dari `landmark[0]`, `[5]`, `[17]` — handedness-aware (urutan B×A untuk tangan kiri, A×B untuk tangan kanan).
- Hompimpa-detector punya state internal (sliding window posisi X wrist 1 detik) yang otomatis reset saat tangan keluar frame atau pose tidak valid.
