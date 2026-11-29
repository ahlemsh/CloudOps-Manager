import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly config: ConfigService) {}

  async sendPasswordResetEmail(email: string, resetUrl: string): Promise<void> {
    const host = this.config.get<string>('SMTP_HOST');
    const user =
      this.config.get<string>('SMTP_USER') ??
      this.config.get<string>('SMTP_USERNAME');
    const password = this.config.get<string>('SMTP_PASSWORD');
    const port = Number(this.config.get<string>('SMTP_PORT', '587'));
    const secure =
      this.config.get<string>('SMTP_SECURE') === 'true' || port === 465;
    const requireTLS =
      this.config.get<string>('SMTP_USE_TLS') === 'true' && !secure;
    const from =
      this.config.get<string>('SMTP_FROM') ??
      this.config.get<string>('SMTP_FROM_EMAIL') ??
      user;
    const fromName = this.config.get<string>('SMTP_FROM_NAME');

    if (!host || !user || !password || !from || !Number.isInteger(port) || port <= 0) {
      throw new ServiceUnavailableException(
        'Password reset email is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASSWORD and SMTP_FROM.',
      );
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      requireTLS,
      auth: { user, pass: password },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });

    try {
      await transporter.sendMail({
        from: fromName ? { name: fromName, address: from } : from,
        to: email,
        subject: 'Réinitialisation de votre mot de passe CloudOps Manager',
        text: `Pour réinitialiser votre mot de passe, ouvrez ce lien (valable 1 heure) : ${resetUrl}`,
        html: `<p>Vous avez demandé la réinitialisation de votre mot de passe.</p><p><a href="${resetUrl}">Choisir un nouveau mot de passe</a></p><p>Ce lien expire dans une heure. Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.</p>`,
      });
    } catch (error) {
      this.logger.error(
        `Unable to send password reset email to ${email}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException('Unable to send the password reset email.');
    } finally {
      transporter.close();
    }
  }
}
