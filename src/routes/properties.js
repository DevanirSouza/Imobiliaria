const express = require('express');
const router = express.Router();
const propertyController = require('../controllers/propertyController');
const { getAddressByCep } = require('../services/cepService');
const { leadRules, scheduleRules } = require('../middlewares/validate');

// Rotas de Páginas Públicas
router.get('/', propertyController.getHome);
router.get('/imoveis', propertyController.getCatalog);
router.get('/imoveis/:slug', propertyController.getPropertyDetail);
router.get('/favoritos', propertyController.getFavorites);

// Rotas de Envio de Contato / Proposta / Agendamento
router.post('/imoveis/:slug/lead', leadRules, propertyController.createLead);
router.post('/imoveis/:slug/schedule', scheduleRules, propertyController.createSchedule);

// APIs Utilitárias
router.post('/api/finance/simulate', propertyController.simulateFinancingEndpoint);
router.post('/api/favorites/details', propertyController.getFavoritesDetails);

// Proxy de CEP
router.get('/api/cep/:cep', async (req, res) => {
  try {
    const result = await getAddressByCep(req.params.cep);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Erro ao consultar CEP.' });
  }
});

module.exports = router;
