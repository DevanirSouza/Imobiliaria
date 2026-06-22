const { Property, Type, Feature, User, Lead, Schedule } = require('../models');
const path = require('path');
const fs = require('fs');

// GET /admin
const getDashboard = async (req, res) => {
  try {
    // Estatísticas gerais
    const totalLeads = await Lead.count();
    const activeLeads = await Lead.count({ where: { status: 'new' } });
    
    // Propostas financeiras
    const proposals = await Lead.findAll({ where: { type: 'proposal' } });
    const proposalVolume = proposals.reduce((sum, p) => sum + parseFloat(p.value_proposal || 0), 0);

    const totalProperties = await Property.count();
    const availableProperties = await Property.count({ where: { status: 'available', is_active: true } });
    const soldProperties = await Property.count({ where: { status: 'sold' } });

    const pendingVisits = await Schedule.count({ where: { status: 'pending' } });

    // Listas recentes
    const recentLeads = await Lead.findAll({
      limit: 5,
      order: [['created_at', 'DESC']],
      include: [{ model: Property, as: 'property', attributes: ['title'] }]
    });

    const recentSchedules = await Schedule.findAll({
      limit: 5,
      order: [['created_at', 'DESC']],
      include: [{ model: Property, as: 'property', attributes: ['title'] }]
    });

    return res.render('admin/dashboard', {
      totalLeads,
      activeLeads,
      proposalVolume,
      totalProperties,
      availableProperties,
      soldProperties,
      pendingVisits,
      recentLeads,
      recentSchedules,
      title: 'Painel Administrativo - Dashboard'
    });
  } catch (error) {
    console.error('Erro no Dashboard Admin:', error);
    return res.status(500).render('pages/500', { error });
  }
};

// GET /admin/imoveis (Listar Imóveis)
const listProperties = async (req, res) => {
  try {
    const properties = await Property.findAll({
      include: [
        { model: Type, as: 'type' },
        { model: User, as: 'broker', attributes: ['name'] }
      ],
      order: [['created_at', 'DESC']]
    });

    const types = await Type.findAll();
    const features = await Feature.findAll();
    const brokers = await User.findAll({ where: { role: ['broker', 'admin'] } });

    return res.render('admin/properties', {
      properties,
      types,
      features,
      brokers,
      title: 'Gerenciar Imóveis'
    });
  } catch (error) {
    console.error('Erro ao listar imóveis para administração:', error);
    return res.status(500).render('pages/500', { error });
  }
};

// POST /admin/imoveis (Criar Imóvel)
const createProperty = async (req, res) => {
  try {
    const {
      title,
      description,
      intent,
      price,
      condo_fee,
      iptu,
      area_useful,
      area_total,
      bedrooms,
      bathrooms,
      suites,
      parking_spaces,
      address_zip,
      address_street,
      address_number,
      address_complement,
      address_neighborhood,
      address_city,
      address_state,
      type_id,
      broker_id,
      is_featured,
      status
    } = req.body;

    // Gerador de slug amigável
    const slug = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');

    // Imagens salvas pelo Sharp
    const images = req.processedImages || [];

    const property = await Property.create({
      title,
      slug,
      description,
      intent,
      price: parseFloat(price),
      condo_fee: condo_fee ? parseFloat(condo_fee) : 0,
      iptu: iptu ? parseFloat(iptu) : 0,
      area_useful: parseInt(area_useful, 10),
      area_total: parseInt(area_total, 10),
      bedrooms: parseInt(bedrooms, 10),
      bathrooms: parseInt(bathrooms, 10),
      suites: parseInt(suites, 10),
      parking_spaces: parseInt(parking_spaces, 10),
      address_zip,
      address_street,
      address_number,
      address_complement,
      address_neighborhood,
      address_city,
      address_state,
      type_id: parseInt(type_id, 10),
      broker_id: parseInt(broker_id, 10),
      is_featured: is_featured === 'true' || is_featured === true || is_featured === 'on',
      status: status || 'available',
      images,
      is_active: true,
      meta_title: `${title} | Venda de Imóveis Premium`,
      meta_description: description ? description.substring(0, 160) : ''
    });

    // Associa facilidades (features)
    if (req.body.features) {
      const featuresList = Array.isArray(req.body.features) 
        ? req.body.features 
        : [req.body.features];
      await property.setFeatures(featuresList.map(id => parseInt(id, 10)));
    }

    if (req.xhr || req.path.startsWith('/api/')) {
      return res.status(201).json({ success: true, message: 'Imóvel criado com sucesso!', property });
    }
    return res.redirect('/admin/imoveis');
  } catch (error) {
    console.error('Erro ao criar imóvel:', error);
    if (req.xhr || req.path.startsWith('/api/')) {
      return res.status(500).json({ success: false, message: 'Erro interno ao criar imóvel.' });
    }
    return res.status(500).render('pages/500', { error });
  }
};

