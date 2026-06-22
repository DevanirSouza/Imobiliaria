const transporter = require('../config/email');
require('dotenv').config();

const EMAIL_FROM = process.env.EMAIL_FROM || 'contato@suaimobiliaria.com.br';
const COMPANY_NAME = process.env.COMPANY_NAME || 'Imobiliária Premium SaaS';

/**
 * Envia um alerta de novo lead (contato simples) para o corretor responsável.
 */
const sendLeadNotification = async (lead, property, broker) => {
  const brokerEmail = broker ? broker.email : EMAIL_FROM;
  const propertyTitle = property ? property.title : 'Contato Geral / Sem Imóvel';

  const html = `
    <div style="font-family: 'Inter', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #E2E8F0; border-radius: 12px; background-color: #FFFFFF;">
      <h2 style="color: #0F172A; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 20px; border-bottom: 2px solid #059669; padding-bottom: 15px; margin-top: 0;">🎯 Novo Lead Recebido!</h2>
      <p style="color: #1E293B; font-size: 15px; line-height: 1.5;">Um novo cliente entrou em contato manifestando interesse em um imóvel:</p>
      
      <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
        <tr style="background-color: #F8FAFC;">
          <td style="padding: 12px; font-weight: bold; width: 140px; color: #64748B; border-bottom: 1px solid #E2E8F0;">Nome:</td>
          <td style="padding: 12px; color: #1E293B; border-bottom: 1px solid #E2E8F0;">${lead.name}</td>
        </tr>
        <tr>
          <td style="padding: 12px; font-weight: bold; color: #64748B; border-bottom: 1px solid #E2E8F0;">E-mail:</td>
          <td style="padding: 12px; color: #1E293B; border-bottom: 1px solid #E2E8F0;"><a href="mailto:${lead.email}" style="color: #2563EB; text-decoration: none;">${lead.email}</a></td>
        </tr>
        <tr style="background-color: #F8FAFC;">
          <td style="padding: 12px; font-weight: bold; color: #64748B; border-bottom: 1px solid #E2E8F0;">Telefone:</td>
          <td style="padding: 12px; color: #1E293B; border-bottom: 1px solid #E2E8F0;"><a href="tel:${lead.phone}" style="color: #1E293B; text-decoration: none;">${lead.phone}</a></td>
        </tr>
        <tr>
          <td style="padding: 12px; font-weight: bold; color: #64748B; border-bottom: 1px solid #E2E8F0;">Imóvel:</td>
          <td style="padding: 12px; color: #1E293B; border-bottom: 1px solid #E2E8F0;"><strong>${propertyTitle}</strong></td>
        </tr>
        <tr style="background-color: #F8FAFC;">
          <td style="padding: 12px; font-weight: bold; color: #64748B; vertical-align: top;">Mensagem:</td>
          <td style="padding: 12px; color: #1E293B; line-height: 1.4;">${lead.message}</td>
        </tr>
      </table>
      
      <p style="margin-top: 30px; font-size: 11px; color: #94A3B8; text-align: center; line-height: 1.4;">
        Este é um e-mail transacional automatizado gerado pelo portal da <strong>${COMPANY_NAME}</strong>.<br/>
        Acesse o CRM do painel administrativo para atualizar o status deste cliente.
      </p>
    </div>
  `;

  return transporter.sendMail({
    from: `"${COMPANY_NAME}" <${EMAIL_FROM}>`,
    to: brokerEmail,
    subject: `[Lead Portal] ${lead.name} - ${propertyTitle}`,
    html
  });
};

/**
 * Envia uma alerta de nova proposta financeira (compra/venda) para o corretor.
 */
