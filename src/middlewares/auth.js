const jwt = require('jsonwebtoken');
const { User } = require('../models');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'sua_chave_secreta_jwt_segura_256bits';

// Middleware para verificar JWT em cookies
const verifyJWT = async (req, res, next) => {
  const { accessToken, refreshToken } = req.cookies || {};

  // Caso não exista o Access Token
  if (!accessToken) {
    // Se existir o Refresh Token, tenta a renovação silenciosa (Silent Refresh)
    if (refreshToken) {
      try {
        const decodedRefresh = jwt.verify(refreshToken, JWT_SECRET);
        const user = await User.findByPk(decodedRefresh.id);

        if (!user) {
          return clearAuthCookiesAndRedirect(res);
        }

        // Cria um novo Access Token de 15 minutos
        const newAccessToken = jwt.sign(
          { id: user.id, name: user.name, role: user.role, email: user.email },
          JWT_SECRET,
          { expiresIn: '15m' }
        );

        res.cookie('accessToken', newAccessToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          maxAge: 15 * 60 * 1000 // 15 minutos
        });

        req.user = { id: user.id, name: user.name, role: user.role, email: user.email };
        res.locals.user = req.user; // Compartilha com os templates EJS
        return next();
      } catch (err) {
        return clearAuthCookiesAndRedirect(res);
      }
    }
    
    // Sem credenciais logadas, segue como visitante público
    req.user = null;
    res.locals.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(accessToken, JWT_SECRET);
    req.user = decoded;
    res.locals.user = decoded;
    return next();
  } catch (err) {
    // Se o Access Token expirou e o Refresh Token existe, renova silenciosamente
    if (err.name === 'TokenExpiredError' && refreshToken) {
      try {
        const decodedRefresh = jwt.verify(refreshToken, JWT_SECRET);
        const user = await User.findByPk(decodedRefresh.id);

        if (!user) {
          return clearAuthCookiesAndRedirect(res);
        }

        const newAccessToken = jwt.sign(
          { id: user.id, name: user.name, role: user.role, email: user.email },
          JWT_SECRET,
          { expiresIn: '15m' }
        );

        res.cookie('accessToken', newAccessToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          maxAge: 15 * 60 * 1000
        });

        req.user = { id: user.id, name: user.name, role: user.role, email: user.email };
        res.locals.user = req.user;
        return next();
      } catch (refreshErr) {
        return clearAuthCookiesAndRedirect(res);
      }
    }

    return clearAuthCookiesAndRedirect(res);
  }
};

const clearAuthCookiesAndRedirect = (res) => {
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.locals.user = null;
  return res.redirect('/login');
};

// Exige autenticação básica
const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.redirect('/login');
  }
  next();
};

// Exige perfil Administrador
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).render('pages/404', { message: 'Acesso negado. Apenas administradores do sistema.' });
  }
  next();
};

// Exige perfil Corretor ou Administrador
const requireBroker = (req, res, next) => {
  if (!req.user || (req.user.role !== 'broker' && req.user.role !== 'admin')) {
    return res.status(403).render('pages/404', { message: 'Acesso negado. Permissões exclusivas para corretores.' });
  }
  next();
};

module.exports = {
  verifyJWT,
  requireAuth,
  requireAdmin,
  requireBroker
};
