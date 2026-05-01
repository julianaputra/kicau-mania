export default function ReactionColumn({ active }) {
  return (
    <div className="grid h-full max-h-full grid-rows-3 gap-2 overflow-hidden p-2">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={`flex min-h-0 items-center justify-center overflow-hidden rounded-lg transition-opacity duration-200 ${
            active ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <img
            src="/assets/reaction.gif"
            alt="reaction"
            className="h-full w-full object-contain drop-shadow-2xl"
          />
        </div>
      ))}
    </div>
  );
}
