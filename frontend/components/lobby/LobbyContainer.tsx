'use client';

import { useState } from 'react';
import { LobbyCard } from './LobbyCard';
import { LobbyHeader } from './LobbyHeader';

/**
 * Lobby container managing form state, validation, and room create/join business logic,
 * delegating rendering to pure presentational components.
 */
export function LobbyContainer() {
  const [playerName, setPlayerName] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  function handleCreateGame(): void {
    setError(null);
    // Handler connected in create-game feature
  }

  function handleJoinGame(): void {
    setError(null);
    // Handler connected in join-game feature
  }

  return (
    <main className="flex flex-1 flex-col items-center px-4 pt-12 pb-16">
      <LobbyHeader />
      <LobbyCard
        playerName={playerName}
        onPlayerNameChange={setPlayerName}
        roomInput={roomInput}
        onRoomInputChange={setRoomInput}
        onCreateGame={handleCreateGame}
        onJoinGame={handleJoinGame}
        error={error}
      />
    </main>
  );
}
