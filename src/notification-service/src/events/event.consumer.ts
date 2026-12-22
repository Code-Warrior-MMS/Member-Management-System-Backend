import { Controller } from '@nestjs/common';
import { EventPattern } from '@nestjs/microservices';
import { EmailService } from '../email/email.service';
import { NotificationsService } from '../notifications/notifications.service';

export interface NotificationEventPayload {
  memberId: number;
  fullName?: string;
  email?: string;
  amount?: number;
  expiryDate?: string;
  reason?: string;
}

export interface NotificationEventEnvelope {
  eventId?: string;
  timestamp?: string;
  payload: NotificationEventPayload;
}

type ContentBuilder = (payload: NotificationEventPayload) => string;

const EVENT_CONTENT: Record<
  string,
  { title: string; message: ContentBuilder }
> = {
  'member.approved': {
    title: 'Membership approved',
    message: (p) =>
      `Dear ${p.fullName ?? 'member'}, your membership has been approved.`,
  },
  'member.suspended': {
    title: 'Membership suspended',
    message: (p) =>
      `Dear ${p.fullName ?? 'member'}, your membership has been suspended. Reason: ${
        p.reason ?? 'not specified'
      }.`,
  },
  'payment.completed': {
    title: 'Payment received',
    message: (p) =>
      `Dear ${p.fullName ?? 'member'}, we received your payment of ${
        p.amount ?? 'your fee'
      }.`,
  },
  'renewal.due': {
    title: 'Renewal due',
    message: (p) =>
      `Dear ${p.fullName ?? 'member'}, your membership expires on ${
        p.expiryDate ?? 'soon'
      }. Please renew.`,
  },
  'renewal.grace_warning': {
    title: 'Renewal grace warning',
    message: (p) =>
      `Dear ${p.fullName ?? 'member'}, your membership will be suspended soon. Renew before ${
        p.expiryDate ?? 'the deadline'
      }.`,
  },
};

@Controller()
export class EventConsumer {
  constructor(
    private readonly notifications: NotificationsService,
    private readonly email: EmailService,
  ) {}

  @EventPattern('member.approved')
  async onMemberApproved(envelope: NotificationEventEnvelope) {
    await this.handle('member.approved', envelope);
  }

  @EventPattern('member.suspended')
  async onMemberSuspended(envelope: NotificationEventEnvelope) {
    await this.handle('member.suspended', envelope);
  }

  @EventPattern('payment.completed')
  async onPaymentCompleted(envelope: NotificationEventEnvelope) {
    await this.handle('payment.completed', envelope);
  }

  @EventPattern('renewal.due')
  async onRenewalDue(envelope: NotificationEventEnvelope) {
    await this.handle('renewal.due', envelope);
  }

  @EventPattern('renewal.grace_warning')
  async onRenewalGraceWarning(envelope: NotificationEventEnvelope) {
    await this.handle('renewal.grace_warning', envelope);
  }

  private async handle(
    type: string,
    envelope: NotificationEventEnvelope,
  ): Promise<void> {
    try {
      const payload = envelope?.payload ?? ({} as NotificationEventPayload);
      const content = EVENT_CONTENT[type];
      const title = content?.title ?? 'Notification';
      const message = content
        ? content.message(payload)
        : 'You have a new notification.';

      await this.notifications.save(payload.memberId, type, title, message);
      if (payload.email) {
        await this.email.send(payload.email, title, message);
      }
    } catch (err) {
      console.error(
        `notification-service: failed to process event ${type}`,
        err,
      );
    }
  }
}
