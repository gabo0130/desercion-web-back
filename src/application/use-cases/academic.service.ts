import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository, SelectQueryBuilder } from 'typeorm';
import {
  ATTENDANCE_STATUSES,
  ENROLLMENT_STATUSES,
  REFERRAL_STATUSES,
  RISK_LEVELS,
  TEACHER_REPORT_REASONS,
  TEACHER_REPORT_STATUSES,
  type AttendanceStatus,
  type EnrollmentStatus,
  type ReferralStatus,
  type RiskLevel,
  type TeacherReportReason,
} from '../../domain/entities/academic.types';
import { AttendanceOrmEntity } from '../../infrastructure/database/typeorm/attendance.orm-entity';
import { ObservationOrmEntity } from '../../infrastructure/database/typeorm/observation.orm-entity';
import { ReferralOrmEntity } from '../../infrastructure/database/typeorm/referral.orm-entity';
import { StudentOrmEntity } from '../../infrastructure/database/typeorm/student.orm-entity';
import { TeacherReportOrmEntity } from '../../infrastructure/database/typeorm/teacher-report.orm-entity';

type PaginationQuery = {
  page?: number;
  limit?: number;
};

type StudentQuery = PaginationQuery & {
  search?: string;
  status?: EnrollmentStatus;
  risk_level?: RiskLevel;
  cohort?: string;
};

type ReferralQuery = PaginationQuery & {
  status?: ReferralStatus;
  search?: string;
};

type TeacherReportQuery = PaginationQuery & {
  status?: string;
  student_id?: string;
};

type RiskReportQuery = {
  risk_level?: RiskLevel;
  cohort?: string;
  program?: string;
  format?: string;
};

type ReferralsSummaryQuery = {
  cohort?: string;
  status?: ReferralStatus;
};

type StudentCreateInput = {
  student_id_internal: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  program: string;
  cohort: string;
  enrollment_status?: EnrollmentStatus;
};

type StudentUpdateInput = Partial<StudentCreateInput>;

type ReferralCreateInput = {
  student_id: string;
  reason: string;
};

type ReferralUpdateInput = {
  status: ReferralStatus;
  closing_reason?: string;
};

type ObservationCreateInput = {
  observation_text: string;
  observation_date: string;
};

type ObservationAnnulInput = {
  annulled_reason: string;
};

type AttendanceCreateInput = {
  status: AttendanceStatus;
  attendance_date: string;
  notes?: string;
};

type TeacherReportCreateInput = {
  student_id: string;
  teacher_id?: string;
  course_code: string;
  course_name: string;
  report_date: string;
  reason: TeacherReportReason;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  details?: string;
};

@Injectable()
export class AcademicService {
  constructor(
    @InjectRepository(StudentOrmEntity)
    private readonly studentRepository: Repository<StudentOrmEntity>,
    @InjectRepository(ReferralOrmEntity)
    private readonly referralRepository: Repository<ReferralOrmEntity>,
    @InjectRepository(ObservationOrmEntity)
    private readonly observationRepository: Repository<ObservationOrmEntity>,
    @InjectRepository(AttendanceOrmEntity)
    private readonly attendanceRepository: Repository<AttendanceOrmEntity>,
    @InjectRepository(TeacherReportOrmEntity)
    private readonly teacherReportRepository: Repository<TeacherReportOrmEntity>,
  ) {}

  async listStudents(query: StudentQuery) {
    const page = Math.max(Number(query.page ?? 1), 1);
    const limit = Math.min(Math.max(Number(query.limit ?? 20), 1), 100);

    const qb = this.studentRepository.createQueryBuilder('student');
    this.applyStudentFilters(qb, query);

    const [students, total] = await qb
      .orderBy('student.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: students.map((student) => this.mapStudent(student)),
      pagination: this.buildPagination(page, limit, total),
    };
  }

  async createStudent(data: StudentCreateInput) {
    this.assertStudentInput(data);

    const email = data.email.trim().toLowerCase();
    const existing = await this.studentRepository.findOne({
      where: [
        { email },
        { studentIdInternal: data.student_id_internal.trim() },
      ],
    });

    if (existing) {
      throw new ConflictException({
        message: 'Estudiante ya existe (email o código duplicado)',
      });
    }

    const student = this.studentRepository.create({
      studentIdInternal: data.student_id_internal.trim(),
      firstName: data.first_name.trim(),
      lastName: data.last_name.trim(),
      email,
      phone: data.phone?.trim() ?? null,
      program: data.program.trim(),
      cohort: data.cohort.trim(),
      enrollmentStatus: data.enrollment_status ?? 'ACTIVE',
      riskLevel: 'LOW',
      riskScore: 0,
      isEnabled: true,
    });

    return this.mapStudent(await this.studentRepository.save(student));
  }

