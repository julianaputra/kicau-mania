# Kicau Mania — Gesture Detector

Website pendeteksi gestur via webcam (**hand-agnostic** — kiri atau kanan tidak masalah, yang penting kedua gestur dilakukan). Saat **satu tangan menutup bibir (telapak menghadap wajah)** DAN **tangan lainnya melakukan hompimpa (telapak vertikal seperti hendak bersalaman, diayun cepat kanan-kiri)** terdeteksi bersamaan, GIF reaksi muncul di kedua sisi layar dan audio loop diputar. Reaksi disembunyikan dan audio berhenti saat salah satu gestur berhenti.

## Stack

- React 18 + Vite
- Tailwind CSS
- MediaPipe Tasks Vision (`HandLandmarker` + `FaceLandmarker`)

## Setup

```bash
npm install
```

### Asset

Letakkan dua file ini di `public/assets/`:

```
public/assets/reaction.gif   # GIF reaksi (3× ditampilkan di samping kamera)
public/assets/audio.mp3      # Audio loop saat gestur aktif
```

GIF default diambil dari https://tenor.com/f92Wl1334A0.gif. Path bisa diubah di `src/components/ReactionGrid.jsx` dan `src/hooks/useReactionAudio.js`.

## Run

```bash
npm run dev      # development server (http://localhost:5173)
npm run build    # production build → dist/
npm run preview  # preview production build
```

> Camera API hanya jalan di **HTTPS** atau `http://localhost`. Kalau dev di IP LAN, perlu HTTPS.

## Cara pakai

1. Buka aplikasi, izinkan akses kamera
2. Tunggu model AI selesai dimuat (notifikasi di tengah frame)
3. Posisikan wajah di tengah frame
4. **Satu tangan**: tutup mulut dengan telapak menghadap wajah
5. **Tangan lainnya**: posisi vertikal (jempol di atas, jari mengarah ke depan/atas seperti mau bersalaman), ayun cepat kanan-kiri
6. Grid GIF + audio loop aktif saat keduanya terdeteksi bersamaan

## Tuning

Threshold deteksi ada di `src/utils/constants.js`:

| Constant | Default | Fungsi |
|---|---|---|
| `MOUTH_COVER_THRESHOLD` | `0.09` | Jarak max palm-center → lip-center |
| `LIP_BBOX_PAD` | `0.05` | Padding bbox bibir untuk containment test |
| `HOMPIMPA_WINDOW_MS` | `1200` | Window deteksi gerakan |
| `HOMPIMPA_MIN_RANGE` | `0.07` | Min rentang horizontal (7% lebar frame) |
| `HOMPIMPA_MIN_VELOCITY` | `0.13` | Min kecepatan rata-rata berdasarkan path length |
| `STATE_DEBOUNCE_MS` | `400` | Debounce sebelum sembunyikan media |
| `MIRROR_VIDEO` | `true` | Video di-mirror di UI (CSS only) |

## Struktur

```
src/
├── App.jsx                     # layout grid: ReactionGrid | CameraView | ReactionGrid
├── main.jsx
├── components/
│   ├── CameraView.jsx          # video + canvas overlay + integrasi semua hook
│   ├── ReactionGrid.jsx        # 3 GIF reaksi (responsive: row di mobile, col di desktop)
│   ├── DebugPanel.jsx          # status deteksi (dev only)
│   └── PermissionGate.jsx      # handle izin kamera
├── hooks/
│   ├── useCamera.js
│   ├── useMediaPipe.js
│   ├── useGestureDetector.js   # rAF loop + panggil detector
│   ├── useGestureState.js      # state machine + debounce
│   └── useReactionAudio.js     # play/pause audio loop berdasarkan active
├── gestures/
│   ├── coverMouth.js
│   ├── hompimpa.js
│   └── geometry.js             # cross product, dot product, bbox helpers
└── utils/
    ├── constants.js
    └── drawLandmarks.js        # debug overlay
```

## Layout

`App.jsx` membungkus aplikasi dalam grid 3-kolom (desktop) / 3-baris (mobile):

- **Desktop (md+)**: `1fr 2fr 1fr` — kolom kiri & kanan menampung `ReactionGrid` (3 GIF tumpuk vertikal), tengah adalah `CameraView`
- **Mobile**: `1fr 3fr 1fr` (rows) — `ReactionGrid` di atas & bawah (3 GIF berderet horizontal), `CameraView` di tengah

## Catatan

- Mode debug (overlay landmark + status panel) aktif otomatis saat `npm run dev`. Tombol toggle di pojok kanan atas.
- Validasi orientasi telapak (palm facing face / palm vertical) memakai cross product 3D dari `landmark[0]`, `[5]`, `[17]` — handedness-aware (urutan B×A untuk tangan kiri, A×B untuk tangan kanan).
- Hompimpa-detector punya state internal (sliding window posisi X wrist 1 detik) yang otomatis reset saat tangan keluar frame atau pose tidak valid.
- Audio loop di-play tiap kali state masuk `BOTH_ACTIVE` dan di-pause + reset ke `currentTime = 0` saat keluar. Autoplay umumnya OK karena user sudah berinteraksi via izin kamera.
