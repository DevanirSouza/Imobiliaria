const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'sua_chave_secreta_jwt_segura_256bits';

// Gera o token de acesso (15 minutos)
const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user.id, name: user.name, role: user.role, email: user.email },
    JWT_SECRET,
    { expiresIn: '15m' }
  );
};

// Gera o token de atualização (7 dias)
const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user.id },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Configurações padrão de cookies
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax'
};

const register = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    // Verifica se o e-mail já está cadastrado
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      if (req.xhr || req.path.startsWith('/api/')) {
        return res.status(400).json({ success: false, message: 'Este e-mail já está em uso.' });
      }
      req.session = req.session || {};
      req.session.validationErrors = [{ msg: 'Este e-mail já está em uso.' }];
      req.session.formData = req.body;
      return res.redirect('back');
    }

    // Cria o novo usuário
    const password_hash = bcrypt.hashSync(password, 10);
    const user = await User.create({
      name,
      email,
      password_hash,
      phone,
      role: 'customer' // Cadastro público é sempre cliente
    });

    // Gera os tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Salva nos cookies
    res.cookie('accessToken', accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
    res.cookie('refreshToken', refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });

    if (req.xhr || req.path.startsWith('/api/')) {
      return res.status(201).json({ success: true, message: 'Cadastro realizado com sucesso!', user: { id: user.id, name: user.name, role: user.role } });
    }

    return res.redirect('/');
  } catch (error) {
    console.error('Erro no registro de usuário:', error);
    if (req.xhr || req.path.startsWith('/api/')) {
      return res.status(500).json({ success: false, message: 'Erro interno ao realizar cadastro.' });
    }
    return res.status(500).render('pages/500', { error });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Busca o usuário
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return handleFailedLogin(req, res);
    }

    // Verifica a senha
    const isPasswordValid = bcrypt.compareSync(password, user.password_hash);
    if (!isPasswordValid) {
      return handleFailedLogin(req, res);
    }

    // Gera os tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Salva nos cookies
    res.cookie('accessToken', accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
    res.cookie('refreshToken', refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });

    if (req.xhr || req.path.startsWith('/api/')) {
      return res.status(200).json({ success: true, message: 'Login realizado com sucesso!', redirectUrl: user.role === 'admin' || user.role === 'broker' ? '/admin' : '/' });
    }

    if (user.role === 'admin' || user.role === 'broker') {
      return res.redirect('/admin');
    }
    return res.redirect('/');
  } catch (error) {
    console.error('Erro no login de usuário:', error);
    if (req.xhr || req.path.startsWith('/api/')) {
      return res.status(500).json({ success: false, message: 'Erro interno ao realizar login.' });
    }
    return res.status(500).render('pages/500', { error });
  }
};

const handleFailedLogin = (req, res) => {
  if (req.xhr || req.path.startsWith('/api/')) {
    return res.status(401).json({ success: false, message: 'E-mail ou senha inválidos.' });
  }
  req.session = req.session || {};
  req.session.validationErrors = [{ msg: 'E-mail ou senha incorretos.' }];
  req.session.formData = req.body;
  return res.redirect('back');
};

const logout = (req, res) => {
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  
  if (req.xhr || req.path.startsWith('/api/')) {
    return res.status(200).json({ success: true, message: 'Logoff efetuado.' });
  }
  return res.redirect('/');
};

const getMe = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Não autenticado.' });
  }
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'name', 'email', 'phone', 'role', 'avatar_url']
    });
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Erro ao buscar dados do usuário.' });
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe
};
