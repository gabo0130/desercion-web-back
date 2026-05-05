import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type {
  EnrollmentStatus,
  RiskLevel,
} from '../../../domain/entities/academic.types';

@Entity({ name: 'students' })
export class StudentOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 80 })
  studentIdInternal: string;

  @Column({ type: 'varchar', length: 120 })
  firstName: string;

  @Column({ type: 'varchar', length: 120 })
  lastName: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 255 })
  program: string;

  @Column({ type: 'varchar', length: 20 })
  cohort: string;

  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' })
  enrollmentStatus: EnrollmentStatus;

  @Column({ type: 'varchar', length: 20, default: 'LOW' })
  riskLevel: RiskLevel;

  @Column({ type: 'double precision', default: 0 })
  riskScore: number;

  @Column({ type: 'boolean', default: true })
  isEnabled: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
