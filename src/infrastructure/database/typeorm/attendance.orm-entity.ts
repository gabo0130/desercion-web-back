import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { AttendanceStatus } from '../../../domain/entities/academic.types';
import { ReferralOrmEntity } from './referral.orm-entity';

@Entity({ name: 'attendance' })
export class AttendanceOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'referral_id', type: 'uuid' })
  referralId: string;

  @ManyToOne(() => ReferralOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'referral_id' })
  referral: ReferralOrmEntity;

  @Column({ name: 'recorded_by', type: 'uuid' })
  recordedBy: string;

  @Column({ name: 'attendance_date', type: 'timestamptz' })
  attendanceDate: Date;

  @Column({ type: 'varchar', length: 20 })
  status: AttendanceStatus;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ name: 'is_corrected', type: 'boolean', default: false })
  isCorrected: boolean;

  @Column({ name: 'corrected_at', type: 'timestamptz', nullable: true })
  correctedAt: Date | null;

  @Column({ name: 'corrected_by', type: 'uuid', nullable: true })
  correctedBy: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
