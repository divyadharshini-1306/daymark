import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  LayoutDashboard,
  Settings,
  Target,
  User,
} from 'lucide-react';

export const PRIMARY_NAV_ITEMS = [
  {
    to: '/',
    label: 'Dashboard',
    shortLabel: 'Home',
    icon: LayoutDashboard,
    description: 'Daily overview, priorities, and progress',
  },
  {
    to: '/calendar',
    label: 'Calendar',
    shortLabel: 'Calendar',
    icon: CalendarDays,
    description: 'Schedule, reminders, and events',
  },
  {
    to: '/goals',
    label: 'Goals',
    shortLabel: 'Goals',
    icon: Target,
    description: 'Custom goals, milestones, and deadlines',
  },
  {
    to: '/habits',
    label: 'Habit Tracker',
    shortLabel: 'Habits',
    icon: CheckSquare,
    description: 'Monthly habit table and streaks',
  },
  {
    to: '/reflection',
    label: 'Daily Reflection',
    shortLabel: 'Reflect',
    icon: BookOpen,
    description: 'Daily mood check-in and journal entries',
  },
  {
    to: '/progress',
    label: 'Progress',
    shortLabel: 'Progress',
    icon: BarChart3,
    description: 'Weekly and monthly consistency charts',
  },
];

export const ACCOUNT_NAV_ITEMS = [
  {
    to: '/profile',
    label: 'Profile',
    icon: User,
    description: 'Personal details and focus areas',
  },
  {
    to: '/settings',
    label: 'Settings',
    icon: Settings,
    description: 'Appearance, security, and preferences',
  },
];

export const ALL_NAV_ITEMS = [...PRIMARY_NAV_ITEMS, ...ACCOUNT_NAV_ITEMS];

export const MOBILE_BOTTOM_ITEMS = [
  PRIMARY_NAV_ITEMS[0], // Dashboard
  PRIMARY_NAV_ITEMS[1], // Calendar
  PRIMARY_NAV_ITEMS[3], // Habits
  PRIMARY_NAV_ITEMS[2], // Goals
  PRIMARY_NAV_ITEMS[4], // Reflection
];
