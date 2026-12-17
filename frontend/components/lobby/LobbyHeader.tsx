/**
 * Pure presentational header for the Tic-Tac-Toe lobby page.
 */
export function LobbyHeader() {
  return (
    <header className="mb-8 space-y-2 text-center">
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
        Online Multiplayer
      </p>
      <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
        Tic-Tac-Toe
      </h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Create a room to play as{' '}
        <span className="font-semibold text-zinc-900 dark:text-zinc-100">X</span>, or join a
        friend&apos;s room as{' '}
        <span className="font-semibold text-zinc-900 dark:text-zinc-100">O</span>.
      </p>
    </header>
  );
}
