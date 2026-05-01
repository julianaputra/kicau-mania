export default function PermissionGate({ status, error, children }) {
  if (status === 'denied') {
    return (
      <Card title="Akses kamera ditolak" tone="warn">
        Aplikasi ini memerlukan akses kamera untuk mendeteksi gestur.
        Izinkan akses kamera di pengaturan browser, lalu refresh halaman.
      </Card>
    );
  }

  if (status === 'error') {
    return (
      <Card title="Kamera tidak tersedia" tone="error">
        {error?.message || 'Terjadi kesalahan saat mengakses kamera.'}
      </Card>
    );
  }

  if (status === 'requesting' || status === 'idle') {
    return (
      <div className="flex flex-col items-center gap-3 text-white/80">
        <Spinner />
        <p className="text-sm">Meminta akses kamera...</p>
      </div>
    );
  }

  return children;
}

function Card({ title, tone, children }) {
  const ring =
    tone === 'error' ? 'ring-red-500/30' : tone === 'warn' ? 'ring-amber-400/30' : 'ring-white/10';
  return (
    <div className={`mx-4 max-w-md rounded-2xl bg-black/70 p-6 text-center shadow-2xl ring-1 backdrop-blur ${ring}`}>
      <h2 className="mb-2 text-lg font-semibold text-white">{title}</h2>
      <p className="text-sm leading-relaxed text-white/70">{children}</p>
    </div>
  );
}

function Spinner() {
  return (
    <span
      className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white/90"
      role="status"
      aria-label="loading"
    />
  );
}
