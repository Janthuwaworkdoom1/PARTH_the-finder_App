const nodemailer = require('nodemailer');

function createMailTransport(env = process.env) {
  const user = env.SMTP_USER;
  const pass = env.SMTP_PASS;
  const address = env.MAIL_FROM;
  if (!env.SMTP_HOST || !user || !pass || !address) {
    throw new Error('Email configuration is incomplete');
  }
  const port = Number(env.SMTP_PORT || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Invalid SMTP port');
  }
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user, pass },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
  });
  return {
    transporter,
    from: { name: env.MAIL_FROM_NAME || 'THE PARTH FINDER', address },
  };
}

module.exports = { createMailTransport };
