import { useState } from 'react';
import CameraView from './components/CameraView.jsx';
import ReactionColumn from './components/ReactionColumn.jsx';
import { useReactionAudio } from './hooks/useReactionAudio.js';

export default function App() {
  const [active, setActive] = useState(false);
  useReactionAudio(active);

  return (
    <main className="grid h-screen max-h-screen w-screen grid-cols-[1fr_2fr_1fr] overflow-hidden bg-black">
      <ReactionColumn active={active} />
      <div className="relative h-full w-full overflow-hidden">
        <CameraView onActiveChange={setActive} />
      </div>
      <ReactionColumn active={active} />
    </main>
  );
}
