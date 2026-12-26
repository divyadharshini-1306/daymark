import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HabitTrackerTable } from './dashboard/HabitTrackerTable';

describe('HabitTrackerTable', () => {
  it('renders 29 day columns for February 2024 (leap year) and 28 for February 2026', () => {
    const habits = [{ id: 'h1', name: 'Read 30 min' }];

    const { rerender } = render(
      <HabitTrackerTable habits={habits} year={2024} month={2} logs={{}} onToggle={vi.fn()} />
    );
    expect(screen.getByRole('columnheader', { name: '29' })).toBeInTheDocument();

    rerender(
      <HabitTrackerTable habits={habits} year={2026} month={2} logs={{}} onToggle={vi.fn()} />
    );
    expect(screen.queryByRole('columnheader', { name: '29' })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: '28' })).toBeInTheDocument();
  });

  it('disables future dates from being toggled', () => {
    const habits = [{ id: 'h1', name: 'Exercise' }];
    render(
      <HabitTrackerTable habits={habits} year={2099} month={1} logs={{}} onToggle={vi.fn()} />
    );
    const futureBtn = screen.getByRole('button', { name: /Exercise on 2099-01-01/i });
    expect(futureBtn).toBeDisabled();
  });
});
