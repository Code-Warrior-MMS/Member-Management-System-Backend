import { Module } from '@nestjs/common';
import { PgService } from './database/pg.service';
import { HealthController } from './health/health.controller';

@Module({
  controllers: [HealthController],
  providers: [PgService],
})
export class AppModule {}
