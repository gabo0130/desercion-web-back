import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type {
  TeacherReportReason,
  TeacherReportStatus,
} from '../../../domain/entities/academic.types';
import { StudentOrmEntity } from './student.orm-entity';

@Entity({ name: 'teacher_reports' })
export class TeacherReportOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'student_id', type: 'uuid' })
  studentId: string;

  @ManyToOne(() => StudentOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student: StudentOrmEntity;

  @Column({ name: 'teacher_id', type: 'varchar', length: 255 })
  teacherId: string;

  @Column({ name: 'course_code', type: 'varchar', length: 80 })
  courseCode: string;

  @Column({ name: 'course_name', type: 'varchar', length: 255 })
  courseName: string;

  @Column({ name: 'report_date', type: 'timestamptz' })
  reportDate: Date;

  @Column({ type: 'varchar', length: 40 })
  reason: TeacherReportReason;

  @Column({ type: 'varchar', length: 20 })
  severity: 'LOW' | 'MEDIUM' | 'HIGH';

  @Column({ type: 'varchar', length: 20, default: 'REPORTED' })
  status: TeacherReportStatus;

  @Column({ type: 'text', nullable: true })
  details: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
