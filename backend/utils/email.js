import nodemailer from 'nodemailer';

// Create reusable transporter
const createTransporter = () => {
  if (process.env.EMAIL_SERVICE === 'gmail') {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });
  }

  // For other email services
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: process.env.EMAIL_PORT == 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD
    }
  });
};

// Send email
export const sendEmail = async (options) => {
  const transporter = createTransporter();

  const message = {
    from: process.env.EMAIL_FROM || `SESWA <${process.env.EMAIL_USER}>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html
  };

  const info = await transporter.sendMail(message);

  console.log('Email sent:', info.messageId);
  return info;
};

// Email templates
export const emailTemplates = {
  welcome: (name) => ({
    subject: 'Welcome to SESWA',
    html: `
      <h1>Welcome to SESWA, ${name}!</h1>
      <p>Your account has been created successfully.</p>
      <p>You can now access all the features of our platform.</p>
    `
  }),

  accountApproved: (name) => ({
    subject: 'Your SESWA Account Has Been Approved',
    html: `
      <h1>Congratulations, ${name}!</h1>
      <p>Your account has been approved by our administrators.</p>
      <p>You can now access all features of the SESWA platform.</p>
    `
  }),

  eventRegistration: (name, eventTitle) => ({
    subject: `Registration Confirmed: ${eventTitle}`,
    html: `
      <h1>Registration Confirmed</h1>
      <p>Hi ${name},</p>
      <p>Your registration for <strong>${eventTitle}</strong> has been confirmed.</p>
      <p>We look forward to seeing you at the event!</p>
    `
  }),

  passwordReset: (name, resetUrl) => ({
    subject: 'Password Reset Request',
    html: `
      <h1>Password Reset</h1>
      <p>Hi ${name},</p>
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <a href="${resetUrl}">Reset Password</a>
      <p>This link will expire in 10 minutes.</p>
      <p>If you didn't request this, please ignore this email.</p>
    `
  })
};

