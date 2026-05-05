import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AcademicService } from '../../application/use-cases/academic.service';
import { Authorize } from '../guards/authorization.decorator';
import { AuthorizationGuard } from '../guards/authorization.guard';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard, AuthorizationGuard)
@Authorize({ anyOfRoles: ['DIRECTOR'] })
@Controller('reports')
export class ReportsController {
  constructor(private readonly academicService: AcademicService) {}

  @Get('students-at-risk')
  studentsAtRisk(@Query() query: Record<string, string>) {
    return this.academicService.studentsAtRiskReport({
      risk_level: query.risk_level as never,
      cohort: query.cohort,
      program: query.program,
      format: query.format,
    });
  }

  @Get('referrals-summary')
  referralsSummary(@Query() query: Record<string, string>) {
    return this.academicService.referralsSummary({
      cohort: query.cohort,
      status: query.status as never,
    });
  }
}
