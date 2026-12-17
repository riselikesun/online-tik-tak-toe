'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createRoom, extractRoomId, getRoomSummary } from '@/lib/api';
import { getPlayerToken, savePlayerName, savePlayerToken } from '@/lib/tokenStorage';
import { LobbyCard } from './LobbyCard';
import { LobbyHeader } from './LobbyHeader';

/**
 * Lobby container managing form state, room creation (`POST /api/rooms`),
 * and room-join validation (`GET /api/rooms/:roomId`), delegating rendering
 * to pure presentational components.
 */
export function LobbyContainer() {
  const router = useRouter();
  const [playerName, setPlayerName] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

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

  async function handleJoinGame(): Promise<void> {
    setError(null);
    const roomId = extractRoomId(roomInput);
    if (!roomId) {
      setError('Please enter a valid Room ID (e.g. K7M-4P9) or invite link.');
      return;
    }

    setIsJoining(true);
    try {
      const summary = await getRoomSummary(roomId);
      if (summary.isFull && !getPlayerToken(summary.roomId)) {
        setError('This room is already full.');
        setIsJoining(false);
        return;
      }

      savePlayerName(summary.roomId, playerName);
      router.push(`/room/${summary.roomId}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to join room. Please check the Room ID.';
      setError(message);
      setIsJoining(false);
    }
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
        isJoining={isJoining}
      />
    </main>
  );
}
