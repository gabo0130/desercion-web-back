import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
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
@Controller('referrals')
export class ReferralsController {
  constructor(private readonly academicService: AcademicService) {}

  @Get()
  list(@Query() query: Record<string, string>) {
    return this.academicService.listReferrals({
      page: Number(query.page ?? 1),
      limit: Number(query.limit ?? 20),
      status: query.status as never,
      search: query.search,
    });
  }

  @Post()
  @Authorize({ anyOfRoles: ['DIRECTOR'] })
  create(
    @Body() body: Record<string, unknown>,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.academicService.createReferral(
      body as never,
      request.user!.userId,
    );
  }

  @Get(':id')
  getById(@Param('id', ParseUUIDPipe) id: string) {
    return this.academicService.getReferral(id);
  }

  @Put(':id')
  @Authorize({ anyOfRoles: ['BIENESTAR'] })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Record<string, unknown>,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.academicService.updateReferral(
      id,
      body as never,
      request.user!.userId,
    );
  }
}
