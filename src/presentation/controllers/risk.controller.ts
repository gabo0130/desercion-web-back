import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AcademicService } from '../../application/use-cases/academic.service';
import { Authorize } from '../guards/authorization.decorator';
import { AuthorizationGuard } from '../guards/authorization.guard';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard, AuthorizationGuard)
@Authorize({ anyOfRoles: ['DIRECTOR'] })
@Controller('risk')
export class RiskController {
  constructor(private readonly academicService: AcademicService) {}

  @Get()
  list(@Query() query: Record<string, string>) {
    return this.academicService.listRisk({
      page: Number(query.page ?? 1),
      limit: Number(query.limit ?? 20),
      risk_level: query.level as never,
      cohort: query.cohort,
    });
  }

  @Get('dashboard')
  dashboard() {
    return this.academicService.dashboard();
  }

  @Post('recalculate')
  recalculate() {
    return this.academicService.recalculateRisk();
  }
}
