import type { FormEvent } from 'react';

/** Props for {@link LobbyCard}. */
export interface LobbyCardProps {
  /** Current value of the optional player name input. */
  playerName: string;
  /** Callback invoked when the player name input changes. */
  onPlayerNameChange: (value: string) => void;
  /** Current value of the Room ID / invite link input. */
  roomInput: string;
  /** Callback invoked when the Room ID input changes. */
  onRoomInputChange: (value: string) => void;
  /** Callback invoked when the user clicks Create New Game. */
  onCreateGame: () => void;
  /** Callback invoked when the user submits the Join Game form. */
  onJoinGame: () => void;
  /** Optional error message to display above the form. */
  error?: string | null;
  /** Whether a create-room request is in flight. */
  isCreating?: boolean;
  /** Whether a join-room check is in flight. */
  isJoining?: boolean;
}

/**
 * Pure presentational lobby card exposing inputs and action callbacks via props
 * with zero business logic.
 */
export function LobbyCard({
  playerName,
  onPlayerNameChange,
  roomInput,
  onRoomInputChange,
  onCreateGame,
  onJoinGame,
  error = null,
  isCreating = false,
  isJoining = false,
}: LobbyCardProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    onJoinGame();
  }

  return (
    <div className="w-full max-w-md space-y-6 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <section className="space-y-2">
        <label
          htmlFor="player-name-input"
          className="block text-xs font-medium uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
        >
          Your Name <span className="text-zinc-400">(Optional)</span>
        </label>
        <input
          id="player-name-input"
          type="text"
          maxLength={24}
          value={playerName}
          onChange={(e) => onPlayerNameChange(e.target.value)}
          placeholder="e.g. Suraj (blank for random)"
          className="w-full rounded-xl border border-zinc-300 bg-transparent px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:text-zinc-100"
        />
      </section>

      <section className="space-y-3">
        <button
          type="button"
          disabled={isCreating || isJoining}
          onClick={onCreateGame}
          className="w-full cursor-pointer rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isCreating ? 'Creating Room...' : 'Create New Game'}
        </button>
      </section>

      <div className="relative flex items-center py-1">
        <div className="grow border-t border-zinc-200 dark:border-zinc-800" />
        <span className="mx-3 text-xs font-medium uppercase tracking-wider text-zinc-400">
          or join a room
        </span>
        <div className="grow border-t border-zinc-200 dark:border-zinc-800" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <label
          htmlFor="room-id-input"
          className="block text-xs font-medium uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
        >
          Room ID or Invite Link
        </label>
        <input
          id="room-id-input"
          type="text"
          value={roomInput}
          onChange={(e) => onRoomInputChange(e.target.value)}
          placeholder="e.g. K7M-4P9 or invite URL"
          className="w-full rounded-xl border border-zinc-300 bg-transparent px-3.5 py-2.5 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:text-zinc-100"
        />
        <button
          type="submit"
          disabled={isCreating || isJoining}
          className="w-full cursor-pointer rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
        >
          {isJoining ? 'Joining Room...' : 'Join Game'}
        </button>
      </form>
    </div>
  );
}
