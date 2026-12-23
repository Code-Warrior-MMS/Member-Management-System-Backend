import { Module } from '@nestjs/common';
import { PgService } from '../database/pg.service';
import { NotificationsService } from './notifications.service';

@Module({
  providers: [NotificationsService, PgService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
