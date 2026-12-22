import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly transporter: Transporter;

  constructor() {
    const host = process.env.SMTP_HOST || 'localhost';
    const port = Number(process.env.SMTP_PORT || 1025);
    this.transporter = nodemailer.createTransport({ host, port, secure: false });
  }

  async send(to: string, subject: string, text: string): Promise<void> {
    const from = process.env.MAIL_FROM || 'notifications@codewarrior.org';
    await this.transporter.sendMail({ from, to, subject, text });
  }
}
