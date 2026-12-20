import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthPayload, JwtAuthGuard, Roles, RolesGuard } from './auth.guard';
import { CreateMemberDto, UpdateMemberStatusDto } from './dto/registration.dto';
import { RegistrationService } from './registration.service';

@Controller()
export class RegistrationController {
  constructor(private readonly registrationService: RegistrationService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'registration-service' };
  }

  @Post('api/members')
  createMember(@Body() dto: CreateMemberDto) {
    return this.registrationService.createMember(dto);
  }

  @Get('api/members')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN_APPROVER', 'FINANCE_OFFICER')
  listMembers(
    @Query('status') status?: string,
    @Query('tier') tier?: string,
    @Query('q') q?: string,
  ) {
    return this.registrationService.listMembers({ status, tier, q });
  }

  @Get('api/members/me')
  @UseGuards(JwtAuthGuard)
  getMyMembership(@Req() req: { user: AuthPayload }) {
    return this.registrationService.getMyMembership(req.user);
  }

  @Get('api/members/:id')
  @UseGuards(JwtAuthGuard)
  getMember(@Param('id') id: string, @Req() req: { user: AuthPayload }) {
    return this.registrationService.getMember(id, req.user);
  }

  @Get('api/members/:id/qr-card')
  @UseGuards(JwtAuthGuard)
  getQrCard(@Param('id') id: string, @Req() req: { user: AuthPayload }) {
    return this.registrationService.getQrCard(id, req.user);
  }

  @Patch('api/members/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN_APPROVER')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateMemberStatusDto) {
    return this.registrationService.updateStatus(id, dto);
  }
}
