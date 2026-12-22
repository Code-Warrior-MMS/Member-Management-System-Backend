import { Injectable } from '@nestjs/common';
import { PgService } from '../database/pg.service';

export interface NotificationRecord {
  id: number;
  user_id: number;
  type: string;
  title: string;
  message: string;
  read_at: string | null;
  created_at: string;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly pg: PgService) {}

  async save(
    userId: number,
    type: string,
    title: string,
    message: string,
  ): Promise<NotificationRecord> {
    const result = await this.pg.query<NotificationRecord>(
      `INSERT INTO notification.notifications (user_id, type, title, message)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, type, title, message, read_at, created_at`,
      [userId, type, title, message],
    );
    return result.rows[0];
  }

  async listByUser(
    userId: number,
    unreadOnly: boolean,
  ): Promise<NotificationRecord[]> {
    const result = await this.pg.query<NotificationRecord>(
      `SELECT id, user_id, type, title, message, read_at, created_at
       FROM notification.notifications
       WHERE user_id = $1
       ${unreadOnly ? 'AND read_at IS NULL' : ''}
       ORDER BY created_at DESC`,
      [userId],
    );
    return result.rows;
  }

  async markRead(id: number): Promise<NotificationRecord | null> {
    const result = await this.pg.query<NotificationRecord>(
      `UPDATE notification.notifications
       SET read_at = NOW()
       WHERE id = $1
       RETURNING id, user_id, type, title, message, read_at, created_at`,
      [id],
    );
    return result.rows[0] ?? null;
  }
}
