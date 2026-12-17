import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LobbyHeader } from './LobbyHeader';

describe('LobbyHeader', () => {
  it('renders the Online Multiplayer Tic-Tac-Toe heading and subtitle', () => {
    render(<LobbyHeader />);

    expect(screen.getByText('Online Multiplayer')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tic-Tac-Toe' })).toBeInTheDocument();
    expect(screen.getByText(/Create a room to play as/i)).toBeInTheDocument();
  });
});