const sendProposalNotification = async (lead, property, broker) => {
  const brokerEmail = broker ? broker.email : EMAIL_FROM;
  const propertyTitle = property ? property.title : 'Imóvel Geral';
  const proposalValueFormatted = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(lead.value_proposal);

  const html = `
    <div style="font-family: 'Inter', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #E2E8F0; border-radius: 12px; background-color: #FFFFFF;">
      <h2 style="color: #0F172A; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 20px; border-bottom: 2px solid #10B981; padding-bottom: 15px; margin-top: 0;">🔥 Proposta Financeira Recebida!</h2>
      <p style="color: #1E293B; font-size: 15px; line-height: 1.5;">Uma proposta formal foi enviada pelo portal imobiliário:</p>
      
      <div style="background-color: #10B981; color: #FFFFFF; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; box-shadow: 0 4px 6px -1px rgba(16, 185, 129, 0.2);">
        <span style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; opacity: 0.9;">Valor da Proposta Comercial</span><br/>
        <strong style="font-size: 26px; font-weight: 800;">${proposalValueFormatted}</strong>
      </div>

      <table style="width: 100%; border-collapse: collapse;">
        <tr style="background-color: #F8FAFC;">
          <td style="padding: 12px; font-weight: bold; width: 140px; color: #64748B; border-bottom: 1px solid #E2E8F0;">Proponente:</td>
          <td style="padding: 12px; color: #1E293B; border-bottom: 1px solid #E2E8F0;">${lead.name}</td>
        </tr>
        <tr>
          <td style="padding: 12px; font-weight: bold; color: #64748B; border-bottom: 1px solid #E2E8F0;">E-mail:</td>
          <td style="padding: 12px; color: #1E293B; border-bottom: 1px solid #E2E8F0;"><a href="mailto:${lead.email}" style="color: #2563EB; text-decoration: none;">${lead.email}</a></td>
        </tr>
        <tr style="background-color: #F8FAFC;">
          <td style="padding: 12px; font-weight: bold; color: #64748B; border-bottom: 1px solid #E2E8F0;">Telefone:</td>
          <td style="padding: 12px; color: #1E293B; border-bottom: 1px solid #E2E8F0;"><a href="tel:${lead.phone}" style="color: #1E293B; text-decoration: none;">${lead.phone}</a></td>
        </tr>
        <tr>
          <td style="padding: 12px; font-weight: bold; color: #64748B; border-bottom: 1px solid #E2E8F0;">Imóvel Alvo:</td>
          <td style="padding: 12px; color: #1E293B; border-bottom: 1px solid #E2E8F0;"><strong>${propertyTitle}</strong></td>
        </tr>
        <tr style="background-color: #F8FAFC;">
          <td style="padding: 12px; font-weight: bold; color: #64748B; vertical-align: top;">Mensagem/Condições:</td>
          <td style="padding: 12px; color: #1E293B; line-height: 1.4;">${lead.message}</td>
        </tr>
      </table>

      <p style="margin-top: 30px; font-size: 11px; color: #94A3B8; text-align: center; line-height: 1.4;">
        Entre em contato imediatamente com o proponente para consolidar a negociação.<br/>
        Gerencie e altere o status deste lead no Painel Administrativo.
      </p>
    </div>
  `;

  return transporter.sendMail({
    from: `"${COMPANY_NAME}" <${EMAIL_FROM}>`,
    to: brokerEmail,
    subject: `💰 [Proposta] ${proposalValueFormatted} - ${lead.name}`,
    html
  });
};

/**
 * Envia e-mails de agendamento de visitas para o corretor (alerta) e para o cliente (confirmação recebida).
 */
