const express = require('express');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { verifyJWT } = require('./middlewares/auth');

const app = express();

// 1. Configurações Globais e Middleware de Logging
app.use(morgan('dev'));

// 2. Compressão Gzip
app.use(compression());

// 3. Segurança com Helmet + Configuração CSP para CDNs, Imagens e Fonts externos
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "cdn.jsdelivr.net", "unpkg.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "cdn.jsdelivr.net", "fonts.googleapis.com"],
        fontSrc: ["'self'", "fonts.gstatic.com", "fonts.googleapis.com"],
        imgSrc: [
          "'self'",
          "data:",
          "images.unsplash.com",
          "picsum.photos",
          "*.picsum.photos",
          "lh3.googleusercontent.com"
        ],
        connectSrc: ["'self'", "https://viacep.com.br", "viacep.com.br"]
      }
    }
  })
);

// 4. Rate Limit (Segurança contra brute-force e excesso de requisições)
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 200, // Limite aumentado para 200 requisições por janela para evitar bloqueio acidental no dev
  message: { success: false, message: 'Muitas requisições vindas deste IP. Tente novamente mais tarde.' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30, // Limite de 30 tentativas por 15 minutos
  message: { success: false, message: 'Muitas tentativas de login/registro. Tente novamente mais tarde.' }
});

app.use('/api/', generalLimiter);
app.use('/api/auth/', authLimiter);

// 5. Body Parsers & Cookie Parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// 6. Middleware de Sessão Customizado via Cookies (Evita dependência de express-session)
// Excelente para flash messages e persistência de dados de formulário após redirecionamentos
app.use((req, res, next) => {
  const sessionCookie = req.cookies.session_flash;
  req.session = {};

  if (sessionCookie) {
    try {
      req.session = JSON.parse(sessionCookie);
    } catch (e) {
      req.session = {};
    }
  }

  // Intercepta res.redirect para persistir a sessão flash
  const originalRedirect = res.redirect;
  res.redirect = function (url) {
    if (req.session && Object.keys(req.session).length > 0) {
      res.cookie('session_flash', JSON.stringify(req.session), { 
        maxAge: 30000, // 30 segundos
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production'
      });
    } else {
      res.clearCookie('session_flash');
    }
    return originalRedirect.apply(this, arguments);
  };

  // Intercepta res.render para limpar a sessão flash consumida
  const originalRender = res.render;
  res.render = function (view, options, callback) {
    res.clearCookie('session_flash');
    
    // Injeta utilitários úteis no escopo global do EJS
    const locals = {
      user: res.locals.user || null,
      formatCurrency: (value) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
      },
      ...options
    };
    
    // Determina se a view é pública ou administrativa para encapsular nos layouts correspondentes
    const isPage = view.startsWith('pages/');
    const isAdmin = view.startsWith('admin/');
    
    if (isPage) {
      locals.body = `../${view}`;
      return originalRender.call(this, 'layouts/main', locals, callback);
    } else if (isAdmin) {
      locals.body = `../${view}`;
      return originalRender.call(this, 'layouts/admin', locals, callback);
    }
    
    return originalRender.call(this, view, locals, callback);
  };

  next();
});

// 7. Configuração de Assets Estáticos
app.use(express.static(path.join(__dirname, '../public')));

// 8. Template Engine: EJS
app.set('views', path.join(__dirname, '../views'));
app.set('view engine', 'ejs');

// 9. Middleware Global de Autenticação JWT
app.use(verifyJWT);

// 10. Importação e Registro de Rotas
const authRoutes = require('./routes/auth');
const propertyRoutes = require('./routes/properties');
const adminRoutes = require('./routes/admin');

app.use(authRoutes);
app.use(propertyRoutes);
app.use('/admin', adminRoutes);

// Rota de Sitemap Dinâmico (SEO)
app.get('/sitemap.xml', async (req, res) => {
  try {
    const { Property } = require('./models');
    const properties = await Property.findAll({ where: { is_active: true } });
    
    const storeUrl = process.env.STORE_URL || 'http://localhost:3000';
    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
    
    // Rotas estáticas
    xml += `  <url><loc>${storeUrl}/</loc><priority>1.0</priority></url>\n`;
    xml += `  <url><loc>${storeUrl}/imoveis</loc><priority>0.8</priority></url>\n`;
    xml += `  <url><loc>${storeUrl}/favoritos</loc><priority>0.5</priority></url>\n`;
    xml += `  <url><loc>${storeUrl}/login</loc><priority>0.5</priority></url>\n`;
    
    // Rotas de imóveis dinâmicas
    properties.forEach((p) => {
      xml += `  <url><loc>${storeUrl}/imoveis/${p.slug}</loc><priority>0.7</priority></url>\n`;
    });
    
    xml += `</urlset>`;
    res.header('Content-Type', 'application/xml');
    return res.status(200).send(xml);
  } catch (error) {
    console.error('Erro ao gerar sitemap:', error);
    return res.status(500).send('Erro ao gerar sitemap.');
  }
});

// Rota de Robots.txt (SEO)
app.get('/robots.txt', (req, res) => {
  const storeUrl = process.env.STORE_URL || 'http://localhost:3000';
  const robots = `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${storeUrl}/sitemap.xml`;
  res.header('Content-Type', 'text/plain');
  return res.status(200).send(robots);
});

// 11. Tratamento de Erros e 404
app.use((req, res, next) => {
  return res.status(404).render('pages/404', { message: 'A página que você procura não existe ou foi removida.', title: '404 - Página Não Encontrada' });
});

// Error Handler Global
app.use((err, req, res, next) => {
  console.error('Erro interno detectado:', err);
  return res.status(err.status || 500).render('pages/500', { 
    error: process.env.NODE_ENV === 'development' ? err : {},
    title: '500 - Erro Interno do Servidor'
  });
});

module.exports = app;
