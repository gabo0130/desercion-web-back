import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AcademicService } from '../application/use-cases/academic.service';
import { AttendanceOrmEntity } from '../infrastructure/database/typeorm/attendance.orm-entity';
import { ObservationOrmEntity } from '../infrastructure/database/typeorm/observation.orm-entity';
import { ReferralOrmEntity } from '../infrastructure/database/typeorm/referral.orm-entity';
import { StudentOrmEntity } from '../infrastructure/database/typeorm/student.orm-entity';
import { TeacherReportOrmEntity } from '../infrastructure/database/typeorm/teacher-report.orm-entity';
import { AttendanceController } from './controllers/attendance.controller';
import { ObservationsController } from './controllers/observations.controller';
import { ReferralsController } from './controllers/referrals.controller';
import { ReportsController } from './controllers/reports.controller';
import { RiskController } from './controllers/risk.controller';
import { StudentsController } from './controllers/students.controller';
import { TeacherReportsController } from './controllers/teacher-reports.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      StudentOrmEntity,
      ReferralOrmEntity,
      ObservationOrmEntity,
      AttendanceOrmEntity,
      TeacherReportOrmEntity,
    ]),
  ],
  controllers: [
    StudentsController,
    RiskController,
    ReferralsController,
    ObservationsController,
    AttendanceController,
    TeacherReportsController,
    ReportsController,
  ],
  providers: [AcademicService],
})
export class AcademicModule {}
