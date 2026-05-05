export const USER_ROLES = ['DIRECTOR', 'BIENESTAR'] as const;

export type UserRole = (typeof USER_ROLES)[number];
