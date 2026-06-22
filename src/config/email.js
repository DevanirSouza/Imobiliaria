const nodemailer = require('nodemailer');
require('dotenv').config();

const config = {
  host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
  port: parseInt(process.env.SMTP_PORT || '2525', 10),
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || ''
  }
};

let transporter;

// Se as credenciais estiverem preenchidas, cria o transporter real. Caso contrário, gera um mock para dev.
if (config.auth.user && config.auth.pass) {
  transporter = nodemailer.createTransport(config);
} else {
  transporter = {
    sendMail: async (mailOptions) => {
      console.log('\n==================================================');
      console.log('📧 ENVIANDO E-MAIL (MOCK DEVELOPMENT)');
      console.log(`De:      ${mailOptions.from || process.env.EMAIL_FROM}`);
      console.log(`Para:    ${mailOptions.to}`);
      console.log(`Assunto: ${mailOptions.subject}`);
      console.log('--------------------------------------------------');
      console.log(mailOptions.text || mailOptions.html);
      console.log('==================================================\n');
      return { messageId: 'mock-msg-' + Math.random().toString(36).substring(7) };
    }
  };
}

module.exports = transporter;
