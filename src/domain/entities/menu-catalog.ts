import type { UserRole } from './user-role.type';

export interface MenuItem {
  id: string;
  label: string;
  icon?: string;
  path?: string;
  description?: string;
  isActive?: boolean;
  permissions?: string[];
  children?: MenuItem[];
}

export interface MenuConfig {
  role: UserRole;
  items: MenuItem[];
}

export const MENU_CATALOG: MenuConfig[] = [
  {
    role: 'BIENESTAR',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: 'dashboard',
        path: '/dashboard',
        description: 'Resumen general',
        isActive: true,
      },
      {
        id: 'estudiantes',
        label: 'Estudiantes',
        icon: 'people',
        path: '/students',
      },
      {
        id: 'reportes',
        label: 'Reportes',
        icon: 'bar_chart',
        path: '/reports',
      },
    ],
  },
  {
    role: 'DIRECTOR',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: 'dashboard',
        path: '/dashboard',
        description: 'Resumen general',
        isActive: true,
      },
      {
        id: 'estudiantes',
        label: 'Estudiantes',
        icon: 'people',
        path: '/students',
      },
      {
        id: 'reportes',
        label: 'Reportes',
        icon: 'bar_chart',
        path: '/reports',
      },
      {
        id: 'configuracion',
        label: 'Configuración',
        icon: 'settings',
        path: '/settings',
      },
    ],
  },
];

export function getMenuByRole(role: UserRole): MenuItem[] {
  const config = MENU_CATALOG.find((m) => m.role === role);
  return config?.items ?? [];
}
