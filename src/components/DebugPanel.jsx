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
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
        on ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-white/60'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-emerald-400' : 'bg-white/40'}`} />
      {label}
    </span>
  );

  return (
    <div className="absolute left-3 top-12 z-30 hidden w-44 space-y-2 rounded-xl bg-black/60 p-3 text-xs ring-1 ring-white/10 backdrop-blur md:left-5 md:top-16 md:block">
      <div className="font-mono text-[10px] uppercase tracking-wider text-white/40">state</div>
      <div className="font-mono text-sm text-white">{state}</div>
      <div className="flex flex-wrap gap-1.5 pt-1">
        <Pill on={videoReady} label="video" />
        <Pill on={modelReady} label={`model${delegate ? ` (${delegate})` : ''}`} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Pill on={mouthCovered} label="mouth" />
        <Pill on={hompimpaActive} label="hompimpa" />
      </div>
      {typeof fps === 'number' && fps > 0 && (
        <div className="font-mono text-[10px] text-white/50">{fps.toFixed(0)} fps</div>
      )}
    </div>
  );
}
