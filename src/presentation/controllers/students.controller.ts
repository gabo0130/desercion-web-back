import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import * as XLSX from 'xlsx';
import { AcademicService } from '../../application/use-cases/academic.service';
import { Authorize } from '../guards/authorization.decorator';
import { AuthorizationGuard } from '../guards/authorization.guard';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard, AuthorizationGuard)
@Authorize({ anyOfRoles: ['DIRECTOR'] })
@Controller('students')
export class StudentsController {
  constructor(private readonly academicService: AcademicService) {}

  @Get()
  list(@Query() query: Record<string, string>) {
    return this.academicService.listStudents({
      page: Number(query.page ?? 1),
      limit: Number(query.limit ?? 20),
      search: query.search,
      status: query.status as never,
      risk_level: query.risk_level as never,
      cohort: query.cohort,
    });
  }

  @Post()
  create(@Body() body: Record<string, unknown>) {
    return this.academicService.createStudent(body as never);
  }

  @Get(':id')
  getById(@Param('id', ParseUUIDPipe) id: string) {
    return this.academicService.getStudent(id);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.academicService.updateStudent(id, body as never);
  }

  @Delete(':id')
  delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.academicService.deleteStudent(id);
  }

  @Post('bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUpload(@UploadedFile() file: { buffer: Buffer } | undefined) {
    if (!file) {
      throw new Error('file is required');
    }

    const workbook = XLSX.read(file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets[sheetName],
      { defval: null },
    );

    const parsedRows = rows.map((row) => ({
      student_id_internal: String(
        row.student_id_internal ?? row['student_id_internal'] ?? '',
      ).trim(),
      first_name: String(row.first_name ?? row['first_name'] ?? '').trim(),
      last_name: String(row.last_name ?? row['last_name'] ?? '').trim(),
      email: String(row.email ?? row['email'] ?? '').trim(),
      phone: row.phone ? String(row.phone).trim() : null,
      program: String(row.program ?? row['program'] ?? '').trim(),
      cohort: String(row.cohort ?? row['cohort'] ?? '').trim(),
      enrollment_status: (row.enrollment_status ??
        row['enrollment_status'] ??
        'ACTIVE') as never,
    }));

    return this.academicService.bulkUploadStudents(parsedRows as never);
  }
}
