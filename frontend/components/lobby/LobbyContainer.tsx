'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createRoom } from '@/lib/api';
import { savePlayerToken } from '@/lib/tokenStorage';
import { LobbyCard } from './LobbyCard';
import { LobbyHeader } from './LobbyHeader';

/**
 * Lobby container managing form state, room creation (`POST /api/rooms`),
 * and room-join navigation, delegating rendering to pure presentational components.
 */
export function LobbyContainer() {
  const router = useRouter();
  const [playerName, setPlayerName] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  async function handleCreateGame(): Promise<void> {
    setError(null);
    setIsCreating(true);
    try {
      const { roomId, playerToken } = await createRoom(playerName);
      savePlayerToken(roomId, playerToken);
      router.push(`/room/${roomId}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to create room. Please try again.';
      setError(message);
      setIsCreating(false);
    }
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
        isCreating={isCreating}
      />
    </main>
  );
}
