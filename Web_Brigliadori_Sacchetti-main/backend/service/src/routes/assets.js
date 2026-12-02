//api beni 
const router = require('express').Router();
const controller = require('../controllers/assetController');

router.get('/', controller.getAllAssets);
router.post('/', controller.addAsset);
router.delete('/:id', controller.deleteAsset);
router.get('/alerts', controller.getAlerts);
router.post('/:id/maintenance', controller.addMaintenance);

module.exports = router;