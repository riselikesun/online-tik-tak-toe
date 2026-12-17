import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RoomInviteBanner } from './RoomInviteBanner';

describe('RoomInviteBanner', () => {
  it('renders roomId, triggers copy callbacks, and shows copied states', () => {
    const onCopyCode = vi.fn();
    const onCopyInvite = vi.fn();
    const { rerender } = render(
      <RoomInviteBanner
        roomId="K7M-4P9"
        copiedField={null}
        onCopyCode={onCopyCode}
        onCopyInvite={onCopyInvite}
      />,
    );

    expect(screen.getByText('K7M-4P9')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Copy Code' }));
    expect(onCopyCode).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Copy Invite Link' }));
    expect(onCopyInvite).toHaveBeenCalledTimes(1);

    rerender(
      <RoomInviteBanner
        roomId="K7M-4P9"
        copiedField="code"
        onCopyCode={onCopyCode}
        onCopyInvite={onCopyInvite}
      />,
    );
    expect(screen.getByRole('button', { name: 'Code Copied!' })).toBeInTheDocument();

    rerender(
      <RoomInviteBanner
        roomId="K7M-4P9"
        copiedField="link"
        onCopyCode={onCopyCode}
        onCopyInvite={onCopyInvite}
      />,
    );
    expect(screen.getByRole('button', { name: 'Link Copied!' })).toBeInTheDocument();
  });
});
