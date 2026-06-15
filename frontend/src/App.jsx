import { useState } from "react";
import StartScreen from "./components/StartScreen.jsx";
import ChessGame from "./components/ChessGame.jsx";
import NeuralBackground from "./components/NeuralBackground.jsx";

export default function App() {
  // `config` is null while on the start screen, and holds the chosen
  // difficulty/color once a game is in progress.
  const [config, setConfig] = useState(null);

  return (
    <div className="app">
      <div className="bg-layer" aria-hidden="true">
        <span className="orb orb-1" />
        <span className="orb orb-2" />
        <span className="orb orb-3" />
        <div className="bg-grid" />
      </div>
      <NeuralBackground />
      {config ? (
        // `key` forces a fresh ChessGame whenever a new game is started.
        <ChessGame
          key={`${config.difficulty}-${config.color}-${config.startedAt}`}
          difficulty={config.difficulty}
          playerColor={config.color}
          onExit={() => setConfig(null)}
        />
      ) : (
        <StartScreen
          onStart={(choice) => setConfig({ ...choice, startedAt: Date.now() })}
        />
      )}
    </div>
  );
}
