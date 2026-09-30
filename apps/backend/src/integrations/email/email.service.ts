import nodemailer from "nodemailer";
import type { Sender } from "@prisma/client";
export const sendEmail = async (sender: Sender, recipient: string, subject: string, body: string) => {
  const transport = nodemailer.createTransport({ host: sender.smtpHost, port: sender.smtpPort, secure: sender.smtpPort === 465, auth: { user: sender.smtpUsername, pass: sender.smtpPassword } });
  const result = await transport.sendMail({ from: `${sender.name} <${sender.email}>`, to: recipient, subject, text: body });
  return { messageId: result.messageId, accepted: result.accepted.map(String), rejected: result.rejected.map(String), previewUrl: nodemailer.getTestMessageUrl(result) ?? undefined };
};
