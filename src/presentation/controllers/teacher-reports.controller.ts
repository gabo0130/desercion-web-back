import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AcademicService } from '../../application/use-cases/academic.service';
import { Authorize } from '../guards/authorization.decorator';
import { AuthorizationGuard } from '../guards/authorization.guard';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard, AuthorizationGuard)
@Authorize({ anyOfRoles: ['DIRECTOR'] })
@Controller('teacher-reports')
export class TeacherReportsController {
  constructor(private readonly academicService: AcademicService) {}

  @Get()
  list(@Query() query: Record<string, string>) {
    return this.academicService.listTeacherReports({
      page: Number(query.page ?? 1),
      limit: Number(query.limit ?? 20),
      status: query.status,
      student_id: query.student_id,
    });
  }

  @Post()
  create(@Body() body: Record<string, unknown>) {
    return this.academicService.createTeacherReport(body as never);
  }
}
