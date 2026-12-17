import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoom, getRoomSummary } from '@/lib/api';
import { getPlayerName, getPlayerToken } from '@/lib/tokenStorage';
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
    getRoomSummary: vi.fn(),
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

  it('validates Room ID input before calling getRoomSummary', async () => {
    render(<LobbyContainer />);

    fireEvent.change(screen.getByLabelText(/Room ID or Invite Link/i), {
      target: { value: 'invalid' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Join Game' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/valid Room ID/i);
    expect(getRoomSummary).not.toHaveBeenCalled();
  });

  it('joins an open room via invite URL, saves playerName, and navigates to /room/[id]', async () => {
    vi.mocked(getRoomSummary).mockResolvedValue({
      roomId: 'K7M-4P9',
      status: 'waiting',
      isFull: false,
    });

    render(<LobbyContainer />);

    fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: 'Alex' } });
    fireEvent.change(screen.getByLabelText(/Room ID or Invite Link/i), {
      target: { value: 'http://localhost:3000/room/k7m-4p9' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Join Game' }));

    await waitFor(() => {
      expect(getRoomSummary).toHaveBeenCalledWith('K7M-4P9');
      expect(getPlayerName('K7M-4P9')).toBe('Alex');
      expect(mockPush).toHaveBeenCalledWith('/room/K7M-4P9');
    });
  });

  it('shows error if room is full or not found', async () => {
    vi.mocked(getRoomSummary).mockResolvedValue({
      roomId: 'K7M-4P9',
      status: 'in_progress',
      isFull: true,
    });

    render(<LobbyContainer />);
    fireEvent.change(screen.getByLabelText(/Room ID or Invite Link/i), {
      target: { value: 'K7M-4P9' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Join Game' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This room is already full.');
    expect(mockPush).not.toHaveBeenCalled();

    vi.mocked(getRoomSummary).mockRejectedValue(new Error('Room "ZZZ-999" not found'));
    fireEvent.change(screen.getByLabelText(/Room ID or Invite Link/i), {
      target: { value: 'ZZZ-999' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Join Game' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Room "ZZZ-999" not found');
  });
});