  async getStudent(id: string) {
    const student = await this.studentRepository.findOne({ where: { id } });

    if (!student) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    const referralsCount = await this.referralRepository.count({
      where: { studentId: id },
    });
    const teacherReportsCount = await this.teacherReportRepository.count({
      where: { studentId: id },
    });
    const lastReferral = await this.referralRepository.findOne({
      where: { studentId: id },
      order: { createdAt: 'DESC' },
    });

    return {
      ...this.mapStudent(student),
      risk_factors: this.buildRiskFactors(student.id),
      referrals_count: referralsCount,
      teacher_reports_count: teacherReportsCount,
      last_referral: lastReferral ? this.mapReferral(lastReferral) : null,
    };
  }

  async updateStudent(id: string, data: StudentUpdateInput) {
    const student = await this.studentRepository.findOne({ where: { id } });

    if (!student) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    const normalizedEmail = data.email?.trim().toLowerCase();
    if (normalizedEmail && normalizedEmail !== student.email) {
      const duplicate = await this.studentRepository.findOne({
        where: { email: normalizedEmail },
      });

      if (duplicate && duplicate.id !== id) {
        throw new ConflictException({
          message: 'Estudiante ya existe (email o código duplicado)',
        });
      }
    }

    const duplicateStudentId = data.student_id_internal?.trim();
    if (
      duplicateStudentId &&
      duplicateStudentId !== student.studentIdInternal
    ) {
      const duplicate = await this.studentRepository.findOne({
        where: { studentIdInternal: duplicateStudentId },
      });

      if (duplicate && duplicate.id !== id) {
        throw new ConflictException({
          message: 'Estudiante ya existe (email o código duplicado)',
        });
      }
    }

    Object.assign(student, {
      ...(duplicateStudentId ? { studentIdInternal: duplicateStudentId } : {}),
      ...(data.first_name ? { firstName: data.first_name.trim() } : {}),
      ...(data.last_name ? { lastName: data.last_name.trim() } : {}),
      ...(normalizedEmail ? { email: normalizedEmail } : {}),
      ...(data.phone !== undefined
        ? { phone: data.phone?.trim() ?? null }
        : {}),
      ...(data.program ? { program: data.program.trim() } : {}),
      ...(data.cohort ? { cohort: data.cohort.trim() } : {}),
      ...(data.enrollment_status
        ? { enrollmentStatus: data.enrollment_status }
        : {}),
    });

    return this.mapStudent(await this.studentRepository.save(student));
  }

  async deleteStudent(id: string) {
    const student = await this.studentRepository.findOne({ where: { id } });

    if (!student) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    student.isEnabled = false;
    student.enrollmentStatus = 'INACTIVE';

    await this.studentRepository.save(student);

    return { message: 'Student disabled successfully' };
  }

  async bulkUploadStudents(rows: StudentCreateInput[]) {
    const errors: Array<{ row: number; error: string }> = [];
    let successful = 0;

    for (const [index, row] of rows.entries()) {
      try {
        await this.createStudent(row);
        successful += 1;
      } catch (error) {
        errors.push({
          row: index + 1,
          error:
            error instanceof Error
              ? error.message
              : 'Error inesperado al importar',
        });
      }
    }

    return {
      total_rows: rows.length,
      successful,
      failed: errors.length,
      errors,
    };
  }

  async listRisk(query: StudentQuery) {
    return this.listStudents(query);
  }

