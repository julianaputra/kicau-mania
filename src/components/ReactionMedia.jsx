export default function ReactionMedia({ active }) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center transition-opacity duration-200 ${
        active ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <img
        src="/assets/reaction.gif"
        alt="reaction"
        className="max-w-[60%] max-h-[60%] drop-shadow-2xl"
      />
    </div>
  );
}
