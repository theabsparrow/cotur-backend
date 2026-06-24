import nodemailer from "nodemailer";
import { env } from "../config/env";

export class EmailService {
  private static transporter = nodemailer.createTransport({
    host: env.SMTP_HOST || "localhost",
    port: Number(env.SMTP_PORT) || 587,
    auth: env.SMTP_USER && env.SMTP_PASS ? {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    } : undefined,
  });

  /**
   * Sends a verification or password reset email.
   * Fallback to console logging if credentials are not set.
   * 
   * @param to Recipient's email address
   * @param subject Email subject
   * @param text Email text body
   * @param html Email HTML body
   */
  public static async sendEmail(to: string, subject: string, text: string, html?: string): Promise<boolean> {
    const { SMTP_USER, SMTP_PASS, SMTP_FROM } = env;

    if (!SMTP_USER || !SMTP_PASS) {
      console.log(`[EMAIL MOCK] From: ${SMTP_FROM} | To: ${to} | Subject: ${subject}`);
      console.log(`[EMAIL BODY] ${text}`);
      return true;
    }

    try {
      const mailOptions = {
        from: SMTP_FROM,
        to,
        subject,
        text,
        html,
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log(`[Email Service] Email sent successfully: ${info.messageId}`);
      return true;
    } catch (error) {
      console.error(`[Email Service] Failed to send email to ${to}:`, error);
      return false;
    }
  }
}