const sendScheduleNotification = async (schedule, property, broker) => {
  const brokerEmail = broker ? broker.email : EMAIL_FROM;
  const propertyTitle = property ? property.title : 'Imóvel de Visita';
  const formattedDate = new Date(schedule.appointment_date + 'T00:00:00').toLocaleDateString('pt-BR');

  // HTML enviado para o corretor responsável
  const brokerHtml = `
    <div style="font-family: 'Inter', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #E2E8F0; border-radius: 12px; background-color: #FFFFFF;">
      <h2 style="color: #0F172A; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 20px; border-bottom: 2px solid #2563EB; padding-bottom: 15px; margin-top: 0;">📅 Nova Solicitação de Visita</h2>
      <p style="color: #1E293B; font-size: 15px; line-height: 1.5;">Um cliente agendou uma visita pelo portal imobiliário:</p>
      
      <div style="border-left: 4px solid #2563EB; padding: 15px; margin: 20px 0; background-color: #F8FAFC; border-radius: 0 8px 8px 0;">
        <p style="margin: 0; color: #0F172A; font-size: 16px; font-weight: bold;">Data: ${formattedDate}</p>
        <p style="margin: 6px 0 0 0; color: #0F172A; font-size: 16px; font-weight: bold;">Horário: ${schedule.appointment_time}h</p>
      </div>

      <table style="width: 100%; border-collapse: collapse;">
        <tr style="background-color: #F8FAFC;">
          <td style="padding: 12px; font-weight: bold; width: 140px; color: #64748B; border-bottom: 1px solid #E2E8F0;">Cliente:</td>
          <td style="padding: 12px; color: #1E293B; border-bottom: 1px solid #E2E8F0;">${schedule.name}</td>
        </tr>
        <tr>
          <td style="padding: 12px; font-weight: bold; color: #64748B; border-bottom: 1px solid #E2E8F0;">E-mail:</td>
          <td style="padding: 12px; color: #1E293B; border-bottom: 1px solid #E2E8F0;"><a href="mailto:${schedule.email}" style="color: #2563EB; text-decoration: none;">${schedule.email}</a></td>
        </tr>
        <tr style="background-color: #F8FAFC;">
          <td style="padding: 12px; font-weight: bold; color: #64748B; border-bottom: 1px solid #E2E8F0;">Telefone:</td>
          <td style="padding: 12px; color: #1E293B; border-bottom: 1px solid #E2E8F0;"><a href="tel:${schedule.phone}" style="color: #1E293B; text-decoration: none;">${schedule.phone}</a></td>
        </tr>
        <tr>
          <td style="padding: 12px; font-weight: bold; color: #64748B; border-bottom: 1px solid #E2E8F0;">Imóvel:</td>
          <td style="padding: 12px; color: #1E293B; border-bottom: 1px solid #E2E8F0;"><strong>${propertyTitle}</strong></td>
        </tr>
      </table>

      <p style="margin-top: 30px; font-size: 11px; color: #94A3B8; text-align: center; line-height: 1.4;">
        Confirme esta data ou entre em contato para alinhar os detalhes da visita no painel de administração.
      </p>
    </div>
  `;

  // Envia e-mail de notificação para o corretor
  await transporter.sendMail({
    from: `"${COMPANY_NAME}" <${EMAIL_FROM}>`,
    to: brokerEmail,
    subject: `📅 [Visita Solicitada] ${formattedDate} - ${schedule.appointment_time}h - ${schedule.name}`,
    html: brokerHtml
  });

  // HTML enviado para o cliente que fez o agendamento
  const clientHtml = `
    <div style="font-family: 'Inter', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #E2E8F0; border-radius: 12px; background-color: #FFFFFF;">
      <h2 style="color: #0F172A; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 20px; border-bottom: 2px solid #2563EB; padding-bottom: 15px; margin-top: 0;">Olá, ${schedule.name}!</h2>
      <p style="color: #1E293B; font-size: 15px; line-height: 1.5;">Confirmamos o recebimento da sua solicitação de visita para o imóvel <strong>${propertyTitle}</strong>.</p>
      
      <p style="color: #1E293B; font-size: 15px; line-height: 1.5;">Reservamos a seguinte data prévia para a visita:</p>
      
      <div style="border-left: 4px solid #2563EB; padding: 15px; margin: 20px 0; background-color: #F8FAFC; border-radius: 0 8px 8px 0;">
        <p style="margin: 0; color: #0F172A; font-size: 16px; font-weight: bold;">Data: ${formattedDate}</p>
        <p style="margin: 6px 0 0 0; color: #0F172A; font-size: 16px; font-weight: bold;">Horário sugerido: ${schedule.appointment_time}h</p>
      </div>

      <p style="color: #475569; font-size: 14px; line-height: 1.5; margin-top: 20px;">
        Um de nossos corretores especialistas analisará a data e entrará em contato por WhatsApp ou telefone para confirmar a visita ou sugerir alternativas em breve.
      </p>

      <p style="margin-top: 30px; font-size: 12px; color: #2563EB; font-weight: bold; text-align: center;">
        Agradecemos o seu interesse! Equipe ${COMPANY_NAME}.
      </p>
    </div>
  `;

  try {
    // Envia e-mail de confirmação para o cliente
    await transporter.sendMail({
      from: `"${COMPANY_NAME}" <${EMAIL_FROM}>`,
      to: schedule.email,
      subject: `Solicitação de visita recebida! - ${COMPANY_NAME}`,
      html: clientHtml
    });
  } catch (err) {
    console.error('Erro ao enviar e-mail de agendamento para o cliente:', err.message);
  }
};

module.exports = {
  sendLeadNotification,
  sendProposalNotification,
  sendScheduleNotification
};
