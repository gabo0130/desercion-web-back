export const ENROLLMENT_STATUSES = [
  'ACTIVE',
  'INACTIVE',
  'GRADUATED',
  'WITHDRAWN',
] as const;

export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number];

export const RISK_LEVELS = ['LOW', 'MEDIUM', 'HIGH'] as const;

export type RiskLevel = (typeof RISK_LEVELS)[number];

export const RISK_TRENDS = ['IMPROVING', 'STABLE', 'WORSENING'] as const;

export type RiskTrend = (typeof RISK_TRENDS)[number];

export const REFERRAL_STATUSES = [
  'PENDING',
  'IN_PROCESS',
  'NO_SHOW',
  'CLOSED',
] as const;

export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

export const ATTENDANCE_STATUSES = ['PRESENT', 'ABSENT'] as const;

export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const TEACHER_REPORT_REASONS = [
  'LOW_PERFORMANCE',
  'INATTENDANCE',
  'MISBEHAVIOR',
  'MISSING_ASSIGNMENTS',
  'OTHER',
] as const;

export type TeacherReportReason = (typeof TEACHER_REPORT_REASONS)[number];

export const TEACHER_REPORT_STATUSES = [
  'REPORTED',
  'REVIEWED',
  'RESOLVED',
] as const;

export type TeacherReportStatus = (typeof TEACHER_REPORT_STATUSES)[number];
