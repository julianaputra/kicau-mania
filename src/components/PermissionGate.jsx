export default function PermissionGate({ status, error, children }) {
  if (status === 'denied') {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center">
        <div className="max-w-md">
          <h1 className="text-2xl font-semibold mb-3">Akses kamera ditolak</h1>
          <p className="text-white/70">
            Aplikasi ini memerlukan akses kamera untuk mendeteksi gestur.
            Silakan izinkan akses kamera di pengaturan browser, lalu refresh halaman.
          </p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center">
        <div className="max-w-md">
          <h1 className="text-2xl font-semibold mb-3">Kamera tidak tersedia</h1>
          <p className="text-white/70">
            {error?.message || 'Terjadi kesalahan saat mengakses kamera.'}
          </p>
        </div>
      </div>
    );
  }

  if (status === 'requesting' || status === 'idle') {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-white/60">Meminta akses kamera...</p>
      </div>
    );
  }

  return children;
}
