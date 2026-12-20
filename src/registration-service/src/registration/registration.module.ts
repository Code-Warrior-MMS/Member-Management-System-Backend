import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PgService } from '../database/pg.service';
import { JwtAuthGuard, RolesGuard } from './auth.guard';
import { RegistrationController } from './registration.controller';
import { RegistrationService } from './registration.service';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'code_warrior_dev_jwt_secret_2026',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '24h' },
    }),
  ],
  controllers: [RegistrationController],
  providers: [RegistrationService, PgService, JwtAuthGuard, RolesGuard],
  exports: [RegistrationService],
})
export class RegistrationModule {}
