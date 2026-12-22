import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { PgService } from './database/pg.service';

@Module({
  imports: [AuthModule],
  providers: [PgService],
})
export class AppModule {}