// POST /admin/imoveis/:id/editar (Editar Imóvel)
const editProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const property = await Property.findByPk(id);

    if (!property) {
      if (req.xhr || req.path.startsWith('/api/')) {
        return res.status(404).json({ success: false, message: 'Imóvel não encontrado.' });
      }
      return res.status(404).render('pages/404', { message: 'Imóvel não encontrado.' });
    }

    const {
      title,
      description,
      intent,
      price,
      condo_fee,
      iptu,
      area_useful,
      area_total,
      bedrooms,
      bathrooms,
      suites,
      parking_spaces,
      address_zip,
      address_street,
      address_number,
      address_complement,
      address_neighborhood,
      address_city,
      address_state,
      type_id,
      broker_id,
      is_featured,
      is_active,
      status
    } = req.body;

    // Gerador de slug atualizado se o título mudar
    const slug = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');

    // Mantém fotos antigas e adiciona novas
    let images = property.images || [];
    if (req.processedImages && req.processedImages.length > 0) {
      images = [...images, ...req.processedImages];
    }

    // Se o usuário solicitou remover alguma foto (remover por index ou URL)
    if (req.body.remove_images) {
      const toRemove = Array.isArray(req.body.remove_images) 
        ? req.body.remove_images 
        : [req.body.remove_images];
      
      images = images.filter(img => !toRemove.includes(img));
      
      // Remove arquivos físicos da pasta public/uploads
      for (const imgUrl of toRemove) {
        const filePath = path.join(__dirname, '../../public', imgUrl);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    }

    await property.update({
      title,
      slug,
      description,
      intent,
      price: parseFloat(price),
      condo_fee: condo_fee ? parseFloat(condo_fee) : 0,
      iptu: iptu ? parseFloat(iptu) : 0,
      area_useful: parseInt(area_useful, 10),
      area_total: parseInt(area_total, 10),
      bedrooms: parseInt(bedrooms, 10),
      bathrooms: parseInt(bathrooms, 10),
      suites: parseInt(suites, 10),
      parking_spaces: parseInt(parking_spaces, 10),
      address_zip,
      address_street,
      address_number,
      address_complement,
      address_neighborhood,
      address_city,
      address_state,
      type_id: parseInt(type_id, 10),
      broker_id: parseInt(broker_id, 10),
      is_featured: is_featured === 'true' || is_featured === true || is_featured === 'on',
      is_active: is_active === 'true' || is_active === true || is_active === 'on',
      status: status || 'available',
      images,
      meta_title: `${title} | Venda de Imóveis Premium`,
      meta_description: description ? description.substring(0, 160) : ''
    });

    // Atualiza facilidades
    if (req.body.features) {
      const featuresList = Array.isArray(req.body.features) 
        ? req.body.features 
        : [req.body.features];
      await property.setFeatures(featuresList.map(id => parseInt(id, 10)));
    } else {
      await property.setFeatures([]);
    }

    if (req.xhr || req.path.startsWith('/api/')) {
      return res.status(200).json({ success: true, message: 'Imóvel atualizado com sucesso!', property });
    }
    return res.redirect('/admin/imoveis');
  } catch (error) {
    console.error('Erro ao editar imóvel:', error);
    if (req.xhr || req.path.startsWith('/api/')) {
      return res.status(500).json({ success: false, message: 'Erro interno ao editar imóvel.' });
    }
    return res.status(500).render('pages/500', { error });
  }
};

// POST /admin/imoveis/:id/excluir (Excluir/Desativar Imóvel)
const deleteProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const property = await Property.findByPk(id);

    if (!property) {
      return res.status(404).json({ success: false, message: 'Imóvel não encontrado.' });
    }

    // Executa Soft Delete (apenas desativa no portal)
    await property.update({ is_active: false });

    return res.status(200).json({ success: true, message: 'Imóvel desativado com sucesso!' });
  } catch (error) {
    console.error('Erro ao excluir imóvel:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao desativar imóvel.' });
  }
};

// GET /admin/leads (Gerenciar Leads)
const listLeads = async (req, res) => {
  try {
    const leads = await Lead.findAll({
      include: [{ model: Property, as: 'property', attributes: ['title', 'slug'] }],
      order: [['created_at', 'DESC']]
    });

    return res.render('admin/leads', {
      leads,
      title: 'Gerenciar Leads e Propostas'
    });
  } catch (error) {
    console.error('Erro ao listar leads:', error);
    return res.status(500).render('pages/500', { error });
  }
};

// POST /admin/leads/:id/status (Atualizar Status do Lead)
const updateLeadStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const lead = await Lead.findByPk(id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead não encontrado.' });
    }

    await lead.update({ status });

    return res.status(200).json({ success: true, message: 'Status do lead atualizado!' });
  } catch (error) {
    console.error('Erro ao atualizar status do lead:', error);
    return res.status(500).json({ success: false, message: 'Erro interno do servidor.' });
  }
};

// GET /admin/schedules (Gerenciar Visitas)
const listSchedules = async (req, res) => {
  try {
    const schedules = await Schedule.findAll({
      include: [{ model: Property, as: 'property', attributes: ['title', 'slug'] }],
      order: [['appointment_date', 'ASC'], ['appointment_time', 'ASC']]
    });

    return res.render('admin/schedules', {
      schedules,
      title: 'Gerenciar Visitas Agendadas'
    });
  } catch (error) {
    console.error('Erro ao listar visitas:', error);
    return res.status(500).render('pages/500', { error });
  }
};

// POST /admin/schedules/:id/status (Atualizar Status da Visita)
const updateScheduleStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const schedule = await Schedule.findByPk(id, {
      include: [{ model: Property, as: 'property', include: [{ model: User, as: 'broker' }] }]
    });

    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Agendamento de visita não encontrado.' });
    }

    await schedule.update({ status });

    // Dispara e-mail de atualização opcional caso queira enviar atualizações ao cliente
    // (Por exemplo, confirmando a visita)
    if (status === 'confirmed') {
      // Poderia enviar email específico, mas já registramos o fluxo.
    }

    return res.status(200).json({ success: true, message: `Visita ${status === 'confirmed' ? 'confirmada' : 'cancelada'} com sucesso!` });
  } catch (error) {
    console.error('Erro ao atualizar agendamento de visita:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao atualizar visita.' });
  }
};

module.exports = {
  getDashboard,
  listProperties,
  createProperty,
  editProperty,
  deleteProperty,
  listLeads,
  updateLeadStatus,
  listSchedules,
  updateScheduleStatus
};
