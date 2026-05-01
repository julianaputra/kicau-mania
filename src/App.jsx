import { useState } from 'react';
import CameraView from './components/CameraView.jsx';
import ReactionGrid from './components/ReactionGrid.jsx';
import { useReactionAudio } from './hooks/useReactionAudio.js';

export default function App() {
  const [active, setActive] = useState(false);
  useReactionAudio(active);

  return (
    <main
      className="
        grid h-screen max-h-screen w-screen overflow-hidden
        bg-gradient-to-br from-zinc-950 via-black to-zinc-900
        grid-cols-1 grid-rows-[1fr_3fr_1fr]
        md:grid-cols-[1fr_2fr_1fr] md:grid-rows-1
      "
    >
      <ReactionGrid active={active} position="start" />
      <div className="relative h-full w-full overflow-hidden">
        <CameraView onActiveChange={setActive} active={active} />
      </div>
      <ReactionGrid active={active} position="end" />
    </main>
  );
}
