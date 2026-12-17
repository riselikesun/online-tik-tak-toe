import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LobbyContainer } from './LobbyContainer';

describe('LobbyContainer', () => {
  it('updates controlled inputs and handles create/join submissions cleanly', () => {
    render(<LobbyContainer />);

    const nameInput = screen.getByLabelText(/Your Name/i) as HTMLInputElement;
    const roomInput = screen.getByLabelText(/Room ID or Invite Link/i) as HTMLInputElement;

    fireEvent.change(nameInput, { target: { value: 'Suraj' } });
    fireEvent.change(roomInput, { target: { value: 'K7M-4P9' } });

    expect(nameInput.value).toBe('Suraj');
    expect(roomInput.value).toBe('K7M-4P9');

    fireEvent.click(screen.getByRole('button', { name: 'Create New Game' }));
    fireEvent.click(screen.getByRole('button', { name: 'Join Game' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
