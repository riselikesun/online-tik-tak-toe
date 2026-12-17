import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LobbyCard } from './LobbyCard';

describe('LobbyCard', () => {
  function setup(overrides: Partial<React.ComponentProps<typeof LobbyCard>> = {}) {
    const props: React.ComponentProps<typeof LobbyCard> = {
      playerName: '',
      onPlayerNameChange: vi.fn(),
      roomInput: '',
      onRoomInputChange: vi.fn(),
      onCreateGame: vi.fn(),
      onJoinGame: vi.fn(),
      ...overrides,
    };
    render(<LobbyCard {...props} />);
    return props;
  }

  it('calls onPlayerNameChange and onRoomInputChange when inputs change', () => {
    const props = setup();

    fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: 'Suraj' } });
    expect(props.onPlayerNameChange).toHaveBeenCalledWith('Suraj');

    fireEvent.change(screen.getByLabelText(/Room ID or Invite Link/i), {
      target: { value: 'K7M-4P9' },
    });
    expect(props.onRoomInputChange).toHaveBeenCalledWith('K7M-4P9');
  });

  it('invokes onCreateGame and onJoinGame callbacks', () => {
    const props = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Create New Game' }));
    expect(props.onCreateGame).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Join Game' }));
    expect(props.onJoinGame).toHaveBeenCalledTimes(1);
  });

  it('displays error alert and loading disabled states', () => {
    setup({ error: 'Room not found', isCreating: true });

    expect(screen.getByRole('alert')).toHaveTextContent('Room not found');
    expect(screen.getByRole('button', { name: 'Creating Room...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Join Game' })).toBeDisabled();

    setup({ isJoining: true });
    expect(screen.getByRole('button', { name: 'Joining Room...' })).toBeDisabled();
  });
});
