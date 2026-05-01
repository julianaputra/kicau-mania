export default function DebugPanel({
  state,
  mouthCovered,
  hompimpaActive,
  fps,
  videoReady,
  modelReady,
  delegate,
}) {
  const Pill = ({ on, label }) => (
    <span
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${
        on ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-white/60'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-emerald-400' : 'bg-white/40'}`} />
      {label}
    </span>
  );

  return (
    <div className="absolute left-4 top-4 z-30 space-y-2 rounded-lg bg-black/60 p-3 text-sm backdrop-blur">
      <div className="font-mono text-xs text-white/50">state</div>
      <div className="font-mono text-base text-white">{state}</div>
      <div className="flex flex-wrap gap-2 pt-1">
        <Pill on={videoReady} label="video" />
        <Pill on={modelReady} label={`model${delegate ? ` (${delegate})` : ''}`} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Pill on={mouthCovered} label="mouth" />
        <Pill on={hompimpaActive} label="hompimpa" />
      </div>
      {typeof fps === 'number' && fps > 0 && (
        <div className="pt-1 font-mono text-xs text-white/50">{fps.toFixed(0)} fps</div>
      )}
    </div>
  );
}
