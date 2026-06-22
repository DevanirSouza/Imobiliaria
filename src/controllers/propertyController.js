const { Property, Type, Feature, User, Review, Lead, Schedule } = require('../models');
const { buildFilterQuery } = require('../services/filterService');
const { calculateFinancing } = require('../services/financeService');
const emailService = require('../services/emailService');

// Rota: GET /
const getHome = async (req, res) => {
  try {
    // Imóveis em destaque
    const featuredProperties = await Property.findAll({
      where: { is_active: true, is_featured: true },
      include: [
        { model: Type, as: 'type' },
        { model: Feature, as: 'features' }
      ],
      limit: 6
    });

    // Tipos de imóveis com contagem
    const types = await Type.findAll();
    const typesWithCount = await Promise.all(types.map(async (t) => {
      const count = await Property.count({ where: { type_id: t.id, is_active: true } });
      return {
        ...t.toJSON(),
        count
      };
    }));

    // Avaliações recentes de corretores
    const reviews = await Review.findAll({
      include: [
        { model: User, as: 'broker', attributes: ['name', 'avatar_url'] },
        { model: User, as: 'customer', attributes: ['name', 'avatar_url'] }
      ],
      limit: 4,
      order: [['created_at', 'DESC']]
    });

    return res.render('pages/home', {
      featuredProperties,
      types: typesWithCount,
      reviews,
      title: 'Home - Imobiliária Premium'
    });
  } catch (error) {
    console.error('Erro ao renderizar Home:', error);
    return res.status(500).render('pages/500', { error });
  }
};

// Rota: GET /imoveis (Catálogo)
const getCatalog = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = 9;
    const offset = (page - 1) * limit;

    // Constrói os filtros usando o filterService
    const { where, include } = buildFilterQuery(req.query);

    // Ordenação
    let order = [['created_at', 'DESC']];
    if (req.query.sort) {
      if (req.query.sort === 'price_asc') order = [['price', 'ASC']];
      else if (req.query.sort === 'price_desc') order = [['price', 'DESC']];
      else if (req.query.sort === 'area_desc') order = [['area_useful', 'DESC']];
    }

    const { count, rows: properties } = await Property.findAndCountAll({
      where,
      include,
      order,
      limit,
      offset,
      distinct: true // Evita contagem incorreta por conta das associações M-N
    });

    // Lista todos os tipos para exibir no filtro lateral
    const allTypes = await Type.findAll();

    // Lista facilidades (features) para o filtro lateral
    const allFeatures = await Feature.findAll();

    const totalPages = Math.ceil(count / limit);

    return res.render('pages/catalog', {
      properties,
      types: allTypes,
      features: allFeatures,
      currentPage: page,
      totalPages,
      totalCount: count,
      queryParams: req.query,
      title: 'Buscar Imóveis - Imobiliária Premium'
    });
  } catch (error) {
    console.error('Erro no catálogo:', error);
    return res.status(500).render('pages/500', { error });
  }
};

// Rota: GET /imoveis/:slug
const getPropertyDetail = async (req, res) => {
  try {
    const { slug } = req.params;

    const property = await Property.findOne({
      where: { slug, is_active: true },
      include: [
        { model: Type, as: 'type' },
        { model: Feature, as: 'features' },
        { model: User, as: 'broker', attributes: ['id', 'name', 'email', 'phone', 'avatar_url'] }
      ]
    });

    if (!property) {
      return res.status(404).render('pages/404', { message: 'Imóvel não encontrado.' });
    }

    // Prova social aleatória baseada no ID do imóvel
    const socialProofSeed = (property.id * 7) % 40 + 8; // Número entre 8 e 47

    // Busca imóveis semelhantes (mesma categoria) para recomendação
    const relatedProperties = await Property.findAll({
      where: {
        type_id: property.type_id,
        id: { [require('sequelize').Op.ne]: property.id },
        is_active: true
      },
      limit: 4,
      include: [{ model: Type, as: 'type' }]
    });

    return res.render('pages/product', {
      property,
      socialProofSeed,
      relatedProperties,
      title: `${property.title} - Imobiliária Premium`
    });
  } catch (error) {
    console.error('Erro ao buscar detalhes do imóvel:', error);
    return res.status(500).render('pages/500', { error });
  }
};

