const { body, validationResult } = require('express-validator');

// Middleware auxiliar para verificar se existem erros de validação
const validateResults = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Se for uma requisição de API (JSON ou Ajax)
    if (req.xhr || req.path.startsWith('/api/') || (req.headers.accept && req.headers.accept.includes('application/json'))) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    
    // Para renderização tradicional, armazena erros na sessão temporária
    req.session = req.session || {};
    req.session.validationErrors = errors.array();
    req.session.formData = req.body;
    return res.redirect('back');
  }
  next();
};

const loginRules = [
  body('email').trim().isEmail().withMessage('Por favor, informe um e-mail válido.'),
  body('password').notEmpty().withMessage('A senha é de preenchimento obrigatório.'),
  validateResults
];

const registerRules = [
  body('name').trim().notEmpty().withMessage('O nome completo é obrigatório.'),
  body('email').trim().isEmail().withMessage('Por favor, informe um e-mail válido.'),
  body('password').isLength({ min: 6 }).withMessage('A senha deve conter pelo menos 6 caracteres.'),
  body('phone').trim().notEmpty().withMessage('O número de telefone/WhatsApp é obrigatório.'),
  validateResults
];

const leadRules = [
  body('name').trim().notEmpty().withMessage('Seu nome é obrigatório.'),
  body('email').trim().isEmail().withMessage('Por favor, insira um e-mail válido.'),
  body('phone').trim().notEmpty().withMessage('Um número de telefone/WhatsApp de contato é obrigatório.'),
  body('message').trim().notEmpty().withMessage('A mensagem não pode estar em branco.'),
  body('type').isIn(['contact', 'proposal']).withMessage('Tipo de lead incorreto.'),
  body('value_proposal')
    .optional({ nullable: true, checkFalsy: true })
    .custom((val) => {
      // Converte string BRL "R$ 1.500.000,00" ou similar para número
      if (!val) return true;
      const parsed = parseFloat(String(val).replace(/[^0-9,-]/g, '').replace(',', '.'));
      if (isNaN(parsed) || parsed <= 0) {
        throw new Error('O valor da proposta deve ser maior que zero.');
      }
      return true;
    }),
  validateResults
];

const scheduleRules = [
  body('property_id').isInt().withMessage('ID do imóvel inválido.'),
  body('name').trim().notEmpty().withMessage('Seu nome completo é obrigatório.'),
  body('email').trim().isEmail().withMessage('Por favor, insira um e-mail válido.'),
  body('phone').trim().notEmpty().withMessage('Um número de telefone/WhatsApp é obrigatório.'),
  body('appointment_date').isDate({ format: 'YYYY-MM-DD' }).withMessage('Informe uma data de visita válida (AAAA-MM-DD).'),
  body('appointment_time').trim().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Informe um horário de visita válido (HH:MM).'),
  validateResults
];

module.exports = {
  loginRules,
  registerRules,
  leadRules,
  scheduleRules
};
