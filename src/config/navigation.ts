import {
  LayoutDashboard,
  Store,
  Package,
  Camera,
  CalendarDays,
  Users,
  Tag,
  BarChart3,
  Stethoscope,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  shortLabel: string;
  path: string;
  icon: LucideIcon;
  group: 'core' | 'ai' | 'growth' | 'system';
  badge?: string;
}

export const APP_NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    shortLabel: 'Home',
    path: '/app/dashboard',
    icon: LayoutDashboard,
    group: 'core',
  },
  {
    label: 'Business Profile',
    shortLabel: 'Business',
    path: '/app/business',
    icon: Store,
    group: 'core',
  },
  {
    label: 'Products',
    shortLabel: 'Products',
    path: '/app/products',
    icon: Package,
    group: 'core',
  },
  {
    label: 'Photo-to-Marketing AI',
    shortLabel: 'Photo AI',
    path: '/app/photo-ai',
    icon: Camera,
    group: 'ai',
    badge: 'AI',
  },
  {
    label: 'Marketing Autopilot',
    shortLabel: 'Autopilot',
    path: '/app/autopilot',
    icon: CalendarDays,
    group: 'ai',
  },
  {
    label: 'Customer Finder',
    shortLabel: 'Customers',
    path: '/app/customers',
    icon: Users,
    group: 'ai',
  },
  {
    label: 'Smart Offers',
    shortLabel: 'Offers',
    path: '/app/offers',
    icon: Tag,
    group: 'growth',
  },
  {
    label: 'Analytics',
    shortLabel: 'Analytics',
    path: '/app/analytics',
    icon: BarChart3,
    group: 'growth',
  },
  {
    label: 'Marketing Doctor',
    shortLabel: 'Doctor',
    path: '/app/doctor',
    icon: Stethoscope,
    group: 'growth',
    badge: 'AI',
  },
  {
    label: 'Settings',
    shortLabel: 'Settings',
    path: '/app/settings',
    icon: Settings,
    group: 'system',
  },
];

export const MOBILE_PRIMARY_TABS: NavItem[] = [
  APP_NAV_ITEMS[0], // Dashboard
  APP_NAV_ITEMS[3], // Photo-to-Marketing AI
  APP_NAV_ITEMS[4], // Marketing Autopilot
  APP_NAV_ITEMS[7], // Analytics
];
