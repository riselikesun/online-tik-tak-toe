/** Which copy action most recently succeeded. */
export type CopiedField = 'code' | 'link' | null;

/** Props for {@link RoomInviteBanner}. */
export interface RoomInviteBannerProps {
  /** Normalized `XXX-XXX` room identifier. */
  roomId: string;
  /** Indicates whether the room code or invite link was just copied. */
  copiedField: CopiedField;
  /** Callback invoked when the user clicks Copy Code. */
  onCopyCode: () => void;
  /** Callback invoked when the user clicks Copy Invite Link. */
  onCopyInvite: () => void;
}

/**
 * Pure presentational banner displaying the Room ID alongside
 * Copy Code and Copy Invite Link actions.
 */
export function RoomInviteBanner({
  roomId,
  copiedField,
  onCopyCode,
  onCopyInvite,
}: RoomInviteBannerProps) {
  return (
    <div className="flex w-full max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-5 py-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Room ID
        </p>
        <p className="font-mono text-xl font-bold tracking-wider text-zinc-900 dark:text-zinc-50">
          {roomId}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onCopyCode}
          className="cursor-pointer rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950"
        >
          {copiedField === 'code' ? 'Code Copied!' : 'Copy Code'}
        </button>
        <button
          type="button"
          onClick={onCopyInvite}
          className="cursor-pointer rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
        >
          {copiedField === 'link' ? 'Link Copied!' : 'Copy Invite Link'}
        </button>
      </div>
    </div>
  );
}
