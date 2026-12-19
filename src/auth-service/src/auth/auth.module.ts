import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PgService } from '../database/pg.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard, RolesGuard } from './roles.guard';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'code_warrior_dev_jwt_secret_2026',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '24h' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, PgService, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
