const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { loginRules, registerRules } = require('../middlewares/validate');
const { verifyJWT } = require('../middlewares/auth');

// Rotas de Renderização de Páginas (Web UI)
router.get('/login', (req, res) => {
  // Se já estiver logado, redireciona
  if (req.user) {
    return res.redirect(req.user.role === 'admin' || req.user.role === 'broker' ? '/admin' : '/');
  }
  
  // Captura erros de validação temporários da sessão
  const errors = req.session?.validationErrors || null;
  const formData = req.session?.formData || {};
  if (req.session) {
    delete req.session.validationErrors;
    delete req.session.formData;
  }

  res.render('pages/login', {
    errors,
    formData,
    title: 'Entrar - Imobiliária Premium'
  });
});

router.get('/register', (req, res) => {
  if (req.user) {
    return res.redirect('/');
  }

  const errors = req.session?.validationErrors || null;
  const formData = req.session?.formData || {};
  if (req.session) {
    delete req.session.validationErrors;
    delete req.session.formData;
  }

  res.render('pages/register', {
    errors,
    formData,
    title: 'Cadastrar-se - Imobiliária Premium'
  });
});

// Rotas de Ação da Web UI (Form Submissions)
router.post('/login', loginRules, authController.login);
router.post('/register', registerRules, authController.register);
router.get('/logout', authController.logout);

// Rotas de API (JSON AJAX requests)
router.post('/api/auth/login', loginRules, authController.login);
router.post('/api/auth/register', registerRules, authController.register);
router.post('/api/auth/logout', authController.logout);
router.get('/api/auth/me', verifyJWT, authController.getMe);

module.exports = router;
