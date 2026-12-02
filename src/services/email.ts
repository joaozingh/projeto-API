import nodemailer from "nodemailer";
import "dotenv/config";

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT),
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export async function enviarEmailRecuperacao(destino: string, token: string) {
  const link = `${process.env.FRONTEND_URL}/redefinir-senha?token=${token}`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: destino,
    subject: "Recuperação de senha",
    text: `Para redefinir sua senha, use o link abaixo (válido por 15 minutos):\n\n${link}\n\nSe você não pediu isso, ignore este e-mail.`,
  });
}