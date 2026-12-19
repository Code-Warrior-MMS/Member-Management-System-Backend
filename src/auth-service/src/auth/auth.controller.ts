import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto, UpdateUserRoleDto } from './dto/auth.dto';
import { JwtAuthGuard, Roles, RolesGuard } from './roles.guard';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'auth-service' };
  }

  @Post('api/auth/register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('api/auth/login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('api/auth/verify')
  @UseGuards(JwtAuthGuard)
  verify(@Req() req: any) {
    return { valid: true, user: req.user };
  }

  @Get('api/users')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN_APPROVER')
  listUsers() {
    return this.authService.listUsers();
  }

  @Patch('api/users/:id/role')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN_APPROVER')
  updateUserRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.authService.updateUserRole(id, dto);
  }
}
