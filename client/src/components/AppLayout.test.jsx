import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../context/ThemeContext';
import { AppShell } from './layout/AppShell';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      fullName: 'Divya Test',
      email: 'divya@example.com',
      preferences: { theme: 'light', sidebarCollapsed: false },
    },
    isAuthenticated: true,
    loading: false,
    setUser: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('../lib/api', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { data: { items: [], unreadCount: 0 } } })),
    patch: vi.fn(() => Promise.resolve({ data: { data: { user: {} } } })),
    post: vi.fn(() => Promise.resolve({ data: { data: {} } })),
  },
}));

describe('AppShell Layout & Navigation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders all 8 primary & account navigation links in sidebar', () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/']}>
          <AppShell />
        </MemoryRouter>
      </ThemeProvider>
    );

    const sidebar = within(screen.getByRole('complementary', { name: /sidebar navigation/i }));
    expect(sidebar.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
    expect(sidebar.getByRole('link', { name: 'Calendar' })).toBeInTheDocument();
    expect(sidebar.getByRole('link', { name: 'Goals' })).toBeInTheDocument();
    expect(sidebar.getByRole('link', { name: 'Habit Tracker' })).toBeInTheDocument();
    expect(sidebar.getByRole('link', { name: 'Daily Reflection' })).toBeInTheDocument();
    expect(sidebar.getByRole('link', { name: 'Progress' })).toBeInTheDocument();
    expect(sidebar.getByRole('link', { name: 'Profile' })).toBeInTheDocument();
    expect(sidebar.getByRole('link', { name: 'Settings' })).toBeInTheDocument();
  });

  it('persists collapsed sidebar state in localStorage', () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/']}>
          <AppShell />
        </MemoryRouter>
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /collapse sidebar/i }));
    expect(localStorage.getItem('daymark-sidebar-collapsed')).toBe('true');
    expect(screen.getByRole('button', { name: /expand sidebar/i })).toBeInTheDocument();
  });
});
