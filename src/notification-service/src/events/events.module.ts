import { Module } from '@nestjs/common';
import { EmailModule } from '../email/email.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { EventConsumer } from './event.consumer';

@Module({
  imports: [NotificationsModule, EmailModule],
  controllers: [EventConsumer],
})
export class EventsModule {}
