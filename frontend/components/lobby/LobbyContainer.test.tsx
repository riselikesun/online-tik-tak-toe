import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoom } from '@/lib/api';
import { getPlayerToken } from '@/lib/tokenStorage';
import { LobbyContainer } from './LobbyContainer';

const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    createRoom: vi.fn(),
  };
});

describe('LobbyContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  it('creates a room, stores playerToken in sessionStorage, and navigates to /room/[id]', async () => {
    vi.mocked(createRoom).mockResolvedValue({
      roomId: 'K7M-4P9',
      playerToken: 'secret-token-x',
      symbol: 'X',
    });

    render(<LobbyContainer />);

    fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: 'Suraj' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create New Game' }));

    await waitFor(() => {
      expect(createRoom).toHaveBeenCalledWith('Suraj');
      expect(getPlayerToken('K7M-4P9')).toBe('secret-token-x');
      expect(mockPush).toHaveBeenCalledWith('/room/K7M-4P9');
    });
  });

  it('displays an error alert if createRoom fails', async () => {
    vi.mocked(createRoom).mockRejectedValue(new Error('Backend unavailable'));

    render(<LobbyContainer />);
    fireEvent.click(screen.getByRole('button', { name: 'Create New Game' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Backend unavailable');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('updates room input and handles join submit cleanly', () => {
    render(<LobbyContainer />);

    const roomInput = screen.getByLabelText(/Room ID or Invite Link/i) as HTMLInputElement;
    fireEvent.change(roomInput, { target: { value: 'K7M-4P9' } });
    expect(roomInput.value).toBe('K7M-4P9');

    fireEvent.click(screen.getByRole('button', { name: 'Join Game' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