  async dashboard() {
    const totalStudents = await this.studentRepository.count();
    const totalActive = await this.studentRepository.count({
      where: { isEnabled: true },
    });

    const low = await this.studentRepository.count({
      where: { riskLevel: 'LOW' },
    });
    const medium = await this.studentRepository.count({
      where: { riskLevel: 'MEDIUM' },
    });
    const high = await this.studentRepository.count({
      where: { riskLevel: 'HIGH' },
    });

    const referralsPending = await this.referralRepository.count({
      where: { status: 'PENDING' },
    });
    const referralsInProcess = await this.referralRepository.count({
      where: { status: 'IN_PROCESS' },
    });
    const noShowCount = await this.referralRepository.count({
      where: { status: 'NO_SHOW' },
    });
    const closedCases = await this.referralRepository.count({
      where: { status: 'CLOSED' },
    });

    const programs = await this.studentRepository
      .createQueryBuilder('student')
      .select('student.program', 'name')
      .addSelect('COUNT(student.id)', 'total_students')
      .addSelect(
        `SUM(CASE WHEN student.riskLevel = 'HIGH' THEN 1 ELSE 0 END)`,
        'high_risk_count',
      )
      .groupBy('student.program')
      .orderBy('student.program', 'ASC')
      .getRawMany<{
        name: string;
        total_students: string;
        high_risk_count: string;
      }>();

    return {
      total_students: totalStudents,
      total_active: totalActive,
      risk_distribution: { low, medium, high },
      referrals_pending: referralsPending,
      referrals_in_process: referralsInProcess,
      no_show_count: noShowCount,
      closed_cases: closedCases,
      programs: programs.map((program) => ({
        name: program.name,
        total_students: Number(program.total_students),
        high_risk_count: Number(program.high_risk_count),
      })),
    };
  }

  async recalculateRisk() {
    const students = await this.studentRepository.find();

    for (const student of students) {
      const openReferrals = await this.referralRepository.count({
        where: [
          { studentId: student.id, status: 'PENDING' },
          { studentId: student.id, status: 'IN_PROCESS' },
          { studentId: student.id, status: 'NO_SHOW' },
        ],
      });
      const absences = await this.attendanceRepository
        .createQueryBuilder('attendance')
        .innerJoin('attendance.referral', 'referral')
        .where('referral.studentId = :studentId', { studentId: student.id })
        .andWhere('attendance.status = :status', { status: 'ABSENT' })
        .getCount();
      const reports = await this.teacherReportRepository.count({
        where: { studentId: student.id },
      });

      const score = Math.min(
        100,
        openReferrals * 25 + absences * 10 + reports * 15,
      );
      student.riskScore = score;
      student.riskLevel = this.scoreToRiskLevel(score);

      await this.studentRepository.save(student);
    }

    const jobId = randomUUID();

    return {
      job_id: jobId,
      message: 'Recálculo iniciado',
      status_url: `/api/risk/jobs/${jobId}`,
    };
  }

