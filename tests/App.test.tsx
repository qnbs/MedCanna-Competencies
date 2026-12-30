import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

describe('App shell', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the dashboard in English by default and switches to German via Settings', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('Competency Framework Overview')).toBeInTheDocument();

    const settingsButtons = screen.getAllByRole('button', { name: 'Settings' });
    expect(settingsButtons.length).toBeGreaterThan(0);
    await user.click(settingsButtons[0]!);

    expect(screen.getByText('Application Settings')).toBeInTheDocument();

    const germanButton = screen.getByRole('button', { name: /Deutsch/i });
    await user.click(germanButton);

    expect(screen.getByRole('heading', { name: 'Einstellungen' })).toBeInTheDocument();
    expect(localStorage.getItem('medcanna-language')).toBe('de');
  });
});
