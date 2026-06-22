const { Op } = require('sequelize');
const sequelize = require('../config/database');
const Type = require('../models/Type');
const User = require('../models/User');
const Feature = require('../models/Feature');

/**
 * Constrói a query do Sequelize dinamicamente para busca avançada de imóveis.
 * @param {Object} queryParams Parâmetros vindos da requisição (req.query)
 * @returns {Object} Contendo { where, include } para usar no Property.findAndCountAll
 */
const buildFilterQuery = (queryParams) => {
  const {
    intent,
    type,
    q,
    city,
    min_price,
    max_price,
    bedrooms,
    parking,
    features,
    is_featured,
    status
  } = queryParams;

  const where = { is_active: true };

  // Detecta o dialeto do banco de dados para usar ILIKE (Postgres) ou LIKE (SQLite)
  const isPostgres = sequelize.options.dialect === 'postgres';
  const opLike = isPostgres ? Op.iLike : Op.like;

  // Filtro por intenção (venda/locação)
  if (intent && (intent === 'sale' || intent === 'rent')) {
    where.intent = intent;
  }

  // Filtro de Destaques
  if (is_featured !== undefined) {
    where.is_featured = is_featured === 'true' || is_featured === true;
  }

  // Filtro por Status
  if (status) {
    where.status = status;
  }

  // Filtro por Cidade
  if (city && city.trim() !== '') {
    where.address_city = { [opLike]: `%${city.trim()}%` };
  }

  // Faixa de Preço
  if (min_price || max_price) {
    where.price = {};
    if (min_price && !isNaN(parseFloat(min_price))) {
      where.price[Op.gte] = parseFloat(min_price);
    }
    if (max_price && !isNaN(parseFloat(max_price))) {
      where.price[Op.lte] = parseFloat(max_price);
    }
  }

  // Quartos (ex: mínimo X quartos)
  if (bedrooms && !isNaN(parseInt(bedrooms, 10))) {
    where.bedrooms = { [Op.gte]: parseInt(bedrooms, 10) };
  }

  // Vagas de garagem (ex: mínimo X vagas)
  if (parking && !isNaN(parseInt(parking, 10))) {
    where.parking_spaces = { [Op.gte]: parseInt(parking, 10) };
  }

  // Busca preditiva global por Cidade, Bairro, Título, Descrição ou SKU (ID do imóvel)
  if (q && q.trim() !== '') {
    const searchString = `%${q.trim()}%`;
    const searchConditions = [
      { title: { [opLike]: searchString } },
      { description: { [opLike]: searchString } },
      { address_neighborhood: { [opLike]: searchString } },
      { address_city: { [opLike]: searchString } }
    ];

    // Se o termo buscado for um número, adiciona pesquisa pelo ID (SKU)
    const numericQuery = Number(q.trim());
    if (!isNaN(numericQuery)) {
      searchConditions.push({ id: numericQuery });
    }

    where[Op.or] = searchConditions;
  }

  // Montagem do include padrão
  const include = [
    {
      model: User,
      as: 'broker',
      attributes: ['id', 'name', 'email', 'phone', 'avatar_url']
    }
  ];

  // Filtro dinâmico por categoria de imóvel (Tipo / Slug)
  if (type && type.trim() !== '') {
    include.push({
      model: Type,
      as: 'type',
      where: { slug: type },
      required: true
    });
  } else {
    include.push({
      model: Type,
      as: 'type',
      required: true
    });
  }

  // Filtro de facilidades (Features)
  if (features) {
    // Garante que features seja um array, mesmo que venha apenas um ID na query
    const featuresList = Array.isArray(features)
      ? features.map(f => parseInt(f, 10))
      : [parseInt(features, 10)];

    include.push({
      model: Feature,
      as: 'features',
      where: { id: { [Op.in]: featuresList } },
      required: true, // Força inner join para trazer apenas imóveis que possuem as facilidades selecionadas
      through: { attributes: [] }
    });
  } else {
    // Include padrão para carregar as features sem filtrar por elas
    include.push({
      model: Feature,
      as: 'features',
      through: { attributes: [] }
    });
  }

  return { where, include };
};

module.exports = {
  buildFilterQuery
};