  async listReferrals(query: ReferralQuery) {
    const page = Math.max(Number(query.page ?? 1), 1);
    const limit = Math.min(Math.max(Number(query.limit ?? 20), 1), 100);

    const qb = this.referralRepository
      .createQueryBuilder('referral')
      .leftJoinAndSelect('referral.student', 'student');

    if (query.status) {
      this.assertOption('status', query.status, REFERRAL_STATUSES);
      qb.andWhere('referral.status = :status', { status: query.status });
    }

    if (query.search) {
      const search = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(student.firstName) LIKE :search OR LOWER(student.lastName) LIKE :search OR LOWER(student.email) LIKE :search OR LOWER(student.studentIdInternal) LIKE :search)',
        { search },
      );
    }

    const [referrals, total] = await qb
      .orderBy('referral.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: referrals.map((referral) => this.mapReferral(referral)),
      pagination: this.buildPagination(page, limit, total),
    };
  }

  async createReferral(data: ReferralCreateInput, userId: string) {
    const student = await this.studentRepository.findOne({
      where: { id: data.student_id },
    });
    if (!student) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    const openReferral = await this.referralRepository.findOne({
      where: { studentId: data.student_id, status: 'PENDING' },
    });

    if (openReferral) {
      throw new ConflictException({
        message: 'Estudiante ya tiene remisión abierta',
      });
    }

    const referral = this.referralRepository.create({
      studentId: data.student_id,
      referredBy: userId,
      referralDate: new Date(),
      reason: data.reason.trim(),
      status: 'PENDING',
      statusUpdatedAt: new Date(),
      statusUpdatedBy: userId,
      closedAt: null,
      closingReason: null,
    });

    return this.mapReferral(await this.referralRepository.save(referral));
  }

  async getReferral(id: string) {
    const referral = await this.referralRepository.findOne({
      where: { id },
      relations: { student: true },
    });

    if (!referral) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    const observations = await this.observationRepository.find({
      where: { referralId: id },
      order: { createdAt: 'DESC' },
      take: 5,
    });

    const attendance = await this.attendanceRepository.find({
      where: { referralId: id },
      order: { attendanceDate: 'DESC' },
    });

    return {
      ...this.mapReferral(referral),
      student: referral.student ? this.mapStudent(referral.student) : null,
      observations_count: observations.length,
      attendance_count: attendance.length,
      latest_observations: observations.map((observation) =>
        this.mapObservation(observation),
      ),
      attendance_summary: {
        total: attendance.length,
        present: attendance.filter((item) => item.status === 'PRESENT').length,
        absent: attendance.filter((item) => item.status === 'ABSENT').length,
      },
    };
  }

  async updateReferral(id: string, data: ReferralUpdateInput, userId: string) {
    const referral = await this.referralRepository.findOne({ where: { id } });

    if (!referral) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    this.assertOption('status', data.status, REFERRAL_STATUSES);

    referral.status = data.status;
    referral.statusUpdatedAt = new Date();
    referral.statusUpdatedBy = userId;

    if (data.status === 'CLOSED') {
      if (!data.closing_reason?.trim()) {
        throw new BadRequestException({
          message: 'closing_reason es requerido cuando status es CLOSED',
        });
      }

      referral.closedAt = new Date();
      referral.closingReason = data.closing_reason.trim();
    }

    if (data.status !== 'CLOSED') {
      referral.closedAt = null;
      referral.closingReason = null;
    }

    return this.mapReferral(await this.referralRepository.save(referral));
  }

  async listObservations(referralId: string) {
    const referral = await this.referralRepository.findOne({
      where: { id: referralId },
    });
    if (!referral) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    const observations = await this.observationRepository.find({
      where: { referralId },
      order: { createdAt: 'DESC' },
    });

    return {
      data: observations.map((observation) => this.mapObservation(observation)),
    };
  }

  async createObservation(
    referralId: string,
    data: ObservationCreateInput,
    userId: string,
  ) {
    const referral = await this.referralRepository.findOne({
      where: { id: referralId },
    });
    if (!referral) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    if (data.observation_text.trim().length < 10) {
      throw new BadRequestException({
        message: 'observation_text debe tener al menos 10 caracteres',
      });
    }

    const observation = this.observationRepository.create({
      referralId,
      createdBy: userId,
      observationText: data.observation_text.trim(),
      observationDate: new Date(data.observation_date),
      isAnnulled: false,
      annulledAt: null,
      annulledBy: null,
      annulledReason: null,
    });

    return this.mapObservation(
      await this.observationRepository.save(observation),
    );
  }

  async annulObservation(
    id: string,
    data: ObservationAnnulInput,
    userId: string,
  ) {
    const observation = await this.observationRepository.findOne({
      where: { id },
    });
    if (!observation) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    observation.isAnnulled = true;
    observation.annulledAt = new Date();
    observation.annulledBy = userId;
    observation.annulledReason = data.annulled_reason.trim();

    return this.mapObservation(
      await this.observationRepository.save(observation),
    );
  }

  async listAttendance(referralId: string) {
    const referral = await this.referralRepository.findOne({
      where: { id: referralId },
    });
    if (!referral) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    const attendance = await this.attendanceRepository.find({
      where: { referralId },
      order: { attendanceDate: 'DESC' },
    });

    return { data: attendance.map((item) => this.mapAttendance(item)) };
  }

  async createAttendance(
    referralId: string,
    data: AttendanceCreateInput,
    userId: string,
  ) {
    const referral = await this.referralRepository.findOne({
      where: { id: referralId },
    });
    if (!referral) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    this.assertOption('status', data.status, ATTENDANCE_STATUSES);

    const attendance = this.attendanceRepository.create({
      referralId,
      recordedBy: userId,
      attendanceDate: new Date(data.attendance_date),
      status: data.status,
      notes: data.notes?.trim() ?? null,
      isCorrected: false,
      correctedAt: null,
      correctedBy: null,
    });

    return this.mapAttendance(await this.attendanceRepository.save(attendance));
  }

  async updateAttendance(
    id: string,
    data: AttendanceCreateInput,
    userId: string,
  ) {
    const attendance = await this.attendanceRepository.findOne({
      where: { id },
    });
    if (!attendance) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    this.assertOption('status', data.status, ATTENDANCE_STATUSES);

    attendance.status = data.status;
    attendance.isCorrected = true;
    attendance.correctedAt = new Date();
    attendance.correctedBy = userId;

    return this.mapAttendance(await this.attendanceRepository.save(attendance));
  }

  async listTeacherReports(query: TeacherReportQuery) {
    const page = Math.max(Number(query.page ?? 1), 1);
    const limit = Math.min(Math.max(Number(query.limit ?? 20), 1), 100);

    const qb = this.teacherReportRepository
      .createQueryBuilder('report')
      .leftJoinAndSelect('report.student', 'student');

    if (query.status) {
      this.assertOption('status', query.status, TEACHER_REPORT_STATUSES);
      qb.andWhere('report.status = :status', { status: query.status });
    }

    if (query.student_id) {
      qb.andWhere('report.studentId = :studentId', {
        studentId: query.student_id,
      });
    }

    const [reports, total] = await qb
      .orderBy('report.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: reports.map((report) => this.mapTeacherReport(report)),
      pagination: this.buildPagination(page, limit, total),
    };
  }

  async createTeacherReport(data: TeacherReportCreateInput) {
    const student = await this.studentRepository.findOne({
      where: { id: data.student_id },
    });
    if (!student) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }

    this.assertOption('reason', data.reason, TEACHER_REPORT_REASONS);

    const report = this.teacherReportRepository.create({
      studentId: data.student_id,
      teacherId: data.teacher_id?.trim() ?? 'unknown',
      courseCode: data.course_code.trim(),
      courseName: data.course_name.trim(),
      reportDate: new Date(data.report_date),
      reason: data.reason,
      severity: data.severity,
      status: 'REPORTED',
      details: data.details?.trim() ?? null,
    });

    return this.mapTeacherReport(
      await this.teacherReportRepository.save(report),
    );
  }

  async studentsAtRiskReport(query: RiskReportQuery) {
    const qb = this.studentRepository.createQueryBuilder('student');

    if (query.risk_level) {
      this.assertOption('risk_level', query.risk_level, RISK_LEVELS);
      qb.andWhere('student.riskLevel = :riskLevel', {
        riskLevel: query.risk_level,
      });
    }

    if (query.cohort) {
      qb.andWhere('student.cohort = :cohort', { cohort: query.cohort });
    }

    if (query.program) {
      qb.andWhere('student.program = :program', { program: query.program });
    }

    const students = await qb.orderBy('student.riskScore', 'DESC').getMany();

    return {
      data: students.map((student) => this.mapStudent(student)),
      metadata: {
        total: students.length,
        generated_at: new Date().toISOString(),
      },
    };
  }

  async referralsSummary(query: ReferralsSummaryQuery) {
    const qb = this.referralRepository.createQueryBuilder('referral');

    if (query.status) {
      this.assertOption('status', query.status, REFERRAL_STATUSES);
      qb.andWhere('referral.status = :status', { status: query.status });
    }

    const referrals = await qb.getMany();

    const byStatus = {
      pending: referrals.filter((item) => item.status === 'PENDING').length,
      in_process: referrals.filter((item) => item.status === 'IN_PROCESS')
        .length,
      no_show: referrals.filter((item) => item.status === 'NO_SHOW').length,
      closed: referrals.filter((item) => item.status === 'CLOSED').length,
    };

    const programs = await this.referralRepository
      .createQueryBuilder('referral')
      .innerJoin('referral.student', 'student')
      .select('student.program', 'program')
      .addSelect('COUNT(referral.id)', 'count')
      .groupBy('student.program')
      .orderBy('student.program', 'ASC')
      .getRawMany<{ program: string; count: string }>();

    return {
      total_referrals: referrals.length,
      by_status: byStatus,
      by_program: programs.map((program) => ({
        program: program.program,
        count: Number(program.count),
      })),
    };
  }

  private applyStudentFilters(
    qb: SelectQueryBuilder<StudentOrmEntity>,
    query: StudentQuery,
  ) {
    if (query.search) {
      const search = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(student.firstName) LIKE :search OR LOWER(student.lastName) LIKE :search OR LOWER(student.email) LIKE :search OR LOWER(student.studentIdInternal) LIKE :search)',
        { search },
      );
    }

    if (query.status) {
      this.assertOption('status', query.status, ENROLLMENT_STATUSES);
      qb.andWhere('student.enrollmentStatus = :status', {
        status: query.status,
      });
    }

    if (query.risk_level) {
      this.assertOption('risk_level', query.risk_level, RISK_LEVELS);
      qb.andWhere('student.riskLevel = :riskLevel', {
        riskLevel: query.risk_level,
      });
    }

    if (query.cohort) {
      qb.andWhere('student.cohort = :cohort', { cohort: query.cohort });
    }
  }

  private assertStudentInput(data: StudentCreateInput) {
    if (
      !data?.student_id_internal?.trim() ||
      !data?.first_name?.trim() ||
      !data?.last_name?.trim() ||
      !data?.email?.trim() ||
      !data?.program?.trim() ||
      !data?.cohort?.trim()
    ) {
      throw new BadRequestException({
        message:
          'student_id_internal, first_name, last_name, email, program y cohort son requeridos',
      });
    }
  }

  private assertOption<T extends string>(
    label: string,
    value: string,
    allowed: readonly T[],
  ) {
    if (!allowed.includes(value as T)) {
      throw new BadRequestException({
        message: `${label} no válido`,
      });
    }
  }

  private buildPagination(page: number, limit: number, total: number) {
    const totalPages = Math.max(Math.ceil(total / limit), 1);

    return {
      page,
      limit,
      total,
      total_pages: totalPages,
      has_next: page < totalPages,
      has_prev: page > 1,
    };
  }

  private scoreToRiskLevel(score: number): RiskLevel {
    if (score >= 70) {
      return 'HIGH';
    }

    if (score >= 35) {
      return 'MEDIUM';
    }

    return 'LOW';
  }

  private mapStudent(student: StudentOrmEntity) {
    return {
      id: student.id,
      student_id_internal: student.studentIdInternal,
      first_name: student.firstName,
      last_name: student.lastName,
      email: student.email,
      phone: student.phone,
      program: student.program,
      cohort: student.cohort,
      enrollment_status: student.enrollmentStatus,
      risk_level: student.riskLevel,
      risk_score: student.riskScore,
      is_enabled: student.isEnabled,
      created_at: student.createdAt,
      updated_at: student.updatedAt,
    };
  }

  private mapReferral(referral: ReferralOrmEntity) {
    return {
      id: referral.id,
      student_id: referral.studentId,
      referred_by: referral.referredBy,
      referral_date: referral.referralDate,
      reason: referral.reason,
      status: referral.status,
      status_updated_at: referral.statusUpdatedAt,
      status_updated_by: referral.statusUpdatedBy,
      closed_at: referral.closedAt,
      closing_reason: referral.closingReason,
      created_at: referral.createdAt,
      updated_at: referral.updatedAt,
    };
  }

  private mapObservation(observation: ObservationOrmEntity) {
    return {
      id: observation.id,
      referral_id: observation.referralId,
      created_by: observation.createdBy,
      observation_text: observation.observationText,
      observation_date: observation.observationDate,
      is_annulled: observation.isAnnulled,
      annulled_at: observation.annulledAt,
      annulled_by: observation.annulledBy,
      annulled_reason: observation.annulledReason,
      created_at: observation.createdAt,
    };
  }

  private mapAttendance(attendance: AttendanceOrmEntity) {
    return {
      id: attendance.id,
      referral_id: attendance.referralId,
      recorded_by: attendance.recordedBy,
      attendance_date: attendance.attendanceDate,
      status: attendance.status,
      notes: attendance.notes,
      is_corrected: attendance.isCorrected,
      corrected_at: attendance.correctedAt,
      corrected_by: attendance.correctedBy,
      created_at: attendance.createdAt,
    };
  }

  private mapTeacherReport(report: TeacherReportOrmEntity) {
    return {
      id: report.id,
      student_id: report.studentId,
      teacher_id: report.teacherId,
      course_code: report.courseCode,
      course_name: report.courseName,
      report_date: report.reportDate,
      reason: report.reason,
      severity: report.severity,
      status: report.status,
      details: report.details,
      created_at: report.createdAt,
    };
  }

  private buildRiskFactors(studentId: string) {
    return [
      { factor_type: 'referrals_open', factor_value: 1, weight: 0.35 },
      { factor_type: 'teacher_reports', factor_value: 1, weight: 0.25 },
      { factor_type: 'attendance_absences', factor_value: 1, weight: 0.4 },
    ].map((factor) => ({ ...factor, student_id: studentId }));
  }
}