// Rota: POST /imoveis/:slug/lead
const createLead = async (req, res) => {
  try {
    const { slug } = req.params;
    const { name, email, phone, message, type, value_proposal } = req.body;

    const property = await Property.findOne({
      where: { slug },
      include: [{ model: User, as: 'broker' }]
    });

    if (!property) {
      return res.status(404).json({ success: false, message: 'Imóvel não encontrado.' });
    }

    // Trata e limpa o valor da proposta caso enviado
    let numericProposal = null;
    if (type === 'proposal' && value_proposal) {
      numericProposal = parseFloat(String(value_proposal).replace(/[^0-9,-]/g, '').replace(',', '.'));
    }

    const lead = await Lead.create({
      property_id: property.id,
      name,
      email,
      phone,
      message,
      type,
      value_proposal: numericProposal,
      status: 'new'
    });

    // Envio de e-mail transacional assíncrono para o corretor responsável
    if (type === 'proposal') {
      emailService.sendProposalNotification(lead, property, property.broker).catch(console.error);
    } else {
      emailService.sendLeadNotification(lead, property, property.broker).catch(console.error);
    }

    return res.status(201).json({
      success: true,
      message: type === 'proposal' 
        ? 'Sua proposta comercial foi enviada com sucesso! O corretor entrará em contato em breve.' 
        : 'Sua mensagem de contato foi enviada com sucesso!'
    });
  } catch (error) {
    console.error('Erro ao registrar lead:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao processar sua solicitação.' });
  }
};

// Rota: POST /imoveis/:slug/schedule
const createSchedule = async (req, res) => {
  try {
    const { slug } = req.params;
    const { name, email, phone, appointment_date, appointment_time } = req.body;

    const property = await Property.findOne({
      where: { slug },
      include: [{ model: User, as: 'broker' }]
    });

    if (!property) {
      return res.status(404).json({ success: false, message: 'Imóvel não encontrado.' });
    }

    const schedule = await Schedule.create({
      property_id: property.id,
      user_id: req.user ? req.user.id : null,
      name,
      email,
      phone,
      appointment_date,
      appointment_time,
      status: 'pending'
    });

    // Envia a notificação de visita por e-mail (corretor e cliente)
    emailService.sendScheduleNotification(schedule, property, property.broker).catch(console.error);

    return res.status(201).json({
      success: true,
      message: 'Solicitação de agendamento de visita enviada com sucesso! Verifique seu e-mail para confirmação.'
    });
  } catch (error) {
    console.error('Erro ao agendar visita:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao agendar a visita.' });
  }
};

// Rota: POST /api/finance/simulate
const simulateFinancingEndpoint = (req, res) => {
  try {
    const { price, down_payment, interest_rate, term, system } = req.body;

    if (!price || !down_payment || !interest_rate || !term) {
      return res.status(400).json({ success: false, message: 'Todos os campos de simulação são obrigatórios.' });
    }

    const simulation = calculateFinancing(
      parseFloat(price),
      parseFloat(down_payment),
      parseFloat(interest_rate),
      parseInt(term, 10),
      system
    );

    if (simulation.error) {
      return res.status(400).json({ success: false, message: simulation.error });
    }

    return res.status(200).json({ success: true, data: simulation });
  } catch (error) {
    console.error('Erro na simulação de financiamento:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao realizar simulação.' });
  }
};

// Rota: GET /favoritos
const getFavorites = (req, res) => {
  return res.render('pages/favorites', {
    title: 'Meus Imóveis Favoritos - Imobiliária Premium'
  });
};

// Rota: POST /api/favorites/details
const getFavoritesDetails = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ success: false, message: 'IDs de favoritos inválidos.' });
    }

    const properties = await Property.findAll({
      where: {
        id: ids,
        is_active: true
      },
      include: [
        { model: Type, as: 'type' }
      ]
    });

    return res.status(200).json({ success: true, properties });
  } catch (error) {
    console.error('Erro ao carregar detalhes dos favoritos:', error);
    return res.status(500).json({ success: false, message: 'Erro interno do servidor.' });
  }
};

module.exports = {
  getHome,
  getCatalog,
  getPropertyDetail,
  createLead,
  createSchedule,
  simulateFinancingEndpoint,
  getFavorites,
  getFavoritesDetails
};
