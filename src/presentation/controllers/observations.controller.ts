import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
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
export class ObservationsController {
  constructor(private readonly academicService: AcademicService) {}

  @Get('referrals/:id/observations')
  list(@Param('id', ParseUUIDPipe) referralId: string) {
    return this.academicService.listObservations(referralId);
  }

  @Post('referrals/:id/observations')
  @Authorize({ anyOfRoles: ['BIENESTAR'] })
  create(
    @Param('id', ParseUUIDPipe) referralId: string,
    @Body() body: Record<string, unknown>,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.academicService.createObservation(
      referralId,
      body as never,
      request.user!.userId,
    );
  }

  @Post('observations/:id/annul')
  @Authorize({ anyOfRoles: ['BIENESTAR'] })
  annul(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Record<string, unknown>,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.academicService.annulObservation(
      id,
      body as never,
      request.user!.userId,
    );
  }
}
