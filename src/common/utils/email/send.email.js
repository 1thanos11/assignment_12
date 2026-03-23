import nodemailer from "nodemailer";

import {
  APPLICATION_NAME,
  EMAIL_PASS,
  EMAIL_USER,
} from "../../../../config/config.service.js";

export const sendEmail = async ({
  to,
  cc,
  bcc,
  attachments,
  subject,
  html,
} = {}) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: `"${APPLICATION_NAME}" <${EMAIL_USER}>`,
    to,
    cc,
    bcc,
    attachments,
    subject,
    html,
  });
};
