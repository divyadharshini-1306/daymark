import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '../context/ThemeContext';
import { ThemeToggle } from './ui/ThemeToggle';

describe('ThemeToggle persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('switches between light and dark themes and persists in localStorage', () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    const darkBtn = screen.getByRole('button', { name: /switch to dark theme/i });
    const lightBtn = screen.getByRole('button', { name: /switch to light theme/i });

    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(darkBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('daymark-theme')).toBe('dark');

    fireEvent.click(lightBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('daymark-theme')).toBe('light');
  });
});
