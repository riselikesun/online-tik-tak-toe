'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getPlayerToken } from '@/lib/tokenStorage';
import { RoomInviteBanner, type CopiedField } from './RoomInviteBanner';

/** Props for {@link RoomContainer}. */
export interface RoomContainerProps {
  /** Raw room ID from the `/room/[id]` route segment. */
  roomId: string;
}

/**
 * Room screen container handling code/invite-link copying and seat-token lookup.
 */
export function RoomContainer({ roomId }: RoomContainerProps) {
  const normalizedRoomId = roomId.trim().toUpperCase();
  const [copiedField, setCopiedField] = useState<CopiedField>(null);
  const [hasToken, setHasToken] = useState<boolean | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHasToken(Boolean(getPlayerToken(normalizedRoomId)));
  }, [normalizedRoomId]);

  async function copyToClipboard(text: string, field: Exclude<CopiedField, null>): Promise<void> {
    await navigator.clipboard?.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  function handleCopyCode(): void {
    void copyToClipboard(normalizedRoomId, 'code');
  }

  function handleCopyInvite(): void {
    const inviteUrl = `${window.location.origin}/room/${normalizedRoomId}`;
    void copyToClipboard(inviteUrl, 'link');
  }

  const statusMessage =
    hasToken === null
      ? 'Connecting to room...'
      : hasToken
        ? 'Room created! Share the code or invite link below and wait for your opponent to join.'
        : 'Joining room...';

  return (
    <main className="flex flex-1 flex-col items-center gap-5 px-4 pt-12 pb-16">
      <header className="space-y-1 text-center">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          Game Room
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Tic-Tac-Toe
        </h1>
      </header>

      <div
        role="status"
        className="w-full max-w-lg rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-center text-sm font-medium text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300"
      >
        {statusMessage}
      </div>

      <RoomInviteBanner
        roomId={normalizedRoomId}
        copiedField={copiedField}
        onCopyCode={handleCopyCode}
        onCopyInvite={handleCopyInvite}
      />

      <section className="flex w-full max-w-lg items-center justify-center gap-2.5 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 px-6 py-10 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-500" />
        <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
          Waiting for opponent (O) to join...
        </p>
      </section>

      <Link
        href="/"
        className="text-xs font-medium text-zinc-500 transition hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
      >
        ← Back to Lobby
      </Link>
    </main>
  );
}
