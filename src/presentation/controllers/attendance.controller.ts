import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AcademicService } from '../../application/use-cases/academic.service';
import { Authorize } from '../guards/authorization.decorator';
import { AuthorizationGuard } from '../guards/authorization.guard';
import {
  JwtAuthGuard,
  type AuthenticatedRequest,
} from '../guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard, AuthorizationGuard)
@Controller()
export class AttendanceController {
  constructor(private readonly academicService: AcademicService) {}

  @Get('referrals/:id/attendance')
  list(@Param('id', ParseUUIDPipe) referralId: string) {
    return this.academicService.listAttendance(referralId);
  }

  @Post('referrals/:id/attendance')
  @Authorize({ anyOfRoles: ['BIENESTAR'] })
  create(
    @Param('id', ParseUUIDPipe) referralId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.academicService.createAttendance(
      referralId,
      body as never,
      request.user!.userId,
    );
  }

  @Put('attendance/:id')
  @Authorize({ anyOfRoles: ['BIENESTAR'] })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Record<string, unknown>,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.academicService.updateAttendance(
      id,
      body as never,
      request.user!.userId,
    );
  }
}
