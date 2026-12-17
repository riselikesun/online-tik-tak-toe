import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { savePlayerToken } from '@/lib/tokenStorage';
import { RoomContainer } from './RoomContainer';

describe('RoomContainer', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('shows creator message and supports copying both room code and invite link', async () => {
    savePlayerToken('K7M-4P9', 'tok-x');
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    render(<RoomContainer roomId="k7m-4p9" />);

    expect(screen.getByText('K7M-4P9')).toBeInTheDocument();
    expect(screen.getByText(/Room created!/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Copy Code' }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('K7M-4P9');
      expect(screen.getByRole('button', { name: 'Code Copied!' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Copy Invite Link' }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/room/K7M-4P9`);
      expect(screen.getByRole('button', { name: 'Link Copied!' })).toBeInTheDocument();
    });
  });

  it('shows joining message when no playerToken is stored yet', () => {
    render(<RoomContainer roomId="K7M-4P9" />);
    expect(screen.getByText('Joining room...')).toBeInTheDocument();
  });
});
