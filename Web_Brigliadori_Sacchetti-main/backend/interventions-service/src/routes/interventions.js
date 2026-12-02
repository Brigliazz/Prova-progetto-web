// API registro interventi
const router = require('express').Router();
const controller = require('../controllers/interventionController');
const areas = require('../controllers/areaController');

// Ambiti (Casa, Giardino, Auto + personalizzati): a due segmenti, non si confondono con "/:id"
router.get('/areas', areas.getAll);
router.post('/areas', areas.create);
router.delete('/areas/:id', areas.remove);

router.get('/', controller.getAll);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
