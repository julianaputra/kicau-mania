/**
 * Render 3 GIF reaksi.
 * - Mobile (kolom): grid 3 kolom 1 baris (deret horizontal)
 * - Desktop (md+):   grid 1 kolom 3 baris (tumpukan vertikal)
 *
 * `position="start"` = top di mobile, kiri di desktop
 * `position="end"`   = bottom di mobile, kanan di desktop
 */
export default function ReactionGrid({ active, position = 'start' }) {
  return (
    <div
      className="
        grid h-full max-h-full overflow-hidden
        grid-cols-3 grid-rows-1
        md:grid-cols-1 md:grid-rows-3
        gap-2 p-2 md:gap-3 md:p-3
      "
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={`
            flex min-h-0 min-w-0 items-center justify-center
            overflow-hidden rounded-xl
            transition-all duration-300 ease-out
            ${active ? 'scale-100 opacity-100' : 'scale-90 opacity-0'}
          `}
          style={{ transitionDelay: `${i * 60}ms` }}
        >
          <img
            src="/assets/reaction.gif"
            alt=""
            aria-hidden={!active}
            draggable={false}
            className="h-full w-full select-none object-contain drop-shadow-2xl"
          />
        </div>
      ))}
    </div>
  );
}
