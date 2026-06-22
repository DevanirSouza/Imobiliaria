const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requireBroker } = require('../middlewares/auth');
const { uploadPhotos, processImages } = require('../middlewares/upload');

// Protege todas as rotas abaixo com a exigência de ser Corretor ou Admin
router.use(requireBroker);

// Dashboard principal
router.get('/', adminController.getDashboard);

// CRUD de Imóveis
router.get('/imoveis', adminController.listProperties);
router.post('/imoveis', uploadPhotos, processImages, adminController.createProperty);
router.post('/imoveis/:id/editar', uploadPhotos, processImages, adminController.editProperty);
router.post('/imoveis/:id/excluir', adminController.deleteProperty);

// Gestão de Leads e Propostas
router.get('/leads', adminController.listLeads);
router.post('/leads/:id/status', adminController.updateLeadStatus);

// Gestão de Visitas Agendadas
router.get('/schedules', adminController.listSchedules);
router.post('/schedules/:id/status', adminController.updateScheduleStatus);

module.exports = router;
